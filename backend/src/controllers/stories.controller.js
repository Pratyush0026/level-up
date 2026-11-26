const { buildMonthlyWrapped } = require('../services/monthlyWrapped')

// ─────────────────────────────────────────────────────────
// GET /api/stories/wrapped
// Real, DB-derived monthly activity counts backing the Stories/Wrapped
// slides — not AI-generated, so no rate limit needed (same reasoning as
// insights.controller.js's getHiddenMoney).
// ─────────────────────────────────────────────────────────
exports.getWrapped = async (req, res, next) => {
  try {
    const wrapped = await buildMonthlyWrapped(req.user._id)
    res.json({ success: true, ...wrapped })
  } catch (err) { next(err) }
}
