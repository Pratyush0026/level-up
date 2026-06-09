const router = require('express').Router()
const lifeScoreController = require('../controllers/lifeScore.controller')
const { protect } = require('../middleware/auth.middleware')

router.get('/',        protect, lifeScoreController.getLifeScore)
router.get('/history', protect, lifeScoreController.getHistory)

module.exports = router
