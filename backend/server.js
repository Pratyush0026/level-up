require('dotenv').config()
const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const morgan = require('morgan')
const cron = require('node-cron')

const connectDB = require('./src/config/db')
const logger = require('./src/config/logger')

const authRoutes       = require('./src/routes/auth.routes')
const userRoutes       = require('./src/routes/user.routes')
const walletRoutes     = require('./src/routes/wallet.routes')
const lifeScoreRoutes  = require('./src/routes/lifeScore.routes')
const taskRoutes       = require('./src/routes/task.routes')
const insightsRoutes   = require('./src/routes/insights.routes')
const benefitsRoutes   = require('./src/routes/benefits.routes')
const notificationRoutes = require('./src/routes/notification.routes')

const { errorHandler, notFound } = require('./src/middleware/errorHandler')

const app = express()

// ── Connect to MongoDB ──
connectDB()

// ── Security middleware ──
app.use(helmet())
app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (mobile apps, curl, Postman)
    if (!origin) return callback(null, true)

    const allowed = [
      process.env.CLIENT_URL  || 'http://localhost:5173',
      process.env.ADMIN_URL   || 'http://localhost:5174',
      'http://localhost:3000',
    ]

    // Allow any VS Code devtunnels.ms forwarded origin
    const isDevTunnel = origin.endsWith('.devtunnels.ms')
    // Allow any ngrok tunnel
    const isNgrok = origin.endsWith('.ngrok-free.app') || origin.endsWith('.ngrok.io')

    if (allowed.includes(origin) || isDevTunnel || isNgrok) {
      return callback(null, true)
    }

    callback(new Error(`CORS blocked: ${origin}`))
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}))

// ── Request logging ──
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'))

// ── Body parsing ──
app.use(express.json({ limit: '10kb' }))
app.use(express.urlencoded({ extended: true, limit: '10kb' }))

// ── Health check ──
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    env:    process.env.NODE_ENV,
    timestamp: new Date().toISOString(),
  })
})

// ── API Routes ──
app.use('/api/auth',       authRoutes)
app.use('/api/users',      userRoutes)
app.use('/api/wallet',     walletRoutes)
app.use('/api/life-score', lifeScoreRoutes)
app.use('/api/tasks',      taskRoutes)
app.use('/api/insights',   insightsRoutes)
app.use('/api/benefits',   benefitsRoutes)
app.use('/api/notifications', notificationRoutes)

// ── 404 handler ──
app.use(notFound)

// ── Global error handler (must be last) ──
app.use(errorHandler)

// ── Daily life score recalculation cron — runs at midnight IST ──
cron.schedule('30 18 * * *', async () => {
  // 18:30 UTC = midnight IST
  try {
    const User = require('./src/models/User.model')
    const { recalculateScore } = require('./src/controllers/lifeScore.controller')
    const users = await User.find({ isActive: true }).select('_id').lean()
    logger.info(`[CRON] Recalculating life scores for ${users.length} users...`)
    await Promise.allSettled(users.map(u => recalculateScore(u._id)))
    logger.info('[CRON] Life score recalculation complete')
  } catch (err) {
    logger.error(`[CRON] Life score cron failed: ${err.message}`)
  }
}, { timezone: 'Asia/Kolkata' })

// ── Start server ──
const PORT = process.env.PORT || 3001
app.listen(PORT, () => {
  logger.info(`🚀 LevelUp API running on port ${PORT} [${process.env.NODE_ENV || 'development'}]`)
})

module.exports = app
