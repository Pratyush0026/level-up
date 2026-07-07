/**
 * store.controller.js
 * Handles: the in-app Store — product catalog, wallet-funded checkout,
 * and the purchase history shown on Profile > My purchases.
 *
 * Products aren't a DB-backed table yet (same tradeoff `benefits.controller.js`
 * made for its offer/coupon catalogs) — this is an in-code catalog, easy to
 * swap for a real Product collection once the catalog needs to be
 * admin-editable. `image` is a lookup key, not a file path — the frontend
 * maps it to a locally-imported asset (same pattern as `OFFER_CATALOG`'s
 * `logo` field), so the catalog never needs to know where images live on disk.
 */

const User = require('../models/User.model')
const Transaction = require('../models/Transaction.model')
const Purchase = require('../models/Purchase.model')
const { createNotification } = require('./notification.controller')

// ── Categories shown as filter chips at the top of the Store screen ──
// Only 'smartphone' has real products right now — the rest are placeholders
// for when the catalog grows, so the UI doesn't need to change later.
const CATEGORIES = [
  { id: 'all', label: 'All items' },
  { id: 'smartphone', label: 'Smart phone' },
  { id: 'headphone', label: 'Headphone' },
  { id: 'laptop', label: 'Laptop' },
  { id: 'speakers', label: 'Speakers' },
  { id: 'festive', label: 'Festive deals' },
]

// ── Brands shown in "Shop by Brand" ──
const BRANDS = [
  { id: 'samsung', label: 'Samsung' },
  { id: 'vivo', label: 'Vivo' },
  { id: 'apple', label: 'Apple' },
  { id: 'google', label: 'Google' },
]

// Raw catalog — price/originalPrice drive the real math; discountPercent is
// derived below so the displayed % always matches the actual saving.
const RAW_PRODUCTS = [
  // ── Apple ──
  { id: 'apple_iphone16_ultramarine_256', brand: 'apple', brandLabel: 'Apple', name: 'Iphone 16 Ultramarine', variant: '256 GB', image: 'apple', price: 64999, originalPrice: 69999, rating: 4.4, stockLeft: 3, category: 'smartphone' },
  { id: 'apple_iphone15_skyblue_128', brand: 'apple', brandLabel: 'Apple', name: 'Iphone 15 Sky Blue', variant: '128 GB', image: 'apple', price: 54999, originalPrice: 61999, rating: 4.4, stockLeft: 3, category: 'smartphone' },
  { id: 'apple_iphone15_lightpink_128', brand: 'apple', brandLabel: 'Apple', name: 'Iphone 15 Light Pink', variant: '128 GB', image: 'apple', price: 54999, originalPrice: 61999, rating: 4.5, stockLeft: 5, category: 'smartphone' },
  { id: 'apple_iphone14_midnight_128', brand: 'apple', brandLabel: 'Apple', name: 'Iphone 14 Midnight', variant: '128 GB', image: 'apple', price: 49999, originalPrice: 54999, rating: 4.6, stockLeft: 8, category: 'smartphone' },
  { id: 'apple_iphone16pro_titanium_256', brand: 'apple', brandLabel: 'Apple', name: 'Iphone 16 Pro Natural Titanium', variant: '256 GB', image: 'apple', price: 127999, originalPrice: 134900, rating: 4.8, stockLeft: 2, category: 'smartphone' },

  // ── Samsung ──
  { id: 'samsung_s24ultra_titaniumblack_256', brand: 'samsung', brandLabel: 'Samsung', name: 'Galaxy S24 Ultra Titanium Black', variant: '256 GB', image: 'samsung', price: 116999, originalPrice: 129999, rating: 4.6, stockLeft: 4, category: 'smartphone' },
  { id: 'samsung_s24plus_marblegray_256', brand: 'samsung', brandLabel: 'Samsung', name: 'Galaxy S24+ Marble Gray', variant: '256 GB', image: 'samsung', price: 87999, originalPrice: 99999, rating: 4.5, stockLeft: 6, category: 'smartphone' },
  { id: 'samsung_zflip5_mint_256', brand: 'samsung', brandLabel: 'Samsung', name: 'Galaxy Z Flip5 Mint', variant: '256 GB', image: 'samsung', price: 84999, originalPrice: 99999, rating: 4.3, stockLeft: 3, category: 'smartphone' },
  { id: 'samsung_a55_awesomenavy_128', brand: 'samsung', brandLabel: 'Samsung', name: 'Galaxy A55 Awesome Navy', variant: '128 GB', image: 'samsung', price: 34999, originalPrice: 39999, rating: 4.2, stockLeft: 12, category: 'smartphone' },
  { id: 'samsung_s23fe_mint_128', brand: 'samsung', brandLabel: 'Samsung', name: 'Galaxy S23 FE Mint', variant: '128 GB', image: 'samsung', price: 49999, originalPrice: 59999, rating: 4.4, stockLeft: 7, category: 'smartphone' },

  // ── Google ──
  { id: 'google_pixel9pro_obsidian_256', brand: 'google', brandLabel: 'Google', name: 'Pixel 9 Pro Obsidian', variant: '256 GB', image: 'google', price: 99999, originalPrice: 109999, rating: 4.5, stockLeft: 5, category: 'smartphone' },
  { id: 'google_pixel9_hazel_128', brand: 'google', brandLabel: 'Google', name: 'Pixel 9 Hazel', variant: '128 GB', image: 'google', price: 74999, originalPrice: 79999, rating: 4.4, stockLeft: 9, category: 'smartphone' },
  { id: 'google_pixel8a_bay_128', brand: 'google', brandLabel: 'Google', name: 'Pixel 8a Bay', variant: '128 GB', image: 'google', price: 44999, originalPrice: 52999, rating: 4.3, stockLeft: 15, category: 'smartphone' },
  { id: 'google_pixel8pro_porcelain_256', brand: 'google', brandLabel: 'Google', name: 'Pixel 8 Pro Porcelain', variant: '256 GB', image: 'google', price: 89999, originalPrice: 106999, rating: 4.6, stockLeft: 4, category: 'smartphone' },
  { id: 'google_pixelfold_obsidian_256', brand: 'google', brandLabel: 'Google', name: 'Pixel Fold Obsidian', variant: '256 GB', image: 'google', price: 139999, originalPrice: 159999, rating: 4.2, stockLeft: 2, category: 'smartphone' },

  // ── Vivo ──
  { id: 'vivo_x100pro_asteroidblack_256', brand: 'vivo', brandLabel: 'Vivo', name: 'Vivo X100 Pro Asteroid Black', variant: '256 GB', image: 'vivo', price: 79999, originalPrice: 89999, rating: 4.4, stockLeft: 6, category: 'smartphone' },
  { id: 'vivo_v30_andromedablue_128', brand: 'vivo', brandLabel: 'Vivo', name: 'Vivo V30 Andromeda Blue', variant: '128 GB', image: 'vivo', price: 34999, originalPrice: 39999, rating: 4.3, stockLeft: 10, category: 'smartphone' },
  { id: 'vivo_y200_titaniumsilver_128', brand: 'vivo', brandLabel: 'Vivo', name: 'Vivo Y200 Titanium Silver', variant: '128 GB', image: 'vivo', price: 21999, originalPrice: 24999, rating: 4.1, stockLeft: 20, category: 'smartphone' },
  { id: 'vivo_xfold3pro_nebulagreen_256', brand: 'vivo', brandLabel: 'Vivo', name: 'Vivo X Fold3 Pro Nebula Green', variant: '256 GB', image: 'vivo', price: 149999, originalPrice: 159999, rating: 4.5, stockLeft: 3, category: 'smartphone' },
  { id: 'vivo_v29_majesticred_128', brand: 'vivo', brandLabel: 'Vivo', name: 'Vivo V29 Majestic Red', variant: '128 GB', image: 'vivo', price: 27999, originalPrice: 32999, rating: 4.2, stockLeft: 8, category: 'smartphone' },
]

const PRODUCT_CATALOG = RAW_PRODUCTS.map((p) => ({
  ...p,
  discountPercent: Math.round((1 - p.price / p.originalPrice) * 100),
}))

// ─────────────────────────────────────────────
// GET /api/store/products?category=&brand=
// ─────────────────────────────────────────────
exports.getProducts = (req, res) => {
  const { category, brand } = req.query

  let products = PRODUCT_CATALOG
  if (brand) products = products.filter((p) => p.brand === brand)
  if (category && category !== 'all') products = products.filter((p) => p.category === category)

  res.json({ success: true, products, categories: CATEGORIES, brands: BRANDS })
}

// ─────────────────────────────────────────────
// GET /api/store/products/:id
// ─────────────────────────────────────────────
exports.getProduct = (req, res) => {
  const product = PRODUCT_CATALOG.find((p) => p.id === req.params.id)
  if (!product) return res.status(404).json({ success: false, message: 'Product not found' })

  res.json({ success: true, product })
}

// ─────────────────────────────────────────────
// POST /api/store/products/:id/purchase
// Pays for a product out of the wallet balance — mirrors wallet.controller's
// withdraw() pattern: check balance, debit, record a Transaction, then a
// Purchase snapshot, then notify. The debit lands in Transaction with
// category 'store_purchase', so the Financial Agent's existing tools
// (searchTransactions/analyzeSpending/merchantInsights) pick it up for free.
// ─────────────────────────────────────────────
exports.purchaseProduct = async (req, res, next) => {
  try {
    const product = PRODUCT_CATALOG.find((p) => p.id === req.params.id)
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' })

    const user = await User.findById(req.user._id)
    if (user.wallet.balance < product.price) {
      return res.status(400).json({
        success: false,
        message: 'Insufficient wallet balance. Add money to your wallet to continue.',
      })
    }

    user.wallet.balance -= product.price
    await user.save()

    const transaction = await Transaction.create({
      user: user._id,
      empId: user.empId,
      type: 'debit',
      amount: product.price,
      currency: 'INR',
      balanceAfter: user.wallet.balance,
      description: `${product.brandLabel} ${product.name} (${product.variant}) — Store purchase`,
      category: 'store_purchase',
      status: 'completed',
      metadata: { productId: product.id, brand: product.brand },
    })

    const purchase = await Purchase.create({
      user: user._id,
      empId: user.empId,
      product: {
        productId: product.id,
        brand: product.brandLabel,
        name: product.name,
        variant: product.variant,
        image: product.image,
      },
      amount: product.price,
      status: 'completed',
      transaction: transaction._id,
    })

    await createNotification(user._id, {
      title: 'Order placed! 🛍️',
      desc: `${product.name} (${product.variant}) purchased for ₹${product.price.toLocaleString('en-IN')}.`,
      icon: 'icon-offer',
      emoji: '🛍️',
      bg: '#F1F9F3',
    })

    res.json({
      success: true,
      message: 'Purchase successful!',
      newBalance: user.wallet.balance,
      purchase,
    })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────
// GET /api/store/purchases — Profile tab's "My purchases" history
// ─────────────────────────────────────────────
exports.getPurchases = async (req, res, next) => {
  try {
    const purchases = await Purchase.find({ user: req.user._id }).sort({ createdAt: -1 }).lean()
    res.json({ success: true, purchases })
  } catch (err) { next(err) }
}
