/**
 * FinancialConversation.model.js
 * One running thread per user with the Financial Agent, so the chat
 * survives closing the sheet / reloading the app.
 *
 * Place in: backend/src/models/FinancialConversation.model.js
 */

const mongoose = require('mongoose')

const MAX_STORED_MESSAGES = 60 // trimmed on every push — bounds document size

const messageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ['user', 'assistant'],
      required: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 4000,
    },
    // Names of tools the agent ran to produce this message, if any —
    // kept for transparency/debugging, not shown to the user verbatim.
    toolsUsed: {
      type: [String],
      default: undefined,
    },
  },
  { _id: false, timestamps: { createdAt: true, updatedAt: false } },
)

const financialConversationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    messages: {
      type: [messageSchema],
      default: [],
    },
  },
  { timestamps: true },
)

/**
 * Appends a message and trims the array to the last MAX_STORED_MESSAGES —
 * keeps the document small without needing a separate messages collection.
 */
financialConversationSchema.methods.appendMessage = function appendMessage(message) {
  this.messages.push(message)
  if (this.messages.length > MAX_STORED_MESSAGES) {
    this.messages = this.messages.slice(-MAX_STORED_MESSAGES)
  }
}

module.exports = mongoose.model('FinancialConversation', financialConversationSchema)
