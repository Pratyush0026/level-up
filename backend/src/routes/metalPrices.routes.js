/**
 * metalPrices.routes.js
 * Mount in your main Express app as:
 *   app.use('/api/metal-prices', require('./routes/metalPrices.routes'))
 *
 * Place in: backend/src/routes/metalPrices.routes.js
 */

const express = require('express')
const router = express.Router()

const { protect: authenticate } = require('../middleware/auth.middleware')
const { getRates, getGoldJourney } = require('../controllers/metalPrices.controller')

router.use(authenticate)

// GET /api/metal-prices/rates — today's gold/silver rates + short history
router.get('/rates', getRates)

// GET /api/metal-prices/journey — the user's own gold holdings + live value
router.get('/journey', getGoldJourney)

module.exports = router
