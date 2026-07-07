const User = require('../models/User.model')
const LifeScoreHistory = require('../models/LifeScoreHistory.model')
const logger = require('../config/logger')

// ─────────────────────────────────────────────
// GET /api/users/me
// ─────────────────────────────────────────────
exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('-__v')
    if (!user) return res.status(404).json({ success: false, message: 'User not found' })

    res.json({
      success: true,
      user: {
        _id:          user._id,
        empId:        user.empId,
        name:         user.name,
        email:        user.email,
        phone:        user.maskedPhone,
        gender:       user.gender,
        age:          user.age,
        department:   user.department,
        avatar:       user.avatar,
        role:         user.role,
        isNewUser:    user.isNewUser,
        onboardingCompleted: user.onboardingCompleted,
        lifeScore:    user.lifeScore,
        lifeScoreBreakdown: user.lifeScoreBreakdown,
        lifeScoreRank: user.lifeScoreRank,
        currentStreak: user.currentStreak,
        longestStreak: user.longestStreak,
        level:        user.level,
        levelTitle:   user.levelTitle,
        totalPoints:  user.totalPoints,
        wallet: {
          balance:     user.wallet.balance,
          totalSaved:  user.wallet.totalSaved,
          cashbackEarned: user.wallet.cashbackEarned,
          autoDeposit: user.wallet.autoDeposit,
        },
        preferences:  user.preferences,
        preferencesCompleted: user.preferencesCompleted,
        lastLoginAt:  user.lastLoginAt,
        createdAt:    user.createdAt,
      },
    })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────
// PUT /api/users/me
// ─────────────────────────────────────────────
exports.updateMe = async (req, res, next) => {
  try {
    // Only allow safe fields to be updated
    const allowed = ['name', 'department', 'avatar', 'age', 'preferences', 'gender', 'email']
    const updates = {}
    allowed.forEach(field => {
      if (req.body[field] !== undefined) updates[field] = req.body[field]
    })

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    )

    res.json({
      success: true,
      message: 'Profile updated',
      user: {
        name: user.name,
        department: user.department,
        avatar: user.avatar,
        gender: user.gender,
        email: user.email,
        age: user.age
      },
    })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────
// PATCH /api/users/preferences
// Saves the categories + financial goal picked on the "Let's personalize
// your experience" screen — reached either from onboarding (new users) or
// the standalone /preferences flow (existing users who haven't set this
// yet). Distinct from updateMe/preferences.notifications|theme above so it
// can set preferencesCompleted without a caller needing to resend the
// user's notification/theme settings just to update categories.
// ─────────────────────────────────────────────
exports.updatePreferences = async (req, res, next) => {
  try {
    const { categories, financialGoal } = req.body

    const update = { preferencesCompleted: true }
    if (categories !== undefined) update['preferences.categories'] = categories
    if (financialGoal !== undefined) update['preferences.financialGoal'] = financialGoal

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: update },
      { new: true, runValidators: true }
    )
    if (!user) return res.status(404).json({ success: false, message: 'User not found' })

    res.json({
      success: true,
      message: 'Preferences saved',
      user: {
        preferences: user.preferences,
        preferencesCompleted: user.preferencesCompleted,
      },
    })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────
// GET /api/users/me/stats
// ─────────────────────────────────────────────
exports.getMyStats = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select(
      'lifeScore lifeScoreBreakdown lifeScoreRank currentStreak longestStreak level levelTitle totalPoints'
    )

    // Rank calculation — what % of all users does this user beat?
    const totalUsers = await User.countDocuments({ isActive: true })
    const usersBelow = await User.countDocuments({ lifeScore: { $lt: user.lifeScore }, isActive: true })
    const percentile = totalUsers > 1 ? Math.round((usersBelow / (totalUsers - 1)) * 100) : 100
    const rankLabel = `Top ${100 - percentile}%`

    res.json({
      success: true,
      stats: {
        lifeScore:    user.lifeScore,
        breakdown:    user.lifeScoreBreakdown,
        rank:         rankLabel,
        percentile,
        currentStreak: user.currentStreak,
        longestStreak: user.longestStreak,
        level:        user.level,
        levelTitle:   user.levelTitle,
        totalPoints:  user.totalPoints,
      },
    })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────
// GET /api/users (admin only)
// ─────────────────────────────────────────────
exports.getAllUsers = async (req, res, next) => {
  try {
    const page  = Math.max(1, parseInt(req.query.page)  || 1)
    const limit = Math.min(50, parseInt(req.query.limit) || 20)
    const search = req.query.search || ''

    const query = { isActive: true }
    if (search) {
      query.$or = [
        { empId: { $regex: search, $options: 'i' } },
        { name:  { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ]
    }

    const [users, total] = await Promise.all([
      User.find(query)
        .select('empId name email department lifeScore level levelTitle currentStreak wallet.balance role createdAt')
        .sort({ lifeScore: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      User.countDocuments(query),
    ])

    res.json({
      success: true,
      data: users,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    })
  } catch (err) { next(err) }
}
