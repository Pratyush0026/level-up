const OpenAI = require('openai')
const User = require('../models/User.model')
const Task = require('../models/Task.model')
const Transaction = require('../models/Transaction.model')
const LifeScoreHistory = require('../models/LifeScoreHistory.model')
const logger = require('../config/logger')
const { getUpcomingBills, getSubscriptions } = require('../services/financialAgent/tools')
const { COUPON_CATALOG, EXPIRING_WITHIN_DAYS } = require('./benefits.controller')
const { LOAN_OFFERS } = require('./wallet.controller')

// Lazy-initialize OpenAI so it only loads after dotenv is ready
let _openai = null
function getOpenAI() {
  if (!_openai) _openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  return _openai
}

// ─────────────────────────────────────────────
// Build structured context about the user
// (sent to OpenAI as system context)
// ─────────────────────────────────────────────
async function buildUserContext(userId) {
  const [user, completedTasks, transactions, scoreHistory] = await Promise.all([
    User.findById(userId).lean(),
    Task.find({ assignedTo: userId, status: 'completed' })
      .sort({ createdAt: -1 }).limit(10).lean(),
    Transaction.find({ user: userId, status: 'completed' })
      .sort({ createdAt: -1 }).limit(20).lean(),
    LifeScoreHistory.find({ user: userId })
      .sort({ date: -1 }).limit(30).lean(),
  ])

  const startScore = scoreHistory.length ? scoreHistory[scoreHistory.length - 1].score : user.lifeScore
  const endScore = scoreHistory.length ? scoreHistory[0].score : user.lifeScore

  return {
    name: user.name.split(' ')[0],
    empId: user.empId,
    department: user.department,
    lifeScore: { current: user.lifeScore, start: startScore, change: endScore - startScore },
    breakdown: user.lifeScoreBreakdown,
    streak: { current: user.currentStreak, longest: user.longestStreak },
    level: { level: user.level, title: user.levelTitle, points: user.totalPoints },
    wallet: {
      balance: user.wallet.balance,
      totalSaved: user.wallet.totalSaved,
      cashbackEarned: user.wallet.cashbackEarned,
      transactionCount: transactions.length,
    },
    tasks: {
      completed: completedTasks.length,
      highImpact: completedTasks.filter(t => ['high', 'very_high'].includes(t.completion?.impact)).length,
      recentTitles: completedTasks.slice(0, 3).map(t => t.title),
    },
  }
}

// ─────────────────────────────────────────────
// GET /api/insights/monthly
// LLM-powered monthly behavioral report
// ─────────────────────────────────────────────
exports.getMonthlyInsight = async (req, res, next) => {
  try {
    const context = await buildUserContext(req.user._id)

    const prompt = `You are the LevelUp AI — a friendly, motivating coach for employees.
    
Based on this employee's data for the past month, write a concise, personalized monthly insight report.
Format: JSON with these exact keys: summary, highlights (array of 3 strings), improvements (array of 2 strings), workStyle (2 words e.g. "Momentum Machine"), energyScore, prediction.

Employee data:
${JSON.stringify(context, null, 2)}

Rules:
- Be warm, human, and specific — use their first name "${context.name}"
- Keep summary under 80 words
- Each highlight/improvement under 15 words
- workStyle: a catchy 2-word label for their work personality this month
- energyScore: number 0–100 based on activity
- prediction: 1 sentence about their next month if they keep up
- Respond ONLY with valid JSON, no markdown`

    const completion = await getOpenAI().chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 500,
      response_format: { type: 'json_object' },
    })

    const insight = JSON.parse(completion.choices[0].message.content)

    res.json({
      success: true,
      insight: {
        ...insight,
        generatedAt: new Date().toISOString(),
        context: {
          scoreChange: context.lifeScore.change,
          tasksCompleted: context.tasks.completed,
          streak: context.streak.current,
        },
      },
    })
  } catch (err) {
    logger.error(`[INSIGHTS] Monthly insight error: ${err.message}`)

    // Graceful fallback — return mock insight if OpenAI fails
    res.json({
      success: true,
      insight: {
        summary: `Great work this month! You've maintained a strong streak and completed key tasks. Your Life Score is improving — keep it up!`,
        highlights: [
          `Maintained a ${req.user.currentStreak || 3}-day activity streak`,
          'Completed high-impact tasks this week',
          'Wallet savings are growing steadily',
        ],
        improvements: [
          'Explore more benefits to boost your Benefits score',
          'Try completing 1 extra task per week',
        ],
        workStyle: 'Momentum Machine',
        energyScore: 70,
        prediction: 'If you keep this up, your Life Score could reach 800+ next month!',
        generatedAt: new Date().toISOString(),
        isFallback: true,
      },
    })
  }
}

// ─────────────────────────────────────────────
// GET /api/insights/hidden-money
// Detects real money leaks/opportunities — deliberately NOT an LLM prompt.
// An earlier version asked GPT to "invent a realistic, non-zero amount"
// per item, which produced numbers with no connection to the user's
// actual data (and a hardcoded ₹3,200/mo fallback whenever the AI call
// failed). This rebuilds it the same way wellness.controller.js's
// recommendation engine already works in this codebase: real signal ->
// gated candidate -> priority number -> evergreen fallbacks -> sort/slice.
//
// Reuses the Financial Agent's own tools (getUpcomingBills,
// getSubscriptions) instead of re-deriving the same detection logic here —
// one real engine backing both the chat assistant and this page.
// ─────────────────────────────────────────────
async function buildHiddenMoneyCandidates(userId) {
  const [user, upcomingBills, subscriptions] = await Promise.all([
    User.findById(userId).select('wallet monthlyIncome').lean(),
    getUpcomingBills(userId).catch(() => ({ insufficientData: true })),
    getSubscriptions(userId).catch(() => ({ insufficientData: true })),
  ])

  const expiringCoupons = COUPON_CATALOG.filter((c) => c.expiresInDays <= EXPIRING_WITHIN_DAYS)
  const candidates = []

  // Auto-deposit is off — the one candidate with a real, working action
  // behind it (PATCH /api/wallet/auto-deposit). Suggested amount is 10%
  // of monthly income when known, real math off a real number; otherwise
  // a modest, clearly-labeled starting amount rather than a guess.
  if (!user.wallet.autoDeposit.enabled) {
    const suggestedAmount = user.monthlyIncome
      ? Math.max(100, Math.round((user.monthlyIncome * 0.1) / 100) * 100)
      : 500
    candidates.push({
      id: 'auto_deposit_off',
      category: 'auto_deposit',
      title: 'Auto-deposit is off',
      amount: suggestedAmount,
      kind: 'monthly_leak',
      description: user.monthlyIncome
        ? `You haven't set up automatic saving. At 10% of your monthly income, that's ₹${suggestedAmount.toLocaleString('en-IN')} you could be setting aside every month without thinking about it.`
        : `You haven't set up automatic saving. Starting with ₹${suggestedAmount.toLocaleString('en-IN')}/month builds a habit — you can change the amount anytime from Wallet.`,
      action: `Enable ₹${suggestedAmount.toLocaleString('en-IN')}/mo Auto-Deposit`,
      actionType: 'auto_deposit_toggle',
      priority: 90,
    })
  }

  // A real recurring charge, detected the same way the Financial Agent
  // detects it: 2+ same-description debits, 25-35 days apart, amount
  // stable within 10%.
  if (!upcomingBills.insufficientData && upcomingBills.upcomingBills?.length) {
    const biggest = [...upcomingBills.upcomingBills].sort((a, b) => b.expectedAmount - a.expectedAmount)[0]
    candidates.push({
      id: 'recurring_charge',
      category: 'recurring',
      title: `Recurring charge: ${biggest.description}`,
      amount: biggest.expectedAmount,
      kind: 'monthly_leak',
      description: `You've been charged ₹${biggest.expectedAmount.toLocaleString('en-IN')} roughly every month for "${biggest.description}" (seen ${biggest.basedOnOccurrences}x). If you're not actively using this, cancelling it saves ₹${(biggest.expectedAmount * 12).toLocaleString('en-IN')}/year.`,
      action: 'Review in Wallet',
      actionType: 'navigate',
      route: '/wallet',
      priority: 80,
    })
  }

  // A subscription redeemed more than once — real signal from Redemption
  // history. Value is in points (what it actually cost), not a fabricated
  // ₹ figure, since this app has no real points-to-₹ exchange in use.
  const duplicateSub = subscriptions.subscriptions?.find((s) => s.isDuplicate)
  if (duplicateSub) {
    candidates.push({
      id: 'duplicate_subscription',
      category: 'subscription',
      title: `${duplicateSub.name} redeemed ${duplicateSub.redemptionCount}x`,
      amount: null,
      kind: 'informational',
      description: `You've redeemed ${duplicateSub.name} ${duplicateSub.redemptionCount} times for ${duplicateSub.totalPointsSpent} points total. Check whether you already have an active one before redeeming again.`,
      action: 'Manage Subscriptions',
      actionType: 'navigate',
      route: '/rewards',
      priority: 70,
    })
  }

  // Coupons about to lapse — same catalog and window as the "Expiring
  // soon" card. No combined ₹ total (see benefits.controller.js's
  // COUPON_CATALOG comment for why) — the count itself is the real,
  // actionable fact.
  if (expiringCoupons.length > 0) {
    candidates.push({
      id: 'expiring_coupons',
      category: 'coupons',
      title: `${expiringCoupons.length} coupon${expiringCoupons.length === 1 ? '' : 's'} expiring soon`,
      amount: null,
      kind: 'informational',
      description: `You have ${expiringCoupons.length} unused coupon${expiringCoupons.length === 1 ? '' : 's'} (${expiringCoupons.map((c) => c.brand).join(', ')}) expiring within ${EXPIRING_WITHIN_DAYS} days.`,
      action: 'View Coupons',
      actionType: 'navigate',
      route: '/expiring-soon',
      priority: 60,
    })
  }

  // Evergreen — zero-fee salary advance, using the exact same real limit
  // math as Wallet's Quick Limits (min of wallet balance and the catalog's
  // salary-advance cap). Only shown once there's an actual limit to quote.
  const salaryAdvanceOffer = LOAN_OFFERS.find((o) => o.id === 'salary')
  const salaryAdvanceLimit = Math.min(user.wallet.balance, salaryAdvanceOffer.maxAmountValue)
  if (salaryAdvanceLimit > 0) {
    candidates.push({
      id: 'salary_advance_available',
      category: 'advance',
      title: 'Zero-fee salary advance available',
      amount: null,
      kind: 'available_credit',
      description: `You're eligible for up to ₹${salaryAdvanceLimit.toLocaleString('en-IN')} as a zero-interest salary advance if you need quick cash — no paperwork.`,
      action: 'Check Eligibility',
      actionType: 'navigate',
      route: '/loan-offers',
      priority: 20,
    })
  }

  // Evergreen — idle balance, only relevant once there's a balance to act on.
  if (user.wallet.balance > 0) {
    candidates.push({
      id: 'idle_balance',
      category: 'investment',
      title: 'Your balance could be working harder',
      amount: null,
      kind: 'informational',
      description: `You're holding ₹${user.wallet.balance.toLocaleString('en-IN')} in your wallet. Gold is a low-volatility way to park part of it instead of leaving it idle.`,
      action: 'Explore Gold',
      actionType: 'navigate',
      route: '/gold-silver',
      priority: 10,
    })
  }

  return candidates
}

exports.getHiddenMoney = async (req, res, next) => {
  try {
    const candidates = await buildHiddenMoneyCandidates(req.user._id)

    const items = candidates
      .sort((a, b) => b.priority - a.priority)
      .slice(0, 4)
      .map(({ priority, ...item }) => item)

    const totalFound = items
      .filter((item) => item.kind === 'monthly_leak')
      .reduce((sum, item) => sum + item.amount, 0)

    res.json({ success: true, totalFound, items, generatedAt: new Date().toISOString() })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────
// GET /api/insights/future-you
// AI-powered 1-year life prediction
// ─────────────────────────────────────────────
exports.getFutureYou = async (req, res, next) => {
  try {
    const context = await buildUserContext(req.user._id)
    const currentScore = context.lifeScore.current
    const currentSavings = context.wallet.totalSaved

    const prompt = `You are the LevelUp AI — a data-driven life coach for employees.

Predict this employee's life outcomes in EXACTLY 1 year from now, comparing "Current path" (if nothing changes) vs "Optimized path" (if they follow all recommendations).

Employee data:
${JSON.stringify(context, null, 2)}

Return ONLY valid JSON with this exact structure:
{
  "current": {
    "lifeScore": <number, likely stagnant or declining>,
    "bullets": ["<3 short negative outcomes, max 6 words each>"]
  },
  "optimized": {
    "lifeScore": <number, realistically improved based on data>,
    "bullets": ["<3 short positive outcomes, max 6 words each>"]
  },
  "metrics": {
    "financialCurrent": <current total savings in INR>,
    "financialOptimized": <projected savings in INR after 1 year of optimization>,
    "stressCurrent": <estimated stress % 0-100>,
    "stressOptimized": <stress % after improvements>,
    "satisfactionCurrent": <work satisfaction % 0-100>,
    "satisfactionOptimized": <satisfaction % after improvements>,
    "energyCurrent": <energy/health % 0-100>,
    "energyOptimized": <energy % after improvements>
  },
  "prediction": "<1 personalized motivating sentence about their 1-year journey, use first name ${context.name}>",
  "actions": [
    { "title": "<action title>", "desc": "<short desc under 10 words>", "impact": "<e.g. +50 pts>" },
    { "title": "<action title>", "desc": "<short desc under 10 words>", "impact": "<e.g. ₹5K/mo>" },
    { "title": "<action title>", "desc": "<short desc under 10 words>", "impact": "<e.g. 20% less>" }
  ]
}

Rules:
- Be realistic and data-driven — base all numbers on their actual current stats
- lifeScore max is 1000; optimized should not exceed current + 250
- financialOptimized should not be more than 5x financialCurrent unless savings were 0
- Keep all bullet points under 7 words
- Respond ONLY with valid JSON, no markdown`

    const completion = await getOpenAI().chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.6,
      max_tokens: 700,
      response_format: { type: 'json_object' },
    })

    const result = JSON.parse(completion.choices[0].message.content)

    res.json({
      success: true,
      ...result,
      generatedAt: new Date().toISOString(),
    })
  } catch (err) {
    logger.error(`[INSIGHTS] Future You error: ${err.message}`)

    // Graceful fallback with realistic defaults
    const user = req.user
    const currentScore = user?.lifeScore || 500
    const currentSavings = user?.wallet?.totalSaved || 0

    res.json({
      success: true,
      current: {
        lifeScore: Math.max(currentScore - 30, 300),
        bullets: ['Stagnant savings growth', 'Rising stress & burnout risk', `Life score around ${Math.max(currentScore - 30, 300)}`],
      },
      optimized: {
        lifeScore: Math.min(currentScore + 180, 950),
        bullets: ['₹1.2L+ savings growth', 'Better work-life balance', `Life score: ${Math.min(currentScore + 180, 950)}+`],
      },
      metrics: {
        financialCurrent: currentSavings,
        financialOptimized: Math.max(currentSavings + 120000, 120000),
        stressCurrent: 68,
        stressOptimized: 35,
        satisfactionCurrent: 58,
        satisfactionOptimized: 82,
        energyCurrent: 63,
        energyOptimized: 86,
      },
      prediction: `If you stay consistent with your goals, ${user?.name?.split(' ')[0] || 'you'} can achieve a life score of ${Math.min(currentScore + 180, 950)} and save over ₹1.2L in the next 12 months!`,
      actions: [
        { title: 'Complete 3 tasks/week', desc: 'Boosts score & streak consistency', impact: '+80 pts' },
        { title: 'Enable auto-deposit', desc: 'Save ₹5,000 monthly automatically', impact: '₹60K/yr' },
        { title: 'Use wellness benefits', desc: 'Reduce stress & improve energy', impact: '30% less stress' },
      ],
      generatedAt: new Date().toISOString(),
      isFallback: true,
    })
  }
}
