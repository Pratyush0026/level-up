/**
 * rewards.routes.js
 * Mount in your main Express app as:
 *   app.use('/api/rewards', require('./routes/rewards.routes'))
 *
 * Place in: backend/src/routes/rewards.routes.js
 */

const express = require('express')
const router  = express.Router()

const { protect: authenticate } = require('../middleware/auth.middleware')
const {
  getLeaderboard,
  getBadges,
  redeem,
} = require('../controllers/rewards.controller')

// All rewards endpoints require a valid JWT
router.use(authenticate)

// GET  /api/rewards/leaderboard?type=life-score&limit=20
router.get('/leaderboard', getLeaderboard)

// GET  /api/rewards/badges
router.get('/badges', getBadges)

// POST /api/rewards/redeem  { subscriptionId }
router.post('/redeem', redeem)

module.exports = router