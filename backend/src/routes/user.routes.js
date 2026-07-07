const router = require('express').Router()
const userController = require('../controllers/user.controller')
const { protect, adminOnly } = require('../middleware/auth.middleware')
const { body } = require('express-validator')
const validate = require('../middleware/validate')

const updateRules = [
  body('name').optional().isLength({ min: 2, max: 100 }).trim(),
  body('age').optional().isInt({ min: 18, max: 70 }),
  body('department').optional().trim().isLength({ max: 100 }),
  body('email').optional().isEmail().normalizeEmail().withMessage('Valid email required'),
  body('gender').optional().isIn(['male', 'female', 'other', 'prefer_not_to_say']).withMessage('Invalid gender'),
]

const preferencesRules = [
  body('categories').optional().isArray().withMessage('categories must be an array'),
  body('categories.*').isString(),
  body('financialGoal')
    .optional({ nullable: true })
    .isIn(['save_more', 'pay_off_loans', 'grow_investments', 'exploring'])
    .withMessage('Invalid financialGoal'),
]

router.get('/me',          protect, userController.getMe)
router.put('/me',          protect, updateRules, validate, userController.updateMe)
router.patch('/preferences', protect, preferencesRules, validate, userController.updatePreferences)
router.get('/me/stats',    protect, userController.getMyStats)

// Admin routes
router.get('/',          protect, adminOnly, userController.getAllUsers)

module.exports = router
