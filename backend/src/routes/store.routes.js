/**
 * store.routes.js
 * Mount in your main Express app as:
 *   app.use('/api/store', require('./routes/store.routes'))
 *
 * Place in: backend/src/routes/store.routes.js
 */

const express = require('express')
const router = express.Router()

const { protect: authenticate } = require('../middleware/auth.middleware')
const {
  getProducts,
  getProduct,
  purchaseProduct,
  getPurchases,
} = require('../controllers/store.controller')

// All store endpoints require a valid JWT
router.use(authenticate)

// GET /api/store/products — catalog, optionally filtered by ?category=&brand=
router.get('/products', getProducts)

// GET /api/store/purchases — Profile tab's "My purchases" history
router.get('/purchases', getPurchases)

// GET /api/store/products/:id — single product for the checkout screen
router.get('/products/:id', getProduct)

// POST /api/store/products/:id/purchase — pay for a product from the wallet
router.post('/products/:id/purchase', purchaseProduct)

module.exports = router
