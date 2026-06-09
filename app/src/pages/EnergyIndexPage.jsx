import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { insightsApi } from '../services/api'
import CircleProgress from '../components/CircleProgress'
import './EnergyIndexPage.css'

const trendData = [
  { day: 'Mon', val: 55 },
  { day: 'Tue', val: 40 },
  { day: 'Wed', val: 65 },
  { day: 'Thu', val: 50 },
  { day: 'Fri', val: 45 },
  { day: 'Sat', val: 65 },
  { day: 'Sun', val: 58 },
]

const factors = [
  { icon: 'icon-workload', emoji: '💼', bg: '#F1F9F3', label: 'Workload',          value: 'Moderate' },
  { icon: 'icon-clock',   emoji: '🕐', bg: '#ECF5FD', label: 'Work hours',        value: '8.2 hrs/day' },
  { icon: 'icon-heart',   emoji: '❤️', bg: '#FFF5EC', label: 'Wellness activities', value: '3 this week' },
]

const recs = [
  { icon: 'icon-break',    emoji: '🧘', bg: '#F1F9F3', title: 'Take a 10-min break',    desc: 'Boost focus and reduce stress' },
  { icon: 'icon-wellness', emoji: '⭐', bg: '#ECF5FD', title: 'Use wellness benefits',   desc: 'You have 2 sessions left' },
  { icon: 'icon-task',     emoji: '📋', bg: '#FFF5EC', title: 'Try a lighter task load', desc: "You've been high active" },
]

function MiniLineChart({ data }) {
  const W = 280, H = 100, PAD = 16
  const vals = data.map(d => d.val)
  const minV = Math.min(...vals), maxV = Math.max(...vals)
  const xStep = (W - PAD * 2) / (data.length - 1)
  const yFor = v => PAD + (1 - (v - minV) / (maxV - minV)) * (H - PAD * 2)
  const pts = data.map((d, i) => [PAD + i * xStep, yFor(d.val)])
  const pathD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0]},${p[1]}`).join(' ')
  const highlight = pts[5] // Saturday

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 100, overflow: 'visible' }}>
      {/* Grid lines */}
      {[0, 25, 50, 75, 100].map(pct => {
        const y = PAD + (1 - pct / 100) * (H - PAD * 2)
        return <line key={pct} x1={PAD} y1={y} x2={W - PAD} y2={y} stroke="#E5E7EB" strokeWidth="1" strokeDasharray="4,4" />
      })}
      {/* Line */}
      <path d={pathD} fill="none" stroke="var(--primary-base)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {/* Highlight dot */}
      <circle cx={highlight[0]} cy={highlight[1]} r={5} fill="var(--primary-base)" />
      <rect x={highlight[0] - 18} y={highlight[1] - 22} width={36} height={18} rx={6} fill="var(--primary-base)" />
      <text x={highlight[0]} y={highlight[1] - 10} textAnchor="middle" fontSize={10} fill="#fff" fontWeight="700">65%</text>
    </svg>
  )
}

export default function EnergyIndexPage() {
  const navigate = useNavigate()
  const [period, setPeriod] = useState('Last 7 days')
  const [energyScore, setEnergyScore] = useState(70)

  useEffect(() => {
    insightsApi.getMonthly()
      .then(res => {
        if (res.success && res.insight?.energyScore) {
          setEnergyScore(res.insight.energyScore)
        }
      })
      .catch(err => console.error(err))
  }, [])

  return (
    <div className="ei-root">
      <div className="ei-scroll">

        {/* Header */}
        <div className="ei-header">
          <button className="ei-back" onClick={() => navigate(-1)}>
            <img src="/src/assets/icons/icon-back.svg" width={20} height={20} alt=""
              onError={e => { e.target.style.display='none'; e.target.nextSibling.style.display='inline' }} />
            <span style={{display:'none'}}>←</span>
          </button>
          <h2 className="ei-title">Energy Index</h2>
          <button className="ei-info">ⓘ</button>
        </div>

        {/* Score card */}
        <div className="ei-score-card">
          <div className="ei-score-left">
            <div className="ei-score-icon">
              <img src="/src/assets/icons/icon-energy.svg" width={22} height={22} alt=""
                onError={e => { e.target.style.display='none'; e.target.nextSibling.style.display='inline' }} />
              <span style={{display:'none'}}>⚡</span>
            </div>
            <div>
              <p className="ei-score-title">Energy index</p>
              <p className="ei-score-stat">{energyScore}% <span className="ei-badge good">● Good</span></p>
              <p className="ei-score-sub">Keep going!</p>
            </div>
          </div>
          <CircleProgress value={energyScore} size={60} stroke={6} color="#3DA16C" trackColor="#E8F5EE" label={`${energyScore}%`} />
        </div>


        {/* Trend chart */}
        <div className="ei-chart-card">
          <div className="ei-chart-header">
            <p className="ei-chart-title">Energy Trend</p>
            <button className="ei-period-btn">{period} ▾</button>
          </div>
          {/* Y labels */}
          <div className="ei-chart-wrap">
            <div className="ei-y-labels">
              {['100%','75%','50%','25%','0%'].map(l => (
                <span key={l}>{l}</span>
              ))}
            </div>
            <div style={{flex:1}}>
              <MiniLineChart data={trendData} />
              <div className="ei-x-labels">
                {trendData.map(d => <span key={d.day}>{d.day}</span>)}
              </div>
            </div>
          </div>
        </div>

        {/* What affects energy */}
        <div className="ei-section-title">
          <span style={{color:'var(--secondary-base)',marginRight:6}}>⚡</span>
          What affects your energy?
        </div>

        <div className="ei-factors">
          {factors.map(f => (
            <div key={f.label} className="ei-factor-row">
              <div className="ei-factor-icon" style={{background: f.bg}}>
                <img src={`/src/assets/icons/${f.icon}.svg`} width={20} height={20} alt=""
                  onError={e => { e.target.style.display='none'; e.target.nextSibling.style.display='inline' }} />
                <span style={{display:'none',fontSize:'16px'}}>{f.emoji}</span>
              </div>
              <span className="ei-factor-label">{f.label}</span>
              <span className="ei-factor-value">{f.value}</span>
            </div>
          ))}
        </div>

        {/* Recommendations */}
        <p className="ei-section-title">Recommendations for you</p>
        <div className="ei-recs">
          {recs.map(r => (
            <div key={r.title} className="ei-rec-card" style={{background: r.bg}}>
              <div className="ei-rec-icon">
                <img src={`/src/assets/icons/${r.icon}.svg`} width={28} height={28} alt=""
                  onError={e => { e.target.style.display='none'; e.target.nextSibling.style.display='inline' }} />
                <span style={{display:'none',fontSize:'22px'}}>{r.emoji}</span>
              </div>
              <p className="ei-rec-title">{r.title}</p>
              <p className="ei-rec-desc">{r.desc}</p>
            </div>
          ))}
        </div>

        {/* Energy tip */}
        <div className="ei-tip-card">
          <div className="ei-tip-left">
            <span className="ei-tip-quote">"</span>
            <div>
              <p className="ei-tip-label">Energy tip</p>
              <p className="ei-tip-text">Small breaks today, big energy tomorrow.</p>
            </div>
          </div>
          <img src="/src/assets/icons/icon-battery.svg" width={40} height={40} alt=""
            onError={e => { e.target.replaceWith(Object.assign(document.createElement('span'), { textContent: '🔋', style: 'font-size:32px' })) }} />
        </div>

        <div style={{height: 32}} />
      </div>
    </div>
  )
}