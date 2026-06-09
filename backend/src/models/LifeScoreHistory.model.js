const mongoose = require('mongoose')

const lifeScoreHistorySchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  empId: {
    type: String,
    required: true,
    uppercase: true,
  },
  date: {
    type: Date,
    required: true,
  },
  score: {
    type: Number,
    required: true,
    min: 0,
    max: 1000,
  },
  breakdown: {
    work:        { type: Number, default: 0 },
    recognition: { type: Number, default: 0 },
    benefits:    { type: Number, default: 0 },
    wellness:    { type: Number, default: 0 },
  },
  // What triggered this snapshot
  trigger: {
    type: String,
    enum: ['task_complete', 'login', 'benefit_used', 'wallet_activity', 'daily_cron', 'manual'],
    default: 'daily_cron',
  },
}, {
  timestamps: { createdAt: true, updatedAt: false },
})

// One snapshot per user per day
lifeScoreHistorySchema.index({ user: 1, date: 1 }, { unique: true })
// Auto-delete records older than 90 days
lifeScoreHistorySchema.index({ date: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 })

module.exports = mongoose.model('LifeScoreHistory', lifeScoreHistorySchema)
