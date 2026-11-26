const router = require('express').Router()
const taxFilingController = require('../controllers/taxFiling.controller')
const { protect } = require('../middleware/auth.middleware')

router.post('/request', protect, taxFilingController.submitRequest)

module.exports = router
