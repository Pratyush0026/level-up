const router = require('express').Router()
const rateLimit = require('express-rate-limit')
const { body } = require('express-validator')
const authController = require('../controllers/auth.controller')
const { protect } = require('../middleware/auth.middleware')
const validate = require('../middleware/validate')

const isDev = process.env.NODE_ENV === 'development' || !process.env.NODE_ENV

// Rate limiters
const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: isDev ? 1000 : 5,
  message: { success: false, message: 'Too many OTP requests. Try again in 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
})

const authLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: isDev ? 1000 : 20,
  message: { success: false, message: 'Too many requests. Please try again later.' },
})

// Validators
const registerRules = [
  body('empId').notEmpty().trim().withMessage('Employee ID is required'),
  body('name').isLength({ min: 2, max: 100 }).trim().withMessage('Name must be 2–100 characters'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('phone').matches(/^[6-9]\d{9}$/).withMessage('Valid 10-digit Indian mobile number required'),
  body('gender').isIn(['male', 'female', 'other', 'prefer_not_to_say']).withMessage('Invalid gender'),
  body('age').isInt({ min: 18, max: 70 }).withMessage('Age must be between 18 and 70'),
]

const sendOtpRules = [
  body('empId').notEmpty().trim().withMessage('Employee ID is required'),
]

const verifyOtpRules = [
  body('empId').notEmpty().trim().withMessage('Employee ID is required'),
  body('otp').isLength({ min: 6, max: 6 }).isNumeric().withMessage('OTP must be 6 digits'),
]

// Routes
router.post('/register',            authLimiter,  registerRules,   validate, authController.register)
router.post('/send-otp',            otpLimiter,   sendOtpRules,    validate, authController.sendOtp)
router.post('/verify-otp',          otpLimiter,   verifyOtpRules,  validate, authController.verifyOtp)
router.post('/refresh',             authLimiter,  authController.refreshToken)
router.post('/logout',              protect,      authController.logout)
router.post('/complete-onboarding', protect,      authController.completeOnboarding)

module.exports = router
