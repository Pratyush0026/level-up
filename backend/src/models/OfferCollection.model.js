const mongoose = require('mongoose')

// Records when a user avails a personalized brand offer from the Home
// screen's "Personalized Benefits" card or its full "View all" page —
// feeds the Profile tab's "Availed benefits" history alongside
// CouponCollection and HealthBenefitRequest. Mirrors CouponCollection's
// shape/intent exactly; kept as its own model rather than reusing
// CouponCollection because offers have no redemption code to store.
const offerCollectionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  offerId: { type: String, required: true },
  brand: { type: String, required: true },
  title: { type: String, required: true },
  subtitle: { type: String, required: true },
  category: { type: String, required: true },
}, {
  timestamps: { createdAt: true, updatedAt: false },
})

// One collection record per user per offer — availing the same offer
// twice shouldn't spam the history or fire a second notification.
offerCollectionSchema.index({ user: 1, offerId: 1 }, { unique: true })

module.exports = mongoose.model('OfferCollection', offerCollectionSchema)
