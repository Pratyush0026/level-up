export const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api'

// ─────────────────────────────────────────────
// Token helpers (localStorage)
// ─────────────────────────────────────────────
export const TokenStore = {
  getAccess:  () => localStorage.getItem('lu_access'),
  getRefresh: () => localStorage.getItem('lu_refresh'),
  setTokens:  (access, refresh) => {
    localStorage.setItem('lu_access', access)
    if (refresh) localStorage.setItem('lu_refresh', refresh)
  },
  clear: () => {
    localStorage.removeItem('lu_access')
    localStorage.removeItem('lu_refresh')
    localStorage.removeItem('lu_user')
  },
}

export const UserStore = {
  get:   () => { try { return JSON.parse(localStorage.getItem('lu_user')) } catch { return null } },
  set:   (u) => localStorage.setItem('lu_user', JSON.stringify(u)),
  clear: () => localStorage.removeItem('lu_user'),
}

// ─────────────────────────────────────────────
// Core fetch wrapper
// ─────────────────────────────────────────────
async function request(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) }

  const token = TokenStore.getAccess()
  if (token) headers['Authorization'] = `Bearer ${token}`

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  })

  // Auto-refresh on 401 TOKEN_EXPIRED
  if (res.status === 401) {
    const errBody = await res.json().catch(() => ({}))
    if (errBody.code === 'TOKEN_EXPIRED') {
      const refreshed = await tryRefresh()
      if (refreshed) {
        // Retry original request with new token
        headers['Authorization'] = `Bearer ${TokenStore.getAccess()}`
        const retry = await fetch(`${BASE_URL}${path}`, {
          ...options,
          headers,
          body: options.body ? JSON.stringify(options.body) : undefined,
        })
        const data = await retry.json()
        if (!retry.ok) throw new ApiError(data.message || 'Request failed', retry.status, data)
        return data
      } else {
        // Refresh failed — force logout
        TokenStore.clear()
        window.location.href = '/login'
        throw new ApiError('Session expired. Please login again.', 401)
      }
    }
    throw new ApiError(errBody.message || 'Unauthorized', 401, errBody)
  }

  const data = await res.json().catch(() => ({ success: false, message: 'Invalid server response' }))
  if (!res.ok) throw new ApiError(data.message || 'Request failed', res.status, data)
  return data
}

async function tryRefresh() {
  const refreshToken = TokenStore.getRefresh()
  if (!refreshToken) return false
  try {
    const res = await fetch(`${BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    })
    if (!res.ok) return false
    const data = await res.json()
    TokenStore.setTokens(data.accessToken, data.refreshToken)
    return true
  } catch {
    return false
  }
}

export class ApiError extends Error {
  constructor(message, status, data = {}) {
    super(message)
    this.name   = 'ApiError'
    this.status = status
    this.data   = data
  }
}

// ─────────────────────────────────────────────
// Auth API
// ─────────────────────────────────────────────
export const authApi = {
  register:           (body)              => request('/auth/register',            { method: 'POST', body }),
  sendOtp:            (empId)             => request('/auth/send-otp',            { method: 'POST', body: { empId } }),
  verifyOtp:          (empId, otp, purpose) => request('/auth/verify-otp',        { method: 'POST', body: { empId, otp, purpose } }),
  logout:             ()                  => request('/auth/logout',              { method: 'POST' }),
  completeOnboarding: ()                  => request('/auth/complete-onboarding', { method: 'POST' }),
}

// ─────────────────────────────────────────────
// User API
// ─────────────────────────────────────────────
export const userApi = {
  getMe:             ()     => request('/users/me'),
  updateMe:          (body) => request('/users/me',        { method: 'PUT', body }),
  getStats:          ()     => request('/users/me/stats'),
  updatePreferences: (body) => request('/users/preferences', { method: 'PATCH', body }),
}

// ─────────────────────────────────────────────
// Wallet API
// ─────────────────────────────────────────────
export const walletApi = {
  getBalance:     ()       => request('/wallet/balance'),
  getLoanOffers:  ()       => request('/wallet/loan-offers'),
  getQuickLimits: ()       => request('/wallet/quick-limits'),
  getTransactions:(page)   => request(`/wallet/transactions?page=${page || 1}`),
  createOrder:    (amount) => request('/wallet/razorpay/order',  { method: 'POST', body: { amount } }),
  verifyPayment:  (body)   => request('/wallet/razorpay/verify', { method: 'POST', body }),
  withdraw:       (body)   => request('/wallet/withdraw',        { method: 'POST', body }),
  applyLoan:      (body)   => request('/wallet/apply-loan',      { method: 'POST', body }),
  updateAutoDeposit: (body) => request('/wallet/auto-deposit',   { method: 'PATCH', body }),
}

// ─────────────────────────────────────────────
// Metal Prices API (gold/silver tracking)
// ─────────────────────────────────────────────
export const metalPricesApi = {
  getRates:  () => request('/metal-prices/rates'),
  getJourney:() => request('/metal-prices/journey'),
}

// ─────────────────────────────────────────────
// Life Score API
// ─────────────────────────────────────────────
export const lifeScoreApi = {
  get:        ()     => request('/life-score'),
  getHistory: (days) => request(`/life-score/history?days=${days || 30}`),
}

// ─────────────────────────────────────────────
// Tasks API
// ─────────────────────────────────────────────
export const tasksApi = {
  getAll:   (status)    => request(`/tasks${status ? `?status=${status}` : ''}`),
  getOne:   (id)        => request(`/tasks/${id}`),
  complete: (id, body)  => request(`/tasks/${id}/complete`, { method: 'POST', body }),
  create:   (body)      => request('/tasks',                { method: 'POST', body }),
}

// ─────────────────────────────────────────────
// Insights API
// ─────────────────────────────────────────────
export const insightsApi = {
  getMonthly:       () => request('/insights/monthly'),
  getHiddenMoney:   () => request('/insights/hidden-money'),
  getFutureYou:     () => request('/insights/future-you'),
  // Cheap, non-AI teaser for the Home widget — see benefitsApi.getOffers'
  // scope split for the same "don't call the expensive endpoint on every
  // Home visit" reasoning.
  getFutureYouTeaser: () => request('/insights/future-you/teaser'),
}

// ─────────────────────────────────────────────
// Benefits API
// ─────────────────────────────────────────────
export const benefitsApi = {
  getAll:             () => request('/benefits'),
  getPreferenceOptions: () => request('/benefits/preference-options'),
  getRecommendations: () => request('/benefits/recommendations'),
  // `scope: 'home'` gets the compact, preference-filtered Home card list;
  // omit it for the full "Personalized Benefits" page (ranked, unfiltered).
  getOffers:          ({ scope } = {}) => request(`/benefits/offers${scope ? `?scope=${scope}` : ''}`),
  getCoupons:         () => request('/benefits/coupons'),
  getExpiringCoupons: () => request('/benefits/coupons/expiring'),
  collectCoupon:      (couponId) => request(`/benefits/coupons/${couponId}/collect`, { method: 'POST' }),
  availOffer:         (offerId) => request(`/benefits/offers/${offerId}/avail`, { method: 'POST' }),
  getAvailedBenefits: () => request('/benefits/availed'),
}

// ─────────────────────────────────────────────
// Notifications API
// ─────────────────────────────────────────────
export const notificationApi = {
  getAll:  () => request('/notifications'),
  readAll: () => request('/notifications/read-all', { method: 'POST' }),
}

// ─────────────────────────────────────────────
// Rewards API
// ─────────────────────────────────────────────
export const rewardsApi = {
  /**
   * Fetch leaderboard entries.
   * @param {'life-score'|'this-month'|'all-time'} type
   * @param {number} limit - max entries to return (default 20)
   */
  getLeaderboard: (type = 'life-score', limit = 20) =>
    request(`/rewards/leaderboard?type=${type}&limit=${limit}`),

  /**
   * Fetch current user's reward points balance + earned badges.
   */
  getBadges: () => request('/rewards/badges'),

  /**
   * Redeem a subscription by its slug.
   * @param {'spotify'|'zee5'|'youtube'|'swiggy'} subscriptionId
   */
  redeem: (subscriptionId) =>
    request('/rewards/redeem', { method: 'POST', body: { subscriptionId } }),
}

// ─────────────────────────────────────────────
// Wellness API (daily mood check-in + Energy Trend)
// ─────────────────────────────────────────────
export const wellnessApi = {
  getToday: () => request('/wellness/today'),
  /**
   * @param {7|30} days
   */
  getTrend: (days = 7) => request(`/wellness/trend?days=${days}`),
  getRecommendations: () => request('/wellness/recommendations'),
  /**
   * @param {'bad'|'low'|'okay'|'good'|'great'} mood
   */
  checkin: (mood) => request('/wellness/checkin', { method: 'POST', body: { mood } }),
}

// ─────────────────────────────────────────────
// Health Benefits API (Wellness tab's benefit carousel + request forms)
// ─────────────────────────────────────────────
export const healthBenefitsApi = {
  getAll: () => request('/health-benefits'),
  /**
   * @param {string} benefitId
   * @param {Record<string, string>} formData
   */
  submitRequest: (benefitId, formData) =>
    request(`/health-benefits/${benefitId}/request`, { method: 'POST', body: { formData } }),
}

// ─────────────────────────────────────────────
// Tax Filing API
// ─────────────────────────────────────────────
export const taxFilingApi = {
  /**
   * @param {{ financialYear: string, employmentType: string, annualIncome: number }} body
   */
  submitRequest: (body) => request('/tax-filing/request', { method: 'POST', body }),
}

// ─────────────────────────────────────────────
// Feedback API — the monthly "how's your experience" prompt
// ─────────────────────────────────────────────
export const feedbackApi = {
  getStatus: () => request('/feedback/status'),
  /**
   * @param {{ sentiment: 'positive'|'negative', comment?: string }} body
   */
  submit: (body) => request('/feedback', { method: 'POST', body }),
}

// ─────────────────────────────────────────────
// Stories API — real monthly activity counts backing the Wrapped slides
// ─────────────────────────────────────────────
export const storiesApi = {
  getWrapped: () => request('/stories/wrapped'),
}

// ─────────────────────────────────────────────
// Store API (product catalog, wallet checkout, purchase history)
// ─────────────────────────────────────────────
export const storeApi = {
  /**
   * @param {{ category?: string, brand?: string }} [filters]
   */
  getProducts: (filters = {}) => {
    const params = new URLSearchParams()
    if (filters.category) params.set('category', filters.category)
    if (filters.brand) params.set('brand', filters.brand)
    const query = params.toString()
    return request(`/store/products${query ? `?${query}` : ''}`)
  },
  getProduct: (productId) => request(`/store/products/${productId}`),
  purchase: (productId) => request(`/store/products/${productId}/purchase`, { method: 'POST' }),
  getPurchases: () => request('/store/purchases'),
}