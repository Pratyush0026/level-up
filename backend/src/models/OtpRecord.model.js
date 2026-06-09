const mongoose = require('mongoose')

const otpSchema = new mongoose.Schema({
  empId: {
    type: String,
    required: true,
    uppercase: true,
    trim: true,
    index: true,
  },
  otp: {
    type: String,
    required: true,
  },
  attempts: {
    type: Number,
    default: 0,
    max: 3,
  },
  purpose: {
    type: String,
    enum: ['login', 'register', 'withdraw'],
    default: 'login',
  },
  // TTL index — MongoDB auto-deletes this doc after 5 minutes
  expiresAt: {
    type: Date,
    required: true,
    default: () => new Date(Date.now() + 5 * 60 * 1000),
  },
}, {
  timestamps: { createdAt: true, updatedAt: false },
})

// MongoDB TTL index — document auto-deleted when expiresAt passes
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })
// Ensures only one OTP per empId+purpose at a time
otpSchema.index({ empId: 1, purpose: 1 }, { unique: true })

module.exports = mongoose.model('OtpRecord', otpSchema)
