const router = require('express').Router()
const taskController = require('../controllers/task.controller')
const { protect, adminOnly } = require('../middleware/auth.middleware')
const { body } = require('express-validator')
const validate = require('../middleware/validate')

const completeRules = [
  body('achievement').notEmpty().trim().isLength({ max: 300 }).withMessage('Achievement is required'),
  body('outcome').notEmpty().trim().withMessage('Outcome is required'),
  body('timeSpent').notEmpty().withMessage('Time spent is required'),
  body('impact').isIn(['low', 'medium', 'high', 'very_high']).withMessage('Valid impact level required'),
]

const createRules = [
  body('title').notEmpty().trim().isLength({ max: 120 }).withMessage('Task title required'),
  body('rewardAmount').isFloat({ min: 0 }).withMessage('Reward amount must be a positive number'),
  body('category').isIn(['performance','learning','wellness','engagement','financial']).withMessage('Invalid category'),
]

router.get('/',               protect,              taskController.getMyTasks)
router.get('/stats',          protect, adminOnly,   taskController.getAdminStats)
router.get('/:id',            protect,              taskController.getTask)
router.post('/:id/complete',  protect, completeRules, validate, taskController.completeTask)
router.post('/',              protect, adminOnly, createRules, validate, taskController.createTask)

module.exports = router
