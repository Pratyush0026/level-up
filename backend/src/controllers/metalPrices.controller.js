/**
 * metalPrices.controller.js
 * Handles: gold/silver rate tracking and the user's own gold holdings.
 */

const User = require('../models/User.model')
const { getMetalRates } = require('../services/metalPrices')

// ─────────────────────────────────────────────
// GET /api/metal-prices/rates
// ─────────────────────────────────────────────
exports.getRates = async (req, res, next) => {
  try {
    const rates = await getMetalRates()
    res.json({ success: true, ...rates })
  } catch (err) {
    // Free upstream rate sources can go down — degrade honestly rather
    // than crash the page or invent a number.
    res.status(503).json({
      success: false,
      message: 'Gold/silver rates are temporarily unavailable. Please try again shortly.',
    })
  }
}

// ─────────────────────────────────────────────
// GET /api/metal-prices/journey
// The user's own gold holdings — real fields, default zero since this
// app has no buy-gold flow yet. Current value is computed live so it's
// never a stale/fabricated number once holdings do exist.
// ─────────────────────────────────────────────
exports.getGoldJourney = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('goldHoldingsGrams goldInvestedAmount').lean()
    const rates = await getMetalRates().catch(() => null)

    const holdingsGrams = user.goldHoldingsGrams || 0
    const investedAmount = user.goldInvestedAmount || 0
    const currentValue = rates ? Math.round(holdingsGrams * rates.gold.pricePerGram) : null
    const gainAmount = currentValue != null ? currentValue - investedAmount : null
    const gainPercent = currentValue != null && investedAmount > 0
      ? Math.round(((currentValue - investedAmount) / investedAmount) * 10000) / 100
      : null

    res.json({
      success: true,
      holdingsGrams,
      investedAmount,
      currentValue,
      gainAmount,
      gainPercent,
      ratesAvailable: !!rates,
    })
  } catch (err) { next(err) }
}
