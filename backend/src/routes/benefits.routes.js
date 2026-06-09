const router = require('express').Router()
const { protect } = require('../middleware/auth.middleware')

// Static benefits catalog — replace with DB in production
const BENEFITS = [
  { id: 'loans',       category: 'financial', title: 'Loans',          icon: 'loan',      description: 'Personal, home & auto loans at best rates', route: '/loan-offers' },
  { id: 'salary_adv',  category: 'financial', title: 'Salary Advance', icon: 'salary',    description: 'Get up to 3 months salary in advance', route: '/loan-offers' },
  { id: 'coupons',     category: 'lifestyle', title: 'Coupons',        icon: 'coupon',    description: 'Exclusive discounts on 500+ brands', route: '/benefits-plus' },
  { id: 'healthcare',  category: 'wellness',  title: 'Healthcare',     icon: 'health',    description: 'Health insurance & telemedicine access', route: '/benefits-plus' },
  { id: 'learning',    category: 'growth',    title: 'Learning',       icon: 'learning',  description: 'Upskill with 1000+ online courses', route: '/benefits-plus' },
  { id: 'insurance',   category: 'financial', title: 'Insurance',      icon: 'insurance', description: 'Life, health & accident coverage', route: '/benefits-plus' },
]

// GET /api/benefits — all available benefits
router.get('/', protect, (req, res) => {
  res.json({ success: true, benefits: BENEFITS })
})

// GET /api/benefits/recommendations — AI cross-sell suggestions
router.get('/recommendations', protect, (req, res) => {
  // TODO: Replace with ML-based recommendations using user behavior
  const recommendations = [
    {
      id: 'rec_1',
      benefit: BENEFITS.find(b => b.id === 'insurance'),
      reason: 'Loan users often benefit from insurance coverage',
      savingsPotential: '₹5,000/year',
    },
    {
      id: 'rec_2',
      benefit: BENEFITS.find(b => b.id === 'learning'),
      reason: 'Top performers in your department use learning credits',
      savingsPotential: '₹3,200/year',
    },
    {
      id: 'rec_3',
      benefit: BENEFITS.find(b => b.id === 'coupons'),
      reason: 'Unused coupon value detected in your account',
      savingsPotential: '₹1,200/month',
    },
  ]
  res.json({ success: true, recommendations })
})

module.exports = router
