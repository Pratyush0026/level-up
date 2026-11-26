const router = require('express').Router()
const insightsController = require('../controllers/insights.controller')
const { protect } = require('../middleware/auth.middleware')
const rateLimit = require('express-rate-limit')

const isDev = process.env.NODE_ENV === 'development' || !process.env.NODE_ENV

// Limit AI calls — expensive API
const aiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: isDev ? 1000 : 10,
  message: { success: false, message: 'Too many insight requests. Please try again in an hour.' },
})

router.get('/monthly',      protect, aiLimiter, insightsController.getMonthlyInsight)
// Not AI-generated (see insights.controller.js's getHiddenMoney) — real
// DB reads only, so it doesn't need the same expensive-API rate limit.
router.get('/hidden-money', protect, insightsController.getHiddenMoney)
router.get('/future-you',   protect, aiLimiter, insightsController.getFutureYou)
// Also not AI-generated — the cheap rule-based teaser shown on Home, so it
// can be called on every Home visit without eating into the future-you
// page's AI rate-limit budget.
router.get('/future-you/teaser', protect, insightsController.getFutureYouTeaser)

module.exports = router
