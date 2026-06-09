import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { tasksApi } from '../services/api'
import './CompleteTaskPage.css'

const OUTCOME_OPTIONS = [
  'Report submission',
  'Revenue milestone',
  'Partnership signed',
  'Client onboarded',
  'Process completed',
  'Other',
]

const TIME_OPTIONS = [
  '30m', '1h', '1h 30m', '2h', '2h 30m', '3h', '3h 30m', '4h+',
]

const IMPACT_LEVELS = [
  {
    key: 'low',
    label: 'Low',
    bars: [
      { h: 8, active: true },
      { h: 14, active: false },
      { h: 20, active: false },
    ],
    activeColor: '#94A3B8',
  },
  {
    key: 'medium',
    label: 'Medium',
    bars: [
      { h: 8, active: true },
      { h: 14, active: true },
      { h: 20, active: false },
    ],
    activeColor: '#F4A230',
  },
  {
    key: 'high',
    label: 'High',
    bars: [
      { h: 8, active: true },
      { h: 14, active: true },
      { h: 20, active: true },
    ],
    activeColor: '#F97316',
  },
  {
    key: 'very_high',
    label: 'Very high',
    bars: [
      { h: 8, active: true },
      { h: 14, active: true },
      { h: 20, active: true },
    ],
    activeColor: '#EF4444',
  },
]

function ImpactBars({ impact, selected }) {
  return (
    <div className="impact-bars">
      {impact.bars.map((bar, i) => (
        <div
          key={i}
          className="impact-bar"
          style={{
            height: bar.h,
            background: bar.active && selected ? impact.activeColor : '#D4DAE2',
          }}
        />
      ))}
    </div>
  )
}

export default function CompleteTaskPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const task = location.state?.task || {
    title: 'Quarterly Revenue Target',
    due: 'Due 1st Apr',
    reward: '+150 pts',
  }

  const [achievement, setAchievement] = useState('')
  const [outcome, setOutcome] = useState('')
  const [showOutcomeDropdown, setShowOutcomeDropdown] = useState(false)
  const [timeSpent, setTimeSpent] = useState('')
  const [showTimeDropdown, setShowTimeDropdown] = useState(false)
  const [dateCompleted, setDateCompleted] = useState('')
  const [rawDate, setRawDate] = useState('')
  const [impact, setImpact] = useState('')
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Set default completed date to today
  useEffect(() => {
    const today = new Date()
    const yyyy = today.getFullYear()
    const mm = String(today.getMonth() + 1).padStart(2, '0')
    const dd = String(today.getDate()).padStart(2, '0')
    const formattedInput = `${yyyy}-${mm}-${dd}`
    
    setRawDate(formattedInput)
    
    const day = today.getDate()
    const suffix = day === 1 ? 'st' : day === 2 ? 'nd' : day === 3 ? 'rd' : 'th'
    const month = today.toLocaleString('en-IN', { month: 'long' })
    const year = today.getFullYear()
    
    setDateCompleted(`Today, ${day}${suffix} ${month} ${year}`)
  }, [])


  const isValid =
    achievement.trim().length > 0 &&
    outcome !== '' &&
    timeSpent !== '' &&
    dateCompleted !== '' &&
    impact !== ''

  const handleSubmit = async () => {
    if (!isValid || submitting) return
    setSubmitting(true)
    try {
      const res = await tasksApi.complete(task._id, {
        achievement,
        outcome,
        timeSpent,
        dateCompleted: new Date(rawDate).toISOString(),
        impact,
        note,
      })

      if (res.success) {
        navigate('/task-detail', {
          state: {
            task: {
              ...task,
              reward: `+${res.pointsAwarded} pts`,
            },
            achievement,
            outcome,
            timeSpent,
            dateCompleted,
            impact,
            note,
            readOnly: true,
          },
          replace: true,
        })
      }
    } catch (err) {
      console.error(err)
      alert(err.message || 'Failed to complete task')
    } finally {
      setSubmitting(false)
    }
  }

  // Format today's date as "Today, 5th May 2026"
  const handleDateChange = (e) => {
    const val = e.target.value
    setRawDate(val)
    if (val) {
      const d = new Date(val)
      const day = d.getDate()
      const suffix =
        day === 1 ? 'st' : day === 2 ? 'nd' : day === 3 ? 'rd' : 'th'
      const month = d.toLocaleString('en-IN', { month: 'long' })
      const year = d.getFullYear()
      const today = new Date()
      const isToday =
        d.toDateString() === today.toDateString()
      setDateCompleted(
        isToday
          ? `Today, ${day}${suffix} ${month} ${year}`
          : `${day}${suffix} ${month} ${year}`
      )
    } else {
      setDateCompleted('')
    }
  }


  return (
    <div className="ctask-root">
      {/* Header */}
      <div className="ctask-header">
        <button className="ctask-back-btn" onClick={() => navigate(-1)}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M19 12H5M5 12L12 19M5 12L12 5" stroke="#1A1A2E" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
        <h2 className="ctask-header-title">{task.title}</h2>
        <div style={{ width: 32 }} />
      </div>

      <div className="ctask-scroll">
        {/* Complete task banner */}
        <div className="ctask-banner">
          <div className="ctask-banner-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <rect x="3" y="3" width="18" height="18" rx="3" fill="#8100D1" opacity="0.15"/>
              <path d="M8 12l3 3 5-5" stroke="#8100D1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <rect x="3" y="3" width="18" height="18" rx="3" stroke="#8100D1" strokeWidth="1.5"/>
            </svg>
          </div>
          <div>
            <p className="ctask-banner-title">Complete task</p>
            <p className="ctask-banner-sub">Fill in the details to mark this task as complete</p>
          </div>
        </div>

        {/* Task info row */}
        <div className="ctask-info-row">
          <div>
            <p className="ctask-info-name">{task.title}</p>
            <div className="ctask-info-due">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                <rect x="3" y="4" width="18" height="18" rx="2" stroke="#94A3B8" strokeWidth="1.8"/>
                <path d="M8 2v4M16 2v4M3 10h18" stroke="#94A3B8" strokeWidth="1.8" strokeLinecap="round"/>
              </svg>
              <span>{task.due}</span>
            </div>
          </div>
          <span className="ctask-info-reward">{task.reward}</span>
        </div>

        {/* What did you achieve */}
        <div className="ctask-field-group">
          <label className="ctask-label">What did you achieve?</label>
          <div className="ctask-textarea-wrap">
            <textarea
              className="ctask-textarea"
              placeholder="Describe what you completed..."
              maxLength={300}
              value={achievement}
              onChange={e => setAchievement(e.target.value)}
            />
            <span className="ctask-char-count">{achievement.length}/300</span>
          </div>
        </div>

        {/* Outcome / result */}
        <div className="ctask-field-group">
          <label className="ctask-label">Outcome / result</label>
          <div className="ctask-dropdown-wrap">
            <button
              className="ctask-dropdown-btn"
              onClick={() => {
                setShowOutcomeDropdown(!showOutcomeDropdown)
                setShowTimeDropdown(false)
              }}
            >
              <span className={outcome ? 'ctask-dropdown-selected' : 'ctask-dropdown-placeholder'}>
                {outcome || 'Select the outcome'}
              </span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path d="M6 9l6 6 6-6" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
            {showOutcomeDropdown && (
              <div className="ctask-dropdown-list">
                {OUTCOME_OPTIONS.map(opt => (
                  <button
                    key={opt}
                    className={`ctask-dropdown-item ${outcome === opt ? 'selected' : ''}`}
                    onClick={() => { setOutcome(opt); setShowOutcomeDropdown(false) }}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Time spent + Date completed */}
        <div className="ctask-row-two">
          <div className="ctask-field-group ctask-half">
            <label className="ctask-label">Time spent</label>
            <div className="ctask-dropdown-wrap">
              <button
                className="ctask-dropdown-btn ctask-time-btn"
                onClick={() => {
                  setShowTimeDropdown(!showTimeDropdown)
                  setShowOutcomeDropdown(false)
                }}
              >
                <div className="ctask-time-inner">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="9" stroke={timeSpent ? '#8100D1' : '#94A3B8'} strokeWidth="1.8"/>
                    <path d="M12 7v5l3 3" stroke={timeSpent ? '#8100D1' : '#94A3B8'} strokeWidth="1.8" strokeLinecap="round"/>
                  </svg>
                  <span className={timeSpent ? 'ctask-dropdown-selected small' : 'ctask-dropdown-placeholder small'}>
                    {timeSpent || 'Select time'}
                  </span>
                </div>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                  <path d="M6 9l6 6 6-6" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
              {showTimeDropdown && (
                <div className="ctask-dropdown-list">
                  {TIME_OPTIONS.map(t => (
                    <button
                      key={t}
                      className={`ctask-dropdown-item ${timeSpent === t ? 'selected' : ''}`}
                      onClick={() => { setTimeSpent(t); setShowTimeDropdown(false) }}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="ctask-field-group ctask-half">
            <label className="ctask-label">Date completed</label>
            <div className="ctask-date-wrap">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                <rect x="3" y="4" width="18" height="18" rx="2" stroke={dateCompleted ? '#8100D1' : '#94A3B8'} strokeWidth="1.8"/>
                <path d="M8 2v4M16 2v4M3 10h18" stroke={dateCompleted ? '#8100D1' : '#94A3B8'} strokeWidth="1.8" strokeLinecap="round"/>
              </svg>
              <input
                type="date"
                className="ctask-date-input"
                onChange={handleDateChange}
                onClick={(e) => {
                  try {
                    e.target.showPicker();
                  } catch (err) {
                    console.log('showPicker not supported', err);
                  }
                }}
              />
              {dateCompleted ? (
                <span className="ctask-date-display">{dateCompleted}</span>
              ) : (
                <span className="ctask-date-placeholder">Select date</span>
              )}
            </div>
          </div>
        </div>

        {/* Impact */}
        <div className="ctask-field-group">
          <div className="ctask-impact-label-row">
            <label className="ctask-label">Impact</label>
            <button className="ctask-info-icon" title="How impactful was this task?">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="9" stroke="#94A3B8" strokeWidth="1.8"/>
                <path d="M12 11v5M12 8v.5" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round"/>
              </svg>
            </button>
          </div>
          <div className="ctask-impact-grid">
            {IMPACT_LEVELS.map(lvl => {
              const isSelected = impact === lvl.key
              return (
                <button
                  key={lvl.key}
                  className={`ctask-impact-btn ${isSelected ? 'selected' : ''}`}
                  style={isSelected ? { borderColor: lvl.activeColor, background: lvl.activeColor + '15' } : {}}
                  onClick={() => setImpact(lvl.key)}
                >
                  <ImpactBars impact={lvl} selected={isSelected} />
                  <span
                    className="ctask-impact-label"
                    style={isSelected ? { color: lvl.activeColor } : {}}
                  >
                    {lvl.label}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Add a note */}
        <div className="ctask-field-group">
          <label className="ctask-label">
            Add a note <span className="ctask-optional">(optional)</span>
          </label>
          <div className="ctask-textarea-wrap">
            <textarea
              className="ctask-textarea"
              placeholder="Any additional notes..."
              maxLength={200}
              value={note}
              onChange={e => setNote(e.target.value)}
            />
            <span className="ctask-char-count">{note.length}/200</span>
          </div>
        </div>

        <div style={{ height: 8 }} />
      </div>

      {/* Submit button */}
      <div className="ctask-footer">
        <button
          className={`ctask-submit-btn ${isValid ? 'active' : ''}`}
          onClick={handleSubmit}
          disabled={!isValid || submitting}
        >
          {submitting ? 'Saving...' : 'Mark as complete'}
        </button>
      </div>
    </div>
  )
}
