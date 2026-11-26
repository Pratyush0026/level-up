/**
 * benefits.controller.js
 * Handles: benefits catalog, cross-sell recommendations, and the
 * "AI personalized" offers/coupons shown on the Home screen.
 *
 * ── Personalization model (rule-based, not ML) ──────────────────────────
 * We don't have enough interaction volume yet to train a real recommender,
 * so offers/coupons are ranked with signals pulled from data we already
 * collect elsewhere in the app, strongest first:
 *
 *   1. Explicit preference — the categories the user picked on the
 *      "Let's personalize your experience" onboarding screen
 *      (User.preferences.categories). This is the user directly telling us
 *      what they want, so it outranks everything inferred below. The Home
 *      screen's compact "AI Personalized Benefits" card goes further and
 *      FILTERS to only these categories (see getOffers' `scope=home`) —
 *      not just reorders — so picking "Fitness & gym" visibly means only
 *      fitness offers show up there.
 *
 *   2. Interaction history — categories of coupons collected ("Copy code")
 *      and offers availed ("Use now"/"View offer"), plus Rewards
 *      redemptions. Every tap is a vote for that category; someone who
 *      keeps collecting food coupons clearly cares about food even if they
 *      never said so explicitly.
 *
 *   3. Wellness sub-score (User.lifeScoreBreakdown.wellness, out of 150).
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
const CouponCollection = require('../models/CouponCollection.model')
const OfferCollection = require('../models/OfferCollection.model')
const HealthBenefitRequest = require('../models/HealthBenefitRequest.model')
const User = require('../models/User.model')
const Transaction = require('../models/Transaction.model')
const { createNotification } = require('./notification.controller')

// ── Benefits catalog — replace with a DB-backed table in production ──
const BENEFITS = [
  { id: 'loans', category: 'financial', title: 'Loans', icon: 'loan', description: 'Personal, home & auto loans at best rates', route: '/loan-offers' },
  { id: 'salary_adv', category: 'financial', title: 'Salary Advance', icon: 'salary', description: 'Get up to 3 months salary in advance', route: '/loan-offers' },
  { id: 'coupons', category: 'lifestyle', title: 'Coupons', icon: 'coupon', description: 'Exclusive discounts on 500+ brands', route: '/benefits-plus' },
  { id: 'healthcare', category: 'wellness', title: 'Healthcare', icon: 'health', description: 'Health insurance & telemedicine access', route: '/benefits-plus' },
  { id: 'learning', category: 'growth', title: 'Learning', icon: 'learning', description: 'Upskill with 1000+ online courses', route: '/benefits-plus' },
  { id: 'insurance', category: 'financial', title: 'Insurance', icon: 'insurance', description: 'Life, health & accident coverage', route: '/benefits-plus' },
]

// ── Onboarding preference taxonomy ──────────────────────────────────────
// Single source of truth for the category chips shown on the "Let's
// personalize your experience" screen (onboarding + standalone /preferences
// flow) and for the financial-goal options on the step right after it.
// Exposed via GET /api/benefits/preference-options so the frontend never
// hardcodes a second copy of these labels.
const CATEGORY_OPTIONS = [
  { id: 'fitness', label: 'Fitness & gym', icon: 'pref-fitness-gym' },
  { id: 'food', label: 'Food & drinks', icon: 'pref-food-drinks' },
  { id: 'wellness', label: 'Mental wellness', icon: 'pref-mental-wellness' },
  { id: 'health', label: 'Health insurance', icon: 'pref-health-insurance' },
  { id: 'shopping', label: 'Shopping', icon: 'pref-shopping' },
  { id: 'travel', label: 'Travel', icon: 'pref-travel' },
]
const CATEGORY_LABEL = Object.fromEntries(CATEGORY_OPTIONS.map((c) => [c.id, c.label]))

const FINANCIAL_GOAL_OPTIONS = [
  { id: 'save_more', label: 'Save more each month', icon: 'PiggyBank' },
  { id: 'pay_off_loans', label: 'Pay off loans/EMIs faster', icon: 'Landmark' },
  { id: 'grow_investments', label: 'Grow my investments', icon: 'TrendingUp' },
  { id: 'exploring', label: 'Just exploring for now', icon: 'Compass' },
]

// ── Brand offers shown on the Home screen + Personalized Benefits page ──
// `category` drives personalization; `ctaVariant` drives the button style.
const OFFER_CATALOG = [
  { id: 'offer_swiggy_80', brand: 'Swiggy', logo: 'swiggy', category: 'food', title: '₹80 cashback', subtitle: 'On orders above ₹599', ctaLabel: 'Use now', ctaVariant: 'filled', route: '/benefits-plus' },
  { id: 'offer_zomato_49', brand: 'Zomato', logo: 'zomato', category: 'food', title: '₹49 cashback', subtitle: 'On orders above ₹249', ctaLabel: 'Use now', ctaVariant: 'filled', route: '/benefits-plus' },
  { id: 'offer_dominos_pizza', brand: "Domino's", logo: 'dominos', category: 'food', title: '1 free pizza', subtitle: 'On order above ₹1499', ctaLabel: 'Use now', ctaVariant: 'filled', route: '/benefits-plus' },
  { id: 'offer_burgersingh_drink', brand: 'Burger Singh', logo: 'burgersingh', category: 'food', title: 'Free drink', subtitle: 'On your first order', ctaLabel: 'Use now', ctaVariant: 'filled', route: '/benefits-plus' },
  { id: 'offer_california_burrito_99', brand: 'California Burrito', logo: 'california_burrito', category: 'food', title: '₹99 off', subtitle: 'On order above ₹649', ctaLabel: 'Use now', ctaVariant: 'filled', route: '/benefits-plus' },
  { id: 'offer_cultfit_20', brand: 'cult.fit', logo: 'cultfit', category: 'fitness', title: '20% Off', subtitle: 'On annual membership', ctaLabel: 'View offer', ctaVariant: 'outline', route: '/benefits-plus' },
  { id: 'offer_golds_gym_35', brand: "Gold's Gym", logo: 'golds_gym', category: 'fitness', title: '35% Off', subtitle: 'On annual membership', ctaLabel: 'View offer', ctaVariant: 'outline', route: '/benefits-plus' },
  { id: 'offer_apollo_hospitals_199', brand: 'Apollo Hospitals', logo: 'apollo_hospitals', category: 'health', title: '₹199 cashback', subtitle: 'On purchase above ₹1299', ctaLabel: 'Use now', ctaVariant: 'filled', route: '/benefits-plus' },
  { id: 'offer_anytime_fitness_25', brand: 'Anytime Fitness', logo: 'anytime_fitness', category: 'fitness', title: '25% Off', subtitle: 'On annual membership', ctaLabel: 'View offer', ctaVariant: 'outline', route: '/benefits-plus' },
  { id: 'offer_muscleblaze_1000', brand: 'MuscleBlaze', logo: 'muscleblaze', category: 'fitness', title: '₹1000 off', subtitle: 'On purchase above ₹6999', ctaLabel: 'Use now', ctaVariant: 'filled', route: '/benefits-plus' },
]

// Extracts a real ₹ figure from an offer's title (e.g. "₹80 cashback",
// "₹1000 off") so availing it can credit that exact amount to the wallet.
// Returns null for %-off or free-item offers ("20% Off", "1 free pizza") —
// same reasoning as COUPON_CATALOG's comment below: there's no fixed base
// to compute a real number from, so we don't invent one.
function parseOfferCashback(offer) {
  const match = /₹(\d+)/.exec(offer.title)
  return match ? Number(match[1]) : null
}

// ── Coupon codes shown in the Home screen's "Coupons for you" carousel ──
// `expiresInDays` backs the "Expiring soon" card. We deliberately don't
// keep a `value` (₹ savings) field here: a flat discount like zee5's "₹200
// off" has a real, exact figure, but a percentage discount like cultfit's
// "20% off on 6 month membership" doesn't — 20% of what, exactly, isn't
// shown anywhere in the UI, so putting a number on it would be a guess
// dressed up as a fact. The "Expiring soon" screens show a real coupon
// COUNT instead of a combined ₹ total for exactly this reason.
const COUPON_CATALOG = [
  { id: 'coupon_cultfit', brand: 'cultfit', category: 'fitness', code: 'FITFIRST20', description: '20% off on 6 month membership', expiresInDays: 4 },
  { id: 'coupon_zee5', brand: 'zee5', category: 'entertainment', code: 'WTCHNOW', description: '₹200 off on annual plan', expiresInDays: 6 },
  { id: 'coupon_swiggy', brand: 'swiggy', category: 'food', code: 'FEASTON', description: '15% off up to ₹150 on your next order', expiresInDays: 2 },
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

// Shared by the Home screen's "Expiring soon" card and its full-page
// "View all" — keeping the threshold in one place means the two screens
// can never disagree on what counts as "expiring soon".
const EXPIRING_WITHIN_DAYS = 7

/**
 * Aggregates every interaction signal we have for one user into a
 * per-category weight: Rewards redemptions (strongest — a paid
 * subscription), plus every coupon collected ("Copy code") and offer
 * availed ("Use now"/"View offer"). Each is a real tap, i.e. a vote for
 * that category, not a guess.
 */
async function getInteractionWeights(userId) {
  const [redemptions, coupons, offers] = await Promise.all([
    Redemption.find({ user: userId }).select('subscriptionId').lean(),
    CouponCollection.find({ user: userId }).select('category').lean(),
    OfferCollection.find({ user: userId }).select('category').lean(),
  ])

  const weights = new Map()
  const bump = (category, amount) => {
    if (!category) return
    weights.set(category, (weights.get(category) || 0) + amount)
  }

  for (const { subscriptionId } of redemptions) {
    bump(CATEGORY_BY_REDEMPTION[subscriptionId], 10)
  }
  for (const { category } of coupons) bump(category, 6)
  for (const { category } of offers) bump(category, 6)

  return weights
}

/**
 * Reorders a catalog by relevance to one user. Items that matched a
 * personalization rule carry a `reason` explaining why they were surfaced;
 * everything else keeps the catalogue's curated order as a stable fallback.
 *
 * Signal priority: explicit onboarding preference > interaction history >
 * low-wellness nudge. Explicit preference always wins the sort (score +100)
 * since the user told us directly — interaction history only reorders
 * within "everything else".
 */
function rankByRelevance(catalog, { preferredCategories, interactionWeights, wellness }) {
  return catalog
    .map((item, index) => {
      let score = catalog.length - index // curated order as the tiebreaker
      let reason = null

      const interactionBoost = interactionWeights.get(item.category) || 0

      if (preferredCategories.has(item.category)) {
        score += 100 + interactionBoost
        reason = `Because you told us you're into ${CATEGORY_LABEL[item.category] || item.category}`
      } else if (interactionBoost > 0) {
        score += interactionBoost
        reason = `Based on your past ${item.category} activity`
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
// GET /api/benefits/preference-options — category + financial-goal chips
// shown on the onboarding "Let's personalize your experience" screen and
// the standalone /preferences flow. Single source of truth so the
// frontend never hardcodes a second copy that can drift from the backend
// taxonomy `rankByRelevance` actually scores against.
// ─────────────────────────────────────────────────────────
exports.getPreferenceOptions = (req, res) => {
  res.json({ success: true, categories: CATEGORY_OPTIONS, financialGoals: FINANCIAL_GOAL_OPTIONS })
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
//
// `?scope=home` — the Home screen's compact "AI Personalized Benefits"
// card. When the user has picked categories, this FILTERS to only those
// (falling back to the full ranked catalog if none of the catalog matches,
// so the card is never empty). Without `scope=home` (the full
// "Personalized Benefits" page's "View all"), every offer is returned,
// ranked, each carrying a `reason` when one applies — the "why am I seeing
// this" transparency the filtered Home card doesn't have room for.
// ─────────────────────────────────────────────────────────
exports.getOffers = async (req, res, next) => {
  try {
    const preferredCategories = new Set(req.user.preferences?.categories || [])
    const interactionWeights = await getInteractionWeights(req.user._id)
    const wellness = req.user.lifeScoreBreakdown?.wellness ?? 0

    const ranked = rankByRelevance(OFFER_CATALOG, { preferredCategories, interactionWeights, wellness })

    if (req.query.scope !== 'home') {
      return res.json({ success: true, offers: ranked })
    }

    const filtered = preferredCategories.size > 0
      ? ranked.filter((offer) => preferredCategories.has(offer.category))
      : ranked

    res.json({
      success: true,
      offers: filtered.length > 0 ? filtered : ranked,
      // True when the user picked categories we don't have any offers for
      // yet (e.g. only Shopping/Travel) — the frontend can use this to
      // show a softer "more offers coming for your picks" note instead of
      // silently showing unrelated ones with no explanation.
      isFallback: filtered.length === 0 && preferredCategories.size > 0,
    })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────────────────
// GET /api/benefits/coupons — personalized coupon codes
// ─────────────────────────────────────────────────────────
exports.getCoupons = async (req, res, next) => {
  try {
    const preferredCategories = new Set(req.user.preferences?.categories || [])
    const interactionWeights = await getInteractionWeights(req.user._id)
    const wellness = req.user.lifeScoreBreakdown?.wellness ?? 0

    const coupons = rankByRelevance(COUPON_CATALOG, { preferredCategories, interactionWeights, wellness })
    res.json({ success: true, coupons })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────────────────
// GET /api/benefits/coupons/expiring — Home screen's "Expiring soon" card
// and its full-page "View all". Same ranking as /coupons, but narrowed to
// coupons expiring within EXPIRING_WITHIN_DAYS and sorted soonest-first —
// urgency, not relevance, is what matters once you're already looking at
// this list. No combined ₹ total here — see the COUPON_CATALOG comment for
// why; `coupons.length` is the one number about this list that's always
// exactly true.
// ─────────────────────────────────────────────────────────
exports.getExpiringCoupons = async (req, res, next) => {
  try {
    const preferredCategories = new Set(req.user.preferences?.categories || [])
    const interactionWeights = await getInteractionWeights(req.user._id)
    const wellness = req.user.lifeScoreBreakdown?.wellness ?? 0

    const expiring = rankByRelevance(COUPON_CATALOG, { preferredCategories, interactionWeights, wellness })
      .filter((coupon) => coupon.expiresInDays <= EXPIRING_WITHIN_DAYS)
      .sort((a, b) => a.expiresInDays - b.expiresInDays)

    res.json({ success: true, coupons: expiring })
  } catch (err) { next(err) }
}

// Read-only exports so other features can reference the same catalog/
// taxonomy instead of duplicating it — e.g. the Wellness tab's "Avail your
// benefits" tip (COUPON_CATALOG), and the Financial Agent's contextBuilder,
// which turns a user's stored `preferences.categories`/`financialGoal` ids
// back into human-readable labels for the system prompt (CATEGORY_OPTIONS,
// FINANCIAL_GOAL_OPTIONS).
exports.COUPON_CATALOG = COUPON_CATALOG
exports.EXPIRING_WITHIN_DAYS = EXPIRING_WITHIN_DAYS
exports.CATEGORY_OPTIONS = CATEGORY_OPTIONS
exports.FINANCIAL_GOAL_OPTIONS = FINANCIAL_GOAL_OPTIONS

// ─────────────────────────────────────────────────────────
// POST /api/benefits/coupons/:id/collect
// Records a coupon as collected (tapped "Copy code") — feeds the
// Profile tab's "Availed benefits" history and fires a notification.
// Idempotent: re-collecting the same coupon is a silent no-op, not a
// second notification.
// ─────────────────────────────────────────────────────────
exports.collectCoupon = async (req, res, next) => {
  try {
    const coupon = COUPON_CATALOG.find((c) => c.id === req.params.id)
    if (!coupon) {
      return res.status(404).json({ success: false, message: 'Unknown coupon' })
    }

    let alreadyCollected = false
    try {
      await CouponCollection.create({
        user: req.user._id,
        couponId: coupon.id,
        brand: coupon.brand,
        code: coupon.code,
        description: coupon.description,
        category: coupon.category,
      })
    } catch (err) {
      if (err.code !== 11000) throw err
      alreadyCollected = true
    }

    if (!alreadyCollected) {
      await createNotification(req.user._id, {
        title: 'Coupon collected! 🎟️',
        desc: `${coupon.code} — ${coupon.description}`,
        icon: 'icon-offer',
        emoji: '🎟️',
        bg: '#FFF5EC',
      })
    }

    res.json({ success: true, message: 'Coupon collected' })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────────────────
// POST /api/benefits/offers/:id/avail
// Records a personalized brand offer as availed (tapped "Use now"/"View
// offer") — feeds the Profile tab's "Availed benefits" history and fires a
// notification, exactly like collectCoupon above. Idempotent: availing the
// same offer twice is a silent no-op, not a second notification — and,
// below, not a second wallet credit either. The OfferCollection unique
// index (user+offerId) is what actually enforces that: a duplicate
// create() always throws E11000, even under concurrent requests, so the
// credit block can never run twice for the same user+offer.
//
// Offers with a real ₹ figure in their title (see parseOfferCashback)
// credit that exact amount to the wallet as a genuine Transaction — this
// is what backs the Stories "wallet savings" slide's Cashback number.
// ─────────────────────────────────────────────────────────
exports.availOffer = async (req, res, next) => {
  try {
    const offer = OFFER_CATALOG.find((o) => o.id === req.params.id)
    if (!offer) {
      return res.status(404).json({ success: false, message: 'Unknown offer' })
    }

    let alreadyAvailed = false
    try {
      await OfferCollection.create({
        user: req.user._id,
        offerId: offer.id,
        brand: offer.brand,
        title: offer.title,
        subtitle: offer.subtitle,
        category: offer.category,
      })
    } catch (err) {
      if (err.code !== 11000) throw err
      alreadyAvailed = true
    }

    let creditedAmount = null
    if (!alreadyAvailed) {
      creditedAmount = parseOfferCashback(offer)
      if (creditedAmount) {
        const updatedUser = await User.findByIdAndUpdate(
          req.user._id,
          { $inc: { 'wallet.balance': creditedAmount, 'wallet.cashbackEarned': creditedAmount } },
          { new: true, select: 'wallet' },
        )
        await Transaction.create({
          user: req.user._id,
          empId: req.user.empId,
          type: 'cashback',
          amount: creditedAmount,
          balanceAfter: updatedUser.wallet.balance,
          description: `Cashback from ${offer.brand} — ${offer.title}`,
          category: 'cashback',
          status: 'completed',
        })
      }

      await createNotification(req.user._id, {
        title: 'Offer availed! 🎉',
        desc: creditedAmount
          ? `${offer.brand} — ₹${creditedAmount} cashback credited to your wallet`
          : `${offer.brand} — ${offer.title}, ${offer.subtitle}`,
        icon: 'icon-offer',
        emoji: '🎉',
        bg: '#ECF5FD',
      })
    }

    res.json({ success: true, message: 'Offer availed', creditedAmount })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────────────────
// GET /api/benefits/availed — Profile tab's "Availed benefits" history
// Merges every benefit-shaped action a user has taken — health-benefit
// form submissions, collected coupons, and availed offers — into one
// chronological list.
// ─────────────────────────────────────────────────────────
exports.getAvailedBenefits = async (req, res, next) => {
  try {
    const [healthRequests, coupons, offers] = await Promise.all([
      HealthBenefitRequest.find({ user: req.user._id }).sort({ createdAt: -1 }).lean(),
      CouponCollection.find({ user: req.user._id }).sort({ createdAt: -1 }).lean(),
      OfferCollection.find({ user: req.user._id }).sort({ createdAt: -1 }).lean(),
    ])

    const items = [
      ...healthRequests.map((r) => ({
        id: String(r._id),
        type: 'health_benefit',
        title: r.benefitTitle,
        desc: `Request submitted · ${r.category}`,
        category: r.category,
        date: r.createdAt,
      })),
      ...coupons.map((c) => ({
        id: String(c._id),
        type: 'coupon',
        title: `${c.brand} — ${c.code}`,
        desc: c.description,
        category: c.category,
        date: c.createdAt,
      })),
      ...offers.map((o) => ({
        id: String(o._id),
        type: 'offer',
        title: `${o.brand} — ${o.title}`,
        desc: o.subtitle,
        category: o.category,
        date: o.createdAt,
      })),
    ].sort((a, b) => new Date(b.date) - new Date(a.date))

    res.json({ success: true, items })
  } catch (err) { next(err) }
}
