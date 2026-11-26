import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { clearConversationHistory, fetchConversationHistory, streamChat } from '../services/financialAgentApi'
import type { ChatMessage, FinancialAgentState, ToolName } from '../types/financialAgent'

const DEFAULT_CHIPS = ['Need ₹50k urgently', 'Best loan', 'Where should I invest?']

function makeId(): string {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

const initialState: FinancialAgentState = {
  isOpen: false,
  messages: [],
  isStreaming: false,
  activeTool: null,
  suggestedChips: DEFAULT_CHIPS,
  historyLoaded: false,
  error: null,
}

/** Returns the currently-streaming assistant message, if there is one. */
function currentAssistantMessage(state: FinancialAgentState): ChatMessage | undefined {
  const last = state.messages[state.messages.length - 1]
  return last?.role === 'assistant' && last.isStreaming ? last : undefined
}

const financialAgentSlice = createSlice({
  name: 'financialAgent',
  initialState,
  reducers: {
    sheetOpened(state) {
      state.isOpen = true
    },
    sheetClosed(state) {
      state.isOpen = false
    },
    userMessageAdded(state, action: PayloadAction<string>) {
      state.messages.push({
        id: makeId(),
        role: 'user',
        content: action.payload,
        createdAt: new Date().toISOString(),
      })
      state.error = null
    },
    assistantMessageStarted(state) {
      state.isStreaming = true
      state.activeTool = null
      state.messages.push({
        id: makeId(),
        role: 'assistant',
        content: '',
        createdAt: new Date().toISOString(),
        isStreaming: true,
      })
    },
    tokenAppended(state, action: PayloadAction<string>) {
      const message = currentAssistantMessage(state)
      if (message) message.content += action.payload
    },
    toolStarted(state, action: PayloadAction<ToolName>) {
      state.activeTool = action.payload
    },
    toolResultReceived(state, action: PayloadAction<{ tool: ToolName; data: unknown }>) {
      const message = currentAssistantMessage(state)
      if (!message) return
      message.toolResults = [...(message.toolResults ?? []), action.payload]
    },
    streamCompleted(state, action: PayloadAction<string[]>) {
      const message = currentAssistantMessage(state)
      if (message) message.isStreaming = false
      state.isStreaming = false
      state.activeTool = null
      state.suggestedChips = action.payload.length ? action.payload : DEFAULT_CHIPS
    },
    streamErrored(state, action: PayloadAction<string>) {
      const message = currentAssistantMessage(state)
      if (message) {
        message.isStreaming = false
        if (!message.content) message.content = action.payload
      }
      state.isStreaming = false
      state.activeTool = null
      state.error = action.payload
    },
    historyLoaded(
      state,
      action: PayloadAction<{
        messages: Pick<ChatMessage, 'role' | 'content' | 'createdAt'>[]
        suggestedChips: string[]
      }>,
    ) {
      state.messages = action.payload.messages.map((message) => ({ ...message, id: makeId() }))
      state.suggestedChips = action.payload.suggestedChips.length
        ? action.payload.suggestedChips
        : DEFAULT_CHIPS
      state.historyLoaded = true
    },
    historyCleared(state) {
      state.messages = []
      state.suggestedChips = DEFAULT_CHIPS
      // Also drop the "already loaded" flag — otherwise the next
      // loadFinancialAgentHistory() call (e.g. after a different user logs
      // in) short-circuits on historyLoaded and never re-fetches, per
      // loadFinancialAgentHistory's early-return below.
      state.historyLoaded = false
    },
  },
})

export const {
  sheetOpened,
  sheetClosed,
  userMessageAdded,
  assistantMessageStarted,
  tokenAppended,
  toolStarted,
  toolResultReceived,
  streamCompleted,
  streamErrored,
  historyLoaded,
  historyCleared,
} = financialAgentSlice.actions

export const loadFinancialAgentHistory = createAsyncThunk(
  'financialAgent/loadHistory',
  async (_: void, { dispatch, getState }) => {
    const state = (getState() as { financialAgent: FinancialAgentState }).financialAgent
    if (state.historyLoaded) return
    const { messages, suggestedChips } = await fetchConversationHistory()
    dispatch(historyLoaded({ messages, suggestedChips }))
  },
)

export const clearFinancialAgentHistory = createAsyncThunk(
  'financialAgent/clearHistory',
  async (_: void, { dispatch }) => {
    await clearConversationHistory()
    dispatch(historyCleared())
  },
)

export const sendFinancialAgentMessage = createAsyncThunk(
  'financialAgent/sendMessage',
  async (message: string, { dispatch }) => {
    dispatch(userMessageAdded(message))
    dispatch(assistantMessageStarted())

    try {
      await streamChat(message, (chunk) => {
        switch (chunk.type) {
          case 'token':
            dispatch(tokenAppended(chunk.text))
            break
          case 'tool_start':
            dispatch(toolStarted(chunk.tool))
            break
          case 'tool_result':
            dispatch(toolResultReceived({ tool: chunk.tool, data: chunk.data }))
            break
          case 'done':
            dispatch(streamCompleted(chunk.chips))
            break
          case 'error':
            dispatch(streamErrored(chunk.message))
            break
        }
      })
    } catch (err) {
      dispatch(streamErrored(err instanceof Error ? err.message : 'Something went wrong. Please try again.'))
    }
  },
)

export default financialAgentSlice.reducer
