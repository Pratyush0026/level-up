/**
 * benefits.routes.js
 * Mount in your main Express app as:
 *   app.use('/api/benefits', require('./routes/benefits.routes'))
 *
 * Place in: backend/src/routes/benefits.routes.js
 */

const express = require('express')
const router = express.Router()

const { protect: authenticate } = require('../middleware/auth.middleware')
const {
  getAllBenefits,
  getPreferenceOptions,
  getRecommendations,
  getOffers,
  getCoupons,
  getExpiringCoupons,
  collectCoupon,
  availOffer,
  getAvailedBenefits,
} = require('../controllers/benefits.controller')

// All benefits endpoints require a valid JWT
router.use(authenticate)

// GET /api/benefits — all available benefits
router.get('/', getAllBenefits)

// GET /api/benefits/preference-options — category + financial-goal chips
// for the onboarding personalization screen and /preferences flow
router.get('/preference-options', getPreferenceOptions)

// GET /api/benefits/recommendations — AI cross-sell suggestions
router.get('/recommendations', getRecommendations)

// GET /api/benefits/offers — personalized brand offers for the Home screen
router.get('/offers', getOffers)

// GET /api/benefits/coupons — personalized coupon codes for the Home screen
router.get('/coupons', getCoupons)

// GET /api/benefits/coupons/expiring — coupons expiring within 7 days, for
// the "Expiring soon" card and its full "View all" page
router.get('/coupons/expiring', getExpiringCoupons)

// POST /api/benefits/coupons/:id/collect — record a coupon as collected
router.post('/coupons/:id/collect', collectCoupon)

// POST /api/benefits/offers/:id/avail — record a personalized offer as availed
router.post('/offers/:id/avail', availOffer)

// GET /api/benefits/availed — Profile tab's "Availed benefits" history
router.get('/availed', getAvailedBenefits)

module.exports = router
