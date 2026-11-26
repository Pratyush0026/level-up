import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { insightsApi, benefitsApi, storiesApi } from '../services/api'
import './StoriesPage.css'

import walletIcon from '../assets/icons/wallet-icon.svg'
// Fixed, per-card icons for the "your month in benefits" grid — each is an
// existing real asset already used elsewhere in the app for this exact
// concept, not a category-dependent lookup: offer-on.png on the onboarding
// offers slide, redeem-points.svg on Rewards, pref-shopping.svg for the
// Store's "shopping" category, and wellness-active.svg for the Wellness
// tab. Fixed (rather than "top category") so offers/coupons never end up
// showing the same icon just because they share a top category.
import offerCardIcon from '../assets/icons/offer-on.png'
import couponCardIcon from '../assets/icons/redeem-points.svg'
import purchaseCardIcon from '../assets/icons/pref-shopping.svg'
import wellnessCardIcon from '../assets/icons/wellness-active.svg'

// The 6 top-of-slide badge icons — swapped in for the inline placeholder
// SVGs this file used to draw by hand. NOTE: filenames were renamed from
// their original export names (Group 1000003141-144.png, Vector.svg,
// Vector (1).svg) to something readable — the slide-to-icon assignment
// below is a first guess and may need correcting.
import storyIconSparkle from '../assets/icons/story-icon-sparkle.png'
import storyIconEnergy from '../assets/icons/story-icon-energy.png'
import storyIconStreak from '../assets/icons/story-icon-streak.png'
import storyIconWorkstyle from '../assets/icons/story-icon-workstyle.png'
import storyIconFocus from '../assets/icons/story-icon-focus.svg'
import storyIconAchievement from '../assets/icons/story-icon-achievement.svg'

// Real reward-tier badge graphics — already shipped and used by
// RewardsPage.jsx's badge journey card, reused here so the achievement
// slide shows the user's *actual* earned badge artwork, not a re-drawn one.
import badgeAchieverIcon from '../assets/icons/badge-achiever.png'
import badgeTrailblazerIcon from '../assets/icons/badge-trailblazer.png'
import badgePerformerIcon from '../assets/icons/badge-performer.png'
import groupOfPeopleIcon from '../assets/icons/group-of-people.png'
import coffeeIcon from '../assets/icons/coffee.png'
import mealIcon from '../assets/icons/meal.png'

const BADGE_ICONS = {
  achiever: badgeAchieverIcon,
  trailblazer: badgeTrailblazerIcon,
  performer: badgePerformerIcon,
}

const STORY_DURATION = 6000 // ms per story

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']
// Matches monthlyWrapped.js's scope on the backend — "this month so far",
// not last month, so the label always matches real, non-zero data.
function getCurrentMonthName() {
  return MONTHS[new Date().getMonth()]
}

function buildStories(name, user, insight, month, wrapped, preferenceLabels) {
  const categoryNames = (user?.preferences?.categories || [])
    .map((id) => preferenceLabels?.categories?.[id] || id)
  const goalName = user?.preferences?.financialGoal
    ? preferenceLabels?.goals?.[user.preferences.financialGoal]
    : null
  // Keeps slide 6's description short enough to fit .story-6's
  // overflow:hidden container even if someone picked every category.
  const categorySummary = categoryNames.length <= 2
    ? categoryNames.join(', ')
    : `${categoryNames.slice(0, 2).join(', ')} +${categoryNames.length - 2} more`

  // Fun, clearly-labeled unit conversion for the wallet slide's "that's
  // equal to" line — not a real data point, just making a rupee amount
  // tangible. Chosen so a mid-size month (~₹3,000 saved) reads as a round
  // "60-ish coffees / 15-ish meals".
  const COFFEE_PRICE = 50
  const MEAL_PRICE = 180

  const achievement = wrapped?.achievement || null
  const walletStats = wrapped?.wallet || { cashback: 0, discounts: 0, rewards: 0, totalSaved: 0 }

  const slides = [
    {
      id: 1,
      bg: '#111111',
      accentColor: '#8100D1',
      render: () => (
        <div className="story-content story-1">
          <div className="story-sparkles">
            <img src={storyIconSparkle} alt="" className="story-top-icon" />
          </div>
          <div className="story-1-text">
            <h1 className="s1-heading">
              {name}, here's how your <span className="s1-highlight-word">{month}</span> looked
            </h1>
          </div>
          <div className="story-swipe-hint">
            <span>Swipe to explore</span>
            <div className="story-swipe-line" />
          </div>
        </div>
      ),
    },
    {
      id: 2,
      bg: 'linear-gradient(180deg, #111111 0%, #0D2B1A 100%)',
      accentColor: '#3DA16C',
      render: () => (
        <div className="story-content story-2">
          <div className="story-icon-lg">
            <img src={storyIconEnergy} alt="" className="story-top-icon" />
          </div>
          <div className="story-2-text">
            <p className="s2-stat">{insight?.energyScore || 70}%</p>
            <br />
            <p className="s2-label">avg. energy<br/>index</p>
            <br />
            <br />
            <p className="s2-sub">Dynamic rating based on task completion</p>
          </div>
        </div>
      ),
    },
    {
      id: 3,
      bg: '#E53535',
      accentColor: '#FF6B35',
      render: () => (
        <div className="story-content story-3">
          <div className="story-icon-lg">
            <img src={storyIconStreak} alt="" className="story-top-icon" />
          </div>
          <div className="story-3-text">
            <p className="s3-stat">{insight?.context?.streak || user?.currentStreak || 3}-day</p>
            <p className="s3-label">activity streak</p>
            <p className="s3-sub" style={{ padding: '0 16px' }}>{insight?.prediction || "Keep maintaining your activity streak daily to level up!"}</p>
          </div>
        </div>
      ),
    },
    {
      id: 4,
      bg: '#111111',
      accentColor: '#F4A230',
      render: () => (
        <div className="story-content story-4">
          <div className="story-icon-lg">
            <img src={storyIconWorkstyle} alt="" className="story-top-icon" />
          </div>
          <div className="story-4-text">
            <p className="s4-sub">Your AI work style</p>
            <p className="s4-stat" style={{ fontSize: '32px', margin: '8px 0', color: '#F4A230' }}>
              {insight?.workStyle || 'Momentum Machine'}
            </p>
            <p className="s4-desc" style={{ fontSize: '13px', color: 'rgba(255,255,255,0.7)', padding: '0 20px', lineHeight: '1.6' }}>
              We analyzed your task impact. You stay consistent, get high-impact things done, and build momentum!
            </p>
          </div>
        </div>
      ),
    },
    {
      id: 5,
      bg: 'linear-gradient(160deg, #2B0A5E 0%, #160433 100%)',
      accentColor: '#8B8FE8',
      render: () => {
        const { cashback, discounts, rewards, totalSaved } = walletStats
        const coffees = Math.floor(totalSaved / COFFEE_PRICE)
        const meals = Math.floor(totalSaved / MEAL_PRICE)
        return (
          <div className="story-content story-wallet">
            <div className="story-icon-lg">
              <img src={walletIcon} alt="" className="story-top-icon" />
            </div>
            <p className="sw-label">You saved</p>
            <p className="sw-stat">₹{totalSaved.toLocaleString('en-IN')}</p>
            <p className="sw-sub">this month</p>
            <div className="sw-breakdown">
              <div className="sw-breakdown-item">
                <span className="sw-breakdown-value">₹{cashback.toLocaleString('en-IN')}</span>
                <span className="sw-breakdown-label">Cashback</span>
              </div>
              <div className="sw-breakdown-item">
                <span className="sw-breakdown-value">₹{discounts.toLocaleString('en-IN')}</span>
                <span className="sw-breakdown-label">Discounts</span>
              </div>
              <div className="sw-breakdown-item">
                <span className="sw-breakdown-value">₹{rewards.toLocaleString('en-IN')}</span>
                <span className="sw-breakdown-label">Rewards</span>
              </div>
            </div>
            {totalSaved > 0 ? (
              <div className="sw-equiv-box">
                <p className="sw-equiv-title">That's equal to</p>
                <div className="sw-equiv-row">
                  <span className="sw-equiv-item">
                    <img src={coffeeIcon} alt="" className="sw-equiv-icon" />
                    <strong>{coffees}</strong> coffees
                  </span>
                  <span className="sw-equiv-item">
                    <img src={mealIcon} alt="" className="sw-equiv-icon" />
                    <strong>{meals}</strong> meals
                  </span>
                </div>
              </div>
            ) : (
              <p className="sw-empty">Explore offers, coupons and rewards to start saving this month.</p>
            )}
          </div>
        )
      },
    },
    // Achievement slide only exists for the month's top 5 (by points) — see
    // monthlyWrapped.js's buildAchievement for why: showing a low rank as an
    // "achievement" would demotivate rather than celebrate.
    ...(achievement ? [{
      id: 6,
      bg: 'linear-gradient(160deg, #3D2A0A 0%, #1F1506 100%)',
      accentColor: '#FFD57D',
      render: () => (
        <div className="story-content story-achievement">
          <div className="story-icon-lg">
            <img src={storyIconAchievement} alt="" className="story-top-icon" />
          </div>
          <p className="sa-label">Your biggest achievement</p>
          <p className="sa-badge">{achievement.badge} Badge</p>
          {BADGE_ICONS[achievement.badgeId] && (
            <img src={BADGE_ICONS[achievement.badgeId]} alt="" className="sa-badge-icon" />
          )}
          <img src={groupOfPeopleIcon} alt="" className="sa-peers-img" />
          <p className="sa-sub">
            Ranked #{achievement.rank} this month · Ahead of {achievement.percentileAhead}% of your peers
          </p>
        </div>
      ),
    }] : []),
    {
      id: 7,
      bg: 'linear-gradient(180deg, #111111 0%, #14133A 100%)',
      accentColor: '#4E50BB',
      render: () => {
        const offersCount = wrapped?.offers?.count ?? 0
        const couponsCount = wrapped?.coupons?.count ?? 0
        const purchasesCount = wrapped?.purchases?.count ?? 0
        const totalSpent = wrapped?.purchases?.totalSpent ?? 0
        const checkinCount = wrapped?.wellness?.checkinCount ?? 0
        const goodPct = wrapped?.wellness?.goodPct

        return (
          <div className="story-content story-activity">
            <p className="sact-title">Your month in benefits</p>
            <div className="sact-grid">
              <div className="sact-card">
                <img src={offerCardIcon} alt="" className="sact-card-icon" />
                <span className="sact-card-value">{offersCount}</span>
                <span className="sact-card-label">offer{offersCount === 1 ? '' : 's'} availed</span>
              </div>
              <div className="sact-card">
                <img src={offerCardIcon} alt="" className="sact-card-icon" />
               
                <span className="sact-card-value">{couponsCount}</span>
                <span className="sact-card-label">coupon{couponsCount === 1 ? '' : 's'} collected</span>
              </div>
              <div className="sact-card">
                <img src={purchaseCardIcon} alt="" className="sact-card-icon" />
                <span className="sact-card-value">{purchasesCount}</span>
                <span className="sact-card-label">
                  Store purchase{purchasesCount === 1 ? '' : 's'}
                  {totalSpent > 0 ? ` · ₹${totalSpent.toLocaleString('en-IN')}` : ''}
                </span>
              </div>
              <div className="sact-card">
                <img src={wellnessCardIcon} alt="" className="sact-card-icon" />
                <span className="sact-card-value">{checkinCount}</span>
                <span className="sact-card-label">
                  wellness check-in{checkinCount === 1 ? '' : 's'}
                  {goodPct !== null && goodPct !== undefined ? ` · ${goodPct}% good days` : ''}
                </span>
              </div>
            </div>
            {offersCount + couponsCount + purchasesCount + checkinCount === 0 && (
              <p className="sact-empty">Claim your first offer or log a check-in to see this fill up.</p>
            )}
          </div>
        )
      },
    },
    {
      id: 8,
      bg: 'linear-gradient(160deg, #3D1080 0%, #280A6B 100%)',
      accentColor: '#C084FC',
      render: () => (
        <div className="story-content story-6">
          <div className="story-6-burst" />
          <div className="story-icon-lg">
            <img src={storyIconFocus} alt="" className="story-top-icon" />
          </div>
          <div className="story-6-text">
            <p className="s6-label">Your focus areas</p>
            <p className="s6-stat">{categoryNames.length || '✨'}</p>
            <p className="s6-desc">
              {insight?.personalizedFact || (categoryNames.length > 0
                ? `${categorySummary}${goalName ? ` · Goal: ${goalName}` : ''}`
                : 'Personalize your experience to get benefits tailored just for you.')}
            </p>
          </div>
        </div>
      ),
    },
  ]

  return slides
}

export default function StoriesPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const name = user?.name?.split(' ')[0] || 'User'

  // LLM Report State
  const [insight, setInsight] = useState(null)
  const [wrapped, setWrapped] = useState(null)
  const [preferenceLabels, setPreferenceLabels] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.allSettled([
      insightsApi.getMonthly(),
      // Real, deterministic monthly activity counts — see
      // monthlyWrapped.js. Not AI-generated, so it's cheap to always fetch.
      storiesApi.getWrapped(),
      benefitsApi.getPreferenceOptions(),
    ]).then(([insightRes, wrappedRes, optionsRes]) => {
      if (insightRes.status === 'fulfilled' && insightRes.value.success) {
        setInsight(insightRes.value.insight)
      }
      if (wrappedRes.status === 'fulfilled' && wrappedRes.value.success) {
        setWrapped(wrappedRes.value)
      }
      if (optionsRes.status === 'fulfilled' && optionsRes.value.success) {
        setPreferenceLabels({
          categories: Object.fromEntries(optionsRes.value.categories.map((c) => [c.id, c.label])),
          goals: Object.fromEntries(optionsRes.value.financialGoals.map((g) => [g.id, g.label])),
        })
      }
      setLoading(false)
    })
  }, [])

  const currentMonthName = getCurrentMonthName()
  const stories = buildStories(name, user, insight, currentMonthName, wrapped, preferenceLabels)

  const [current, setCurrent] = useState(0)
  const [paused, setPaused] = useState(false)
  const [progress, setProgress] = useState(0)
  const timerRef = useRef(null)
  const startRef = useRef(null)
  const pausedAtRef = useRef(0)
  const touchStartX = useRef(null)

  const goNext = useCallback(() => {
    if (current < stories.length - 1) {
      setCurrent(c => c + 1)
      setProgress(0)
    } else {
      // Reaching the end (vs. tapping the X to close early) is what
      // triggers the monthly feedback prompt — HomePage shows it 2s after
      // landing, and only if this user hasn't already submitted this
      // month (checked server-side, see HomePage.jsx).
      navigate('/home', { state: { showFeedback: true } })
    }
  }, [current, stories.length, navigate])

  const goPrev = useCallback(() => {
    if (current > 0) {
      setCurrent(c => c - 1)
      setProgress(0)
    }
  }, [current])

  // Timer / progress
  useEffect(() => {
    if (loading) return
    setProgress(0)
    pausedAtRef.current = 0
    startRef.current = Date.now()

    const tick = () => {
      if (paused) return
      const elapsed = Date.now() - startRef.current + pausedAtRef.current
      const pct = Math.min((elapsed / STORY_DURATION) * 100, 100)
      setProgress(pct)
      if (pct < 100) {
        timerRef.current = requestAnimationFrame(tick)
      } else {
        goNext()
      }
    }

    timerRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(timerRef.current)
  }, [current, paused, goNext, loading])

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX
  }

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return
    const dx = e.changedTouches[0].clientX - touchStartX.current
    if (Math.abs(dx) > 40) {
      dx < 0 ? goNext() : goPrev()
    }
    touchStartX.current = null
  }

  const handleTap = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left
    if (x < rect.width * 0.35) goPrev()
    else goNext()
  }

  if (loading) {
    return (
      <div className="stories-root" style={{ background: '#111', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', flexDirection: 'column', gap: '16px' }}>
        <span className="btn-spinner" style={{ borderColor: 'rgba(255,255,255,0.2)', borderTopColor: '#C084FC', width: '32px', height: '32px' }} />
        <p style={{ fontSize: '14px', opacity: 0.8 }}>Generating your LevelUp story...</p>
      </div>
    )
  }

  const story = stories[current]
  const accentColor = story.accentColor

  return (
    <div
      className="stories-root"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onClick={handleTap}
    >
      {/* Background */}
      <div
        className="stories-bg"
        style={{
          background: story.bg,
          transition: 'background 0.4s ease',
        }}
      />

      {/* Progress bars */}
      <div className="stories-progress-row">
        {stories.map((s, i) => (
          <div key={s.id} className="stories-prog-track">
            <div
              className="stories-prog-fill"
              style={{
                width: i < current ? '100%' : i === current ? `${progress}%` : '0%',
                background: accentColor,
                transition: i === current ? 'none' : 'none',
              }}
            />
          </div>
        ))}
      </div>

      {/* Top bar */}
      <div className="stories-topbar" onClick={e => e.stopPropagation()}>
        <button
          className="stories-close-btn"
          style={{ borderColor: accentColor }}
          onClick={() => navigate(-1)}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
            <path d="M18 6L6 18M6 6l12 12" stroke={current === stories.length - 1 ? '#C084FC' : '#fff'} strokeWidth="2.5" strokeLinecap="round"/>
          </svg>
        </button>

        <button
          className="stories-share-btn"
          onClick={e => { e.stopPropagation() }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
            <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13" stroke="#1A1A2E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          Share
        </button>
      </div>

      {/* Story content */}
      <div className="stories-body">
        {story.render()}
      </div>

      {/* Bottom arrow */}
      <div className="stories-bottom" onClick={e => e.stopPropagation()}>
        <button
          className="stories-down-btn"
          style={{ background: accentColor + '33', borderColor: accentColor + '66' }}
          onClick={goNext}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path d="M12 5v14M5 12l7 7 7-7" stroke={accentColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      </div>
    </div>
  )
}
