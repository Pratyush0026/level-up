import type {
  AnalyzeSpendingResult,
  BudgetPlannerResult,
  CompareLoansResult,
  EmiResult,
  FinancialGoalPlanResult,
  FinancialHealthScoreResult,
  GetSubscriptionsResult,
  GetUpcomingBillsResult,
  MerchantInsightsResult,
  SearchTransactionsResult,
  ToolName,
} from '../../types/financialAgent'

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`
}

function isInsufficient(data: unknown): data is { insufficientData: true; message: string } {
  return typeof data === 'object' && data !== null && 'insufficientData' in data
}

function isToolError(data: unknown): data is { error: string } {
  return typeof data === 'object' && data !== null && 'error' in data
}

function ScoreRow({ label, value }: { label: string; value: number | null }) {
  return (
    <div className="tool-card__score-row">
      <span className="tool-card__score-label">{label}</span>
      {value == null ? (
        <span className="tool-card__score-unavailable">n/a</span>
      ) : (
        <span className="tool-card__score-value">{value}</span>
      )}
    </div>
  )
}

/** Renders the compact data card that follows an assistant message when a tool ran. */
export default function ToolResultCard({ tool, data }: { tool: ToolName; data: unknown }) {
  if (isInsufficient(data)) {
    return <div className="tool-card tool-card--muted">{data.message}</div>
  }
  if (isToolError(data)) {
    return <div className="tool-card tool-card--muted">{data.error}</div>
  }

  switch (tool) {
    case 'searchTransactions': {
      const result = data as SearchTransactionsResult
      return (
        <div className="tool-card">
          <p className="tool-card__title">{result.count} transactions · {formatInr(result.totalAmount)}</p>
          <ul className="tool-card__list">
            {result.transactions.slice(0, 5).map((t, i) => (
              <li key={i} className="tool-card__row">
                <span className="tool-card__row-label">{t.description}</span>
                <span className={`tool-card__row-amount ${t.type === 'debit' ? 'is-debit' : 'is-credit'}`}>
                  {t.type === 'debit' ? '-' : '+'}{formatInr(t.amount)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )
    }

    case 'analyzeSpending': {
      const result = data as AnalyzeSpendingResult
      return (
        <div className="tool-card">
          <p className="tool-card__title">Spend {result.period}: {formatInr(result.totalSpent)}</p>
          <ul className="tool-card__list">
            {result.topCategories.slice(0, 4).map((c) => (
              <li key={c.category} className="tool-card__row">
                <span className="tool-card__row-label">{c.category.replace(/_/g, ' ')}</span>
                <span className="tool-card__row-amount is-debit">{formatInr(c.amount)}</span>
              </li>
            ))}
          </ul>
        </div>
      )
    }

    case 'getSubscriptions': {
      const result = data as GetSubscriptionsResult
      return (
        <div className="tool-card">
          <p className="tool-card__title">{result.count} redeemed subscriptions</p>
          <ul className="tool-card__list">
            {result.subscriptions.map((s) => (
              <li key={s.subscriptionId} className="tool-card__row">
                <span className="tool-card__row-label">
                  {s.name} {s.isDuplicate && <span className="tool-card__badge">duplicate</span>}
                </span>
                <span className="tool-card__row-amount">{s.totalPointsSpent} pts</span>
              </li>
            ))}
          </ul>
        </div>
      )
    }

    case 'calculateEmi': {
      const result = data as EmiResult
      return (
        <div className="tool-card">
          <p className="tool-card__title">EMI: {formatInr(result.emi)}/mo</p>
          <div className="tool-card__row">
            <span className="tool-card__row-label">Total interest</span>
            <span className="tool-card__row-amount is-debit">{formatInr(result.totalInterest)}</span>
          </div>
          <div className="tool-card__row">
            <span className="tool-card__row-label">Total payment</span>
            <span className="tool-card__row-amount">{formatInr(result.totalPayment)}</span>
          </div>
        </div>
      )
    }

    case 'compareLoans': {
      const result = data as CompareLoansResult
      return (
        <div className="tool-card">
          <p className="tool-card__title">{result.count} loan options compared</p>
          <ul className="tool-card__list">
            {result.offers.map((offer) => (
              <li key={offer.id} className="tool-card__row">
                <span className="tool-card__row-label">{offer.type} · {offer.interestRate}%</span>
                <span className="tool-card__row-amount">{formatInr(offer.emi)}/mo</span>
              </li>
            ))}
          </ul>
        </div>
      )
    }

    case 'getFinancialHealthScore': {
      const result = data as FinancialHealthScoreResult
      return (
        <div className="tool-card">
          <p className="tool-card__title">
            Financial health: {result.overall != null ? `${result.overall}/100` : 'n/a'}
          </p>
          <ScoreRow label="Savings" value={result.scores.savingsScore} />
          <ScoreRow label="Expenses" value={result.scores.expenseScore} />
          <ScoreRow label="Debt" value={result.scores.debtScore} />
          <ScoreRow label="Emergency fund" value={result.scores.emergencyFundScore} />
          <ScoreRow label="Investments" value={result.scores.investmentScore} />
        </div>
      )
    }

    case 'getUpcomingBills': {
      const result = data as GetUpcomingBillsResult
      return (
        <div className="tool-card">
          <p className="tool-card__title">{result.count} likely upcoming bills</p>
          <ul className="tool-card__list">
            {result.upcomingBills.map((bill, i) => (
              <li key={i} className="tool-card__row">
                <span className="tool-card__row-label">{bill.description} · {bill.expectedDate}</span>
                <span className="tool-card__row-amount is-debit">{formatInr(bill.expectedAmount)}</span>
              </li>
            ))}
          </ul>
        </div>
      )
    }

    case 'merchantInsights': {
      const result = data as MerchantInsightsResult
      return (
        <div className="tool-card">
          <p className="tool-card__title">Top merchants</p>
          <ul className="tool-card__list">
            {result.merchants.slice(0, 5).map((m) => (
              <li key={m.merchant} className="tool-card__row">
                <span className="tool-card__row-label">{m.merchant} · {m.transactionCount}x</span>
                <span className="tool-card__row-amount is-debit">{formatInr(m.totalSpent)}</span>
              </li>
            ))}
          </ul>
        </div>
      )
    }

    case 'financialGoalPlan': {
      const result = data as FinancialGoalPlanResult
      return (
        <div className="tool-card">
          <p className="tool-card__title">
            {formatInr(result.targetAmount)} for {result.targetLabel} in {result.targetMonths} mo
          </p>
          <div className="tool-card__row">
            <span className="tool-card__row-label">Needed per month</span>
            <span className="tool-card__row-amount">{formatInr(result.requiredMonthlySaving)}</span>
          </div>
          {result.feasible === false && result.revisedTimelineMonths != null && (
            <p className="tool-card__note">
              At your current savings rate, ~{result.revisedTimelineMonths} months is more realistic.
            </p>
          )}
        </div>
      )
    }

    case 'budgetPlanner': {
      const result = data as BudgetPlannerResult
      return (
        <div className="tool-card">
          <p className="tool-card__title">Suggested budget ({result.basis})</p>
          <ul className="tool-card__list">
            {result.budget.map((b) => (
              <li key={b.category} className="tool-card__row">
                <span className="tool-card__row-label">{b.category.replace(/_/g, ' ')}</span>
                <span className="tool-card__row-amount">{formatInr(b.suggestedCap)}</span>
              </li>
            ))}
          </ul>
        </div>
      )
    }

    default:
      return null
  }
}
