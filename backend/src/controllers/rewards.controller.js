/**
 * rewards.controller.js
 * Handles: leaderboard, badge logic, point redemptions.
 *
 * Points model:
 *   - Points === user.totalPoints (already on User model, incremented by task completions)
 *   - 100 pts = ₹1  (display conversion only — stored as integer points)
 *   - Leaderboard rank by lifeScore (default), or by totalPoints earned this month / all time
 */

const User        = require('../models/User.model')
const Redemption  = require('../models/Redemption.model')
const logger      = require('../config/logger')

// ── Badge thresholds (points-based) ─────────────────────
const BADGE_TIERS = [
  { id: 'achiever',    label: 'Achiever',    minPoints: 0    },
  { id: 'trailblazer', label: 'Trailblazer', minPoints: 500  },
  { id: 'performer',   label: 'Performer',   minPoints: 1500 },
]

// ── Subscription catalogue (cost in points) ─────────────
const SUBSCRIPTION_CATALOGUE = {
  spotify: { name: 'Spotify premium', cost: 650  },
  zee5:    { name: 'Zee5 premium',    cost: 450  },
  youtube: { name: 'Youtube premium', cost: 750  },
  swiggy:  { name: 'Swiggy one',      cost: 200  },
}

// ─────────────────────────────────────────────────────────
// GET /api/rewards/leaderboard
// Query: type = 'life-score' | 'this-month' | 'all-time'
//        limit = number (default 20, max 50)
// ─────────────────────────────────────────────────────────
exports.getLeaderboard = async (req, res, next) => {
  try {
    const type  = req.query.type  || 'life-score'
    const limit = Math.min(50, parseInt(req.query.limit) || 20)

    let sortField = 'lifeScore'       // default: Life Score tab

    if (type === 'all-time') {
      sortField = 'totalPoints'       // all-time accumulated points
    } else if (type === 'this-month') {
      sortField = 'totalPoints'       // see note below — for month we use same field
      // A production build would aggregate LifeScoreHistory for this month.
      // For now totalPoints is a clean proxy that's always up-to-date.
    }

    const users = await User.find({ isActive: true })
      .sort({ [sortField]: -1 })
      .limit(limit)
      .select('empId name department avatar lifeScore totalPoints lifeScoreRank')
      .lean()

    // Compute requesting user's rank + percentile
    const totalActive = await User.countDocuments({ isActive: true })
    const myScore     = req.user?.lifeScore ?? 0
    const usersAbove  = await User.countDocuments({
      isActive: true,
      [sortField]: { $gt: myScore },
    })
    const myRank       = usersAbove + 1
    const myPercentile = totalActive > 1
      ? Math.round(((totalActive - myRank) / (totalActive - 1)) * 100)
      : 100

    // Normalise response shape
    const leaderboard = users.map((u) => ({
      empId:      u.empId,
      name:       u.name,
      department: u.department || '',
      avatar:     u.avatar    || null,
      lifeScore:  type === 'all-time' ? u.totalPoints : u.lifeScore,
    }))

    res.json({
      success:     true,
      leaderboard,
      myRank,
      myPercentile,
      totalUsers:  totalActive,
      type,
    })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────────────────
// GET /api/rewards/badges
// Returns current user's earned badges + point balance
// ─────────────────────────────────────────────────────────
exports.getBadges = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id)
      .select('totalPoints name empId')
      .lean()

    const pts          = user.totalPoints ?? 0
    const earnedBadges = BADGE_TIERS
      .filter((b) => pts >= b.minPoints)
      .map((b) => b.id)

    res.json({
      success:      true,
      totalPoints:  pts,
      earnedBadges,
      badges:       BADGE_TIERS.map((b) => ({
        ...b,
        earned:  pts >= b.minPoints,
      })),
    })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────────────────
// POST /api/rewards/redeem
// Body: { subscriptionId: 'spotify' | 'zee5' | 'youtube' | 'swiggy' }
// ─────────────────────────────────────────────────────────
exports.redeem = async (req, res, next) => {
  try {
    const { subscriptionId } = req.body

    const sub = SUBSCRIPTION_CATALOGUE[subscriptionId]
    if (!sub) {
      return res.status(400).json({ success: false, message: 'Unknown subscription.' })
    }

    const user = await User.findById(req.user._id)
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' })
    }

    if ((user.totalPoints ?? 0) < sub.cost) {
      return res.status(400).json({
        success: false,
        message: `Insufficient points. Need ${sub.cost} pts, have ${user.totalPoints ?? 0}.`,
      })
    }

    // Deduct points atomically
    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { $inc: { totalPoints: -sub.cost } },
      { new: true, select: 'totalPoints' },
    )

    // Persist redemption record
    await Redemption.create({
      user:           req.user._id,
      empId:          user.empId,
      subscriptionId,
      subscriptionName: sub.name,
      pointsSpent:    sub.cost,
    })

    logger.info(`[REWARDS] ${user.empId} redeemed ${sub.name} for ${sub.cost} pts`)

    res.json({
      success:           true,
      message:           `${sub.name} redeemed successfully!`,
      remainingPoints:   updated.totalPoints,
      subscriptionName:  sub.name,
    })
  } catch (err) { next(err) }
}