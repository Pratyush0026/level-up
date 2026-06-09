const router = require('express').Router()
const notificationController = require('../controllers/notification.controller')
const { protect } = require('../middleware/auth.middleware')

router.get('/',         protect, notificationController.getNotifications)
router.post('/read-all', protect, notificationController.readAll)

module.exports = router
