import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { insightsApi } from '../services/api'
import './StoriesPage.css'

const STORY_DURATION = 6000 // ms per story

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']
function getPrevMonthName() {
  const d = new Date()
  d.setMonth(d.getMonth() - 1)
  return MONTHS[d.getMonth()]
}

function buildStories(name, user, insight, month) {
  const currentScore = user?.lifeScore || 742
  const scoreChange = insight?.context?.scoreChange || 0
  const prevScore = currentScore - scoreChange

  return [
    {
      id: 1,
      bg: '#111111',
      accentColor: '#8100D1',
      render: () => (
        <div className="story-content story-1">
          <div className="story-sparkles">
            <svg width="52" height="44" viewBox="0 0 52 44" fill="none">
              <path d="M20 8L22 2L24 8L30 10L24 12L22 18L20 12L14 10L20 8Z" fill="#8100D1"/>
              <path d="M10 24L11.5 20L13 24L17 25.5L13 27L11.5 31L10 27L6 25.5L10 24Z" fill="#8100D1"/>
              <path d="M35 20L36 17L37 20L40 21L37 22L36 25L35 22L32 21L35 20Z" fill="#8100D1" opacity="0.7"/>
            </svg>
          </div>
          <div className="story-1-text">
            <p className="s1-hi">{name},</p>
            <p className="s1-sub">here's how your</p>
            <p className="s1-highlight">{month}<br/>looked</p>
            <p className="s1-summary" style={{ fontSize: '13px', color: 'rgba(255,255,255,0.7)', marginTop: '16px', lineHeight: '1.5', maxWidth: '280px', marginLeft: 'auto', marginRight: 'auto' }}>
              {insight?.summary || "Analyzing your achievements, wallet savings, and wellness signals..."}
            </p>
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
          <div className="story-icon-lg" style={{ color: '#3DA16C' }}>
            <svg width="52" height="52" viewBox="0 0 24 24" fill="#3DA16C">
              <path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/>
            </svg>
          </div>
          <div className="story-2-text">
            <p className="s2-stat">{insight?.energyScore || 70}%</p>
            <p className="s2-label">avg. energy<br/>index</p>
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
            <svg width="52" height="52" viewBox="0 0 24 24" fill="#F4A230">
              <path d="M12 2C12 2 8 7 8 11a4 4 0 0 0 8 0c0-2-1.5-4-1.5-4S18 10 18 14a6 6 0 0 1-12 0C6 8 12 2 12 2z"/>
            </svg>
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
            <svg width="56" height="56" viewBox="0 0 24 24" fill="#F4A230">
              <rect x="2" y="7" width="20" height="14" rx="2" fill="#F4A230"/>
              <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" stroke="#F4A230" strokeWidth="2" fill="none"/>
            </svg>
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
      bg: '#111111',
      accentColor: '#3DA16C',
      render: () => (
        <div className="story-content story-5">
          <div className="story-icon-lg" style={{ marginBottom: 16 }}>
            <svg width="44" height="44" viewBox="0 0 24 24" fill="none">
              <path d="M22 7L13.5 15.5L8.5 10.5L2 17" stroke="#3DA16C" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M16 7h6v6" stroke="#3DA16C" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <div className="story-5-text">
            <p className="s5-label">Your life score progress</p>
            <p className="s5-stat">{prevScore} → {currentScore}</p>
            <div className="s5-rank-row">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                <path d="M12 19V5M5 12l7-7 7 7" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <span className="s5-rank">{user?.lifeScoreRank || 'Top 18%'}</span>
            </div>
            <p className="s5-company">In your company</p>
          </div>
          {/* Wave chart */}
          <div className="story-5-chart">
            <svg width="100%" height="100" viewBox="0 0 320 100" preserveAspectRatio="none">
              <defs>
                <linearGradient id="waveGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3DA16C" stopOpacity="0.6"/>
                  <stop offset="100%" stopColor="#3DA16C" stopOpacity="0"/>
                </linearGradient>
              </defs>
              <path
                d="M0 80 C40 80 60 40 80 50 C100 60 120 30 140 35 C160 40 180 20 200 25 C220 30 240 50 260 45 C280 40 300 20 320 15 L320 100 L0 100 Z"
                fill="url(#waveGrad)"
              />
              <path
                d="M0 80 C40 80 60 40 80 50 C100 60 120 30 140 35 C160 40 180 20 200 25 C220 30 240 50 260 45 C280 40 300 20 320 15"
                stroke="#3DA16C"
                strokeWidth="2.5"
                fill="none"
              />
            </svg>
          </div>
        </div>
      ),
    },
    {
      id: 6,
      bg: 'linear-gradient(160deg, #3D1080 0%, #280A6B 100%)',
      accentColor: '#C084FC',
      render: () => (
        <div className="story-content story-6">
          <div className="story-6-burst" />
          <div className="story-icon-lg">
            <svg width="56" height="56" viewBox="0 0 56 56" fill="none">
              <circle cx="20" cy="18" r="8" fill="#C084FC" opacity="0.9"/>
              <rect x="8" y="32" width="24" height="14" rx="7" fill="#C084FC" opacity="0.9"/>
              <rect x="26" y="22" width="22" height="8" rx="4" fill="#C084FC" opacity="0.6"/>
            </svg>
          </div>
          <div className="story-6-text">
            <p className="s6-label">Work-life balance</p>
            <p className="s6-stat">8.2/10</p>
            <p className="s6-desc">Great job! You stayed balanced<br/>and optimized your well-being.</p>
          </div>
        </div>
      ),
    },
  ]
}

export default function StoriesPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const name = user?.name?.split(' ')[0] || 'User'

  // LLM Report State
  const [insight, setInsight] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    insightsApi.getMonthly()
      .then(res => {
        if (res.success) {
          setInsight(res.insight)
        }
      })
      .catch(err => console.error('Failed to load monthly insights', err))
      .finally(() => setLoading(false))
  }, [])

  const prevMonth = getPrevMonthName()
  const stories = buildStories(name, user, insight, prevMonth)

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
      navigate(-1)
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
            <path d="M18 6L6 18M6 6l12 12" stroke={current >= 5 ? '#C084FC' : '#fff'} strokeWidth="2.5" strokeLinecap="round"/>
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
