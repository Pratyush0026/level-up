const router = require('express').Router()
const feedbackController = require('../controllers/feedback.controller')
const { protect } = require('../middleware/auth.middleware')

router.get('/status', protect, feedbackController.getStatus)
router.post('/',       protect, feedbackController.submitFeedback)

module.exports = router
