import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { insightsApi } from '../services/api'
import './FutureYouPage.css'

// ── Animated counter hook ──
function useCounter(target, duration = 1200) {
  const [val, setVal] = useState(0)
  useEffect(() => {
    if (!target) return
    let start = 0
    const step = target / (duration / 16)
    const timer = setInterval(() => {
      start += step
      if (start >= target) { setVal(target); clearInterval(timer) }
      else setVal(Math.floor(start))
    }, 16)
    return () => clearInterval(timer)
  }, [target, duration])
  return val
}

// ── Mini SVG path chart ──
function PathChart({ up, color, trackColor }) {
  return (
    <svg viewBox="0 0 120 50" fill="none" style={{ width: '100%', height: 50 }}>
      <defs>
        <linearGradient id={`grad-${up ? 'up' : 'dn'}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.25" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {up ? (
        <>
          <path d="M4 44 L30 34 L60 22 L90 12 L116 4" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M4 44 L30 34 L60 22 L90 12 L116 4 L116 50 L4 50 Z" fill={`url(#grad-up)`} />
          <circle cx="116" cy="4" r="4" fill={color} />
        </>
      ) : (
        <>
          <path d="M4 6 L30 16 L60 26 L90 36 L116 45" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M4 6 L30 16 L60 26 L90 36 L116 45 L116 50 L4 50 Z" fill={`url(#grad-dn)`} />
          <circle cx="116" cy="45" r="4" fill={color} />
        </>
      )}
    </svg>
  )
}

// ── Metric row ──
function MetricRow({ icon, label, current, optimized, unit, prefix, isLess }) {
  const animOpt = useCounter(optimized, 1400)
  const diff = optimized - current
  const pct = current > 0 ? Math.round((Math.abs(diff) / current) * 100) : 0

  return (
    <div className="fy-metric-row">
      <div className="fy-metric-icon">{icon}</div>
      <div className="fy-metric-body">
        <p className="fy-metric-label">{label}</p>
        <div className="fy-metric-bars">
          <div className="fy-bar-wrap">
            <div className="fy-bar fy-bar-current" style={{ width: `${Math.min((current / (optimized || 1)) * 80, 80)}%` }} />
            <span className="fy-bar-val">{prefix}{current.toLocaleString('en-IN')}{unit}</span>
          </div>
          <div className="fy-bar-wrap">
            <div className="fy-bar fy-bar-opt" style={{ width: '92%' }} />
            <span className="fy-bar-val fy-bar-green">{prefix}{animOpt.toLocaleString('en-IN')}{unit}</span>
          </div>
        </div>
      </div>
      <div className={`fy-metric-badge ${isLess ? 'badge-less' : 'badge-more'}`}>
        {isLess ? '↓' : '↑'} {pct}%
      </div>
    </div>
  )
}

export default function FutureYouPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [tab, setTab] = useState('optimized') // 'current' | 'optimized'

  useEffect(() => {
    setLoading(true)
    insightsApi.getFutureYou()
      .then(res => {
        if (res.success) setData(res)
        else setError('Could not load predictions.')
      })
      .catch(() => setError('Could not connect to AI.'))
      .finally(() => setLoading(false))
  }, [])

  const currentScore = user?.lifeScore || 0
  const animScore = useCounter(data?.optimized?.lifeScore || 0, 1600)

  return (
    <div className="fy-root">
      <div className="fy-scroll">

        {/* Header */}
        <div className="fy-header">
          <button className="fy-back" onClick={() => navigate(-1)}>←</button>
          <h2 className="fy-title">Future You Preview</h2>
          <button className="fy-info-btn">ⓘ</button>
        </div>

        {/* Hero banner */}
        <div className="fy-hero">
          <div className="fy-hero-label">✦ Powered by LevelUp AI</div>
          <p className="fy-hero-head">Your life in <span className="fy-hero-accent">1 year</span></p>
          <p className="fy-hero-sub">Based on your current habits, score & behaviour</p>
        </div>

        {/* Path tabs */}
        <div className="fy-tabs">
          <button
            className={`fy-tab ${tab === 'current' ? 'active-current' : ''}`}
            onClick={() => setTab('current')}
          >
            Current path
          </button>
          <button
            className={`fy-tab ${tab === 'optimized' ? 'active-opt' : ''}`}
            onClick={() => setTab('optimized')}
          >
            Optimized path ✨
          </button>
        </div>

        {loading && (
          <div className="fy-loading">
            <div className="fy-spinner" />
            <p>AI is predicting your future…</p>
          </div>
        )}

        {error && !loading && (
          <div className="fy-error">
            <span>⚠️</span>
            <p>{error}</p>
            <button onClick={() => window.location.reload()}>Retry</button>
          </div>
        )}

        {!loading && data && (
          <>
            {/* Comparison cards */}
            <div className="fy-compare-grid">
              <div className={`fy-compare-card fy-compare-current ${tab === 'current' ? 'fy-card-active' : ''}`}
                onClick={() => setTab('current')}>
                <p className="fy-card-label">Current path</p>
                <PathChart up={false} color="#C084FC" />
                <ul className="fy-card-list">
                  {(data.current?.bullets || ['Stagnant savings', 'Risk of burnout', `Life score: ${currentScore}`]).map((b, i) => (
                    <li key={i}><span style={{ color: '#8100D1' }}>◆</span> {b}</li>
                  ))}
                </ul>
              </div>

              <div className={`fy-compare-card fy-compare-opt ${tab === 'optimized' ? 'fy-card-active' : ''}`}
                onClick={() => setTab('optimized')}>
                <p className="fy-card-label">Optimized path</p>
                <PathChart up={true} color="#3DA16C" />
                <ul className="fy-card-list">
                  {(data.optimized?.bullets || ['More savings', 'Better work-life', 'Higher score']).map((b, i) => (
                    <li key={i}><span style={{ color: '#3DA16C' }}>◆</span> {b}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Life score prediction */}
            <div className="fy-score-card">
              <div className="fy-score-vs">
                <div className="fy-score-block fy-score-now">
                  <p className="fy-score-lbl">Today</p>
                  <p className="fy-score-num">{currentScore}</p>
                  <p className="fy-score-sub">Life Score</p>
                </div>
                <div className="fy-vs-circle">→</div>
                <div className="fy-score-block fy-score-future">
                  <p className="fy-score-lbl">In 1 Year</p>
                  <p className="fy-score-num fy-score-green">{tab === 'optimized' ? animScore : data.current?.lifeScore || currentScore}</p>
                  <p className="fy-score-sub">{tab === 'optimized' ? '🚀 Optimized' : '⚠️ Current trend'}</p>
                </div>
              </div>
              {tab === 'optimized' && data.optimized?.lifeScore && (
                <div className="fy-score-gain">
                  +{data.optimized.lifeScore - currentScore} pts potential gain in 12 months
                </div>
              )}
            </div>

            {/* Life in 1 year - metrics */}
            <p className="fy-section-title">Life in 1 year</p>

            <div className="fy-metrics">
              <MetricRow
                icon="💰"
                label="Financial growth"
                current={data.metrics?.financialCurrent || user?.wallet?.totalSaved || 0}
                optimized={data.metrics?.financialOptimized || 120000}
                prefix="₹"
                unit=""
              />
              <MetricRow
                icon="😰"
                label="Stress level"
                current={data.metrics?.stressCurrent || 70}
                optimized={data.metrics?.stressOptimized || 35}
                unit="%"
                isLess
              />
              <MetricRow
                icon="😊"
                label="Work satisfaction"
                current={data.metrics?.satisfactionCurrent || 60}
                optimized={data.metrics?.satisfactionOptimized || 85}
                unit="%"
              />
              <MetricRow
                icon="⚡"
                label="Health & energy"
                current={data.metrics?.energyCurrent || 65}
                optimized={data.metrics?.energyOptimized || 88}
                unit="%"
              />
            </div>

            {/* AI Prediction text */}
            {data.prediction && (
              <div className="fy-prediction-card">
                <div className="fy-pred-icon">🤖</div>
                <div>
                  <p className="fy-pred-label">AI Prediction</p>
                  <p className="fy-pred-text">{data.prediction}</p>
                </div>
              </div>
            )}

            {/* Action tips */}
            {data.actions?.length > 0 && (
              <>
                <p className="fy-section-title">Steps to get there</p>
                <div className="fy-actions">
                  {data.actions.map((a, i) => (
                    <div key={i} className="fy-action-row">
                      <div className="fy-action-num">{i + 1}</div>
                      <div className="fy-action-body">
                        <p className="fy-action-title">{a.title}</p>
                        <p className="fy-action-desc">{a.desc}</p>
                      </div>
                      <span className="fy-action-impact">{a.impact}</span>
                    </div>
                  ))}
                </div>
              </>
            )}

            <div style={{ height: 32 }} />
          </>
        )}
      </div>
    </div>
  )
}
