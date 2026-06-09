const mongoose = require('mongoose')
const logger = require('./logger')

const MONGO_URI = process.env.MONGODB_URI

// Connection options for production
const options = {
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS: 45000,
}

let isConnected = false

async function connectDB() {
  if (isConnected) return

  try {
    await mongoose.connect(MONGO_URI, options)
    isConnected = true
    logger.info('✅ MongoDB connected successfully')
  } catch (err) {
    logger.error(`❌ MongoDB connection failed: ${err.message}`)
    // Retry after 5 seconds
    setTimeout(connectDB, 5000)
  }
}

// Connection event listeners
mongoose.connection.on('disconnected', () => {
  logger.warn('⚠️  MongoDB disconnected. Attempting to reconnect...')
  isConnected = false
  setTimeout(connectDB, 3000)
})

mongoose.connection.on('error', (err) => {
  logger.error(`MongoDB error: ${err.message}`)
})

// Graceful shutdown
process.on('SIGINT', async () => {
  await mongoose.connection.close()
  logger.info('MongoDB connection closed due to app termination')
  process.exit(0)
})

module.exports = connectDB
