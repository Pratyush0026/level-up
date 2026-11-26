const mongoose = require('mongoose')

// Stores every "File ITR" form submission from the Money tab — mirrors
// HealthBenefitRequest's shape/intent exactly. No real e-filing/CA backend
// exists yet (see taxFiling.controller.js), so this is what makes tax
// filing a real, queryable activity signal instead of vanishing into a
// frontend-only setTimeout.
const taxFilingRequestSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  financialYear: { type: String, required: true },
  employmentType: { type: String, required: true },
  annualIncome: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ['submitted'], default: 'submitted' },
}, {
  timestamps: { createdAt: true, updatedAt: false },
})

taxFilingRequestSchema.index({ user: 1, createdAt: -1 })

module.exports = mongoose.model('TaxFilingRequest', taxFilingRequestSchema)
