/**
 * LeaderboardPage.jsx
 * Route: /leaderboard
 * Full leaderboard with podium, tab filters (Life Score / This month / All time),
 * ranked list, and a "Keep climbing" percentile banner.
 */

import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { rewardsApi } from '../services/api'
import './LeaderboardPage.css'

// ── Icon imports ──────────────────────────────────────────
import medalGoldIcon   from '../assets/icons/medal-gold.svg'
import medalSilverIcon from '../assets/icons/medal-silver.svg'
import medalBronzeIcon from '../assets/icons/medal-bronze.svg'
import arrowTrendIcon  from '../assets/icons/arrow-up-trend.svg'

// ── Constants ─────────────────────────────────────────────
const TABS = [
  { id: 'life-score',  label: 'Life Score'  },
  { id: 'this-month',  label: 'This month'  },
  { id: 'all-time',    label: 'All time'    },
]

const PODIUM_ORDER = [1, 0, 2] // indices: 2nd | 1st | 3rd

const MEDAL = {
  0: { icon: medalGoldIcon,   alt: 'Gold medal'   },
  1: { icon: medalSilverIcon, alt: 'Silver medal' },
  2: { icon: medalBronzeIcon, alt: 'Bronze medal' },
}

// ── Sub-components ────────────────────────────────────────

function Avatar({ entry, size = 56 }) {
  if (entry.avatar) {
    return (
      <img
        src={entry.avatar}
        alt={entry.name}
        className="lb-full-avatar"
        style={{ width: size, height: size }}
      />
    )
  }
  return (
    <div
      className="lb-full-avatar-placeholder"
      style={{ width: size, height: size, fontSize: size * 0.35 }}
    >
      {entry.name?.[0] ?? '?'}
    </div>
  )
}

function PodiumBlock({ entry, rank, isYou }) {
  const medal = MEDAL[rank - 1]
  const isFirst = rank === 1

  return (
    <div className={`podium-block podium-block--${rank} ${isYou ? 'podium-block--you' : ''}`}>
      <div className="podium-avatar-wrap">
        <Avatar entry={entry} size={isFirst ? 68 : 52} />
        <img src={medal.icon} alt={medal.alt} className="podium-medal" />
      </div>
      <p className="podium-name">{isYou ? 'You' : entry.name?.split(' ')[0]}</p>
      <div className={`podium-plinth podium-plinth--${rank}`}>
        <span className="podium-rank-num">{rank}</span>
      </div>
    </div>
  )
}

function ListRow({ rank, entry, isYou }) {
  return (
    <div className={`lb-list-row ${isYou ? 'lb-list-row--you' : ''}`}>
      <span className="lb-list-rank">{rank}.</span>
      <Avatar entry={entry} size={40} />
      <div className="lb-list-info">
        <p className="lb-list-name">{isYou ? <span className="lb-you-label">You</span> : entry.name}</p>
        <p className="lb-list-dept">{entry.department}</p>
      </div>
      <span className={`lb-list-score ${isYou ? 'lb-list-score--you' : ''}`}>
        {entry.lifeScore}
      </span>
    </div>
  )
}

// ── Main component ────────────────────────────────────────

export default function LeaderboardPage() {
  const navigate    = useNavigate()
  const { user }    = useAuth()

  const [activeTab,    setActiveTab]    = useState('life-score')
  const [leaderboard,  setLeaderboard]  = useState([])
  const [myRank,       setMyRank]       = useState(null)
  const [percentile,   setPercentile]   = useState(null)
  const [loading,      setLoading]      = useState(true)

  const fetchBoard = useCallback(async (tab) => {
    setLoading(true)
    try {
      const res = await rewardsApi.getLeaderboard(tab, 20)
      if (res.success) {
        setLeaderboard(res.leaderboard ?? [])
        setMyRank(res.myRank ?? null)
        setPercentile(res.myPercentile ?? null)
      }
    } catch (err) {
      console.error('[LeaderboardPage] fetch error:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchBoard(activeTab)
  }, [activeTab, fetchBoard])

  // Top 3 for podium; rest for list
  const top3     = leaderboard.slice(0, 3)
  const restList = leaderboard.slice(3)

  // Is current user in the top 3?
  const myTop3Idx = top3.findIndex((e) => e.empId === user?.empId)

  return (
    <div className="lb-page-root">
      {/* ── Header ── */}
      <div className="lb-page-header">
        <button className="lb-back-btn" onClick={() => navigate(-1)} aria-label="Go back">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 12H5M12 5l-7 7 7 7" />
          </svg>
        </button>
        <h2 className="lb-page-title">Leaderboard</h2>
        <div className="lb-info-btn" aria-label="About leaderboard">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 16v-4M12 8h.01" />
          </svg>
        </div>
      </div>

      {/* ── Tabs ── */}
      <div className="lb-tabs">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            className={`lb-tab ${activeTab === tab.id ? 'lb-tab--active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="lb-page-scroll">
        {loading ? (
          <div className="lb-page-loader">
            <span className="btn-spinner btn-spinner--purple" />
          </div>
        ) : leaderboard.length === 0 ? (
          <div className="lb-page-empty">
            <span style={{ fontSize: 36 }}>🏆</span>
            <p>No data yet. Complete tasks to rank up!</p>
          </div>
        ) : (
          <>
            {/* ── Podium ── */}
            {top3.length === 3 && (
              <div className="podium-row">
                {PODIUM_ORDER.map((idx) => {
                  const entry = top3[idx]
                  const rank  = idx + 1
                  const isYou = entry.empId === user?.empId
                  return (
                    <PodiumBlock
                      key={entry.empId}
                      entry={entry}
                      rank={rank}
                      isYou={isYou}
                    />
                  )
                })}
              </div>
            )}

            {/* ── Rest of list (rank 4+) ── */}
            {restList.length > 0 && (
              <div className="lb-rest-list">
                {/* If current user is in top 3 already, show them highlighted in list too */}
                {myTop3Idx === -1 && myRank !== null && (
                  /* user is outside visible top 3 — they appear in the list naturally */
                  null
                )}
                {restList.map((entry, idx) => {
                  const rank  = idx + 4
                  const isYou = entry.empId === user?.empId
                  return (
                    <ListRow key={entry.empId} rank={rank} entry={entry} isYou={isYou} />
                  )
                })}
              </div>
            )}

            {/* ── Keep climbing banner ── */}
            {percentile !== null && (
              <div className="lb-climb-banner">
                <div className="lb-climb-icon">
                  <img src={arrowTrendIcon} alt="" aria-hidden="true" />
                </div>
                <div className="lb-climb-body">
                  <p className="lb-climb-title">Keep climbing!</p>
                  <p className="lb-climb-sub">
                    You're in the top {Math.max(1, 100 - percentile)}% of your company
                  </p>
                </div>
              </div>
            )}
          </>
        )}

        <div style={{ height: 32 }} />
      </div>
    </div>
  )
}