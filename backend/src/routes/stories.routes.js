const router = require('express').Router()
const storiesController = require('../controllers/stories.controller')
const { protect } = require('../middleware/auth.middleware')

router.get('/wrapped', protect, storiesController.getWrapped)

module.exports = router
