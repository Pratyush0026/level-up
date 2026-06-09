import { useNavigate, useLocation } from 'react-router-dom'
import './TaskDetailPage.css'

const IMPACT_COLORS = {
  low: '#94A3B8',
  medium: '#F4A230',
  high: '#F97316',
  very_high: '#EF4444',
}

const IMPACT_LABELS = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  very_high: 'Very high',
}

const IMPACT_LEVELS = [
  {
    key: 'low',
    label: 'Low',
    bars: [{ h: 8, active: true }, { h: 14, active: false }, { h: 20, active: false }],
  },
  {
    key: 'medium',
    label: 'Medium',
    bars: [{ h: 8, active: true }, { h: 14, active: true }, { h: 20, active: false }],
  },
  {
    key: 'high',
    label: 'High',
    bars: [{ h: 8, active: true }, { h: 14, active: true }, { h: 20, active: true }],
  },
  {
    key: 'very_high',
    label: 'Very high',
    bars: [{ h: 8, active: true }, { h: 14, active: true }, { h: 20, active: true }],
  },
]

function ImpactBars({ impact, selected, color }) {
  return (
    <div className="td-impact-bars">
      {impact.bars.map((bar, i) => (
        <div
          key={i}
          className="td-impact-bar"
          style={{
            height: bar.h,
            background: bar.active && selected ? color : '#D4DAE2',
          }}
        />
      ))}
    </div>
  )
}

export default function TaskDetailPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const state = location.state || {}

  const {
    task = { title: 'Quarterly Revenue Target', due: 'Due 1st Apr', reward: '+150 pts' },
    achievement = 'Successfully compiled and analyzed the data. Created insights report with key trends.',
    outcome = 'Report submission',
    timeSpent = '2h 30m',
    dateCompleted = 'Today, 5th May 2026',
    impact = 'very_high',
    note = 'The insights will help in planning Q3 strategy more effectively.',
  } = state

  const isReadOnly = state.readOnly || false

  return (
    <div className="td-root">
      {/* Header */}
      <div className="td-header">
        <button className="td-back-btn" onClick={() => navigate(-1)}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M19 12H5M5 12L12 19M5 12L12 5" stroke="#1A1A2E" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
        <h2 className="td-header-title">{task.title}</h2>
        <div style={{ width: 32 }} />
      </div>

      <div className="td-scroll">
        {/* Task completed banner */}
        <div className="td-banner">
          <div className="td-banner-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <rect x="3" y="3" width="18" height="18" rx="3" fill="#3DA16C" opacity="0.15"/>
              <path d="M8 12l3 3 5-5" stroke="#3DA16C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <rect x="3" y="3" width="18" height="18" rx="3" stroke="#3DA16C" strokeWidth="1.5"/>
            </svg>
          </div>
          <div>
            <p className="td-banner-title">Task completed</p>
            <p className="td-banner-sub">Here are the details of your task</p>
          </div>
        </div>

        {/* Task info row */}
        <div className="td-info-row">
          <div>
            <p className="td-info-name">{task.title}</p>
            <p className="td-info-completed">
              Completed {dateCompleted} {new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }).toUpperCase()}
            </p>
          </div>
          <span className="td-info-reward">{task.reward}</span>
        </div>

        {/* What did you achieve */}
        <div className="td-field-group">
          <label className="td-label">What did you achieve?</label>
          <div className="td-read-box">
            <p className="td-read-text">{achievement}</p>
            <span className="td-char-count">{achievement.length}/300</span>
          </div>
        </div>

        {/* Outcome / result */}
        <div className="td-field-group">
          <label className="td-label">Outcome / result</label>
          <div className="td-read-row-box">
            <span className="td-read-row-value">{outcome}</span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="9" stroke="#3DA16C" strokeWidth="1.8"/>
              <path d="M8 12l3 3 5-5" stroke="#3DA16C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
        </div>

        {/* Time spent + Date completed */}
        <div className="td-row-two">
          <div className="td-field-group td-half">
            <label className="td-label">Time spent</label>
            <div className="td-read-row-box">
              <div className="td-time-inner">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="9" stroke="#8100D1" strokeWidth="1.8"/>
                  <path d="M12 7v5l3 3" stroke="#8100D1" strokeWidth="1.8" strokeLinecap="round"/>
                </svg>
                <span className="td-read-row-value small">{timeSpent}</span>
              </div>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                <path d="M6 9l6 6 6-6" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
          </div>

          <div className="td-field-group td-half">
            <label className="td-label">Date completed</label>
            <div className="td-date-read-box">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                <rect x="3" y="4" width="18" height="18" rx="2" stroke="#8100D1" strokeWidth="1.8"/>
                <path d="M8 2v4M16 2v4M3 10h18" stroke="#8100D1" strokeWidth="1.8" strokeLinecap="round"/>
              </svg>
              <span className="td-date-value">{dateCompleted}</span>
            </div>
          </div>
        </div>

        {/* Impact */}
        <div className="td-field-group">
          <div className="td-impact-label-row">
            <label className="td-label">Impact</label>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="9" stroke="#94A3B8" strokeWidth="1.8"/>
              <path d="M12 11v5M12 8v.5" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </div>
          <div className="td-impact-grid">
            {IMPACT_LEVELS.map(lvl => {
              const isSelected = impact === lvl.key
              const color = IMPACT_COLORS[lvl.key]
              return (
                <div
                  key={lvl.key}
                  className={`td-impact-btn ${isSelected ? 'selected' : ''}`}
                  style={isSelected ? { borderColor: color, background: color + '15' } : {}}
                >
                  <ImpactBars impact={lvl} selected={isSelected} color={color} />
                  <span
                    className="td-impact-label"
                    style={isSelected ? { color } : {}}
                  >
                    {lvl.label}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Note */}
        <div className="td-field-group">
          <label className="td-label">
            Add a note <span className="td-optional">(optional)</span>
          </label>
          <div className="td-read-box">
            <p className="td-read-text">{note}</p>
            <span className="td-char-count">{note.length}/200</span>
          </div>
        </div>

        {/* You earned footer */}
        <div className="td-earned-row">
          <div>
            <p className="td-earned-label">You earned</p>
            <p className="td-earned-pts">{task.reward}</p>
          </div>
          <div className="td-added-progress">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M4 17l5-5 4 4 7-9" stroke="#3DA16C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <span>Added to your progress</span>
          </div>
        </div>

        <div style={{ height: 24 }} />
      </div>
    </div>
  )
}
