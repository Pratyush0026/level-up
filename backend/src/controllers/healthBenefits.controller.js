/**
 * healthBenefits.controller.js
 * The "Recommended for you" health-benefit carousel + the "Full body
 * health checkup" card on the Wellness tab.
 *
 * Every benefit type (gym membership, health checkup, dentist visit, ...)
 * needs different details from the user, but they all go through the SAME
 * generic request flow: each catalog entry below declares its own
 * `fields` schema, the frontend renders whatever fields that entry asks
 * for, and this controller validates against that same schema before
 * storing the submission. Adding a new benefit type is a catalog entry,
 * not a new form component or a new endpoint.
 */

const HealthBenefitRequest = require('../models/HealthBenefitRequest.model')
const { createNotification } = require('./notification.controller')

const HEALTH_BENEFITS = [
  {
    id: 'cultfit_membership',
    title: 'Cult Fit',
    discountLabel: '20% Off',
    category: 'Fitness',
    image: 'cultfit',
    formTitle: 'Cult Fit membership',
    formIntro: 'Share your details and our fitness partner will set up your membership.',
    submitLabel: 'Request membership',
    fields: [
      { name: 'fullName', label: 'Full name', type: 'text', required: true },
      { name: 'phone', label: 'Mobile number', type: 'tel', required: true },
      { name: 'preferredCenter', label: 'Preferred center / location', type: 'text', required: true },
      { name: 'planDuration', label: 'Membership duration', type: 'select', required: true, options: ['1 month', '3 months', '6 months', '12 months'] },
      { name: 'preferredStartDate', label: 'Preferred start date', type: 'date', required: true },
    ],
  },
  {
    id: 'health_checkup',
    title: 'Health Checkup',
    discountLabel: 'Free',
    category: 'Preventive care',
    image: 'healthcheckup',
    formTitle: 'Full body health checkup',
    formIntro: 'Comprehensive tests at reasonable rates — our partner lab will confirm your slot.',
    submitLabel: 'Book checkup',
    fields: [
      { name: 'fullName', label: 'Full name', type: 'text', required: true },
      { name: 'phone', label: 'Mobile number', type: 'tel', required: true },
      { name: 'age', label: 'Age', type: 'number', required: true },
      { name: 'gender', label: 'Gender', type: 'select', required: true, options: ['Male', 'Female', 'Other'] },
      { name: 'preferredDate', label: 'Preferred date', type: 'date', required: true },
      { name: 'preferredSlot', label: 'Preferred time slot', type: 'select', required: true, options: ['Morning (7-10am)', 'Midday (10am-1pm)', 'Evening (5-8pm)'] },
      { name: 'notes', label: 'Anything we should know? (optional)', type: 'textarea', required: false },
    ],
  },
  {
    id: 'dentist_appointment',
    title: 'Dentist Visit',
    discountLabel: '15% Off',
    category: 'Dental care',
    image: 'dentist',
    formTitle: 'Dentist appointment',
    formIntro: "Tell us what you need and we'll book you in with a partner clinic.",
    submitLabel: 'Book appointment',
    fields: [
      { name: 'fullName', label: 'Full name', type: 'text', required: true },
      { name: 'phone', label: 'Mobile number', type: 'tel', required: true },
      { name: 'reason', label: 'Reason for visit', type: 'select', required: true, options: ['Routine checkup', 'Tooth pain', 'Cleaning', 'Other'] },
      { name: 'preferredDate', label: 'Preferred date', type: 'date', required: true },
    ],
  },
]

function findBenefit(id) {
  return HEALTH_BENEFITS.find((b) => b.id === id)
}

function validateFormData(benefit, formData) {
  for (const field of benefit.fields) {
    const value = formData?.[field.name]
    const isEmpty = value === undefined || value === null || String(value).trim() === ''

    if (field.required && isEmpty) return `${field.label} is required`
    if (field.type === 'select' && !isEmpty && !field.options.includes(value)) {
      return `Invalid value for ${field.label}`
    }
  }
  return null
}

// ─────────────────────────────────────────────
// GET /api/health-benefits — carousel catalog, form schema included
// ─────────────────────────────────────────────
exports.getBenefits = (req, res) => {
  res.json({ success: true, benefits: HEALTH_BENEFITS })
}

// ─────────────────────────────────────────────
// POST /api/health-benefits/:id/request  { formData }
// ─────────────────────────────────────────────
exports.submitRequest = async (req, res, next) => {
  try {
    const benefit = findBenefit(req.params.id)
    if (!benefit) {
      return res.status(404).json({ success: false, message: 'Unknown benefit' })
    }

    const validationError = validateFormData(benefit, req.body.formData)
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError })
    }

    await HealthBenefitRequest.create({
      user: req.user._id,
      benefitId: benefit.id,
      benefitTitle: benefit.title,
      category: benefit.category,
      formData: req.body.formData,
    })

    await createNotification(req.user._id, {
      title: `${benefit.title} requested! 🩺`,
      desc: `We've received your ${benefit.title.toLowerCase()} request — our partner will reach out shortly.`,
      icon: 'icon-offer',
      emoji: '🩺',
      bg: '#F1F9F3',
    })

    res.json({
      success: true,
      message: `${benefit.title} request submitted — our partner will reach out shortly.`,
    })
  } catch (err) { next(err) }
}
