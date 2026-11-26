/**
 * activitySnapshot.js
 * Builds a real, per-user "what have they actually done in this app"
 * snapshot — chatbot usage, availed offers/coupons, Store purchases,
 * wallet behaviour, wellness check-ins, completed tasks, subscription
 * redemptions, ITR filing. This replaces the old Future You feature's
 * lifeScore-based prediction: instead of an AI-guessed score, "Future You"
 * now reasons over what the user has genuinely engaged with (or hasn't),
 * used by both:
 *   - the non-AI teaser on Home (deriveRuleBasedInsights, no OpenAI call)
 *   - the full AI analysis on the Future You page (insights.controller.js's
 *     getFutureYou, which also falls back to deriveRuleBasedInsights if
 *     OpenAI fails)
 */

const User = require('../models/User.model')
const FinancialConversation = require('../models/FinancialConversation.model')
const OfferCollection = require('../models/OfferCollection.model')
const CouponCollection = require('../models/CouponCollection.model')
const Purchase = require('../models/Purchase.model')
const HealthBenefitRequest = require('../models/HealthBenefitRequest.model')
const WellnessCheckin = require('../models/WellnessCheckin.model')
const Task = require('../models/Task.model')
const Redemption = require('../models/Redemption.model')
const TaxFilingRequest = require('../models/TaxFilingRequest.model')

const WELLNESS_WINDOW_DAYS = 30

// Every opportunity/strength the rest of this module can surface is keyed
// by one of these — the single source of truth for label/route, so the AI
// prompt can be told exactly which keys are valid and the frontend always
// gets a safe, known destination (never a route the model made up).
const KEY_META = {
  chat: { label: 'Ask the Financial Agent', route: null }, // opens the chat sheet, not a page — handled specially on the frontend
  wellness: { label: 'Log your mood', route: '/home?tab=wellness' },
  tax: { label: 'File your ITR', route: '/tax-filing' },
  savings: { label: 'Turn on auto-deposit', route: '/wallet' },
  offers: { label: 'Explore personalized benefits', route: '/personalized-benefits' },
  coupons: { label: 'Grab a coupon', route: '/benefits-plus' },
  purchases: { label: 'Check the Store', route: '/store' },
  tasks: { label: 'Complete a task', route: '/home' },
}

function daysAgo(date) {
  if (!date) return null
  return Math.floor((Date.now() - new Date(date).getTime()) / (1000 * 60 * 60 * 24))
}

function countBy(items, keyFn) {
  const counts = {}
  for (const item of items) {
    const key = keyFn(item)
    if (key) counts[key] = (counts[key] || 0) + 1
  }
  return counts
}

async function buildActivitySnapshot(userId) {
  const since30d = new Date(Date.now() - WELLNESS_WINDOW_DAYS * 24 * 60 * 60 * 1000)

  const [
    user,
    conversation,
    offers,
    coupons,
    purchases,
    healthRequests,
    checkins,
    completedTasks,
    redemptions,
    taxFiling,
  ] = await Promise.all([
    User.findById(userId).select('name wallet preferences').lean(),
    FinancialConversation.findOne({ user: userId }).select('messages').lean(),
    OfferCollection.find({ user: userId }).select('category createdAt').lean(),
    CouponCollection.find({ user: userId }).select('category createdAt').lean(),
    Purchase.find({ user: userId, status: 'completed' }).select('product amount createdAt').lean(),
    HealthBenefitRequest.find({ user: userId }).select('category createdAt').lean(),
    WellnessCheckin.find({ user: userId, date: { $gte: since30d } }).select('mood date').sort({ date: -1 }).lean(),
    Task.find({ assignedTo: userId, status: 'completed' }).select('category completion').lean(),
    Redemption.find({ user: userId }).select('subscriptionName createdAt').lean(),
    TaxFilingRequest.findOne({ user: userId }).select('financialYear').lean(),
  ])

  const userMessages = (conversation?.messages || []).filter((m) => m.role === 'user')

  return {
    name: user.name.split(' ')[0],
    chat: {
      messageCount: userMessages.length,
      lastActiveDaysAgo: daysAgo(userMessages[userMessages.length - 1]?.createdAt),
    },
    offers: {
      availedCount: offers.length,
      categories: countBy(offers, (o) => o.category),
    },
    coupons: {
      collectedCount: coupons.length,
      categories: countBy(coupons, (c) => c.category),
    },
    purchases: {
      count: purchases.length,
      totalSpent: purchases.reduce((sum, p) => sum + p.amount, 0),
      topBrands: [...new Set(purchases.map((p) => p.product.brand))].slice(0, 3),
    },
    wallet: {
      balance: user.wallet.balance,
      totalSaved: user.wallet.totalSaved,
      cashbackEarned: user.wallet.cashbackEarned,
      autoDepositEnabled: user.wallet.autoDeposit?.enabled ?? false,
    },
    wellness: {
      checkinCount30d: checkins.length,
      lastCheckinDaysAgo: daysAgo(checkins[0]?.date),
      moodCounts: countBy(checkins, (c) => c.mood),
      healthBenefitRequestCount: healthRequests.length,
    },
    tasks: {
      completedCount: completedTasks.length,
      highImpactCount: completedTasks.filter((t) => ['high', 'very_high'].includes(t.completion?.impact)).length,
      categories: countBy(completedTasks, (t) => t.category),
    },
    redemptions: {
      count: redemptions.length,
      names: [...new Set(redemptions.map((r) => r.subscriptionName))],
    },
    taxFiling: {
      filed: Boolean(taxFiling),
      financialYear: taxFiling?.financialYear ?? null,
    },
    preferences: {
      categories: user.preferences?.categories || [],
      financialGoal: user.preferences?.financialGoal || null,
    },
  }
}

// Ordered by how actionable/urgent a gap is — first match per area wins,
// and the list is walked in this order so `opportunities[0]` (and
// `focusArea`) is always the single highest-leverage gap, not just the
// first one that happens to be empty.
const OPPORTUNITY_RULES = [
  {
    key: 'chat',
    when: (s) => s.chat.messageCount === 0,
    title: 'Try the Financial Agent',
    detail: "You haven't asked the AI assistant anything yet — it can analyze your spending and answer money questions in seconds.",
    action: 'Ask it about your spending this month',
  },
  {
    key: 'wellness',
    when: (s) => s.wellness.lastCheckinDaysAgo === null || s.wellness.lastCheckinDaysAgo > 7,
    title: 'Log how you\'re feeling',
    detail: s => s.wellness.lastCheckinDaysAgo === null
      ? "You haven't logged a mood check-in yet — it takes seconds and helps track your wellness trend."
      : `It's been ${s.wellness.lastCheckinDaysAgo} days since your last mood check-in.`,
    action: 'Log today\'s mood on the Wellness tab',
  },
  {
    key: 'savings',
    when: (s) => !s.wallet.autoDepositEnabled,
    title: 'Automate your savings',
    detail: 'Auto-deposit is off — turning it on builds savings automatically without you thinking about it.',
    action: 'Turn on auto-deposit in Wallet',
  },
  {
    key: 'tax',
    when: (s) => !s.taxFiling.filed,
    title: 'Get ahead on ITR filing',
    detail: "You haven't started your ITR filing request yet — our CA partner can take it from here.",
    action: 'Start your ITR filing request',
  },
  {
    key: 'offers',
    when: (s) => s.offers.availedCount === 0,
    title: 'Claim a personalized offer',
    detail: "You haven't availed any of your personalized benefit offers yet.",
    action: 'Browse Personalized Benefits',
  },
  {
    key: 'coupons',
    when: (s) => s.coupons.collectedCount === 0,
    title: 'Grab a coupon',
    detail: "There are coupons waiting for you that you haven't collected yet.",
    action: 'Check Coupons for you',
  },
  {
    key: 'tasks',
    when: (s) => s.tasks.completedCount === 0,
    title: 'Complete your first task',
    detail: 'Completing tasks is the fastest way to build momentum and earn points.',
    action: 'Pick a task from Home',
  },
  {
    key: 'purchases',
    when: (s) => s.purchases.count === 0,
    title: 'Explore the Store',
    detail: 'Your wallet balance and cashback can be spent on real products in the Store.',
    action: 'Browse the Store',
  },
]

// Ordered by how strong a positive signal each area is — first match per
// area wins, same "walk in priority order" idea as the opportunities above.
const STRENGTH_RULES = [
  { key: 'wellness', when: (s) => s.wellness.checkinCount30d >= 10, title: 'Consistent about wellness', detail: (s) => `You've logged ${s.wellness.checkinCount30d} mood check-ins in the last 30 days.` },
  { key: 'chat', when: (s) => s.chat.messageCount >= 5, title: 'Actively using your AI assistant', detail: (s) => `You've asked the Financial Agent ${s.chat.messageCount} questions.` },
  { key: 'savings', when: (s) => s.wallet.autoDepositEnabled, title: 'Saving on autopilot', detail: () => 'Auto-deposit is on, so you\'re building savings automatically.' },
  { key: 'offers', when: (s) => s.offers.availedCount >= 2, title: 'Making the most of benefits', detail: (s) => `You've availed ${s.offers.availedCount} personalized offers.` },
  { key: 'coupons', when: (s) => s.coupons.collectedCount >= 2, title: 'Good at spotting deals', detail: (s) => `You've collected ${s.coupons.collectedCount} coupons.` },
  { key: 'tasks', when: (s) => s.tasks.completedCount >= 3, title: 'Building real momentum', detail: (s) => `You've completed ${s.tasks.completedCount} tasks${s.tasks.highImpactCount ? `, ${s.tasks.highImpactCount} of them high-impact` : ''}.` },
  { key: 'tax', when: (s) => s.taxFiling.filed, title: 'Ahead on taxes', detail: (s) => `Your ITR filing request for ${s.taxFiling.financialYear} is already in.` },
  { key: 'purchases', when: (s) => s.purchases.count >= 1, title: 'Putting your wallet to work', detail: (s) => `You've made ${s.purchases.count} Store purchase${s.purchases.count === 1 ? '' : 's'} using your balance/cashback.` },
]

/**
 * Real, grounded strengths/opportunities computed directly from the
 * snapshot — no AI involved. Used as the cheap Home teaser (unrated
 * endpoint) and as getFutureYou's fallback when OpenAI is unavailable.
 */
function deriveRuleBasedInsights(snapshot) {
  const opportunities = OPPORTUNITY_RULES
    .filter((rule) => rule.when(snapshot))
    .slice(0, 4)
    .map((rule) => ({
      key: rule.key,
      title: rule.title,
      detail: typeof rule.detail === 'function' ? rule.detail(snapshot) : rule.detail,
      action: rule.action,
    }))

  const strengths = STRENGTH_RULES
    .filter((rule) => rule.when(snapshot))
    .slice(0, 3)
    .map((rule) => ({
      key: rule.key,
      title: rule.title,
      detail: rule.detail(snapshot),
    }))

  const focusArea = opportunities[0]
    ? { key: opportunities[0].key, summary: opportunities[0].title }
    : { key: null, summary: 'Stay consistent — you\'re already using most of what LevelUp offers.' }

  const headline = opportunities[0]
    ? `${snapshot.name}, focus on this: ${opportunities[0].title.toLowerCase()}.`
    : `${snapshot.name}, you're actively using most of what LevelUp offers — keep it up!`

  const narrative = opportunities[0]
    ? `If you act on "${opportunities[0].title}" and keep building on ${strengths[0]?.title.toLowerCase() || 'your current habits'}, you'll be in a noticeably stronger position — financially and otherwise — within a few months.`
    : `Keep going the way you are — consistent engagement across the app compounds over time into real savings, better wellness habits, and less last-minute scrambling.`

  return { headline, strengths, opportunities, focusArea, narrative }
}

module.exports = { buildActivitySnapshot, deriveRuleBasedInsights, KEY_META }
