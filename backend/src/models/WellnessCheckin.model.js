const mongoose = require('mongoose')

// One daily mood check-in per user — powers the Wellness tab's "How are
// you feeling today?" survey and feeds the Energy Trend chart.
const wellnessCheckinSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  // Normalized to midnight so {user, date} uniquely identifies "today".
  date: {
    type: Date,
    required: true,
  },
  mood: {
    type: String,
    enum: ['bad', 'low', 'okay', 'good', 'great'],
    required: true,
  },
}, {
  timestamps: { createdAt: true, updatedAt: false },
})

// Enforces "once per day" server-side, not just in the UI.
wellnessCheckinSchema.index({ user: 1, date: 1 }, { unique: true })

module.exports = mongoose.model('WellnessCheckin', wellnessCheckinSchema)
