/**
 * Redemption.model.js
 * Tracks every point-redemption event (subscriptions, perks, etc.)
 * Place in: backend/src/models/Redemption.model.js
 */

const mongoose = require('mongoose')

const redemptionSchema = new mongoose.Schema(
  {
    // Who redeemed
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
      trim: true,
    },

    // What was redeemed
    subscriptionId: {
      type: String,
      required: true,
      enum: ['spotify', 'zee5', 'youtube', 'swiggy'],
    },
    subscriptionName: {
      type: String,
      required: true,
    },

    // Cost at time of redemption (in points)
    pointsSpent: {
      type: Number,
      required: true,
      min: 1,
    },

    // Fulfilment status (extend later for actual API integrations)
    status: {
      type: String,
      enum: ['pending', 'fulfilled', 'failed'],
      default: 'fulfilled', // optimistic — mark fulfilled immediately for now
    },
  },
  {
    timestamps: true, // createdAt = redemption time
    toJSON: {
      virtuals: true,
      transform(doc, ret) {
        delete ret.__v
        delete ret.id
        return ret
      },
    },
  },
)

// Useful query: "all redemptions for user in last 30 days"
redemptionSchema.index({ user: 1, createdAt: -1 })
redemptionSchema.index({ empId: 1, createdAt: -1 })

module.exports = mongoose.model('Redemption', redemptionSchema)