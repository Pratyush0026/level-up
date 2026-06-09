const User = require('../models/User.model')
const Task = require('../models/Task.model')
const LifeScoreHistory = require('../models/LifeScoreHistory.model')
const logger = require('../config/logger')

// ─────────────────────────────────────────────
// Life Score Calculation Engine
// Max score: 1000
//   Work:        0–400 (tasks completed, quality, streak)
//   Recognition: 0–250 (points earned, level)
//   Benefits:    0–200 (wallet usage, cashback, features used)
//   Wellness:    0–150 (streak, work-life balance)
// ─────────────────────────────────────────────
async function calculateScore(user) {
  // Task stats
  const taskStats = await Task.aggregate([
    { $match: { assignedTo: user._id, status: 'completed' } },
    {
      $group: {
        _id: null,
        count: { $sum: 1 },
        highImpact: {
          $sum: { $cond: [{ $in: ['$completion.impact', ['high', 'very_high']] }, 1, 0] },
        },
        totalPoints: { $sum: '$pointsAwarded' },
      },
    },
  ])

  const tasks = taskStats[0] || { count: 0, highImpact: 0, totalPoints: 0 }

  // Work score: base on completed tasks + high-impact bonus
  const workScore = Math.min(400,
    tasks.count * 20 +
    tasks.highImpact * 15 +
    (user.currentStreak || 0) * 5
  )

  // Recognition score: based on total points earned
  const recognitionScore = Math.min(250,
    Math.floor((user.totalPoints || 0) / 10) +
    (user.level || 1) * 8
  )

  // Benefits score: wallet usage + cashback
  const benefitsScore = Math.min(200,
    Math.floor((user.wallet?.totalSaved || 0) / 100) +
    Math.floor((user.wallet?.cashbackEarned || 0) / 5) +
    (user.wallet?.balance > 0 ? 30 : 0)
  )

  // Wellness score: streak + onboarding
  const wellnessScore = Math.min(150,
    (user.currentStreak || 0) * 8 +
    (user.onboardingCompleted ? 20 : 0) +
    (user.longestStreak || 0) * 2
  )

  const total = workScore + recognitionScore + benefitsScore + wellnessScore

  return {
    total: Math.min(1000, Math.round(total)),
    breakdown: {
      work:        Math.round(workScore),
      recognition: Math.round(recognitionScore),
      benefits:    Math.round(benefitsScore),
      wellness:    Math.round(wellnessScore),
    },
  }
}

// ─────────────────────────────────────────────
// GET /api/life-score
// ─────────────────────────────────────────────
exports.getLifeScore = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id)

    const { total, breakdown } = await calculateScore(user)

    // Compute rank
    const totalUsers = await User.countDocuments({ isActive: true })
    const usersBelow = await User.countDocuments({ lifeScore: { $lt: total }, isActive: true })
    const percentile = totalUsers > 1 ? Math.round((usersBelow / (totalUsers - 1)) * 100) : 100
    const rankLabel = `Top ${Math.max(1, 100 - percentile)}%`

    // Save snapshot today
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    await LifeScoreHistory.findOneAndUpdate(
      { user: user._id, date: today },
      { score: total, breakdown, trigger: 'manual', empId: user.empId },
      { upsert: true }
    )

    // Persist updated score
    await User.findByIdAndUpdate(user._id, {
      lifeScore: total,
      lifeScoreBreakdown: breakdown,
      lifeScoreRank: rankLabel,
    })

    res.json({
      success: true,
      lifeScore: {
        total,
        breakdown,
        rank: rankLabel,
        percentile,
        maxScore: { work: 400, recognition: 250, benefits: 200, wellness: 150 },
      },
    })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────
// GET /api/life-score/history
// ─────────────────────────────────────────────
exports.getHistory = async (req, res, next) => {
  try {
    const days = Math.min(90, parseInt(req.query.days) || 30)
    const since = new Date()
    since.setDate(since.getDate() - days)

    const history = await LifeScoreHistory.find({
      user: req.user._id,
      date: { $gte: since },
    })
      .sort({ date: 1 })
      .select('date score breakdown -_id')
      .lean()

    res.json({ success: true, history, days })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────
// Internal: recalculate and persist score
// Called after task completion, wallet activity etc.
// ─────────────────────────────────────────────
exports.recalculateScore = async (userId) => {
  try {
    const user = await User.findById(userId)
    if (!user) return

    const { total, breakdown } = await calculateScore(user)

    const totalUsers = await User.countDocuments({ isActive: true })
    const usersBelow = await User.countDocuments({ lifeScore: { $lt: total }, isActive: true })
    const percentile = totalUsers > 1 ? Math.round((usersBelow / (totalUsers - 1)) * 100) : 100

    await User.findByIdAndUpdate(userId, {
      lifeScore: total,
      lifeScoreBreakdown: breakdown,
      lifeScoreRank: `Top ${Math.max(1, 100 - percentile)}%`,
    })

    // Save daily snapshot
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    await LifeScoreHistory.findOneAndUpdate(
      { user: userId, date: today },
      { score: total, breakdown, trigger: 'task_complete', empId: user.empId },
      { upsert: true }
    )

    logger.info(`[LIFE_SCORE] Recalculated for ${user.empId}: ${total}`)
    return total
  } catch (err) {
    logger.error(`[LIFE_SCORE] Error recalculating: ${err.message}`)
  }
}
