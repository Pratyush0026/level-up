/**
 * monthlyWrapped.js
 * Real, deterministic "Spotify Wrapped"-style monthly activity counts for
 * the Stories feature — every number here comes straight from a DB count,
 * not an AI guess. Deliberately excludes lifeScore (see StoriesPage.jsx —
 * dropped for being a vague, unexplained number); wellness is represented
 * by real check-in counts/mood mix instead.
 */

const OfferCollection = require('../models/OfferCollection.model')
const CouponCollection = require('../models/CouponCollection.model')
const Purchase = require('../models/Purchase.model')
const WellnessCheckin = require('../models/WellnessCheckin.model')
const Task = require('../models/Task.model')
const FinancialConversation = require('../models/FinancialConversation.model')
const Transaction = require('../models/Transaction.model')
const User = require('../models/User.model')

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

// Mirrors rewards.controller.js's BADGE_TIERS (points-based tiers) — kept
// as its own copy rather than importing the controller from this service
// module, so this module never depends on the controller layer.
const BADGE_TIERS = [
  { id: 'achiever',    label: 'Achiever',    minPoints: 0    },
  { id: 'trailblazer', label: 'Trailblazer', minPoints: 500  },
  { id: 'performer',   label: 'Performer',   minPoints: 1500 },
]

// Current month to date, not the previous calendar month — a Wrapped
// scoped to "last month" reads as broken for most of the month (it shows
// zero for everything the user actually just did, until the 1st rolls
// around). "This month so far" is always populated with real activity.
function getCurrentMonthRange() {
  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth(), 1)
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 1)
  return { start, end, label: MONTH_NAMES[start.getMonth()] }
}

function topKey(counts) {
  const entries = Object.entries(counts)
  if (!entries.length) return null
  return entries.sort((a, b) => b[1] - a[1])[0][0]
}

// Real per-type breakdown of this month's savings, off the same Transaction
// collection wallet.controller.js's getBalance already aggregates (credit/
// cashback/reward -> "saved"). Here we split that into the three buckets
// the Wrapped wallet slide shows instead of one combined number.
async function buildWalletStats(userId, start, end) {
  const rows = await Transaction.aggregate([
    {
      $match: {
        user: userId,
        status: 'completed',
        createdAt: { $gte: start, $lt: end },
      },
    },
    {
      $group: {
        _id: null,
        cashback:  { $sum: { $cond: [{ $eq: ['$type', 'cashback'] }, '$amount', 0] } },
        rewards:   { $sum: { $cond: [{ $eq: ['$type', 'reward'] }, '$amount', 0] } },
        discounts: { $sum: { $cond: [{ $eq: ['$category', 'coupon'] }, '$amount', 0] } },
      },
    },
  ])

  const { cashback = 0, rewards = 0, discounts = 0 } = rows[0] || {}
  return { cashback, discounts, rewards, totalSaved: cashback + rewards + discounts }
}

// Real rank/percentile/badge — same math as rewards.controller.js's
// getLeaderboard/getBadges (points-based rank, not lifeScore, since a
// "biggest achievement" slide should track the same points the Rewards
// page's badges are earned from). Deliberately returns null outside the
// top 5: surfacing "you're ranked #340" as an *achievement* slide would be
// discouraging rather than motivating for most of the userbase.
async function buildAchievement(userId) {
  const me = await User.findById(userId).select('totalPoints isActive').lean()
  if (!me?.isActive) return null

  const myPoints = me.totalPoints ?? 0
  const [usersAbove, totalActive] = await Promise.all([
    User.countDocuments({ isActive: true, totalPoints: { $gt: myPoints } }),
    User.countDocuments({ isActive: true }),
  ])
  const rank = usersAbove + 1
  if (rank > 5) return null

  const percentileAhead = totalActive > 1
    ? Math.round(((totalActive - rank) / (totalActive - 1)) * 100)
    : 100
  const badge = [...BADGE_TIERS].reverse().find((b) => myPoints >= b.minPoints) || BADGE_TIERS[0]

  return { rank, percentileAhead, badge: badge.label, badgeId: badge.id, totalPoints: myPoints }
}

async function buildMonthlyWrapped(userId) {
  const { start, end, label } = getCurrentMonthRange()
  const createdInRange = { createdAt: { $gte: start, $lt: end } }

  const [offers, coupons, purchases, checkins, completedTasks, conversation, wallet, achievement] = await Promise.all([
    OfferCollection.find({ user: userId, ...createdInRange }).select('category').lean(),
    CouponCollection.find({ user: userId, ...createdInRange }).select('category').lean(),
    Purchase.find({ user: userId, status: 'completed', ...createdInRange }).select('amount').lean(),
    // WellnessCheckin's `date` (normalized to midnight) is the field that
    // actually represents "which day", not `createdAt` — see the model.
    WellnessCheckin.find({ user: userId, date: { $gte: start, $lt: end } }).select('mood').lean(),
    Task.find({
      assignedTo: userId,
      status: 'completed',
      'completion.completedAt': { $gte: start, $lt: end },
    }).select('completion.impact').lean(),
    FinancialConversation.findOne({ user: userId }).select('messages').lean(),
    buildWalletStats(userId, start, end),
    buildAchievement(userId),
  ])

  const offerCategories = {}
  for (const o of offers) offerCategories[o.category] = (offerCategories[o.category] || 0) + 1

  const couponCategories = {}
  for (const c of coupons) couponCategories[c.category] = (couponCategories[c.category] || 0) + 1

  const moodCounts = {}
  for (const c of checkins) moodCounts[c.mood] = (moodCounts[c.mood] || 0) + 1
  const goodMoodCount = (moodCounts.good || 0) + (moodCounts.great || 0)

  const chatMessageCount = (conversation?.messages || []).filter(
    (m) => m.role === 'user' && m.createdAt >= start && m.createdAt < end,
  ).length

  return {
    monthLabel: label,
    offers: {
      count: offers.length,
      topCategory: topKey(offerCategories),
    },
    coupons: {
      count: coupons.length,
      topCategory: topKey(couponCategories),
    },
    purchases: {
      count: purchases.length,
      totalSpent: purchases.reduce((sum, p) => sum + p.amount, 0),
    },
    wellness: {
      checkinCount: checkins.length,
      dominantMood: topKey(moodCounts),
      goodPct: checkins.length > 0 ? Math.round((goodMoodCount / checkins.length) * 100) : null,
    },
    tasks: {
      completedCount: completedTasks.length,
      highImpactCount: completedTasks.filter((t) => ['high', 'very_high'].includes(t.completion?.impact)).length,
    },
    chat: {
      messageCount: chatMessageCount,
    },
    wallet,
    achievement,
  }
}

module.exports = { buildMonthlyWrapped }
