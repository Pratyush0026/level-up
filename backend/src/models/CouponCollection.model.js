const mongoose = require('mongoose')

// Records when a user collects (copies) a coupon code from the Home
// screen's "Coupons for you" carousel — feeds the Profile tab's
// "Availed benefits" history alongside HealthBenefitRequest.
const couponCollectionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  couponId: { type: String, required: true },
  brand: { type: String, required: true },
  code: { type: String, required: true },
  description: { type: String, required: true },
  category: { type: String, required: true },
}, {
  timestamps: { createdAt: true, updatedAt: false },
})

// One collection record per user per coupon — re-copying the same code
// shouldn't spam the history or fire a second notification.
couponCollectionSchema.index({ user: 1, couponId: 1 }, { unique: true })

module.exports = mongoose.model('CouponCollection', couponCollectionSchema)
