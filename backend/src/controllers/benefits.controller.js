/**
 * benefits.controller.js
 * Handles: benefits catalog, cross-sell recommendations, and the
 * "AI personalized" offers/coupons shown on the Home screen.
 *
 * ── Personalization model (rule-based, not ML) ──────────────────────────
 * We don't have enough interaction volume yet to train a real recommender,
 * so offers/coupons are ranked with two auditable signals pulled from data
 * we already collect elsewhere in the app:
 *
 *   1. Redemption history (Redemption model, from the Rewards feature).
 *      A user who has redeemed a Swiggy subscription has shown a concrete
 *      preference for food-delivery perks, so 'food' category offers are
 *      boosted. Same idea for Zee5/YouTube/Spotify -> 'entertainment'.
 *
 *   2. Wellness sub-score (User.lifeScoreBreakdown.wellness, out of 150).
 *      Users whose wellness score is low get 'fitness' offers boosted —
 *      a nudge toward the benefit most likely to help them, rather than
 *      just reflecting what they already do.
 *
 * Users with no signal yet (new accounts) fall back to the catalogue's
 * curated default order, so the screen is never empty on day one.
 *
 * This is intentionally simple and easy to reason about. Swap
 * `rankByRelevance()` for a real recommender once there's enough
 * interaction data to justify one — the route handlers don't need to change.
 */

const Redemption = require('../models/Redemption.model')

// ── Benefits catalog — replace with a DB-backed table in production ──
const BENEFITS = [
  { id: 'loans', category: 'financial', title: 'Loans', icon: 'loan', description: 'Personal, home & auto loans at best rates', route: '/loan-offers' },
  { id: 'salary_adv', category: 'financial', title: 'Salary Advance', icon: 'salary', description: 'Get up to 3 months salary in advance', route: '/loan-offers' },
  { id: 'coupons', category: 'lifestyle', title: 'Coupons', icon: 'coupon', description: 'Exclusive discounts on 500+ brands', route: '/benefits-plus' },
  { id: 'healthcare', category: 'wellness', title: 'Healthcare', icon: 'health', description: 'Health insurance & telemedicine access', route: '/benefits-plus' },
  { id: 'learning', category: 'growth', title: 'Learning', icon: 'learning', description: 'Upskill with 1000+ online courses', route: '/benefits-plus' },
  { id: 'insurance', category: 'financial', title: 'Insurance', icon: 'insurance', description: 'Life, health & accident coverage', route: '/benefits-plus' },
]

// ── Brand offers shown on the Home screen + Personalized Benefits page ──
// `category` drives personalization; `ctaVariant` drives the button style.
const OFFER_CATALOG = [
  { id: 'offer_swiggy_800', brand: 'Swiggy', logo: 'swiggy', category: 'food', title: '₹800 cashback', subtitle: 'On orders above ₹599', ctaLabel: 'Use now', ctaVariant: 'filled', route: '/benefits-plus' },
  { id: 'offer_cultfit_20', brand: 'cult.fit', logo: 'cultfit', category: 'fitness', title: '20% Off', subtitle: 'On annual membership', ctaLabel: 'View offer', ctaVariant: 'outline', route: '/benefits-plus' },
  { id: 'offer_zee5_free_month', brand: 'Zee5', logo: 'zee5', category: 'entertainment', title: '1 month free', subtitle: '₹499 from next month', ctaLabel: 'View offer', ctaVariant: 'outline', route: '/benefits-plus' },
  { id: 'offer_zomato_399', brand: 'Zomato', logo: 'zomato', category: 'food', title: '₹399 cashback', subtitle: 'On orders above ₹599', ctaLabel: 'Use now', ctaVariant: 'filled', route: '/benefits-plus' },
  { id: 'offer_swiggy_249', brand: 'Swiggy', logo: 'swiggy', category: 'food', title: '₹249 cashback', subtitle: 'On orders above ₹699', ctaLabel: 'Use now', ctaVariant: 'filled', route: '/benefits-plus' },
  { id: 'offer_cultfit_25', brand: 'cult.fit', logo: 'cultfit', category: 'fitness', title: '25% Off', subtitle: 'On annual membership', ctaLabel: 'View offer', ctaVariant: 'outline', route: '/benefits-plus' },
]

// ── Coupon codes shown in the Home screen's "Coupons for you" carousel ──
const COUPON_CATALOG = [
  { id: 'coupon_cultfit', brand: 'cultfit', category: 'fitness', code: 'FITFIRST20', description: '20% off on 6 month membership' },
  { id: 'coupon_zee5', brand: 'zee5', category: 'entertainment', code: 'WTCHNOW', description: '₹200 off on annual plan' },
  { id: 'coupon_swiggy', brand: 'swiggy', category: 'food', code: 'FEASTON', description: '15% off up to ₹150 on your next order' },
]

// Maps a Rewards-redemption's subscriptionId to the offer/coupon category
// it signals interest in. Kept separate from SUBSCRIPTION_CATALOGUE in
// rewards.controller.js since the two lists serve different purposes.
const CATEGORY_BY_REDEMPTION = {
  swiggy: 'food',
  zee5: 'entertainment',
  youtube: 'entertainment',
  spotify: 'entertainment',
}

const LOW_WELLNESS_THRESHOLD = 75 // out of 150 — see User.lifeScoreBreakdown

/**
 * Looks up which offer/coupon categories a user has signalled interest in
 * via past Rewards redemptions.
 */
async function getRedeemedCategories(userId) {
  const redemptions = await Redemption.find({ user: userId }).select('subscriptionId').lean()
  const categories = new Set()
  for (const { subscriptionId } of redemptions) {
    const category = CATEGORY_BY_REDEMPTION[subscriptionId]
    if (category) categories.add(category)
  }
  return categories
}

/**
 * Reorders a catalog by relevance to one user. Items that matched a
 * personalization rule carry a `reason` explaining why they were surfaced;
 * everything else keeps the catalogue's curated order as a stable fallback.
 */
function rankByRelevance(catalog, { redeemedCategories, wellness }) {
  return catalog
    .map((item, index) => {
      let score = catalog.length - index // curated order as the tiebreaker
      let reason = null

      if (redeemedCategories.has(item.category)) {
        score += 10
        reason = `Based on your past ${item.category} redemptions`
      } else if (item.category === 'fitness' && wellness < LOW_WELLNESS_THRESHOLD) {
        score += 8
        reason = 'Suggested to help boost your wellness score'
      }

      return { item, score, reason }
    })
    .sort((a, b) => b.score - a.score)
    .map(({ item, reason }) => (reason ? { ...item, reason } : item))
}

// ─────────────────────────────────────────────────────────
// GET /api/benefits — all available benefits
// ─────────────────────────────────────────────────────────
exports.getAllBenefits = (req, res) => {
  res.json({ success: true, benefits: BENEFITS })
}

// ─────────────────────────────────────────────────────────
// GET /api/benefits/recommendations — AI cross-sell suggestions
// ─────────────────────────────────────────────────────────
exports.getRecommendations = (req, res) => {
  // TODO: Replace with ML-based recommendations using user behavior
  const recommendations = [
    {
      id: 'rec_1',
      benefit: BENEFITS.find((b) => b.id === 'insurance'),
      reason: 'Loan users often benefit from insurance coverage',
      savingsPotential: '₹5,000/year',
    },
    {
      id: 'rec_2',
      benefit: BENEFITS.find((b) => b.id === 'learning'),
      reason: 'Top performers in your department use learning credits',
      savingsPotential: '₹3,200/year',
    },
    {
      id: 'rec_3',
      benefit: BENEFITS.find((b) => b.id === 'coupons'),
      reason: 'Unused coupon value detected in your account',
      savingsPotential: '₹1,200/month',
    },
  ]
  res.json({ success: true, recommendations })
}

// ─────────────────────────────────────────────────────────
// GET /api/benefits/offers — personalized brand offers
// Used by both the Home screen preview and the Personalized Benefits page.
// ─────────────────────────────────────────────────────────
exports.getOffers = async (req, res, next) => {
  try {
    const redeemedCategories = await getRedeemedCategories(req.user._id)
    const wellness = req.user.lifeScoreBreakdown?.wellness ?? 0

    const offers = rankByRelevance(OFFER_CATALOG, { redeemedCategories, wellness })
    res.json({ success: true, offers })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────────────────
// GET /api/benefits/coupons — personalized coupon codes
// ─────────────────────────────────────────────────────────
exports.getCoupons = async (req, res, next) => {
  try {
    const redeemedCategories = await getRedeemedCategories(req.user._id)
    const wellness = req.user.lifeScoreBreakdown?.wellness ?? 0

    const coupons = rankByRelevance(COUPON_CATALOG, { redeemedCategories, wellness })
    res.json({ success: true, coupons })
  } catch (err) { next(err) }
}
