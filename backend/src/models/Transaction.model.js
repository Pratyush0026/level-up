const mongoose = require('mongoose')

const transactionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  empId: {
    type: String,
    required: true,
    uppercase: true,
    index: true,
  },

  // Core transaction info
  type: {
    type: String,
    enum: [
      'credit',        // money added to wallet
      'debit',         // money spent from wallet
      'cashback',      // cashback earned
      'withdrawal',    // withdrawal to bank
      'reward',        // points redeemed as money
    ],
    required: true,
  },
  amount: {
    type: Number,
    required: true,
    min: 1,
  },
  currency: {
    type: String,
    default: 'INR',
  },
  balanceAfter: {
    type: Number,
    required: true,
  },

  // Description
  description: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200,
  },
  category: {
    type: String,
    enum: ['wallet_topup', 'coupon', 'loan_repayment', 'salary_advance',
           'cashback', 'withdrawal', 'reward_redemption', 'store_purchase', 'other'],
    default: 'other',
  },

  // Razorpay details (for topups)
  razorpay: {
    orderId:   { type: String, default: null },
    paymentId: { type: String, default: null },
    signature: { type: String, default: null },
  },

  // Status
  status: {
    type: String,
    enum: ['pending', 'completed', 'failed', 'refunded'],
    default: 'completed',
  },

  // Optional metadata (coupon code, merchant name etc.)
  metadata: {
    type: Map,
    of: String,
    default: {},
  },
}, {
  timestamps: true,
})

transactionSchema.index({ user: 1, createdAt: -1 }) // fast user history queries
transactionSchema.index({ 'razorpay.orderId': 1 })   // fast payment lookup
transactionSchema.index({ status: 1, createdAt: -1 })

module.exports = mongoose.model('Transaction', transactionSchema)
