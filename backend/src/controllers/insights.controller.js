const OpenAI = require('openai')
const User = require('../models/User.model')
const Task = require('../models/Task.model')
const Transaction = require('../models/Transaction.model')
const LifeScoreHistory = require('../models/LifeScoreHistory.model')
const logger = require('../config/logger')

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
// Detects unused savings opportunities
// ─────────────────────────────────────────────
exports.getHiddenMoney = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).lean()
    const transactions = await Transaction.find({ user: req.user._id, status: 'completed' })
      .sort({ createdAt: -1 }).limit(50).lean()

    const prompt = `You are a financial wellness AI for LevelUp employee benefits app.

Analyze this employee's financial data and identify unused money-saving opportunities.
Return JSON with: totalFound (number in ₹), items (array of objects with: title, amount, description, action, category).
Max 4 items. Be specific and actionable.

Data:
- Wallet balance: ₹${user.wallet.balance}
- Total saved: ₹${user.wallet.totalSaved}
- Cashback earned: ₹${user.wallet.cashbackEarned}
- Recent transactions: ${transactions.length} transactions
- Life score: ${user.lifeScore}
- Benefits used: wallet topup, ${user.wallet.cashbackEarned > 0 ? 'cashback' : 'no cashback yet'}

Rules:
1. If the user has a new profile, zero balance, or no transaction history, do NOT return an empty list. Instead, identify foundational financial wellness setup actions (e.g. setting up auto-deposit, starting to save, activating cashback) to help them get started.
2. Ensure every recommended item has a non-zero, realistic potential monthly savings amount (greater than 0) so the user is motivated to act.

Respond ONLY with valid JSON, no markdown`

    const completion = await getOpenAI().chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.6,
      max_tokens: 400,
      response_format: { type: 'json_object' },
    })

    let result = JSON.parse(completion.choices[0].message.content)

    // Fallback if the model returns empty items list for empty/new profiles
    if (!result.items || result.items.length === 0) {
      result = {
        totalFound: 450,
        items: [
          {
            title: "Cashback Opportunity",
            amount: 150,
            description: "You have not utilized any cashback offers available through the app. Start using your wallet for purchases to earn cashback.",
            action: "Explore cashback offers in the app and make a purchase to start earning.",
            category: "cashback"
          },
          {
            title: "Savings Account Interest",
            amount: 100,
            description: "Start saving with a high-interest savings account to earn interest and grow your money over time.",
            action: "Research high-interest savings accounts and transfer your savings.",
            category: "savings"
          },
          {
            title: "Budgeting Tools",
            amount: 200,
            description: "Utilize budgeting tools in the app to track spending and identify unnecessary expenses, potentially saving more.",
            action: "Set a monthly budget in the app to monitor and manage your spending.",
            category: "budgeting"
          }
        ]
      }
    }

    res.json({ success: true, ...result, generatedAt: new Date().toISOString() })
  } catch (err) {
    logger.error(`[INSIGHTS] Hidden money error: ${err.message}`)

    // Graceful fallback
    res.json({
      success: true,
      totalFound: 3200,
      items: [
        { title: 'Unused coupons expiring', amount: 1200, description: '3 coupons expire this week', action: 'Use coupons now', category: 'coupons' },
        { title: 'Cashback not activated', amount: 800, description: 'Enable cashback on grocery spends', action: 'Activate cashback', category: 'cashback' },
        { title: 'Salary advance available', amount: 1200, description: 'Zero-fee advance up to ₹50,000', action: 'Check eligibility', category: 'advance' },
      ],
      generatedAt: new Date().toISOString(),
      isFallback: true,
    })
  }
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
