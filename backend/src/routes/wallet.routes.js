const router = require('express').Router()
const walletController = require('../controllers/wallet.controller')
const { protect } = require('../middleware/auth.middleware')
const { body } = require('express-validator')
const validate = require('../middleware/validate')

const orderRules = [
  body('amount')
    .isFloat({ min: 1, max: 100000 })
    .withMessage('Amount must be between ₹1 and ₹1,00,000'),
]

const withdrawRules = [
  body('amount').isFloat({ min: 100 }).withMessage('Minimum withdrawal is ₹100'),
  body('bankAccount').notEmpty().withMessage('Bank account number required'),
  body('ifsc').matches(/^[A-Z]{4}0[A-Z0-9]{6}$/).withMessage('Invalid IFSC code'),
  body('accountHolderName').notEmpty().trim().withMessage('Account holder name required'),
]

const autoDepositRules = [
  body('enabled').isBoolean().withMessage('enabled must be true or false'),
  body('amount').optional({ values: 'falsy' }).isFloat({ min: 100 }).withMessage('Minimum auto-deposit amount is ₹100'),
]

router.get('/balance',              protect, walletController.getBalance)
router.get('/loan-offers',          protect, walletController.getLoanOffers)
router.get('/quick-limits',         protect, walletController.getQuickLimits)
router.get('/transactions',         protect, walletController.getTransactions)
router.post('/razorpay/order',      protect, orderRules, validate, walletController.createOrder)
router.post('/razorpay/verify',     protect, walletController.verifyPayment)
router.post('/withdraw',            protect, withdrawRules, validate, walletController.withdraw)
router.post('/apply-loan',          protect, walletController.applyLoan)
router.patch('/auto-deposit',       protect, autoDepositRules, validate, walletController.updateAutoDeposit)

module.exports = router
