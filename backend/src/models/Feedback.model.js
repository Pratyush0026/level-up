const mongoose = require('mongoose')

// One feedback submission per user per calendar month — `month` is a
// server-computed 'YYYY-MM' key (never client-supplied), enforced unique
// per user so "once a month" is a real DB constraint, not just a UI rule.
const feedbackSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  month: { type: String, required: true }, // e.g. '2026-07'
  sentiment: { type: String, enum: ['positive', 'negative'], required: true },
  comment: { type: String, trim: true, maxlength: 500, default: '' },
}, {
  timestamps: { createdAt: true, updatedAt: false },
})

feedbackSchema.index({ user: 1, month: 1 }, { unique: true })

module.exports = mongoose.model('Feedback', feedbackSchema)
