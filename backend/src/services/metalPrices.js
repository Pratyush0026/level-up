/**
 * metalPrices.js
 * Gold/silver rate tracking — built on two free, keyless public endpoints:
 *
 *   1. Yahoo Finance's public chart API (query1.finance.yahoo.com) for
 *      COMEX gold (GC=F) and silver (SI=F) futures, quoted in USD per
 *      troy ounce. Undocumented/unofficial but widely relied on and free.
 *   2. open.er-api.com for the USD -> INR conversion rate (also free,
 *      no key, no signup).
 *
 * INDIA LANDED-COST ADJUSTMENT: the two feeds above only give the raw
 * international spot price converted to INR — that alone runs well below
 * what's quoted as "today's gold/silver rate" in India, because imported
 * bullion carries customs duty and GST before it ever reaches a dealer.
 * We apply that duty + GST load (see constants below) so the number shown
 * lines up with published India bullion rates instead of silently
 * under-reporting by ~18%. This still won't match a specific jeweller to
 * the rupee (dealer premiums + making charges vary by city/shop), which
 * is why we keep it as an explicit disclaimer rather than a promise.
 *
 * Duty figures: Basic Customs Duty + Agriculture Infrastructure &
 * Development Cess + Social Welfare Surcharge on gold/silver bullion were
 * raised to a combined 15% effective 13 May 2026 (CBIC notification;
 * see taxguru.in/businesstoday.in coverage). GST on bullion has held at
 * 3% for years. Update INDIA_IMPORT_DUTY_RATE here if that duty changes
 * in a future budget/notification — it's the one number this whole
 * adjustment hinges on.
 *
 * Cached in-memory for 15 minutes so we're not hammering either free
 * endpoint on every page load — also makes the page fast.
 */

const logger = require('../config/logger')

const TROY_OUNCE_IN_GRAMS = 31.1034768
const CACHE_TTL_MS = 15 * 60 * 1000
const HISTORY_POINTS = 7 // last 7 trading days, for the sparkline

// Combined customs duty (BCD + AIDC + SWS) on imported gold/silver bullion,
// effective 13 May 2026 — see module comment above.
const INDIA_IMPORT_DUTY_RATE = 0.15
// GST on gold/silver bullion.
const INDIA_GST_RATE = 0.03
const INDIA_LANDED_COST_MULTIPLIER = (1 + INDIA_IMPORT_DUTY_RATE) * (1 + INDIA_GST_RATE)

const YAHOO_HEADERS = { 'User-Agent': 'Mozilla/5.0' }

let cache = { data: null, fetchedAt: 0 }

async function fetchYahooChart(symbol) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?interval=1d&range=1mo`
  const res = await fetch(url, { headers: YAHOO_HEADERS })
  if (!res.ok) throw new Error(`Yahoo chart fetch failed for ${symbol}: ${res.status}`)

  const json = await res.json()
  const result = json?.chart?.result?.[0]
  if (!result) throw new Error(`Yahoo chart returned no data for ${symbol}`)

  const closes = (result.indicators?.quote?.[0]?.close || []).filter((v) => typeof v === 'number')

  // meta.chartPreviousClose is unreliable for these futures symbols — it's
  // seen returning a stale value tens of dollars off the actual prior
  // session (likely a rollover/caching quirk on Yahoo's side), which was
  // producing bogus double-digit "daily change" numbers. The daily closes
  // array is the same data the sparkline is built from and is internally
  // consistent, so derive the previous close from it instead: the last
  // entry is the latest session (== regularMarketPrice), the one before
  // it is the actual previous close.
  const previousCloseUsd = closes.length >= 2 ? closes[closes.length - 2] : result.meta.chartPreviousClose

  return {
    pricePerOunceUsd: result.meta.regularMarketPrice,
    previousCloseUsd,
    recentClosesUsd: closes.slice(-HISTORY_POINTS),
  }
}

async function fetchUsdToInrRate() {
  const res = await fetch('https://open.er-api.com/v6/latest/USD')
  if (!res.ok) throw new Error(`FX rate fetch failed: ${res.status}`)
  const json = await res.json()
  const rate = json?.rates?.INR
  if (!rate) throw new Error('FX rate response missing INR')
  return rate
}

function usdPerOunceToInrPerGram(usdPerOunce, usdToInr) {
  return (usdPerOunce / TROY_OUNCE_IN_GRAMS) * usdToInr * INDIA_LANDED_COST_MULTIPLIER
}

/**
 * A simple, transparent rule of thumb — NOT investment advice, just a
 * label based on how far today's move is from flat. Documented as a
 * heuristic in the API response itself (see `confidenceBasis`).
 */
function buyingConfidence(changePercent) {
  if (changePercent <= -1) return { label: 'Good time to buy', confidence: 'Medium confidence' }
  if (changePercent >= 1.5) return { label: 'Consider waiting', confidence: 'Medium confidence' }
  return { label: 'Stable', confidence: 'Low volatility' }
}

async function buildMetalRates() {
  const [gold, silver, usdToInr] = await Promise.all([
    fetchYahooChart('GC=F'),
    fetchYahooChart('SI=F'),
    fetchUsdToInrRate(),
  ])

  const toMetalPayload = ({ pricePerOunceUsd, previousCloseUsd, recentClosesUsd }) => {
    const pricePerGram = usdPerOunceToInrPerGram(pricePerOunceUsd, usdToInr)
    const previousPricePerGram = usdPerOunceToInrPerGram(previousCloseUsd, usdToInr)
    const changePercent = ((pricePerGram - previousPricePerGram) / previousPricePerGram) * 100
    const history = recentClosesUsd.map((usd) => Math.round(usdPerOunceToInrPerGram(usd, usdToInr) * 100) / 100)

    return {
      pricePerGram: Math.round(pricePerGram * 100) / 100,
      changePercent: Math.round(changePercent * 100) / 100,
      history,
      ...buyingConfidence(changePercent),
    }
  }

  return {
    gold: toMetalPayload(gold),
    silver: toMetalPayload(silver),
    usdToInr: Math.round(usdToInr * 100) / 100,
    asOf: new Date().toISOString(),
    disclaimer: 'International spot rates converted to INR with import duty & GST applied to approximate India bullion rates — local jeweller prices can still run a little higher due to dealer premiums and making charges.',
    confidenceBasis: 'A simple rule of thumb based on today\'s price move, not financial advice.',
  }
}

/**
 * Returns cached rates if fresh, otherwise fetches new ones. Falls back to
 * a stale cache (clearly marked) rather than a hard failure if the free
 * upstream endpoints are temporarily down — never fabricates a rate.
 */
async function getMetalRates() {
  const isFresh = cache.data && Date.now() - cache.fetchedAt < CACHE_TTL_MS
  if (isFresh) return cache.data

  try {
    const data = await buildMetalRates()
    cache = { data, fetchedAt: Date.now() }
    return data
  } catch (err) {
    logger.error(`[METAL PRICES] fetch failed: ${err.message}`)
    if (cache.data) {
      return { ...cache.data, isStale: true }
    }
    throw err
  }
}

module.exports = { getMetalRates }
