const jwt = require('jsonwebtoken')
const User = require('../models/User.model')
const OtpRecord = require('../models/OtpRecord.model')
const logger = require('../config/logger')

const JWT_SECRET         = process.env.JWT_SECRET         || 'levelup_dev_secret_change_in_prod'
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'levelup_refresh_dev'

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────

function generateOtp() {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

function generateTokens(user) {
  const payload = { id: user._id, empId: user.empId, name: user.name, role: user.role }

  const accessToken = jwt.sign(payload, JWT_SECRET, { expiresIn: '15m' })
  const refreshToken = jwt.sign(payload, JWT_REFRESH_SECRET, { expiresIn: '7d' })

  return { accessToken, refreshToken }
}

async function sendOtpToPhone(phone, otp) {
  // TODO: Replace with MSG91 or Twilio in production
  // Example MSG91 call would go here
  logger.info(`[OTP] → ${phone}: ${otp}`)
  return true
}

// ─────────────────────────────────────────────
// POST /api/auth/register
// ─────────────────────────────────────────────
exports.register = async (req, res, next) => {
  try {
    const { empId, phone, name, gender, age, email, department } = req.body

    // Check duplicate
    const existing = await User.findOne({ $or: [{ empId: empId?.toUpperCase() }, { email: email?.toLowerCase() }] })
    if (existing) {
      const field = existing.empId === empId?.toUpperCase() ? 'Employee ID' : 'Email'
      return res.status(409).json({ success: false, message: `${field} already registered` })
    }

    // Create user
    const user = await User.create({
      empId: empId.toUpperCase(),
      phone, name, gender,
      age: Number(age),
      email: email.toLowerCase(),
      department: department || '',
      isNewUser: true,
    })

    // Welcome Notification
    const { createNotification } = require('./notification.controller')
    await createNotification(user._id, {
      title: 'Welcome to LevelUp! 🎉',
      desc: 'Kickstart your journey by checking your onboarding settings.',
      icon: 'icon-badge',
      emoji: '🎉',
      bg: '#EDE0F8'
    })

    // Generate and store OTP
    const otp = generateOtp()
    await OtpRecord.findOneAndUpdate(
      { empId: user.empId, purpose: 'register' },
      { otp, expiresAt: new Date(Date.now() + 5 * 60 * 1000), attempts: 0 },
      { upsert: true, new: true }
    )

    await sendOtpToPhone(phone, otp)

    logger.info(`[REGISTER] New user: ${user.empId}`)

    res.status(201).json({
      success: true,
      message: 'Registered successfully. OTP sent to your phone.',
      maskedPhone: user.maskedPhone,
      empId: user.empId,
      ...(process.env.NODE_ENV === 'development' && { devOtp: otp }),
    })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────
// POST /api/auth/send-otp
// ─────────────────────────────────────────────
exports.sendOtp = async (req, res, next) => {
  try {
    const { empId } = req.body

    const user = await User.findOne({ empId: empId?.toUpperCase(), isActive: true })
    if (!user) {
      return res.status(404).json({ success: false, message: 'Employee not found. Please register first.' })
    }

    // Rate limit: check if OTP was sent in the last 60 seconds
    const recent = await OtpRecord.findOne({ empId: user.empId, purpose: 'login' })
    if (recent) {
      const secondsSinceCreated = (Date.now() - recent.createdAt) / 1000
      if (secondsSinceCreated < 60) {
        return res.status(429).json({
          success: false,
          message: `Please wait ${Math.ceil(60 - secondsSinceCreated)} seconds before requesting again`,
        })
      }
    }

    const otp = generateOtp()
    await OtpRecord.findOneAndUpdate(
      { empId: user.empId, purpose: 'login' },
      { otp, expiresAt: new Date(Date.now() + 5 * 60 * 1000), attempts: 0 },
      { upsert: true, new: true }
    )

    await sendOtpToPhone(user.phone, otp)

    res.json({
      success: true,
      message: 'OTP sent successfully',
      maskedPhone: user.maskedPhone,
      ...(process.env.NODE_ENV === 'development' && { devOtp: otp }),
    })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────
// POST /api/auth/verify-otp
// ─────────────────────────────────────────────
exports.verifyOtp = async (req, res, next) => {
  try {
    const { empId, otp, purpose = 'login' } = req.body

    const record = await OtpRecord.findOne({ empId: empId?.toUpperCase(), purpose })
    if (!record) {
      return res.status(400).json({ success: false, message: 'OTP expired or not found. Please resend.' })
    }

    // Max attempts guard
    if (record.attempts >= 3) {
      await OtpRecord.deleteOne({ _id: record._id })
      return res.status(429).json({ success: false, message: 'Too many wrong attempts. Please request a new OTP.' })
    }

    // Wrong OTP
    if (record.otp !== otp) {
      await OtpRecord.findByIdAndUpdate(record._id, { $inc: { attempts: 1 } })
      const attemptsLeft = 3 - (record.attempts + 1)
      return res.status(400).json({
        success: false,
        message: `Invalid OTP. ${attemptsLeft} attempt${attemptsLeft !== 1 ? 's' : ''} remaining.`,
        attemptsLeft,
      })
    }

    // ✅ OTP correct — clean up and login
    await OtpRecord.deleteOne({ _id: record._id })

    const user = await User.findOneAndUpdate(
      { empId: empId.toUpperCase() },
      { lastLoginAt: new Date() },
      { new: true }
    )

    // Update streak
    user.updateStreak()
    await user.save()

    const tokens = generateTokens(user)

    logger.info(`[LOGIN] ${user.empId} logged in`)

    res.json({
      success: true,
      message: 'Login successful',
      user: {
        _id:        user._id,
        empId:      user.empId,
        name:       user.name,
        email:      user.email,
        phone:      user.maskedPhone,
        role:       user.role,
        isNewUser:  user.isNewUser,
        lifeScore:  user.lifeScore,
        level:      user.level,
        levelTitle: user.levelTitle,
        totalPoints:user.totalPoints,
        currentStreak: user.currentStreak,
        avatar:     user.avatar,
        onboardingCompleted: user.onboardingCompleted,
      },
      ...tokens,
    })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────
// POST /api/auth/refresh
// ─────────────────────────────────────────────
exports.refreshToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.body
    if (!refreshToken) {
      return res.status(401).json({ success: false, message: 'Refresh token required' })
    }

    let decoded
    try {
      decoded = jwt.verify(refreshToken, JWT_REFRESH_SECRET)
    } catch {
      return res.status(401).json({ success: false, message: 'Invalid or expired refresh token' })
    }

    const user = await User.findOne({ empId: decoded.empId, isActive: true })
    if (!user) {
      return res.status(401).json({ success: false, message: 'User not found' })
    }

    const tokens = generateTokens(user)
    res.json({ success: true, ...tokens })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────
// POST /api/auth/logout
// ─────────────────────────────────────────────
exports.logout = async (req, res, next) => {
  try {
    // In production: add refresh token to a blocklist (Redis)
    res.json({ success: true, message: 'Logged out successfully' })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────
// POST /api/auth/complete-onboarding
// ─────────────────────────────────────────────
exports.completeOnboarding = async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.user._id, {
      isNewUser: false,
      onboardingCompleted: true,
    })
    res.json({ success: true, message: 'Onboarding complete' })
  } catch (err) { next(err) }
}
