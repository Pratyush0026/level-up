const router = require('express').Router()
const healthBenefitsController = require('../controllers/healthBenefits.controller')
const { protect } = require('../middleware/auth.middleware')

router.get('/',             protect, healthBenefitsController.getBenefits)
router.post('/:id/request', protect, healthBenefitsController.submitRequest)

module.exports = router
