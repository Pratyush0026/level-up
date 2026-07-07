/**
 * financialAgent.routes.js
 * Mount in your main Express app as:
 *   app.use('/api/financial-agent', require('./routes/financialAgent.routes'))
 *
 * Place in: backend/src/routes/financialAgent.routes.js
 */

const express = require('express')
const router = express.Router()

const { protect: authenticate } = require('../middleware/auth.middleware')
const { chat, getHistory, clearHistory } = require('../controllers/financialAgent.controller')

// All financial-agent endpoints require a valid JWT
router.use(authenticate)

// GET    /api/financial-agent/history — persisted conversation, most recent first
router.get('/history', getHistory)

// DELETE /api/financial-agent/history — clear the conversation
router.delete('/history', clearHistory)

// POST   /api/financial-agent/chat { message } — streams the reply over SSE
router.post('/chat', chat)

module.exports = router
