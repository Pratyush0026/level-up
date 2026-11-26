/**
 * taxFiling.controller.js
 * The "File ITR" form on the Money tab (TaxFilingPage). Like health
 * benefits, no real e-filing/CA backend exists yet — this just turns the
 * submission into a real, queryable record instead of a frontend-only
 * setTimeout, so it counts as a genuine activity signal (see
 * services/activitySnapshot.js) instead of vanishing on submit.
 *
 * Deliberately does NOT persist PAN/email/mobile/full name — those only
 * matter for a real CA follow-up call this app doesn't make, and this
 * codebase has no field-level encryption anywhere, so there's no reason to
 * hold onto that PII once the (simulated) request has been accepted.
 */

const TaxFilingRequest = require('../models/TaxFilingRequest.model')
const { createNotification } = require('./notification.controller')

const EMPLOYMENT_TYPES = ['Salaried', 'Self-employed', 'Business owner', 'Freelancer']

// ─────────────────────────────────────────────────────────
// POST /api/tax-filing/request  { financialYear, employmentType, annualIncome }
// ─────────────────────────────────────────────────────────
exports.submitRequest = async (req, res, next) => {
  try {
    const { financialYear, employmentType, annualIncome } = req.body

    if (!financialYear || typeof financialYear !== 'string') {
      return res.status(400).json({ success: false, message: 'financialYear is required' })
    }
    if (!EMPLOYMENT_TYPES.includes(employmentType)) {
      return res.status(400).json({ success: false, message: 'Invalid employmentType' })
    }
    if (typeof annualIncome !== 'number' || annualIncome <= 0) {
      return res.status(400).json({ success: false, message: 'annualIncome must be a positive number' })
    }

    await TaxFilingRequest.create({
      user: req.user._id,
      financialYear,
      employmentType,
      annualIncome,
    })

    await createNotification(req.user._id, {
      title: 'ITR filing request received! 📄',
      desc: `Our CA partner will reach out to complete your filing for ${financialYear}.`,
      icon: 'icon-offer',
      emoji: '📄',
      bg: '#ECF5FD',
    })

    res.json({ success: true, message: 'Tax filing request submitted' })
  } catch (err) { next(err) }
}
