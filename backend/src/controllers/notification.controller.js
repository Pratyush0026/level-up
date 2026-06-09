const Notification = require('../models/Notification.model')
const logger = require('../config/logger')

// ─────────────────────────────────────────────
// GET /api/notifications
// ─────────────────────────────────────────────
exports.getNotifications = async (req, res, next) => {
  try {
    const notifications = await Notification.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean()

    res.json({
      success: true,
      data: notifications,
    })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────
// POST /api/notifications/read-all
// ─────────────────────────────────────────────
exports.readAll = async (req, res, next) => {
  try {
    await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true })
    res.json({
      success: true,
      message: 'All notifications marked as read',
    })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────
// Helper function to create notification dynamically
// ─────────────────────────────────────────────
exports.createNotification = async (userId, data) => {
  try {
    const notif = await Notification.create({
      user: userId,
      title: data.title,
      desc: data.desc,
      icon: data.icon || 'icon-bell-alt',
      emoji: data.emoji || '🔔',
      bg: data.bg || '#F1F9F3',
    })
    return notif
  } catch (err) {
    logger.error(`[NOTIFICATION] Failed to create: ${err.message}`)
    return null
  }
}
