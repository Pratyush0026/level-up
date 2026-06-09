const Task = require('../models/Task.model')
const User = require('../models/User.model')
const { recalculateScore } = require('./lifeScore.controller')
const logger = require('../config/logger')

// ─────────────────────────────────────────────
// GET /api/tasks
// Returns my pending tasks + completed tasks
// ─────────────────────────────────────────────
exports.getMyTasks = async (req, res, next) => {
  try {
    const { status } = req.query

    const query = {
      assignedTo: req.user._id
    }
    if (status) query.status = status

    const tasks = await Task.find(query)
      .sort({ priority: -1, dueDate: 1, createdAt: -1 })
      .lean()

    // Separate into today, this week, rest for the frontend
    const now = new Date()
    const todayEnd = new Date(now)
    todayEnd.setHours(23, 59, 59, 999)

    const weekEnd = new Date(now)
    weekEnd.setDate(now.getDate() + 7)

    const pending = tasks.filter(t => t.status === 'pending')
    const completed = tasks.filter(t => t.status === 'completed')

    const grouped = {
      today: pending.filter(t => t.dueDate && new Date(t.dueDate) <= todayEnd),
      week:  pending.filter(t => t.dueDate && new Date(t.dueDate) > todayEnd && new Date(t.dueDate) <= weekEnd),
      later: pending.filter(t => !t.dueDate || new Date(t.dueDate) > weekEnd),
    }

    res.json({
      success: true,
      pending: grouped,
      completed,
      counts: {
        pending:   pending.length,
        completed: completed.length,
      },
    })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────
// GET /api/tasks/:id
// ─────────────────────────────────────────────
exports.getTask = async (req, res, next) => {
  try {
    const task = await Task.findOne({
      _id: req.params.id,
      $or: [{ assignedTo: req.user._id }, { isGlobal: true }],
    }).lean()

    if (!task) return res.status(404).json({ success: false, message: 'Task not found' })

    res.json({ success: true, task })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────
// POST /api/tasks/:id/complete
// Submits the completion form
// ─────────────────────────────────────────────
exports.completeTask = async (req, res, next) => {
  try {
    const { achievement, outcome, timeSpent, dateCompleted, impact, note } = req.body

    const task = await Task.findOne({
      _id: req.params.id,
      $or: [{ assignedTo: req.user._id }, { isGlobal: true }],
      status: 'pending',
    })

    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found or already completed' })
    }

    // Impact multiplier for points
    const multiplier = { low: 0.75, medium: 1.0, high: 1.25, very_high: 1.5 }[impact] || 1.0
    const pointsAwarded = Math.round(task.rewardAmount * multiplier)

    // Mark complete
    task.status = 'completed'
    task.pointsAwarded = pointsAwarded
    task.completion = {
      achievement,
      outcome,
      timeSpent,
      dateCompleted: new Date(dateCompleted),
      impact,
      note: note || '',
      completedAt: new Date(),
    }
    await task.save()

    // Award points to user
    await User.findByIdAndUpdate(req.user._id, {
      $inc: { totalPoints: pointsAwarded },
    })

    // Async: recalculate life score
    recalculateScore(req.user._id).catch(err =>
      logger.error(`Life score recalc failed: ${err.message}`)
    )

    // Trigger Notification
    const { createNotification } = require('./notification.controller')
    await createNotification(req.user._id, {
      title: 'Task completed! 🎯',
      desc: `You earned +${pointsAwarded} pts for completing "${task.title}".`,
      icon: 'icon-badge',
      emoji: '🎉',
      bg: '#EDE0F8'
    })

    logger.info(`[TASK] ${req.user.empId} completed "${task.title}" — +${pointsAwarded} pts`)

    res.json({
      success: true,
      message: 'Task marked as complete!',
      pointsAwarded,
      rewardType: task.rewardType,
      task: {
        _id:          task._id,
        title:        task.title,
        status:       task.status,
        pointsAwarded,
        completion:   task.completion,
      },
    })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────
// POST /api/tasks (create task)
// ─────────────────────────────────────────────
exports.createTask = async (req, res, next) => {
  try {
    const {
      title, description, category,
      rewardType, rewardAmount, dueDate, dueDateLabel,
      priority, empId,
    } = req.body

    const isAdmin = req.user.role === 'admin'

    // Find assigned user if empId is provided
    let assignedTo = null
    if (empId) {
      const targetUser = await User.findOne({ empId: empId.toUpperCase() })
      if (targetUser) {
        assignedTo = targetUser._id
      } else {
        return res.status(404).json({ success: false, message: `Employee with ID "${empId}" not found.` })
      }
    } else if (!isAdmin) {
      assignedTo = req.user._id
    }

    // If it's admin creating a task and no empId is specified, let's treat it as a global task
    // and create a unique task clone for every active employee!
    if (isAdmin && !empId) {
      const activeUsers = await User.find({ isActive: true })
      const tasksToCreate = activeUsers.map(u => ({
        title, description, category,
        rewardType:   rewardType   || 'points',
        rewardAmount: rewardAmount || 0,
        dueDate:      dueDate ? new Date(dueDate) : undefined,
        dueDateLabel: dueDateLabel || '',
        isGlobal:     false,
        assignedTo:   u._id,
        priority:     priority || 0,
      }))
      
      const createdTasks = await Task.insertMany(tasksToCreate)
      return res.status(201).json({ 
        success: true, 
        count: createdTasks.length, 
        message: `Created unique task for ${activeUsers.length} employees.` 
      })
    }

    // Create a single unique task
    const task = await Task.create({
      title, description, category,
      rewardType:   rewardType   || 'points',
      rewardAmount: rewardAmount || 0,
      dueDate:      dueDate ? new Date(dueDate) : undefined,
      dueDateLabel: dueDateLabel || '',
      isGlobal:     false,
      assignedTo,
      priority:     priority || 0,
    })

    res.status(201).json({ success: true, task })
  } catch (err) { next(err) }
}


// ─────────────────────────────────────────────
// GET /api/tasks/stats (admin)
// ─────────────────────────────────────────────
exports.getAdminStats = async (req, res, next) => {
  try {
    const [stats] = await Task.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ])

    const byCategory = await Task.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: '$category', count: { $sum: 1 }, totalPoints: { $sum: '$pointsAwarded' } } },
      { $sort: { count: -1 } },
    ])

    res.json({ success: true, stats, byCategory })
  } catch (err) { next(err) }
}
