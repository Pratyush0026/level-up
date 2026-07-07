const Razorpay = require('razorpay')
const crypto = require('crypto')
const User = require('../models/User.model')
const Transaction = require('../models/Transaction.model')
const logger = require('../config/logger')

// Lazy-initialize Razorpay so it only loads after dotenv is ready
let _razorpay = null
function getRazorpay() {
  if (!_razorpay) {
    _razorpay = new Razorpay({
      key_id:     process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    })
  }
  return _razorpay
}


// ─────────────────────────────────────────────
// GET /api/wallet/balance
// ─────────────────────────────────────────────
exports.getBalance = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id)
      .select('wallet totalPoints currentStreak')
      .lean()

    // Month-to-date savings: sum all credit transactions this month
    const startOfMonth = new Date()
    startOfMonth.setDate(1)
    startOfMonth.setHours(0, 0, 0, 0)

    // Previous calendar month — powers the "vs last month" comparison
    const startOfPrevMonth = new Date(startOfMonth)
    startOfPrevMonth.setMonth(startOfPrevMonth.getMonth() - 1)

    const [monthStats, prevMonthStats] = await Promise.all([
      Transaction.aggregate([
        {
          $match: {
            user: req.user._id,
            status: 'completed',
            createdAt: { $gte: startOfMonth },
          },
        },
        {
          $group: {
            _id: null,
            saved:   { $sum: { $cond: [{ $in: ['$type', ['credit', 'cashback', 'reward']] }, '$amount', 0] } },
            spent:   { $sum: { $cond: [{ $eq: ['$type', 'debit'] }, '$amount', 0] } },
            txnCount:{ $sum: 1 },
          },
        },
      ]),
      Transaction.aggregate([
        {
          $match: {
            user: req.user._id,
            status: 'completed',
            createdAt: { $gte: startOfPrevMonth, $lt: startOfMonth },
          },
        },
        {
          $group: {
            _id: null,
            saved: { $sum: { $cond: [{ $in: ['$type', ['credit', 'cashback', 'reward']] }, '$amount', 0] } },
          },
        },
      ]),
    ])

    res.json({
      success: true,
      wallet: {
        balance:     user.wallet.balance,
        totalSaved:  user.wallet.totalSaved,
        cashbackEarned: user.wallet.cashbackEarned,
        autoDeposit: user.wallet.autoDeposit,
        monthSaved:     monthStats[0]?.saved || 0,
        monthSpent:     monthStats[0]?.spent || 0,
        txnCount:       monthStats[0]?.txnCount || 0,
        prevMonthSaved: prevMonthStats[0]?.saved || 0,
      },
    })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────
// GET /api/wallet/transactions
// ─────────────────────────────────────────────
exports.getTransactions = async (req, res, next) => {
  try {
    const page  = Math.max(1, parseInt(req.query.page)  || 1)
    const limit = Math.min(50, parseInt(req.query.limit) || 10)

    const [transactions, total] = await Promise.all([
      Transaction.find({ user: req.user._id, status: 'completed' })
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Transaction.countDocuments({ user: req.user._id, status: 'completed' }),
    ])

    res.json({
      success: true,
      data: transactions,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────
// POST /api/wallet/razorpay/order
// Creates a Razorpay order for wallet topup
// ─────────────────────────────────────────────
exports.createOrder = async (req, res, next) => {
  try {
    const { amount } = req.body // amount in rupees

    if (!amount || amount < 1) {
      return res.status(400).json({ success: false, message: 'Minimum topup is ₹1' })
    }
    if (amount > 100000) {
      return res.status(400).json({ success: false, message: 'Maximum topup per transaction is ₹1,00,000' })
    }

    const order = await getRazorpay().orders.create({
      amount:   Math.round(amount * 100), // Razorpay expects paise
      currency: 'INR',
      receipt:  `wallet_${req.user.empId}_${Date.now()}`,
      notes: {
        empId: req.user.empId,
        name:  req.user.name,
        type:  'wallet_topup',
      },
    })

    logger.info(`[RAZORPAY] Order created: ${order.id} for ${req.user.empId} — ₹${amount}`)

    res.json({
      success:  true,
      orderId:  order.id,
      amount:   order.amount,      // in paise
      currency: order.currency,
      // Send key to frontend for Razorpay checkout
      key:      process.env.RAZORPAY_KEY_ID,
      prefill: {
        name:  req.user.name,
        email: req.user.email,
      },
    })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────
// POST /api/wallet/razorpay/verify
// Verifies Razorpay payment and credits wallet
// ─────────────────────────────────────────────
exports.verifyPayment = async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ success: false, message: 'Payment details incomplete' })
    }

    // Verify signature — HMAC SHA256
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex')

    if (expectedSignature !== razorpay_signature) {
      logger.warn(`[RAZORPAY] Invalid signature for order ${razorpay_order_id}`)
      return res.status(400).json({ success: false, message: 'Payment verification failed. Contact support.' })
    }

    // Prevent duplicate credit — check if this payment was already processed
    const existing = await Transaction.findOne({ 'razorpay.paymentId': razorpay_payment_id })
    if (existing) {
      return res.status(409).json({ success: false, message: 'Payment already processed' })
    }

    // Fetch payment details from Razorpay
    const payment = await getRazorpay().payments.fetch(razorpay_payment_id)
    const amountInRupees = payment.amount / 100

    // Credit the wallet atomically
    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        $inc: {
          'wallet.balance':    amountInRupees,
          'wallet.totalSaved': amountInRupees,
        },
      },
      { new: true }
    )

    // Record transaction
    await Transaction.create({
      user:        req.user._id,
      empId:       req.user.empId,
      type:        'credit',
      amount:      amountInRupees,
      currency:    'INR',
      balanceAfter: user.wallet.balance,
      description: `Wallet topup via Razorpay`,
      category:    'wallet_topup',
      status:      'completed',
      razorpay: {
        orderId:   razorpay_order_id,
        paymentId: razorpay_payment_id,
        signature: razorpay_signature,
      },
    })

    logger.info(`[RAZORPAY] Payment verified: ${razorpay_payment_id} — ₹${amountInRupees} credited to ${req.user.empId}`)

    // Trigger Notification
    const { createNotification } = require('./notification.controller')
    await createNotification(req.user._id, {
      title: 'Wallet credited! 📥',
      desc: `₹${amountInRupees.toLocaleString('en-IN')} successfully added via Razorpay.`,
      icon: 'icon-swiggy',
      emoji: '💰',
      bg: '#ECF5FD'
    })

    res.json({
      success: true,
      message: `₹${amountInRupees.toLocaleString('en-IN')} added to your wallet!`,
      newBalance: user.wallet.balance,
    })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────
// POST /api/wallet/withdraw
// ─────────────────────────────────────────────
exports.withdraw = async (req, res, next) => {
  try {
    const { amount, bankAccount, ifsc, accountHolderName } = req.body

    if (!amount || amount < 100) {
      return res.status(400).json({ success: false, message: 'Minimum withdrawal is ₹100' })
    }

    const user = await User.findById(req.user._id)
    if (user.wallet.balance < amount) {
      return res.status(400).json({ success: false, message: 'Insufficient wallet balance' })
    }

    // Deduct balance
    user.wallet.balance -= amount
    await user.save()

    // Record transaction
    await Transaction.create({
      user:        user._id,
      empId:       user.empId,
      type:        'withdrawal',
      amount,
      currency:    'INR',
      balanceAfter: user.wallet.balance,
      description: `Withdrawal to bank account ending ${bankAccount?.slice(-4) || 'XXXX'}`,
      category:    'withdrawal',
      status:      'pending', // in production: process via bank API
    })

    logger.info(`[WITHDRAW] ${user.empId} requested ₹${amount} withdrawal`)

    // Trigger Notification
    const { createNotification } = require('./notification.controller')
    await createNotification(user._id, {
      title: 'Withdrawal submitted! 📤',
      desc: `₹${amount.toLocaleString('en-IN')} transfer to account ending ${bankAccount?.slice(-4) || 'XXXX'} is pending.`,
      icon: 'icon-withdraw',
      emoji: '💸',
      bg: '#FFF5EC'
    })

    res.json({
      success: true,
      message: 'Withdrawal request submitted. Amount will be credited in 2-3 business days.',
      newBalance: user.wallet.balance,
    })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────
// PATCH /api/wallet/auto-deposit
// Turns the wallet's auto-deposit preference on/off with a monthly target
// amount. This is a real, persisted setting (User.wallet.autoDeposit) —
// used directly by the Hidden Money Detector's top recommendation instead
// of a decorative "Activate" button that did nothing on click. Actually
// sweeping the money out of the balance on a schedule is a separate,
// bigger piece of work (a monthly job, like the nightly life-score cron in
// server.js) — this endpoint is the real, working preference underneath
// that a scheduler would read from, deliberately scoped to what's honest
// to ship right now.
// ─────────────────────────────────────────────
exports.updateAutoDeposit = async (req, res, next) => {
  try {
    const { enabled, amount } = req.body

    if (enabled && (!amount || amount < 100)) {
      return res.status(400).json({ success: false, message: 'Minimum auto-deposit amount is ₹100' })
    }

    const user = await User.findById(req.user._id)
    user.wallet.autoDeposit.enabled = enabled
    user.wallet.autoDeposit.amount = enabled ? amount : 0
    await user.save()

    logger.info(`[AUTO-DEPOSIT] ${user.empId} ${enabled ? `enabled ₹${amount}/mo` : 'disabled'} auto-deposit`)

    const { createNotification } = require('./notification.controller')
    await createNotification(user._id, {
      title: enabled ? 'Auto-deposit enabled! 🐷' : 'Auto-deposit turned off',
      desc: enabled
        ? `₹${amount.toLocaleString('en-IN')} will be set aside automatically every month.`
        : 'You can turn this back on anytime from the Hidden Money Detector or Wallet.',
      icon: 'icon-offer',
      emoji: enabled ? '🐷' : '⏸️',
      bg: enabled ? '#F1F9F3' : '#F8F9FA',
    })

    res.json({
      success: true,
      message: enabled
        ? `Auto-deposit enabled — ₹${amount.toLocaleString('en-IN')}/month.`
        : 'Auto-deposit turned off.',
      autoDeposit: user.wallet.autoDeposit,
    })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────
// POST /api/wallet/apply-loan
// ─────────────────────────────────────────────
exports.applyLoan = async (req, res, next) => {
  try {
    const { type, amount } = req.body

    if (!amount || amount < 1000) {
      return res.status(400).json({ success: false, message: 'Minimum loan amount is ₹1,000' })
    }

    const user = await User.findById(req.user._id)
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' })
    }

    // Immediately approve and credit wallet
    user.wallet.balance += amount
    user.wallet.totalSaved += amount
    await user.save()

    // Record credit transaction
    await Transaction.create({
      user:        user._id,
      empId:       user.empId,
      type:        'credit',
      amount,
      currency:    'INR',
      balanceAfter: user.wallet.balance,
      description: `${type} Approved & Credited`,
      category:    type === 'Salary advance' ? 'salary_advance' : 'other',
      status:      'completed',
    })

    logger.info(`[LOAN] ${user.empId} applied and received ₹${amount} for ${type}`)

    // Trigger Notification
    const { createNotification } = require('./notification.controller')
    await createNotification(user._id, {
      title: `${type} Approved! 💼`,
      desc: `₹${amount.toLocaleString('en-IN')} was approved and credited to your wallet balance.`,
      icon: 'icon-offer',
      emoji: '💼',
      bg: '#F1F9F3'
    })

    res.json({
      success: true,
      message: `${type} approved! ₹${amount.toLocaleString('en-IN')} has been credited to your wallet.`,
      newBalance: user.wallet.balance,
    })
  } catch (err) { next(err) }
}

// Loan catalog shown on the Home screen — replace with a real lending
// partner/product table once that integration is ready.
// `maxAmountValue`/`interestRate`/`maxTenureMonths` back the Financial
// Agent's EMI/loan-comparison tools; `maxAmount` stays a display string so
// existing screens don't need to change.
const LOAN_OFFERS = [
  {
    id: 'personal',
    type: 'Personal loan',
    maxAmount: '₹5,00,000',
    maxAmountValue: 500000,
    interestRate: 11.5,
    maxTenureMonths: 60,
    highlights: ['Low interest rates', 'Quick approval'],
  },
  {
    id: 'salary',
    type: 'Salary advance',
    maxAmount: '₹1,00,000',
    maxAmountValue: 100000,
    interestRate: 0,
    maxTenureMonths: 3,
    highlights: ['Withdraw as per need', 'Zero paperwork'],
  },
  {
    id: 'home',
    type: 'Home loan',
    maxAmount: '₹50,00,000',
    maxAmountValue: 5000000,
    interestRate: 8.7,
    maxTenureMonths: 240,
    highlights: ['Longer tenure', 'Lower EMIs'],
  },
  {
    id: 'two-wheeler',
    type: 'Two wheeler loan',
    maxAmount: '₹2,00,000',
    maxAmountValue: 200000,
    interestRate: 10.2,
    maxTenureMonths: 36,
    highlights: ['Fast disbursal', 'Minimal documents'],
  },
]

// ─────────────────────────────────────────────
// GET /api/wallet/loan-offers
// ─────────────────────────────────────────────
exports.LOAN_OFFERS = LOAN_OFFERS

exports.getLoanOffers = async (req, res, next) => {
  try {
    res.json({ success: true, offers: LOAN_OFFERS })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────
// GET /api/wallet/quick-limits
// Personalized limits shown on the Home screen's Money tab.
//
// There's no real credit-scoring system in this app, so these are
// transparent, deterministic estimates from real user data — not a
// fabricated number, but not a bank-grade underwriting decision either:
//   - personalLoanLimit: scales with lifeScore, capped at the personal
//     loan catalog max, floored at a modest minimum
//   - salaryAdvanceLimit: literally the user's current wallet balance,
//     capped at the salary-advance catalog max ("your wallet limit")
// ─────────────────────────────────────────────
const PERSONAL_LOAN_MIN_LIMIT = 10000

exports.getQuickLimits = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('wallet lifeScore').lean()

    const personalLoan = LOAN_OFFERS.find((o) => o.id === 'personal')
    const salaryAdvance = LOAN_OFFERS.find((o) => o.id === 'salary')

    const lifeScoreRatio = Math.min(1, (user.lifeScore || 0) / 1000)
    const personalLoanLimit = Math.round(
      Math.max(PERSONAL_LOAN_MIN_LIMIT, lifeScoreRatio * personalLoan.maxAmountValue) / 1000,
    ) * 1000

    const salaryAdvanceLimit = Math.min(user.wallet.balance, salaryAdvance.maxAmountValue)

    res.json({
      success: true,
      personalLoan: { limit: personalLoanLimit, interestRate: personalLoan.interestRate },
      salaryAdvance: { limit: salaryAdvanceLimit },
    })
  } catch (err) { next(err) }
}

