/**
 * wellness.controller.js
 * Daily mood check-in, the "Energy Trend" chart, and the "Recommendations
 * for you" tips on the Home screen's Wellness tab.
 *
 * ── Energy score formula ──────────────────────────────────────────────
 * EnergyScore(day) blends two signals so one mood tap can't swing the
 * whole trend, and the chart still means something on days without a
 * check-in:
 *
 *   60% self-reported mood  — that day's check-in (Bad..Great -> 10..100)
 *   40% Wellness sub-score  — Life Score's `breakdown.wellness`
 *                             (streak length + onboarding, computed in
 *                             lifeScore.controller.js), normalized to
 *                             0-100
 *
 * If only one of the two signals exists for a day, that signal is used
 * at full weight instead of averaging against a missing value. If
 * neither exists (a day before the user signed up, or before this
 * feature shipped), we plot a neutral midpoint rather than inventing a
 * real measurement — see NEUTRAL_FALLBACK_SCORE.
 *
 * ── "Recommendations for you" ───────────────────────────────────────────
 * Same philosophy as benefits.controller.js's rankByRelevance: auditable
 * rules over data we already collect, not an LLM guessing categories
 * (we got burned by that with the old "Expiring soon" card — see
 * ExpiringSoon.jsx). Every candidate tip below is gated by a real signal
 * — recent mood, task velocity, streak, wellness score, today's
 * check-in status — so which 3 tips show, and in what order, genuinely
 * differs per user instead of being the same static copy for everyone.
 */

const User = require('../models/User.model')
const Task = require('../models/Task.model')
const WellnessCheckin = require('../models/WellnessCheckin.model')
const LifeScoreHistory = require('../models/LifeScoreHistory.model')
const { COUPON_CATALOG } = require('./benefits.controller')

const MOOD_SCORES = { bad: 10, low: 30, okay: 55, good: 80, great: 100 }
const DEFAULT_TREND_DAYS = 7
const ALLOWED_TREND_DAYS = [7, 30]
const MOOD_WEIGHT = 0.6
const WELLNESS_WEIGHT = 0.4
const WELLNESS_MAX = 150 // see User.model.js lifeScoreBreakdown.wellness
const NEUTRAL_FALLBACK_SCORE = 50 // no mood + no wellness snapshot for that day

function startOfDay(date) {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  return d
}

async function buildTrend(userId, days = DEFAULT_TREND_DAYS) {
  const today = startOfDay(new Date())
  const rangeStart = startOfDay(new Date(today))
  rangeStart.setDate(rangeStart.getDate() - (days - 1))

  const [checkins, history, user] = await Promise.all([
    WellnessCheckin.find({ user: userId, date: { $gte: rangeStart } }).select('date mood').lean(),
    LifeScoreHistory.find({ user: userId, date: { $gte: rangeStart } }).select('date breakdown.wellness').lean(),
    User.findById(userId).select('lifeScoreBreakdown.wellness').lean(),
  ])

  const moodByDay = new Map(checkins.map((c) => [startOfDay(c.date).getTime(), c.mood]))
  const wellnessByDay = new Map(history.map((h) => [startOfDay(h.date).getTime(), h.breakdown?.wellness ?? 0]))
  const todayKey = today.getTime()

  const result = []
  for (let i = 0; i < days; i++) {
    const date = startOfDay(new Date(rangeStart))
    date.setDate(date.getDate() + i)
    const key = date.getTime()

    const mood = moodByDay.get(key) || null
    const moodScore = mood ? MOOD_SCORES[mood] : null

    // Today has no LifeScoreHistory snapshot yet if the user hasn't
    // triggered one today — fall back to their live current value.
    const wellnessRaw = wellnessByDay.has(key)
      ? wellnessByDay.get(key)
      : (key === todayKey ? (user?.lifeScoreBreakdown?.wellness ?? 0) : null)
    const wellnessPercent = wellnessRaw != null
      ? Math.min(100, Math.round((wellnessRaw / WELLNESS_MAX) * 100))
      : null

    let energyScore
    if (moodScore != null && wellnessPercent != null) {
      energyScore = MOOD_WEIGHT * moodScore + WELLNESS_WEIGHT * wellnessPercent
    } else if (moodScore != null) {
      energyScore = moodScore
    } else if (wellnessPercent != null) {
      energyScore = wellnessPercent
    } else {
      energyScore = NEUTRAL_FALLBACK_SCORE
    }

    result.push({
      date: date.toISOString().slice(0, 10),
      label: date.toLocaleDateString('en-US', { weekday: 'short' }),
      mood,
      energyScore: Math.round(energyScore),
    })
  }

  return result
}

// ─────────────────────────────────────────────
// GET /api/wellness/today — has the user already checked in today?
// ─────────────────────────────────────────────
exports.getToday = async (req, res, next) => {
  try {
    const today = startOfDay(new Date())
    const checkin = await WellnessCheckin.findOne({ user: req.user._id, date: today }).select('mood').lean()
    res.json({ success: true, checkedIn: !!checkin, mood: checkin?.mood || null })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────
// POST /api/wellness/checkin  { mood: 'bad'|'low'|'okay'|'good'|'great' }
// ─────────────────────────────────────────────
exports.checkin = async (req, res, next) => {
  try {
    const { mood } = req.body
    const today = startOfDay(new Date())

    // $setOnInsert + upsert: a second tap the same day (double click,
    // stale UI after a slow response) is a no-op that keeps the first
    // answer, rather than silently overwriting it.
    await WellnessCheckin.findOneAndUpdate(
      { user: req.user._id, date: today },
      { $setOnInsert: { user: req.user._id, date: today, mood } },
      { upsert: true },
    )

    const trend = await buildTrend(req.user._id, DEFAULT_TREND_DAYS)
    res.json({ success: true, trend })
  } catch (err) {
    // Unique-index race from two near-simultaneous taps — not a real error.
    if (err.code === 11000) {
      try {
        return res.json({ success: true, trend: await buildTrend(req.user._id, DEFAULT_TREND_DAYS) })
      } catch (raceErr) { return next(raceErr) }
    }
    next(err)
  }
}

// ─────────────────────────────────────────────
// GET /api/wellness/trend?days=7|30 — for the Energy Trend chart
// ─────────────────────────────────────────────
exports.getTrend = async (req, res, next) => {
  try {
    const requested = parseInt(req.query.days, 10)
    const days = ALLOWED_TREND_DAYS.includes(requested) ? requested : DEFAULT_TREND_DAYS
    res.json({ success: true, trend: await buildTrend(req.user._id, days) })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────
// Recommendations engine — see module comment for the philosophy.
// Each candidate is gated by one real signal; we take the top 3 by
// priority. Two evergreen, always-safe entries guarantee the section is
// never empty for a brand-new user with no activity yet.
// ─────────────────────────────────────────────
const RECENT_MOOD_WINDOW_DAYS = 3
const HIGH_ACTIVITY_TASK_THRESHOLD = 3
const LOW_WELLNESS_THRESHOLD = 75 // out of 150 — same threshold benefits.controller.js uses
const LOW_MOODS = new Set(['bad', 'low'])
const GOOD_MOODS = new Set(['good', 'great'])

async function buildRecommendations(userId) {
  const windowStart = startOfDay(new Date())
  windowStart.setDate(windowStart.getDate() - (RECENT_MOOD_WINDOW_DAYS - 1))
  const today = startOfDay(new Date())

  const [user, recentCheckins, tasksCompletedRecently, todayCheckin] = await Promise.all([
    User.findById(userId).select('currentStreak lifeScoreBreakdown.wellness').lean(),
    WellnessCheckin.find({ user: userId, date: { $gte: windowStart } }).select('mood').sort({ date: -1 }).lean(),
    Task.countDocuments({
      assignedTo: userId,
      status: 'completed',
      'completion.completedAt': { $gte: windowStart },
    }),
    WellnessCheckin.findOne({ user: userId, date: today }).select('_id').lean(),
  ])

  const recentMoods = recentCheckins.map((c) => c.mood)
  const wellness = user?.lifeScoreBreakdown?.wellness ?? 0
  const streak = user?.currentStreak ?? 0

  const candidates = []

  if (recentMoods.length && recentMoods.every((m) => LOW_MOODS.has(m))) {
    candidates.push({
      id: 'take_break', title: 'Take a 10-min break', desc: 'Boost focus and reduce stress',
      icon: 'break', theme: 'green', priority: 90,
    })
  }

  if (tasksCompletedRecently >= HIGH_ACTIVITY_TASK_THRESHOLD) {
    candidates.push({
      id: 'lighter_load', title: 'Try a lighter task load', desc: "You've been high active",
      icon: 'load', theme: 'orange', priority: 85,
    })
  }

  if (wellness < LOW_WELLNESS_THRESHOLD) {
    candidates.push({
      id: 'boost_wellness', title: 'Boost your wellness score', desc: 'Try a fitness or health benefit',
      icon: 'boost', theme: 'green', priority: 75,
    })
  }

  if (!todayCheckin) {
    candidates.push({
      id: 'checkin_today', title: "Log today's mood", desc: 'Takes 10 seconds',
      icon: 'checkin', theme: 'orange', priority: 65,
    })
  }

  candidates.push({
    id: 'avail_benefits', title: 'Avail your benefits', desc: `You have ${COUPON_CATALOG.length} coupons`,
    icon: 'benefits', theme: 'blue', priority: 55,
  })

  if (streak >= 3) {
    candidates.push({
      id: 'keep_streak', title: 'Keep your streak going', desc: `${streak}-day streak active`,
      icon: 'streak', theme: 'blue', priority: 45,
    })
  }

  if (recentMoods.length && recentMoods.every((m) => GOOD_MOODS.has(m))) {
    candidates.push({
      id: 'great_momentum', title: "You're on a roll!", desc: 'Keep up the great energy',
      icon: 'boost', theme: 'green', priority: 40,
    })
  }

  // Evergreen fallbacks — always applicable, so a brand-new user with zero
  // signals yet still sees a full 3-tip section.
  candidates.push({
    id: 'explore_benefits', title: 'Explore your benefits', desc: "See what's available to you",
    icon: 'benefits', theme: 'blue', priority: 10,
  })
  candidates.push({
    id: 'first_checkin', title: 'Start tracking your mood', desc: 'Daily check-ins build your trend',
    icon: 'checkin', theme: 'orange', priority: 5,
  })

  return candidates
    .sort((a, b) => b.priority - a.priority)
    .slice(0, 3)
    .map(({ priority, ...tip }) => tip) // priority was ranking-only
}

// ─────────────────────────────────────────────
// GET /api/wellness/recommendations
// ─────────────────────────────────────────────
exports.getRecommendations = async (req, res, next) => {
  try {
    res.json({ success: true, recommendations: await buildRecommendations(req.user._id) })
  } catch (err) { next(err) }
}
