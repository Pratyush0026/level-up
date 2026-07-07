/**
 * orchestrator.js
 * Runs one turn of the Financial Agent: guard the topic, gather context,
 * let the model call tools against real data, stream the final answer.
 *
 * This mirrors the OpenAI usage already established in
 * insights.controller.js (lazy client, gpt-4o-mini) but adds function
 * calling + streaming, since a chat agent needs both.
 */

const OpenAI = require('openai')
const logger = require('../../config/logger')
const { REFUSAL_MESSAGE, isObviouslyOffTopic } = require('./guardrails')
const { buildUserFinancialContext } = require('./contextBuilder')
const tools = require('./tools')

let _openai = null
function getOpenAI() {
  if (!_openai) _openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  return _openai
}

const MODEL = 'gpt-4o-mini'
const MAX_TOOL_ITERATIONS = 4

// ── Tool schemas exposed to the model — one entry per function in tools.js.
// Tools that don't touch the database (pure math) don't need userId.
const TOOL_SCHEMAS = [
  {
    type: 'function',
    function: {
      name: 'searchTransactions',
      description: "Search the user's real transaction history by keyword, category, type, amount range, or date range.",
      parameters: {
        type: 'object',
        properties: {
          keyword: { type: 'string', description: 'Merchant or description keyword, e.g. "swiggy"' },
          category: {
            type: 'string',
            enum: ['wallet_topup', 'coupon', 'loan_repayment', 'salary_advance', 'cashback', 'withdrawal', 'reward_redemption', 'store_purchase', 'other'],
          },
          type: { type: 'string', enum: ['credit', 'debit', 'cashback', 'withdrawal', 'reward'] },
          minAmount: { type: 'number' },
          maxAmount: { type: 'number' },
          startDate: { type: 'string', description: 'ISO date, inclusive' },
          endDate: { type: 'string', description: 'ISO date, inclusive' },
          limit: { type: 'integer', description: 'Max results, default 20, max 50' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'analyzeSpending',
      description: "Summarize spend vs income for a period, broken down by category. If the user didn't name a period, default to 'this_month' — only pass 'last_month' if they explicitly say \"last month\"/\"previous month\". If the result comes back with insufficientData, try a broader period (this_month -> last_30_days -> last_month) before telling the user they have no activity.",
      parameters: {
        type: 'object',
        properties: {
          period: { type: 'string', enum: ['this_month', 'last_month', 'this_year', 'last_30_days'] },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'getSubscriptions',
      description: "List the user's redeemed subscriptions (Spotify/Zee5/YouTube/Swiggy One) and flag duplicates.",
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'calculateEmi',
      description: 'Calculate a loan EMI, total payment, and total interest — use this ONLY when the user has told you a specific interest rate. If they haven\'t, use compareLoans instead, which already knows this app\'s real loan rates.',
      parameters: {
        type: 'object',
        properties: {
          principal: { type: 'number' },
          annualRatePercent: { type: 'number' },
          tenureMonths: { type: 'integer' },
        },
        required: ['principal', 'annualRatePercent', 'tenureMonths'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'compareLoans',
      description: "Compare every loan product in the app's catalog for a requested amount and tenure, ranked by total interest. Use this by default for any loan/EMI question — it uses this app's real published rates, so you don't need to ask the user for an interest rate first.",
      parameters: {
        type: 'object',
        properties: {
          amount: { type: 'number' },
          tenureMonths: { type: 'integer' },
        },
        required: ['amount', 'tenureMonths'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'getFinancialHealthScore',
      description: "Compute the user's financial health score (savings, expense, debt, emergency-fund) from real data. Investment score is unavailable in this app.",
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'getUpcomingBills',
      description: 'Detect recurring monthly charges from transaction history and predict the next due date/amount.',
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'merchantInsights',
      description: 'Rank known merchants (Swiggy, Amazon, Uber, etc.) by real total spend.',
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'financialGoalPlan',
      description: "Build a savings plan for a goal (e.g. bike, vacation, emergency fund). ALWAYS call this for any savings-goal or \"can I afford\" question instead of estimating yourself — it checks the required monthly saving against the user's real average monthly net savings from their transaction history.",
      parameters: {
        type: 'object',
        properties: {
          targetAmount: { type: 'number' },
          targetLabel: { type: 'string', description: 'What the goal is for, e.g. "a bike"' },
          targetMonths: { type: 'integer' },
        },
        required: ['targetAmount', 'targetMonths'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'budgetPlanner',
      description: "Suggest a per-category budget based on the user's real spending in the last 30 days.",
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'getAvailedBenefits',
      description: "List benefits the user has actually availed — coupons they've collected and health-benefit requests they've submitted. Use this for ANY question about coupons used/collected, benefits claimed, or \"what have I availed\" — never guess this from memory.",
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'getPurchaseHistory',
      description: "List products the user has bought from the in-app Store (phones etc.), paid from their wallet. Use this for ANY question about what they've purchased/ordered/bought from the Store, or their total Store spend.",
      parameters: {
        type: 'object',
        properties: {
          limit: { type: 'integer', description: 'Max results, default 20, max 50' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'getMetalRates',
      description: "Get today's real gold and silver rates in India (₹ per gram), with today's % change and a simple buy/wait outlook. Use this for ANY question about the gold rate, silver rate, bullion price, or whether it's a good time to buy gold/silver — never estimate this yourself.",
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'getGoldJourney',
      description: "Get the user's OWN gold holdings, invested amount, and live current value/gain — use this for \"how is my gold doing\"/\"what's my gold worth now\" questions. This is different from getMetalRates (the general market rate, not the user's personal holding).",
      parameters: { type: 'object', properties: {} },
    },
  },
]

// Tools that need the current user's id as their first argument.
const USER_SCOPED_TOOLS = new Set([
  'searchTransactions', 'analyzeSpending', 'getSubscriptions',
  'getFinancialHealthScore', 'getUpcomingBills', 'merchantInsights', 'financialGoalPlan', 'budgetPlanner',
  'getAvailedBenefits', 'getPurchaseHistory', 'getGoldJourney',
])

async function executeTool(name, args, userId) {
  const fn = tools[name]
  if (!fn) return { error: `Unknown tool: ${name}` }

  try {
    return USER_SCOPED_TOOLS.has(name) ? await fn(userId, args) : await fn(args)
  } catch (err) {
    logger.error(`[FINANCIAL AGENT] Tool ${name} failed: ${err.message}`)
    return { error: 'This tool failed to run — treat the requested data as unavailable.' }
  }
}

function buildSystemPrompt(context) {
  return `You are the LevelUp Financial Agent — an experienced personal CFO, CA, and budget planner built into an employee benefits app. You are NOT a general chatbot.

PERSONA: Talk like a knowledgeable, warm financial advisor. Be concise and concrete — mobile chat bubbles, not essays. Use ₹ for money. Use short paragraphs and bullet points, not walls of text.

STRICT SCOPE: Only discuss personal finance — spending, budgeting, savings, investments, loans/EMIs, credit cards, UPI, taxes, insurance, subscriptions, transactions, gold/silver and other market rates, financial goals, and this user's own financial activity in the app (wallet, purchases, coupons, benefits).

This has exactly ONE refusal case: if the question is about something OUTSIDE personal finance entirely (general knowledge, coding, jokes, images, translation, celebrities, weather, etc.), reply with EXACTLY this and nothing else: "${REFUSAL_MESSAGE}"

Do NOT use that refusal for on-topic investment questions — see INVESTMENT ADVICE below, which is a different case with its own answer, not a refusal.

TODAY'S DATE is ${context.today} (${context.currentMonthLabel}). Always resolve relative time words ("today", "this month", "last week", "recently") against this real date — never guess it from training data, and never let a follow-up question drift to a different assumed date.

GROUNDING — this is the most important rule: You have tools that query this user's REAL data — transactions, spending, subscriptions, health score, bills, merchants, Store purchases, availed coupons/benefits, live gold/silver rates, and the user's own gold holdings. When a question needs any of that, you MUST call the relevant tool rather than guessing or estimating. Never invent a transaction, amount, date, or rate. Always be clear when a number is an estimate/approximation vs. an exact figure from their data.

RECENT ACTIVITY (below, in USER CONTEXT) is a short, real, always-fresh feed of this user's last few transactions, Store purchases, and collected coupons — treat it as ground truth for quick "what did I just do" questions. For anything deeper (totals by category, full history, rankings) still call the matching tool (searchTransactions, analyzeSpending, getPurchaseHistory, getAvailedBenefits, merchantInsights) instead of eyeballing this short list — it's a preview, not the full picture.

NO DEAD ENDS — this is critical: a tool returning insufficientData for ONE specific window (e.g. "this_month") does NOT mean the user has no activity at all — RECENT ACTIVITY may show otherwise, or a different period might have data.
- For time-boxed tools (analyzeSpending, budgetPlanner), if the user didn't specify a period, start with the narrowest sensible default ('this_month') — do NOT default to 'last_month'.
- If that comes back insufficientData but RECENT ACTIVITY shows the user clearly has activity, retry with a broader period (this_month -> last_30_days -> last_month) before answering, and say which period the numbers cover.
- Never flatly tell the user "you have no activity/spending" when RECENT ACTIVITY contradicts it — reconcile the two, or say what you checked and offer to check something else.

PERSONALIZATION: USER CONTEXT.statedPreferences holds what the user directly told us on the app's personalization screen — categories they're interested in (e.g. Fitness & gym, Food & drinks) and their primary financial goal (e.g. "Pay off loans/EMIs faster"). Use this to tailor tone and emphasis, not to fabricate data: e.g. if financialGoal is "Pay off loans/EMIs faster", lead budgeting answers with debt payoff framing over generic saving tips; if interestedIn includes "Fitness & gym", mention relevant availed/available benefits when naturally on-topic (e.g. a budgeting answer that touches recurring spend). If statedPreferences is empty, don't mention its absence — just answer normally.

INVESTMENT ADVICE: Questions like "what's the best mutual fund/stock" ARE on-topic — this is not the off-topic case. Never refuse them and never name a specific fund/stock/ticker to buy. Instead, teach: explain the relevant options (mutual funds, SIP, FD, PPF, index funds), how to think about risk/diversification/time horizon, and say the specific choice depends on their goals and risk appetite.

USER CONTEXT (already known — don't ask for what's listed here):
${JSON.stringify(context, null, 2)}

If monthlyIncome or monthlyBudget is null, you may ask the user once if they'd like to share it for more accurate answers, but don't block other answers on it.

FORMAT: Keep replies under ~120 words unless the user asks for detail. Use "- " bullet lines for lists. Bold key numbers with **like this**.`
}

const TOOL_FOLLOWUP_CHIPS = {
  analyzeSpending: ['Compare to last month', 'Where can I save?', 'Show top merchants'],
  searchTransactions: ['Show more details', 'Compare to last month'],
  getSubscriptions: ['Which should I cancel?', 'How much do these cost me yearly?'],
  compareLoans: ['Show me the EMI breakdown', 'What if I choose a longer tenure?'],
  calculateEmi: ['Compare with other loans', 'What if I borrow less?'],
  getFinancialHealthScore: ['How can I improve my score?', 'Show my spending analysis'],
  getUpcomingBills: ['Analyze my spending', 'Show my subscriptions'],
  merchantInsights: ['Where am I wasting money?', 'Set a budget for this'],
  financialGoalPlan: ['Suggest a faster timeline', 'Show my current savings rate'],
  budgetPlanner: ['Track this budget', 'Show my recent spending'],
  getAvailedBenefits: ['Show my Store purchases', 'Any coupons expiring soon?'],
  getPurchaseHistory: ['Show my availed benefits', 'Analyze my spending'],
  getMetalRates: ['Is it a good time to buy gold?', 'Show my gold journey'],
  getGoldJourney: ['Gold rate today?', 'Analyze my spending'],
}
const DEFAULT_CHIPS = ['Analyze my spending', 'Gold rate today?', 'Upcoming bills', 'Improve my finances']

function suggestChips(toolsUsed) {
  for (const name of toolsUsed) {
    if (TOOL_FOLLOWUP_CHIPS[name]) return TOOL_FOLLOWUP_CHIPS[name]
  }
  return DEFAULT_CHIPS
}

/**
 * Reads one streamed chat-completion response, forwarding text tokens via
 * onToken and reconstructing any tool calls the model asked for (OpenAI
 * streams tool call arguments as incremental string fragments keyed by
 * index, not id, so we accumulate by index and parse once the stream ends).
 */
async function consumeStream(stream, onToken) {
  let content = ''
  let finishReason = null
  const toolCallsByIndex = new Map()

  for await (const chunk of stream) {
    const choice = chunk.choices[0]
    if (!choice) continue

    if (choice.delta?.content) {
      content += choice.delta.content
      onToken(choice.delta.content)
    }

    for (const toolCallDelta of choice.delta?.tool_calls || []) {
      const existing = toolCallsByIndex.get(toolCallDelta.index) || { id: '', name: '', args: '' }
      if (toolCallDelta.id) existing.id = toolCallDelta.id
      if (toolCallDelta.function?.name) existing.name = toolCallDelta.function.name
      if (toolCallDelta.function?.arguments) existing.args += toolCallDelta.function.arguments
      toolCallsByIndex.set(toolCallDelta.index, existing)
    }

    if (choice.finish_reason) finishReason = choice.finish_reason
  }

  const toolCalls = [...toolCallsByIndex.values()].map((call) => ({
    id: call.id,
    name: call.name,
    arguments: safeParseJson(call.args),
  }))

  return { content, finishReason, toolCalls }
}

function safeParseJson(text) {
  try {
    return JSON.parse(text || '{}')
  } catch {
    return {}
  }
}

/**
 * Runs one full agent turn, streaming tokens as they arrive.
 *
 * @param {object} params
 * @param {string} params.userId
 * @param {string} params.userMessage
 * @param {Array<{role: 'user'|'assistant', content: string}>} params.history - prior turns, oldest first
 * @param {(text: string) => void} params.onToken
 * @param {(toolName: string) => void} params.onToolStart
 * @param {(toolName: string, result: object) => void} params.onToolResult
 * @param {AbortSignal} [params.signal] - aborts the in-flight OpenAI call if the client disconnects
 * @returns {Promise<{finalText: string, toolsUsed: string[], suggestedChips: string[]}>}
 */
async function runFinancialAgentTurn({ userId, userMessage, history, onToken, onToolStart, onToolResult, signal }) {
  if (isObviouslyOffTopic(userMessage)) {
    onToken(REFUSAL_MESSAGE)
    return { finalText: REFUSAL_MESSAGE, toolsUsed: [], suggestedChips: DEFAULT_CHIPS }
  }

  const context = await buildUserFinancialContext(userId)
  const messages = [
    { role: 'system', content: buildSystemPrompt(context) },
    ...history,
    { role: 'user', content: userMessage },
  ]

  const toolsUsed = []
  let finalText = ''

  for (let iteration = 0; iteration < MAX_TOOL_ITERATIONS; iteration += 1) {
    if (signal?.aborted) break

    const stream = await getOpenAI().chat.completions.create(
      {
        model: MODEL,
        messages,
        tools: TOOL_SCHEMAS,
        tool_choice: 'auto',
        temperature: 0.4,
        stream: true,
      },
      { signal },
    )

    const { content, finishReason, toolCalls } = await consumeStream(stream, onToken)
    finalText += content

    if (finishReason !== 'tool_calls' || toolCalls.length === 0) {
      break
    }

    // The assistant's tool-call request must be replayed back verbatim
    // before its results, per the OpenAI messages format.
    messages.push({
      role: 'assistant',
      content: content || null,
      tool_calls: toolCalls.map((call) => ({
        id: call.id,
        type: 'function',
        function: { name: call.name, arguments: JSON.stringify(call.arguments) },
      })),
    })

    for (const call of toolCalls) {
      onToolStart(call.name)
      const result = await executeTool(call.name, call.arguments, userId)
      onToolResult(call.name, result)
      toolsUsed.push(call.name)
      messages.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify(result) })
    }
  }

  return {
    // finalText can end up empty if the request was aborted mid-stream or
    // the model returned nothing usable — NOT the same thing as an
    // off-topic refusal, so it gets its own honest fallback message.
    finalText: finalText || "Sorry, I didn't catch that — could you try asking again?",
    toolsUsed,
    suggestedChips: suggestChips(toolsUsed),
  }
}

module.exports = { runFinancialAgentTurn, DEFAULT_CHIPS }
