const jwt = require('jsonwebtoken')
const User = require('../models/User.model')
const logger = require('../config/logger')

const JWT_SECRET = process.env.JWT_SECRET || 'levelup_dev_secret_change_in_prod'

/**
 * Protects routes — verifies JWT and attaches req.user
 */
exports.protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization
    if (!header || !header.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Access token required' })
    }

    const token = header.split(' ')[1]
    let decoded

    try {
      decoded = jwt.verify(token, JWT_SECRET)
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ success: false, message: 'Token expired', code: 'TOKEN_EXPIRED' })
      }
      return res.status(401).json({ success: false, message: 'Invalid token' })
    }

    // Fetch fresh user from DB (catches deactivated accounts)
    const user = await User.findOne({ empId: decoded.empId, isActive: true })
      .select('-__v')
      .lean()

    if (!user) {
      return res.status(401).json({ success: false, message: 'User not found or deactivated' })
    }

    req.user = user
    next()
  } catch (err) {
    logger.error(`Auth middleware error: ${err.message}`)
    next(err)
  }
}

/**
 * Admin-only guard — must be used after protect()
 */
exports.adminOnly = (req, res, next) => {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Admin access required' })
  }
  next()
}

/**
 * Optional auth — attaches user if token present, doesn't fail if missing
 */
exports.optionalAuth = async (req, res, next) => {
  try {
    const header = req.headers.authorization
    if (!header || !header.startsWith('Bearer ')) return next()

    const token = header.split(' ')[1]
    const decoded = jwt.verify(token, JWT_SECRET)
    const user = await User.findOne({ empId: decoded.empId, isActive: true }).lean()
    if (user) req.user = user
    next()
  } catch {
    next() // silently skip if token invalid
  }
}
