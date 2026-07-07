/**
 * financialAgent.controller.js
 * Handles: streaming chat with the Financial Agent, and its persisted
 * conversation history.
 */

const FinancialConversation = require('../models/FinancialConversation.model')
const { runFinancialAgentTurn, DEFAULT_CHIPS } = require('../services/financialAgent/orchestrator')
const logger = require('../config/logger')

const MAX_HISTORY_FOR_PROMPT = 12 // recent turns sent back to the model as context

async function getOrCreateConversation(userId) {
  const existing = await FinancialConversation.findOne({ user: userId })
  if (existing) return existing
  return FinancialConversation.create({ user: userId, messages: [] })
}

// Server-Sent Events helper — writes one `data: <json>\n\n` frame.
// Guards against writing after the client has disconnected: without this,
// a client that aborts mid-stream (closed tab, superseded request, etc.)
// can make res.write() throw/emit 'error' on a dead socket, and with no
// listener for that event Node treats it as an uncaught exception and
// kills the whole process — not just this one request.
function sendEvent(res, event) {
  if (res.writableEnded || res.destroyed) return
  try {
    res.write(`data: ${JSON.stringify(event)}\n\n`)
  } catch (err) {
    logger.error(`[FINANCIAL AGENT] SSE write failed: ${err.message}`)
  }
}

// ─────────────────────────────────────────────
// GET /api/financial-agent/history
// ─────────────────────────────────────────────
exports.getHistory = async (req, res, next) => {
  try {
    const conversation = await getOrCreateConversation(req.user._id)
    res.json({
      success: true,
      messages: conversation.messages.map((m) => ({
        role: m.role,
        content: m.content,
        createdAt: m.createdAt,
      })),
      suggestedChips: DEFAULT_CHIPS,
    })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────
// DELETE /api/financial-agent/history
// ─────────────────────────────────────────────
exports.clearHistory = async (req, res, next) => {
  try {
    await FinancialConversation.updateOne(
      { user: req.user._id },
      { $set: { messages: [] } },
      { upsert: true },
    )
    res.json({ success: true })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────
// POST /api/financial-agent/chat — streams the reply over SSE
// Body: { message: string }
// ─────────────────────────────────────────────
exports.chat = async (req, res, next) => {
  const message = typeof req.body.message === 'string' ? req.body.message.trim() : ''
  if (!message) {
    return res.status(400).json({ success: false, message: 'A message is required.' })
  }

  try {
    const conversation = await getOrCreateConversation(req.user._id)
    const history = conversation.messages
      .slice(-MAX_HISTORY_FOR_PROMPT)
      .map((m) => ({ role: m.role, content: m.content }))

    res.setHeader('Content-Type', 'text/event-stream')
    res.setHeader('Cache-Control', 'no-cache')
    res.setHeader('Connection', 'keep-alive')
    res.flushHeaders()

    // A dropped connection (closed tab, superseded request) must not crash
    // the process — swallow the error and cancel the in-flight OpenAI call.
    const abortController = new AbortController()
    res.on('error', (err) => logger.error(`[FINANCIAL AGENT] response stream error: ${err.message}`))
    req.on('close', () => abortController.abort())

    const toolsUsed = new Set()

    const { finalText, suggestedChips } = await runFinancialAgentTurn({
      userId: req.user._id,
      userMessage: message,
      history,
      signal: abortController.signal,
      onToken: (text) => sendEvent(res, { type: 'token', text }),
      onToolStart: (name) => sendEvent(res, { type: 'tool_start', tool: name }),
      onToolResult: (name, result) => {
        toolsUsed.add(name)
        sendEvent(res, { type: 'tool_result', tool: name, data: result })
      },
    })

    // If the client disconnected mid-turn, the user never actually saw
    // this reply — don't save it to history, they'll just ask again.
    if (abortController.signal.aborted) return

    conversation.appendMessage({ role: 'user', content: message })
    conversation.appendMessage({
      role: 'assistant',
      content: finalText,
      toolsUsed: toolsUsed.size ? [...toolsUsed] : undefined,
    })
    await conversation.save()

    sendEvent(res, { type: 'done', chips: suggestedChips })
    if (!res.writableEnded) res.end()
  } catch (err) {
    if (err.name === 'AbortError') {
      logger.info('[FINANCIAL AGENT] chat request aborted by client')
      return
    }
    logger.error(`[FINANCIAL AGENT] chat error: ${err.message}`)
    if (res.headersSent) {
      sendEvent(res, { type: 'error', message: "Sorry, I couldn't process that. Please try again." })
      if (!res.writableEnded) res.end()
    } else {
      next(err)
    }
  }
}
