const router = require('express').Router()
const wellnessController = require('../controllers/wellness.controller')
const { protect } = require('../middleware/auth.middleware')
const { body } = require('express-validator')
const validate = require('../middleware/validate')

const checkinRules = [
  body('mood').isIn(['bad', 'low', 'okay', 'good', 'great']).withMessage('Invalid mood value'),
]

router.get('/today',           protect, wellnessController.getToday)
router.get('/trend',           protect, wellnessController.getTrend)
router.get('/recommendations', protect, wellnessController.getRecommendations)
router.post('/checkin',        protect, checkinRules, validate, wellnessController.checkin)

module.exports = router
