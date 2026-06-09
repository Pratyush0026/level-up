const mongoose = require('mongoose')

const completionSchema = new mongoose.Schema({
  achievement:   { type: String, trim: true, maxlength: 300 },
  outcome:       { type: String, trim: true },
  timeSpent:     { type: String, trim: true },  // e.g. "2h 30m"
  dateCompleted: { type: Date },
  impact:        { type: String, enum: ['low', 'medium', 'high', 'very_high'] },
  note:          { type: String, trim: true, maxlength: 200, default: '' },
  completedAt:   { type: Date, default: Date.now },
}, { _id: false })

const taskSchema = new mongoose.Schema({
  // Who it belongs to
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    index: true,
  },
  // null = global task for all employees
  isGlobal: { type: Boolean, default: false },

  // Task info
  title:       { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, trim: true, maxlength: 500, default: '' },
  category: {
    type: String,
    enum: ['performance', 'learning', 'wellness', 'engagement', 'financial'],
    default: 'performance',
  },

  // Reward
  rewardType:   { type: String, enum: ['points', 'money'], default: 'points' },
  rewardAmount: { type: Number, required: true, min: 0 }, // pts or ₹

  // Scheduling
  dueDate:   { type: Date },
  dueDateLabel: { type: String, trim: true }, // "Due 1st Apr"

  // Status
  status: {
    type: String,
    enum: ['pending', 'completed', 'overdue', 'cancelled'],
    default: 'pending',
    index: true,
  },

  // Completion details (filled when user submits complete-task form)
  completion: {
    type: completionSchema,
    default: null,
  },

  // Points actually awarded after completion
  pointsAwarded: { type: Number, default: 0 },

  // Sort order on the tasks list
  priority: { type: Number, default: 0 },
}, {
  timestamps: true,
})

taskSchema.index({ assignedTo: 1, status: 1 })
taskSchema.index({ isGlobal: 1, status: 1 })
taskSchema.index({ dueDate: 1 })

module.exports = mongoose.model('Task', taskSchema)
