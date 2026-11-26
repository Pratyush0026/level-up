import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  MessageCircle,
  HeartPulse,
  Receipt,
  PiggyBank,
  Gift,
  Ticket,
  ShoppingBag,
  CheckSquare,
  Sparkles,
  Target,
} from 'lucide-react'
import { insightsApi } from '../services/api'
import { useAppDispatch } from '../store/hooks'
import { sheetOpened } from '../store/financialAgentSlice'
import './FutureYouPage.css'

// Matches the `key`s insights.controller.js's KEY_META knows about — falls
// back to a generic icon for anything unrecognized rather than crashing.
const KEY_ICONS = {
  chat: MessageCircle,
  wellness: HeartPulse,
  tax: Receipt,
  savings: PiggyBank,
  offers: Gift,
  coupons: Ticket,
  purchases: ShoppingBag,
  tasks: CheckSquare,
}

function KeyIcon({ itemKey, size = 18 }) {
  const Icon = KEY_ICONS[itemKey] || Sparkles
  return <Icon size={size} />
}

export default function FutureYouPage() {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    insightsApi.getFutureYou()
      .then(res => {
        if (res.success) setData(res)
        else setError('Could not load your analysis.')
      })
      .catch(() => setError('Could not connect to AI.'))
      .finally(() => setLoading(false))
  }, [])

  // "Ask the Financial Agent" opens the chat sheet in place rather than
  // navigating anywhere — every other opportunity/strength has a real route.
  const handleOpportunityClick = (opportunity) => {
    if (opportunity.key === 'chat') {
      dispatch(sheetOpened())
      return
    }
    if (opportunity.route) navigate(opportunity.route)
  }

  return (
    <div className="fy-root">
      <div className="fy-scroll">

        {/* Header */}
        <div className="fy-header">
          <button className="fy-back" onClick={() => navigate(-1)}>←</button>
          <h2 className="fy-title">Future You Preview</h2>
          <span className="fy-info-btn" aria-hidden="true">ⓘ</span>
        </div>

        {/* Hero banner */}
        <div className="fy-hero">
          <div className="fy-hero-label">✦ Powered by LevelUp AI</div>
          <p className="fy-hero-head">What's next <span className="fy-hero-accent">for you</span></p>
          <p className="fy-hero-sub">Based on how you've actually used the app</p>
        </div>

        {loading && (
          <div className="fy-loading">
            <div className="fy-spinner" />
            <p>AI is analyzing your activity…</p>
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
            {/* Headline */}
            <div className="fy-headline-card">
              <Sparkles size={20} className="fy-headline-icon" />
              <p className="fy-headline-text">{data.headline}</p>
            </div>

            {/* Strengths */}
            {data.strengths?.length > 0 && (
              <>
                <p className="fy-section-title">What's working</p>
                <div className="fy-list">
                  {data.strengths.map((s, i) => (
                    <div key={i} className="fy-list-row fy-list-row--strength">
                      <div className="fy-list-icon fy-list-icon--strength">
                        <KeyIcon itemKey={s.key} />
                      </div>
                      <div className="fy-list-body">
                        <p className="fy-list-title">{s.title}</p>
                        <p className="fy-list-detail">{s.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {/* Opportunities */}
            {data.opportunities?.length > 0 && (
              <>
                <p className="fy-section-title">What you could do better</p>
                <div className="fy-list">
                  {data.opportunities.map((o, i) => {
                    const tappable = o.key === 'chat' || Boolean(o.route)
                    return (
                      <div
                        key={i}
                        className={`fy-list-row fy-list-row--opportunity ${tappable ? 'is-tappable' : ''}`}
                        onClick={tappable ? () => handleOpportunityClick(o) : undefined}
                        role={tappable ? 'button' : undefined}
                        tabIndex={tappable ? 0 : undefined}
                      >
                        <div className="fy-list-icon fy-list-icon--opportunity">
                          <KeyIcon itemKey={o.key} />
                        </div>
                        <div className="fy-list-body">
                          <p className="fy-list-title">{o.title}</p>
                          <p className="fy-list-detail">{o.detail}</p>
                          {o.action && <p className="fy-list-action">{o.action} →</p>}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </>
            )}

            {/* Focus area */}
            {data.focusArea?.summary && (
              <div className="fy-focus-card">
                <div className="fy-focus-icon"><Target size={20} /></div>
                <div>
                  <p className="fy-focus-label">Your biggest lever right now</p>
                  <p className="fy-focus-text">{data.focusArea.summary}</p>
                </div>
              </div>
            )}

            {/* Narrative */}
            {data.narrative && (
              <div className="fy-prediction-card">
                <div className="fy-pred-icon">🤖</div>
                <div>
                  <p className="fy-pred-label">If you act on this</p>
                  <p className="fy-pred-text">{data.narrative}</p>
                </div>
              </div>
            )}

            <div style={{ height: 32 }} />
          </>
        )}
      </div>
    </div>
  )
}
