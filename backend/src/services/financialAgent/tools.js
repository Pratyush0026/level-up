/**
 * tools.js
 * Every capability the Financial Agent can invoke, as a plain async
 * function over real data — Transaction/Redemption/User documents and the
 * static loan catalog. Nothing here is generated or guessed: a tool either
 * returns real numbers from the database, or an `insufficientData` result
 * the agent is instructed to relay honestly (see orchestrator.js's system
 * prompt) instead of inventing an answer.
 *
 * Each export matches one OpenAI tool schema in orchestrator.js — the
 * schema's `name` must equal the export name here.
 */

const Transaction = require('../../models/Transaction.model')
const Redemption = require('../../models/Redemption.model')
const Purchase = require('../../models/Purchase.model')
const CouponCollection = require('../../models/CouponCollection.model')
const HealthBenefitRequest = require('../../models/HealthBenefitRequest.model')
const User = require('../../models/User.model')
const { LOAN_OFFERS } = require('../../controllers/wallet.controller')
const { getMetalRates: fetchLiveMetalRates } = require('../metalPrices')

const DAY_MS = 24 * 60 * 60 * 1000

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

function resolvePeriodRange(period) {
  const now = new Date()
  switch (period) {
    case 'last_30_days':
      return { start: new Date(now.getTime() - 30 * DAY_MS), end: now, label: 'the last 30 days' }
    case 'last_month': {
      const start = new Date(now.getFullYear(), now.getMonth() - 1, 1)
      const end = new Date(now.getFullYear(), now.getMonth(), 1)
      return { start, end, label: 'last month' }
    }
    case 'this_year':
      return { start: new Date(now.getFullYear(), 0, 1), end: now, label: 'this year' }
    case 'this_month':
    default:
      return { start: startOfMonth(now), end: now, label: 'this month' }
  }
}

// ─────────────────────────────────────────────
// searchTransactions
// ─────────────────────────────────────────────
async function searchTransactions(userId, args = {}) {
  const { keyword, category, type, minAmount, maxAmount, startDate, endDate, limit = 20 } = args

  const query = { user: userId, status: 'completed' }
  if (keyword) query.description = { $regex: escapeRegex(keyword), $options: 'i' }
  if (category) query.category = category
  if (type) query.type = type
  if (minAmount != null || maxAmount != null) {
    query.amount = {}
    if (minAmount != null) query.amount.$gte = minAmount
    if (maxAmount != null) query.amount.$lte = maxAmount
  }
  if (startDate || endDate) {
    query.createdAt = {}
    if (startDate) query.createdAt.$gte = new Date(startDate)
    if (endDate) query.createdAt.$lte = new Date(endDate)
  }

  const boundedLimit = Math.min(50, Math.max(1, limit))
  const transactions = await Transaction.find(query)
    .sort({ createdAt: -1 })
    .limit(boundedLimit)
    .select('type category amount currency description createdAt')
    .lean()

  if (transactions.length === 0) {
    return { insufficientData: true, message: 'No matching transactions found.' }
  }

  return {
    count: transactions.length,
    totalAmount: transactions.reduce((sum, t) => sum + t.amount, 0),
    transactions: transactions.map((t) => ({
      date: t.createdAt.toISOString().slice(0, 10),
      description: t.description,
      category: t.category,
      type: t.type,
      amount: t.amount,
      currency: t.currency,
    })),
  }
}

// ─────────────────────────────────────────────
// analyzeSpending
// ─────────────────────────────────────────────
async function analyzeSpending(userId, args = {}) {
  const { period = 'this_month' } = args
  const { start, end, label } = resolvePeriodRange(period)

  const transactions = await Transaction.find({
    user: userId,
    status: 'completed',
    createdAt: { $gte: start, $lte: end },
  })
    .select('type category amount createdAt')
    .lean()

  if (transactions.length === 0) {
    return { insufficientData: true, message: `No transactions recorded for ${label}.` }
  }

  const debits = transactions.filter((t) => t.type === 'debit')
  const credits = transactions.filter((t) => t.type === 'credit' || t.type === 'cashback')

  const byCategory = {}
  for (const t of debits) {
    byCategory[t.category] = (byCategory[t.category] || 0) + t.amount
  }
  const topCategories = Object.entries(byCategory)
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount)

  return {
    period: label,
    totalSpent: debits.reduce((sum, t) => sum + t.amount, 0),
    totalReceived: credits.reduce((sum, t) => sum + t.amount, 0),
    transactionCount: transactions.length,
    topCategories,
  }
}

// ─────────────────────────────────────────────
// getSubscriptions — from Rewards redemptions (the only subscription
// data this app actually tracks). No renewal/expiry date exists, so we
// don't claim to know which are "active" — only what's been redeemed.
// ─────────────────────────────────────────────
async function getSubscriptions(userId) {
  const redemptions = await Redemption.find({ user: userId })
    .sort({ createdAt: -1 })
    .select('subscriptionId subscriptionName pointsSpent createdAt')
    .lean()

  if (redemptions.length === 0) {
    return { insufficientData: true, message: 'No subscription redemptions found.' }
  }

  const bySubscription = {}
  for (const r of redemptions) {
    if (!bySubscription[r.subscriptionId]) {
      bySubscription[r.subscriptionId] = {
        subscriptionId: r.subscriptionId,
        name: r.subscriptionName,
        redemptionCount: 0,
        totalPointsSpent: 0,
        lastRedeemedOn: r.createdAt.toISOString().slice(0, 10),
      }
    }
    const entry = bySubscription[r.subscriptionId]
    entry.redemptionCount += 1
    entry.totalPointsSpent += r.pointsSpent
  }

  const subscriptions = Object.values(bySubscription).map((entry) => ({
    ...entry,
    isDuplicate: entry.redemptionCount > 1,
  }))

  return { count: subscriptions.length, subscriptions }
}

// ─────────────────────────────────────────────
// calculateEmi — standard reducing-balance EMI formula
// ─────────────────────────────────────────────
function calculateEmi(args = {}) {
  const { principal, annualRatePercent, tenureMonths } = args

  if (!(principal > 0) || !(tenureMonths > 0) || annualRatePercent == null || annualRatePercent < 0) {
    return { error: 'principal, annualRatePercent (>= 0), and tenureMonths (> 0) are required.' }
  }

  const monthlyRate = annualRatePercent / 12 / 100
  const emi = monthlyRate === 0
    ? principal / tenureMonths
    : (principal * monthlyRate * (1 + monthlyRate) ** tenureMonths) /
      ((1 + monthlyRate) ** tenureMonths - 1)

  const totalPayment = emi * tenureMonths
  const totalInterest = totalPayment - principal

  return {
    emi: Math.round(emi),
    totalPayment: Math.round(totalPayment),
    totalInterest: Math.round(totalInterest),
  }
}

// ─────────────────────────────────────────────
// compareLoans — ranks the real loan catalog for a requested amount/tenure
// ─────────────────────────────────────────────
function compareLoans(args = {}) {
  const { amount, tenureMonths } = args
  if (!(amount > 0) || !(tenureMonths > 0)) {
    return { error: 'amount and tenureMonths are required and must be positive.' }
  }

  const feasible = LOAN_OFFERS.filter(
    (offer) => offer.maxAmountValue >= amount && offer.maxTenureMonths >= tenureMonths,
  )

  if (feasible.length === 0) {
    return {
      insufficientData: true,
      message: `No loan product in the catalog covers ₹${amount.toLocaleString('en-IN')} over ${tenureMonths} months.`,
    }
  }

  const compared = feasible
    .map((offer) => ({
      id: offer.id,
      type: offer.type,
      interestRate: offer.interestRate,
      ...calculateEmi({ principal: amount, annualRatePercent: offer.interestRate, tenureMonths }),
    }))
    .sort((a, b) => a.totalInterest - b.totalInterest)

  return { count: compared.length, offers: compared }
}

// ─────────────────────────────────────────────
// getFinancialHealthScore — composite score from real signals only.
// Any component we can't honestly compute (this app tracks no investment
// portfolio or live loan balance) is returned as null rather than guessed.
// ─────────────────────────────────────────────
async function getFinancialHealthScore(userId) {
  const [user, recentTransactions] = await Promise.all([
    User.findById(userId).select('wallet monthlyIncome').lean(),
    Transaction.find({
      user: userId,
      status: 'completed',
      createdAt: { $gte: new Date(Date.now() - 90 * DAY_MS) },
    })
      .select('type category amount createdAt')
      .lean(),
  ])

  if (recentTransactions.length === 0 && !user.monthlyIncome) {
    return {
      insufficientData: true,
      message: 'Not enough transaction history yet to compute a financial health score.',
    }
  }

  const debitTotal = recentTransactions.filter((t) => t.type === 'debit').reduce((s, t) => s + t.amount, 0)
  const creditTotal = recentTransactions
    .filter((t) => t.type === 'credit' || t.type === 'cashback')
    .reduce((s, t) => s + t.amount, 0)
  const loanEventCount = recentTransactions.filter(
    (t) => t.category === 'loan_repayment' || t.category === 'salary_advance',
  ).length

  const scores = {}

  // Expense score: lower debit/credit ratio over the last 90 days is better.
  if (creditTotal > 0) {
    const ratio = debitTotal / creditTotal
    scores.expenseScore = Math.max(0, Math.min(100, Math.round(100 - ratio * 50)))
  } else {
    scores.expenseScore = null
  }

  // Savings score: total saved against 3x monthly income when we know it,
  // otherwise against 3x average monthly credits as a rough stand-in.
  const monthlyBaseline = user.monthlyIncome || (creditTotal > 0 ? creditTotal / 3 : null)
  scores.savingsScore = monthlyBaseline
    ? Math.max(0, Math.min(100, Math.round((user.wallet.totalSaved / (monthlyBaseline * 3)) * 100)))
    : null

  scores.emergencyFundScore = scores.savingsScore // same basis — 3 months of income/expenses saved

  // Debt score: approximate, based on frequency of loan-related transactions
  // in the last 90 days — this app doesn't track a live loan balance, so
  // this is a proxy, not a real debt-to-income ratio.
  scores.debtScore = Math.max(0, 100 - loanEventCount * 20)

  // Investment score: this app has no investment/portfolio data at all.
  scores.investmentScore = null

  const available = Object.values(scores).filter((v) => v != null)
  const overall = available.length
    ? Math.round(available.reduce((s, v) => s + v, 0) / available.length)
    : null

  return {
    overall,
    scores,
    notes: {
      debtScore: 'Approximate — based on recent loan/advance activity, not a live loan balance.',
      investmentScore: 'Not available — this app doesn\'t track investments yet.',
      savingsScore: user.monthlyIncome
        ? undefined
        : 'Estimated from recent wallet credits — add your monthly income for a more accurate score.',
    },
  }
}

// ─────────────────────────────────────────────
// getUpcomingBills — detects likely-recurring debits from real history.
// Never invents a bill: needs at least two similar, monthly-spaced charges.
// ─────────────────────────────────────────────
async function getUpcomingBills(userId) {
  const transactions = await Transaction.find({
    user: userId,
    type: 'debit',
    status: 'completed',
    createdAt: { $gte: new Date(Date.now() - 120 * DAY_MS) },
  })
    .select('description amount createdAt')
    .sort({ createdAt: 1 })
    .lean()

  if (transactions.length < 2) {
    return { insufficientData: true, message: 'Not enough transaction history yet to detect recurring bills.' }
  }

  const groups = {}
  for (const t of transactions) {
    const key = t.description.trim().toLowerCase()
    if (!groups[key]) groups[key] = []
    groups[key].push(t)
  }

  const upcoming = []
  for (const entries of Object.values(groups)) {
    if (entries.length < 2) continue
    const last = entries[entries.length - 1]
    const prev = entries[entries.length - 2]
    const daysApart = (last.createdAt - prev.createdAt) / DAY_MS
    const amountDrift = Math.abs(last.amount - prev.amount) / prev.amount

    if (daysApart >= 25 && daysApart <= 35 && amountDrift <= 0.1) {
      upcoming.push({
        description: last.description,
        expectedAmount: last.amount,
        expectedDate: new Date(last.createdAt.getTime() + 30 * DAY_MS).toISOString().slice(0, 10),
        basedOnOccurrences: entries.length,
      })
    }
  }

  if (upcoming.length === 0) {
    return { insufficientData: true, message: 'No recurring monthly charges detected in your recent history.' }
  }

  return { count: upcoming.length, upcomingBills: upcoming }
}

// ─────────────────────────────────────────────
// merchantInsights — real substring matching against transaction text,
// never a fabricated merchant.
// ─────────────────────────────────────────────
const MERCHANT_KEYWORDS = [
  'swiggy', 'zomato', 'amazon', 'blinkit', 'flipkart', 'uber', 'ola',
  'bigbasket', 'myntra', 'ircemc', 'irctc', 'netflix', 'spotify', 'zee5', 'youtube',
  // In-app Store brands (store.controller.js) — purchase descriptions read
  // "<Brand> <Product> — Store purchase", so the brand name is always present.
  'apple', 'samsung', 'google', 'vivo',
]

async function merchantInsights(userId) {
  const transactions = await Transaction.find({ user: userId, type: 'debit', status: 'completed' })
    .select('description amount createdAt')
    .lean()

  if (transactions.length === 0) {
    return { insufficientData: true, message: 'No spend transactions found to analyze merchants.' }
  }

  const byMerchant = {}
  for (const t of transactions) {
    const text = t.description.toLowerCase()
    const merchant = MERCHANT_KEYWORDS.find((name) => text.includes(name))
    if (!merchant) continue
    if (!byMerchant[merchant]) byMerchant[merchant] = { merchant, totalSpent: 0, transactionCount: 0 }
    byMerchant[merchant].totalSpent += t.amount
    byMerchant[merchant].transactionCount += 1
  }

  const merchants = Object.values(byMerchant).sort((a, b) => b.totalSpent - a.totalSpent)

  if (merchants.length === 0) {
    return { insufficientData: true, message: 'None of your transaction descriptions matched a known merchant.' }
  }

  return { count: merchants.length, merchants }
}

// ─────────────────────────────────────────────
// financialGoalPlan — required saving rate vs the user's real recent
// average, so the plan is grounded rather than a generic formula.
// ─────────────────────────────────────────────
async function financialGoalPlan(userId, args = {}) {
  const { targetAmount, targetLabel = 'your goal', targetMonths } = args
  if (!(targetAmount > 0) || !(targetMonths > 0)) {
    return { error: 'targetAmount and targetMonths are required and must be positive.' }
  }

  const since = new Date(Date.now() - 90 * DAY_MS)
  const transactions = await Transaction.find({
    user: userId,
    status: 'completed',
    createdAt: { $gte: since },
  })
    .select('type amount createdAt')
    .lean()

  const requiredMonthlySaving = Math.round(targetAmount / targetMonths)
  const monthsOfData = Math.max(1, Math.round((Date.now() - since.getTime()) / (30 * DAY_MS)))

  if (transactions.length === 0) {
    return {
      targetLabel,
      targetAmount,
      targetMonths,
      requiredMonthlySaving,
      feasibilityNote: 'Not enough transaction history to judge feasibility against your real spending yet.',
    }
  }

  const net = transactions.reduce((sum, t) => {
    if (t.type === 'debit' || t.type === 'withdrawal') return sum - t.amount
    return sum + t.amount
  }, 0)
  const avgMonthlyNet = Math.round(net / monthsOfData)

  const feasible = avgMonthlyNet >= requiredMonthlySaving
  const revisedMonths = avgMonthlyNet > 0 ? Math.ceil(targetAmount / avgMonthlyNet) : null

  return {
    targetLabel,
    targetAmount,
    targetMonths,
    requiredMonthlySaving,
    avgMonthlyNetSavings: avgMonthlyNet,
    feasible,
    revisedTimelineMonths: feasible ? null : revisedMonths,
  }
}

// ─────────────────────────────────────────────
// budgetPlanner — suggested caps based on the user's real spending over a
// rolling last-30-days window. Deliberately NOT the strict previous
// calendar month: a newer or less-frequent user's activity often sits
// entirely in the current calendar month, which made the old
// "last calendar month" window a dead end (insufficientData) despite real,
// recent spending existing just outside that arbitrary boundary.
// ─────────────────────────────────────────────
async function budgetPlanner(userId) {
  const { start, end, label } = resolvePeriodRange('last_30_days')
  const transactions = await Transaction.find({
    user: userId,
    type: 'debit',
    status: 'completed',
    createdAt: { $gte: start, $lte: end },
  })
    .select('category amount')
    .lean()

  if (transactions.length === 0) {
    return { insufficientData: true, message: 'No spending recorded in the last 30 days to base a budget on.' }
  }

  const byCategory = {}
  for (const t of transactions) {
    byCategory[t.category] = (byCategory[t.category] || 0) + t.amount
  }

  const budget = Object.entries(byCategory).map(([category, recentSpend]) => ({
    category,
    recentSpend,
    suggestedCap: Math.round(recentSpend * 0.9), // nudge: 10% below recent spend
  }))

  return { basis: label, budget }
}

// ─────────────────────────────────────────────
// getAvailedBenefits — coupons collected + health-benefit requests
// submitted. Same two sources that power Profile > Availed benefits (see
// benefits.controller.js's getAvailedBenefits), so the agent's answer can
// never disagree with what the user sees on that screen.
// ─────────────────────────────────────────────
async function getAvailedBenefits(userId) {
  const [coupons, healthRequests] = await Promise.all([
    CouponCollection.find({ user: userId })
      .sort({ createdAt: -1 })
      .select('brand code description category createdAt')
      .lean(),
    HealthBenefitRequest.find({ user: userId })
      .sort({ createdAt: -1 })
      .select('benefitTitle category createdAt')
      .lean(),
  ])

  if (coupons.length === 0 && healthRequests.length === 0) {
    return { insufficientData: true, message: 'No coupons collected or health benefits requested yet.' }
  }

  return {
    totalCouponsCollected: coupons.length,
    totalHealthBenefitsRequested: healthRequests.length,
    collectedCoupons: coupons.map((c) => ({
      date: c.createdAt.toISOString().slice(0, 10),
      brand: c.brand,
      code: c.code,
      description: c.description,
      category: c.category,
    })),
    healthBenefitRequests: healthRequests.map((h) => ({
      date: h.createdAt.toISOString().slice(0, 10),
      benefit: h.benefitTitle,
      category: h.category,
    })),
  }
}

// ─────────────────────────────────────────────
// getPurchaseHistory — Store purchases (phones etc.) paid from the wallet.
// Same records shown on Profile > My purchases (see store.controller.js's
// getPurchases) — kept in sync rather than re-derived from Transaction text.
// ─────────────────────────────────────────────
async function getPurchaseHistory(userId, args = {}) {
  const { limit = 20 } = args
  const boundedLimit = Math.min(50, Math.max(1, limit))

  const purchases = await Purchase.find({ user: userId })
    .sort({ createdAt: -1 })
    .limit(boundedLimit)
    .select('product amount createdAt')
    .lean()

  if (purchases.length === 0) {
    return { insufficientData: true, message: 'No Store purchases found.' }
  }

  return {
    count: purchases.length,
    totalSpent: purchases.reduce((sum, p) => sum + p.amount, 0),
    purchases: purchases.map((p) => ({
      date: p.createdAt.toISOString().slice(0, 10),
      brand: p.product.brand,
      name: p.product.name,
      variant: p.product.variant || null,
      amount: p.amount,
    })),
  }
}

// ─────────────────────────────────────────────
// getMetalRates — today's real gold/silver rates in India (₹/gram), reusing
// the exact same live-fetched-and-cached data as the Gold/Silver tracking
// screen (metalPrices.js) so the agent's answer always matches what the
// user sees there, including the same "isStale" honesty if the upstream
// feeds are briefly down.
// ─────────────────────────────────────────────
async function getMetalRates() {
  const rates = await fetchLiveMetalRates()

  return {
    asOf: rates.asOf,
    gold: {
      pricePerGram: rates.gold.pricePerGram,
      changePercent: rates.gold.changePercent,
      outlook: rates.gold.label,
    },
    silver: {
      pricePerGram: rates.silver.pricePerGram,
      changePercent: rates.silver.changePercent,
      outlook: rates.silver.label,
    },
    disclaimer: rates.disclaimer,
    ...(rates.isStale
      ? { isStale: true, staleNote: 'Live rate fetch failed — this is the last successfully fetched rate, not a live-right-now price.' }
      : {}),
  }
}

// ─────────────────────────────────────────────
// getGoldJourney — the user's OWN gold holdings and live gain/loss. Not to
// be confused with getMetalRates (the general market rate) — mirrors
// metalPrices.controller.js's getGoldJourney exactly so the agent's answer
// matches the Gold/Silver tracking screen. Most users hold 0g (this app has
// no buy-gold flow yet), which is a real, honest answer — not treated as a
// tool failure.
// ─────────────────────────────────────────────
async function getGoldJourney(userId) {
  const user = await User.findById(userId).select('goldHoldingsGrams goldInvestedAmount').lean()
  const holdingsGrams = user.goldHoldingsGrams || 0
  const investedAmount = user.goldInvestedAmount || 0

  if (holdingsGrams === 0) {
    return { insufficientData: true, message: "The user hasn't started a gold investment journey in the app yet (0g held)." }
  }

  const rates = await fetchLiveMetalRates().catch(() => null)
  const currentValue = rates ? Math.round(holdingsGrams * rates.gold.pricePerGram) : null
  const gainAmount = currentValue != null ? currentValue - investedAmount : null
  const gainPercent = currentValue != null && investedAmount > 0
    ? Math.round(((currentValue - investedAmount) / investedAmount) * 10000) / 100
    : null

  return { holdingsGrams, investedAmount, currentValue, gainAmount, gainPercent, ratesAvailable: !!rates }
}

module.exports = {
  searchTransactions,
  analyzeSpending,
  getSubscriptions,
  calculateEmi,
  compareLoans,
  getFinancialHealthScore,
  getUpcomingBills,
  merchantInsights,
  financialGoalPlan,
  budgetPlanner,
  getAvailedBenefits,
  getPurchaseHistory,
  getMetalRates,
  getGoldJourney,
}
