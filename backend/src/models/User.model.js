const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')

const walletSchema = new mongoose.Schema({
  balance:       { type: Number, default: 0, min: 0 },
  totalSaved:    { type: Number, default: 0 },
  cashbackEarned:{ type: Number, default: 0 },
  autoDeposit:   {
    enabled: { type: Boolean, default: false },
    amount:  { type: Number, default: 0 },
  },
}, { _id: false })

const lifeScoreBreakdownSchema = new mongoose.Schema({
  work:        { type: Number, default: 0, min: 0, max: 400 },
  recognition: { type: Number, default: 0, min: 0, max: 250 },
  benefits:    { type: Number, default: 0, min: 0, max: 200 },
  wellness:    { type: Number, default: 0, min: 0, max: 150 },
}, { _id: false })

const userSchema = new mongoose.Schema({
  // Identity
  empId: {
    type: String,
    required: [true, 'Employee ID is required'],
    unique: true,
    trim: true,
    uppercase: true,
  },
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    minlength: 2,
    maxlength: 100,
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    trim: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Invalid email format'],
  },
  phone: {
    type: String,
    required: [true, 'Phone is required'],
    trim: true,
    match: [/^[6-9]\d{9}$/, 'Invalid Indian phone number'],
  },
  gender: {
    type: String,
    enum: ['male', 'female', 'other', 'prefer_not_to_say'],
    required: true,
  },
  age: {
    type: Number,
    required: true,
    min: 18,
    max: 70,
  },
  avatar: {
    type: String,
    default: null, // URL to avatar image
  },
  department: {
    type: String,
    trim: true,
    default: '',
  },

  // Auth
  role: {
    type: String,
    enum: ['employee', 'admin'],
    default: 'employee',
  },
  isNewUser: {
    type: Boolean,
    default: true,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  lastLoginAt: {
    type: Date,
    default: null,
  },

  // Life Score
  lifeScore: {
    type: Number,
    default: 0,
    min: 0,
    max: 1000,
  },
  lifeScoreBreakdown: {
    type: lifeScoreBreakdownSchema,
    default: () => ({ work: 0, recognition: 0, benefits: 0, wellness: 0 }),
  },
  lifeScoreRank: {
    type: String,
    default: null, // e.g. "Top 18%"
  },

  // Streak
  currentStreak: { type: Number, default: 0 },
  longestStreak: { type: Number, default: 0 },
  lastActiveDate: { type: Date, default: null },

  // Level & gamification
  level: { type: Number, default: 1 },
  levelTitle: { type: String, default: 'Newcomer' },
  totalPoints: { type: Number, default: 0 },

  // Wallet
  wallet: {
    type: walletSchema,
    default: () => ({}),
  },

  // Onboarding
  onboardingCompleted: { type: Boolean, default: false },
  preferences: {
    notifications: { type: Boolean, default: true },
    theme: { type: String, default: 'light' },
  },
}, {
  timestamps: true, // adds createdAt, updatedAt automatically
  toJSON: {
    virtuals: true,
    transform(doc, ret) {
      delete ret.__v
      delete ret.id
      return ret
    },
  },
})

// ── Indexes ──
userSchema.index({ role: 1 })
userSchema.index({ lifeScore: -1 }) // for ranking queries

// ── Virtuals ──
userSchema.virtual('maskedPhone').get(function () {
  if (!this.phone) return null
  return this.phone.replace(/(\d{2})\d{6}(\d{2})/, '$1XXXXXX$2')
})

// ── Methods ──
userSchema.methods.updateStreak = function () {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  if (!this.lastActiveDate) {
    this.currentStreak = 1
    this.longestStreak = 1
  } else {
    const last = new Date(this.lastActiveDate)
    last.setHours(0, 0, 0, 0)
    const diff = Math.floor((today - last) / (1000 * 60 * 60 * 24))

    if (diff === 1) {
      this.currentStreak += 1
    } else if (diff > 1) {
      this.currentStreak = 1
    }
    // diff === 0 means already logged in today — no change

    if (this.currentStreak > this.longestStreak) {
      this.longestStreak = this.currentStreak
    }
  }

  this.lastActiveDate = today
}

userSchema.methods.getLevelInfo = function () {
  const pts = this.totalPoints
  if (pts >= 5000) return { level: 20, title: 'Legend' }
  if (pts >= 3500) return { level: 15, title: 'Elite Performer' }
  if (pts >= 2500) return { level: 12, title: 'Rising Star' }
  if (pts >= 1500) return { level: 8, title: 'Go-Getter' }
  if (pts >= 800)  return { level: 5, title: 'Momentum Builder' }
  if (pts >= 300)  return { level: 3, title: 'Explorer' }
  return { level: 1, title: 'Newcomer' }
}

// ── Pre-save hook — sync level on save ──
userSchema.pre('save', function (next) {
  const { level, title } = this.getLevelInfo()
  this.level = level
  this.levelTitle = title
  next()
})

module.exports = mongoose.model('User', userSchema)
