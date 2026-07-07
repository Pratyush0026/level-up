/**
 * contextBuilder.js
 * Builds the profile snapshot that goes into the system prompt on every
 * turn. Two halves:
 *
 *   1. Profile facts (name, wallet, life score, ...) — small and static
 *      within a turn.
 *   2. `recentActivity` — a short, real, always-fresh feed of what the user
 *      has actually done (transactions, Store purchases, collected
 *      coupons), plus today's date. This exists so simple "what did I just
 *      do" questions are answered correctly even if the model never calls
 *      a tool, and so the model has a real anchor for "today"/"this month"
 *      instead of guessing — the bug that caused "Analyze my spending" to
 *      report a stale ₹100 from a month-old transaction while ignoring a
 *      same-day ₹64,999 Store purchase was exactly this: no date grounding
 *      and no baseline activity, so the model picked an arbitrary period.
 *
 * Kept deliberately compact (top few of each, not full history) — privacy
 * (minimize what's sent to the LLM) and token budget both favor a short
 * feed here, with the full data still reachable via searchTransactions /
 * getPurchaseHistory / getAvailedBenefits for anything deeper.
 */

const User = require('../../models/User.model')
const Transaction = require('../../models/Transaction.model')
const Purchase = require('../../models/Purchase.model')
const CouponCollection = require('../../models/CouponCollection.model')
const Redemption = require('../../models/Redemption.model')
const { maskSensitive } = require('./guardrails')
const { CATEGORY_OPTIONS, FINANCIAL_GOAL_OPTIONS } = require('../../controllers/benefits.controller')

const CATEGORY_LABEL = Object.fromEntries(CATEGORY_OPTIONS.map((c) => [c.id, c.label]))
const FINANCIAL_GOAL_LABEL = Object.fromEntries(FINANCIAL_GOAL_OPTIONS.map((g) => [g.id, g.label]))

const RECENT_TRANSACTION_LIMIT = 5
const RECENT_PURCHASE_LIMIT = 3
const RECENT_COUPON_LIMIT = 3

async function buildUserFinancialContext(userId) {
  const now = new Date()

  const [user, recentTransactions, recentPurchases, recentCoupons, subscriptionCount] = await Promise.all([
    User.findById(userId)
      .select('name age department wallet monthlyIncome monthlyBudget lifeScore totalPoints preferences')
      .lean(),
    Transaction.find({ user: userId, status: 'completed' })
      .sort({ createdAt: -1 })
      .limit(RECENT_TRANSACTION_LIMIT)
      .select('type category amount description createdAt')
      .lean(),
    Purchase.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(RECENT_PURCHASE_LIMIT)
      .select('product amount createdAt')
      .lean(),
    CouponCollection.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(RECENT_COUPON_LIMIT)
      .select('brand code description createdAt')
      .lean(),
    Redemption.countDocuments({ user: userId }),
  ])

  return {
    today: now.toISOString().slice(0, 10),
    currentMonthLabel: now.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }),

    firstName: maskSensitive(user.name.split(' ')[0]),
    age: user.age,
    department: user.department || null,
    monthlyIncome: user.monthlyIncome, // null if the user hasn't shared it
    monthlyBudget: user.monthlyBudget,
    wallet: {
      balance: user.wallet.balance,
      totalSaved: user.wallet.totalSaved,
      cashbackEarned: user.wallet.cashbackEarned,
      autoDepositEnabled: user.wallet.autoDeposit?.enabled ?? false,
    },
    lifeScore: user.lifeScore,
    totalPoints: user.totalPoints,

    // What the user told us directly on the personalization onboarding
    // screen — use this to tailor tone and which benefits you point them
    // toward, per PERSONALIZATION in the system prompt below.
    statedPreferences: {
      interestedIn: (user.preferences?.categories || []).map((id) => CATEGORY_LABEL[id] || id),
      financialGoal: user.preferences?.financialGoal
        ? FINANCIAL_GOAL_LABEL[user.preferences.financialGoal] || user.preferences.financialGoal
        : null,
    },

    recentActivity: {
      transactions: recentTransactions.map((t) => ({
        date: t.createdAt.toISOString().slice(0, 10),
        type: t.type,
        category: t.category,
        amount: t.amount,
        description: t.description,
      })),
      storePurchases: recentPurchases.map((p) => ({
        date: p.createdAt.toISOString().slice(0, 10),
        product: `${p.product.brand} ${p.product.name}${p.product.variant ? ` (${p.product.variant})` : ''}`,
        amount: p.amount,
      })),
      collectedCoupons: recentCoupons.map((c) => ({
        date: c.createdAt.toISOString().slice(0, 10),
        brand: c.brand,
        code: c.code,
        description: c.description,
      })),
      redeemedSubscriptionCount: subscriptionCount,
    },
  }
}

module.exports = { buildUserFinancialContext }
