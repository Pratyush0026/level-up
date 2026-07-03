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
  getRecommendations,
  getOffers,
  getCoupons,
} = require('../controllers/benefits.controller')

// All benefits endpoints require a valid JWT
router.use(authenticate)

// GET /api/benefits — all available benefits
router.get('/', getAllBenefits)

// GET /api/benefits/recommendations — AI cross-sell suggestions
router.get('/recommendations', getRecommendations)

// GET /api/benefits/offers — personalized brand offers for the Home screen
router.get('/offers', getOffers)

// GET /api/benefits/coupons — personalized coupon codes for the Home screen
router.get('/coupons', getCoupons)

module.exports = router
