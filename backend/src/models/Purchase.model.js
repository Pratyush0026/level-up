/**
 * Purchase.model.js
 * One record per Store product bought with wallet balance. Keeps a
 * snapshot of the product (name/brand/image/price) at purchase time so
 * "My purchases" still renders correctly even if the in-code catalog
 * (store.controller.js) later changes or drops that product.
 * Place in: backend/src/models/Purchase.model.js
 */

const mongoose = require('mongoose')

const purchaseSchema = new mongoose.Schema(
  {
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

    // Product snapshot at time of purchase
    product: {
      productId: { type: String, required: true },
      brand: { type: String, required: true },
      name: { type: String, required: true },
      variant: { type: String, default: '' },
      image: { type: String, required: true }, // catalog image key, resolved to an asset on the frontend
    },

    amount: {
      type: Number,
      required: true,
      min: 1,
    },

    status: {
      type: String,
      enum: ['completed', 'failed'],
      default: 'completed',
    },

    // The wallet debit that paid for this purchase
    transaction: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Transaction',
      required: true,
    },
  },
  {
    timestamps: true, // createdAt = purchase time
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

purchaseSchema.index({ user: 1, createdAt: -1 })

module.exports = mongoose.model('Purchase', purchaseSchema)
