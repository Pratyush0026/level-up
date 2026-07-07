const mongoose = require('mongoose')

// Stores every health-benefit form submission from the Wellness tab
// (Cult Fit membership, health checkup, dentist appointment, ...).
// `formData` is intentionally Mixed — each benefit in
// healthBenefits.controller.js declares its own field schema, and that
// schema (not this model) is what's validated against on submit, so this
// stays a deliberate flexible-shape choice rather than an unchecked one.
const healthBenefitRequestSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  benefitId: { type: String, required: true },
  benefitTitle: { type: String, required: true },
  category: { type: String, required: true },
  formData: { type: mongoose.Schema.Types.Mixed, required: true },
  status: { type: String, enum: ['submitted'], default: 'submitted' },
}, {
  timestamps: { createdAt: true, updatedAt: false },
})

healthBenefitRequestSchema.index({ user: 1, createdAt: -1 })

module.exports = mongoose.model('HealthBenefitRequest', healthBenefitRequestSchema)
