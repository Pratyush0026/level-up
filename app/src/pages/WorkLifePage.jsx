import { useNavigate } from 'react-router-dom'
import CircleProgress from '../components/CircleProgress'
import './WorkLifePage.css'

const insights = [
  { icon: 'icon-work',    emoji: '💼', bg: '#F1F9F3', label: 'Work',     detail: "You're managing your workload well",  badge: 'Good',        badgeColor: '#3DA16C', badgeBg: '#F1F9F3' },
  { icon: 'icon-heart',   emoji: '❤️', bg: '#FFF5EC', label: 'Health',   detail: "You're managing your workload well",  badge: '3 this week',  badgeColor: '#F4A230', badgeBg: '#FFF5EC' },
  { icon: 'icon-rupee',   emoji: '₹',  bg: '#ECF5FD', label: 'Finances', detail: "You're managing your workload well",  badge: '8.2 hrs/day', badgeColor: '#539CEC', badgeBg: '#ECF5FD' },
]

const actions = [
  { icon: 'icon-break',    emoji: '🧘', bg: '#F1F9F3', title: 'Take more breaks',       desc: "You've been working for long hours" },
  { icon: 'icon-walk',     emoji: '🚶', bg: '#ECF5FD', title: 'Move your body',          desc: 'Add 20 mins of activity to your routine' },
  { icon: 'icon-spending', emoji: '🐷', bg: '#FFF5EC', title: 'Review your spending',    desc: 'Small changes can boost savings' },
]

function RadarChart() {
  const cx = 110, cy = 100, r = 72
  const labels = ['Work', 'Health', 'Finances']
  const values = [8.5, 7.8, 8.3]
  const angles = [-90, 150, 30]

  const toXY = (angle, radius) => {
    const rad = (angle * Math.PI) / 180
    return [cx + radius * Math.cos(rad), cy + radius * Math.sin(rad)]
  }

  const gridLevels = [1, 0.75, 0.5, 0.25]
  const pts = values.map((v, i) => toXY(angles[i], (v / 10) * r))
  const polyPts = pts.map(p => p.join(',')).join(' ')

  return (
    <svg viewBox="0 0 220 200" style={{ width: '100%', maxHeight: 180 }}>
      {/* Grid */}
      {gridLevels.map(level => {
        const gPts = angles.map(a => toXY(a, level * r))
        return (
          <polygon key={level}
            points={gPts.map(p => p.join(',')).join(' ')}
            fill="none" stroke="#E5E7EB" strokeWidth="1" strokeDasharray="4,3"
          />
        )
      })}
      {/* Axes */}
      {angles.map((a, i) => {
        const [x, y] = toXY(a, r)
        return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="#E5E7EB" strokeWidth="1" />
      })}
      {/* Data polygon */}
      <polygon points={polyPts} fill="rgba(129,0,209,0.15)" stroke="var(--primary-base)" strokeWidth="2" />
      {/* Value dots */}
      {pts.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={14} fill="var(--primary-base)" />
          <text x={x} y={y + 4} textAnchor="middle" fontSize={10} fill="#fff" fontWeight="800">
            {values[i]}
          </text>
        </g>
      ))}
      {/* Labels */}
      {labels.map((label, i) => {
        const [x, y] = toXY(angles[i], r + 18)
        return (
          <text key={i} x={x} y={y + 4} textAnchor="middle" fontSize={11} fill="#1A1A2E" fontWeight="700">
            {label}
          </text>
        )
      })}
    </svg>
  )
}

export default function WorkLifePage() {
  const navigate = useNavigate()

  return (
    <div className="wl-root">
      <div className="wl-scroll">

        {/* Header */}
        <div className="wl-header">
          <button className="wl-back" onClick={() => navigate(-1)}>
            <img src="/src/assets/icons/icon-back.svg" width={20} height={20} alt=""
              onError={e => { e.target.style.display='none'; e.target.nextSibling.style.display='inline' }} />
            <span style={{display:'none'}}>←</span>
          </button>
          <h2 className="wl-title">Work-Life Balance</h2>
          <button className="wl-info">ⓘ</button>
        </div>

        {/* Score card */}
        <div className="wl-score-card">
          <div className="wl-score-left">
            <div className="wl-score-icon">
              <img src="/src/assets/icons/icon-worklife.svg" width={22} height={22} alt=""
                onError={e => { e.target.style.display='none'; e.target.nextSibling.style.display='inline' }} />
              <span style={{display:'none'}}>⚖️</span>
            </div>
            <div>
              <p className="wl-score-title">Work-Life balance</p>
              <p className="wl-score-stat">8.2<span style={{fontSize:12}}>/10</span> <span className="wl-badge">● Balanced</span></p>
              <p className="wl-score-sub">Great balance! Keep it up</p>
            </div>
          </div>
          <CircleProgress value={82} size={60} stroke={6} color="#539CEC" trackColor="#EAF3FD" label="8.2" />
        </div>

        {/* Radar chart */}
        <div className="wl-radar-card">
          <p className="wl-radar-title">Balance breakdown</p>
          <RadarChart />
        </div>

        {/* Insights */}
        <p className="wl-section-title">Insights</p>
        <div className="wl-insights">
          {insights.map(ins => (
            <div key={ins.label} className="wl-insight-row">
              <div className="wl-insight-icon" style={{background: ins.bg}}>
                <img src={`/src/assets/icons/${ins.icon}.svg`} width={20} height={20} alt=""
                  onError={e => { e.target.style.display='none'; e.target.nextSibling.style.display='inline' }} />
                <span style={{display:'none',fontSize:'16px'}}>{ins.emoji}</span>
              </div>
              <div className="wl-insight-body">
                <p className="wl-insight-label">{ins.label}</p>
                <p className="wl-insight-detail">{ins.detail}</p>
              </div>
              <span className="wl-insight-badge" style={{color: ins.badgeColor, background: ins.badgeBg}}>
                {ins.badge}
              </span>
            </div>
          ))}
        </div>

        {/* Improve */}
        <p className="wl-section-title">Improve your balance</p>
        <div className="wl-actions">
          {actions.map(a => (
            <div key={a.title} className="wl-action-card" style={{background: a.bg}}>
              <div className="wl-action-icon">
                <img src={`/src/assets/icons/${a.icon}.svg`} width={28} height={28} alt=""
                  onError={e => { e.target.style.display='none'; e.target.nextSibling.style.display='inline' }} />
                <span style={{display:'none',fontSize:'22px'}}>{a.emoji}</span>
              </div>
              <p className="wl-action-title">{a.title}</p>
              <p className="wl-action-desc">{a.desc}</p>
            </div>
          ))}
        </div>

        <div style={{height: 16}} />

        {/* CTA */}
        <button className="wl-cta">
          <span style={{marginRight:8}}>✦</span>
          Plan my balance
        </button>

        <div style={{height: 32}} />
      </div>
    </div>
  )
}