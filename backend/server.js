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
const rewardsRoutes      = require('./src/routes/rewards.routes')
const financialAgentRoutes = require('./src/routes/financialAgent.routes')
const metalPricesRoutes = require('./src/routes/metalPrices.routes')
const wellnessRoutes = require('./src/routes/wellness.routes')
const healthBenefitsRoutes = require('./src/routes/healthBenefits.routes')
const storeRoutes = require('./src/routes/store.routes')
const taxFilingRoutes = require('./src/routes/taxFiling.routes')
const feedbackRoutes = require('./src/routes/feedback.routes')
const storiesRoutes = require('./src/routes/stories.routes')

const { errorHandler, notFound } = require('./src/middleware/errorHandler')

const app = express()

connectDB()

// Last-resort safety net: without these, ANY unhandled rejection or thrown
// error outside a request's try/catch (e.g. a write to a socket the client
// already closed) crashes the entire process, taking down every other
// in-flight request too — not just the one that misbehaved.
process.on('unhandledRejection', (reason) => {
  logger.error(`[UNHANDLED REJECTION] ${reason instanceof Error ? reason.stack : reason}`)
})
process.on('uncaughtException', (err) => {
  logger.error(`[UNCAUGHT EXCEPTION] ${err.stack}`)
})

app.use(helmet())
app.use(cors({
  origin: function (origin, callback) {
    if (!origin) return callback(null, true)

    const allowed = [
      process.env.CLIENT_URL  || 'http://localhost:5173',
      process.env.ADMIN_URL   || 'http://localhost:5174',
      'http://localhost:3000',
    ]

    const isDevTunnel = origin.endsWith('.devtunnels.ms')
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

app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'))

app.use(express.json({ limit: '10kb' }))
app.use(express.urlencoded({ extended: true, limit: '10kb' }))

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    env:    process.env.NODE_ENV,
    timestamp: new Date().toISOString(),
  })
})

app.use('/api/auth',       authRoutes)
app.use('/api/users',      userRoutes)
app.use('/api/wallet',     walletRoutes)
app.use('/api/life-score', lifeScoreRoutes)
app.use('/api/tasks',      taskRoutes)
app.use('/api/insights',   insightsRoutes)
app.use('/api/benefits',   benefitsRoutes)
app.use('/api/notifications', notificationRoutes)
app.use('/api/rewards',      rewardsRoutes)
app.use('/api/financial-agent', financialAgentRoutes)
app.use('/api/metal-prices', metalPricesRoutes)
app.use('/api/wellness',    wellnessRoutes)
app.use('/api/health-benefits', healthBenefitsRoutes)
app.use('/api/store',      storeRoutes)
app.use('/api/tax-filing', taxFilingRoutes)
app.use('/api/feedback',  feedbackRoutes)
app.use('/api/stories',   storiesRoutes)

app.use(notFound)

app.use(errorHandler)

cron.schedule('30 18 * * *', async () => {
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
  logger.info(` LevelUp API running on port ${PORT} [${process.env.NODE_ENV || 'development'}]`)
})

module.exports = app
