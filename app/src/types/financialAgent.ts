// Shared types for the Financial Agent feature — chat state, streaming
// protocol, and the shape of tool results the UI knows how to render.

export type ChatRole = 'user' | 'assistant'

export interface ChatMessage {
  id: string
  role: ChatRole
  content: string
  createdAt: string
  /** Present on assistant messages that ran tools, so the UI can show which cards to render. */
  toolResults?: ToolResultEntry[]
  /** True while an assistant message is still streaming in. */
  isStreaming?: boolean
}

export interface ToolResultEntry {
  tool: ToolName
  data: unknown
}

export type ToolName =
  | 'searchTransactions'
  | 'analyzeSpending'
  | 'getSubscriptions'
  | 'calculateEmi'
  | 'compareLoans'
  | 'getFinancialHealthScore'
  | 'getUpcomingBills'
  | 'merchantInsights'
  | 'financialGoalPlan'
  | 'budgetPlanner'

export interface SuggestedChip {
  label: string
}

// ── Streaming protocol — one JSON object per SSE `data:` frame ──
export type StreamChunk =
  | { type: 'token'; text: string }
  | { type: 'tool_start'; tool: ToolName }
  | { type: 'tool_result'; tool: ToolName; data: unknown }
  | { type: 'done'; chips: string[] }
  | { type: 'error'; message: string }

// ── Tool result payload shapes — mirror backend/src/services/financialAgent/tools.js ──

export interface InsufficientData {
  insufficientData: true
  message: string
}

export interface ToolError {
  error: string
}

export interface TransactionRow {
  date: string
  description: string
  category: string
  type: string
  amount: number
  currency: string
}

export interface SearchTransactionsResult {
  count: number
  totalAmount: number
  transactions: TransactionRow[]
}

export interface AnalyzeSpendingResult {
  period: string
  totalSpent: number
  totalReceived: number
  transactionCount: number
  topCategories: { category: string; amount: number }[]
}

export interface SubscriptionEntry {
  subscriptionId: string
  name: string
  redemptionCount: number
  totalPointsSpent: number
  lastRedeemedOn: string
  isDuplicate: boolean
}

export interface GetSubscriptionsResult {
  count: number
  subscriptions: SubscriptionEntry[]
}

export interface EmiResult {
  emi: number
  totalPayment: number
  totalInterest: number
}

export interface LoanComparisonEntry extends EmiResult {
  id: string
  type: string
  interestRate: number
}

export interface CompareLoansResult {
  count: number
  offers: LoanComparisonEntry[]
}

export interface FinancialHealthScoreResult {
  overall: number | null
  scores: {
    expenseScore: number | null
    savingsScore: number | null
    emergencyFundScore: number | null
    debtScore: number | null
    investmentScore: number | null
  }
  notes: Record<string, string | undefined>
}

export interface UpcomingBillEntry {
  description: string
  expectedAmount: number
  expectedDate: string
  basedOnOccurrences: number
}

export interface GetUpcomingBillsResult {
  count: number
  upcomingBills: UpcomingBillEntry[]
}

export interface MerchantEntry {
  merchant: string
  totalSpent: number
  transactionCount: number
}

export interface MerchantInsightsResult {
  count: number
  merchants: MerchantEntry[]
}

export interface FinancialGoalPlanResult {
  targetLabel: string
  targetAmount: number
  targetMonths: number
  requiredMonthlySaving: number
  avgMonthlyNetSavings?: number
  feasible?: boolean
  revisedTimelineMonths?: number | null
  feasibilityNote?: string
}

export interface BudgetPlannerResult {
  basis: string
  budget: { category: string; lastMonthSpend: number; suggestedCap: number }[]
}

export interface FinancialAgentState {
  isOpen: boolean
  messages: ChatMessage[]
  isStreaming: boolean
  activeTool: ToolName | null
  suggestedChips: string[]
  historyLoaded: boolean
  error: string | null
}
