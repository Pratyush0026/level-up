/**
 * feedback.controller.js
 * The "how's your experience" prompt — shown once after finishing the
 * monthly Stories/Wrapped recap, or on demand from Profile > Feedback.
 * Limited to one submission per user per calendar month, enforced by a
 * unique index on {user, month} in Feedback.model.js, not just checked here.
 */

const Feedback = require('../models/Feedback.model')
const { createNotification } = require('./notification.controller')

function currentMonthKey() {
  return new Date().toISOString().slice(0, 7) // 'YYYY-MM'
}

// ─────────────────────────────────────────────────────────
// GET /api/feedback/status
// Tells the frontend whether to show the prompt at all this month —
// checked both before the auto-popup (after Stories) and before opening
// the Profile menu entry (which shows a toast instead if already done).
// ─────────────────────────────────────────────────────────
exports.getStatus = async (req, res, next) => {
  try {
    const month = currentMonthKey()
    const existing = await Feedback.findOne({ user: req.user._id, month }).select('sentiment createdAt').lean()

    res.json({
      success: true,
      month,
      hasSubmittedThisMonth: Boolean(existing),
      submittedAt: existing?.createdAt ?? null,
    })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────────────────
// POST /api/feedback  { sentiment, comment? }
// ─────────────────────────────────────────────────────────
exports.submitFeedback = async (req, res, next) => {
  try {
    const { sentiment, comment } = req.body

    if (!['positive', 'negative'].includes(sentiment)) {
      return res.status(400).json({ success: false, message: 'sentiment must be "positive" or "negative"' })
    }

    const month = currentMonthKey()

    try {
      await Feedback.create({
        user: req.user._id,
        month,
        sentiment,
        comment: typeof comment === 'string' ? comment.trim().slice(0, 500) : '',
      })
    } catch (err) {
      // Unique-index violation — someone already submitted this month
      // (e.g. a second tab, or a race between the auto-popup and Profile).
      if (err.code === 11000) {
        return res.status(409).json({ success: false, message: 'Feedback already submitted this month' })
      }
      throw err
    }

    await createNotification(req.user._id, {
      title: 'Thanks for your feedback! 💬',
      desc: 'We read every response — it genuinely shapes what we build next.',
      icon: 'icon-bell-alt',
      emoji: '💬',
      bg: '#EEEFFF',
    })

    res.json({ success: true, message: 'Feedback submitted' })
  } catch (err) { next(err) }
}
