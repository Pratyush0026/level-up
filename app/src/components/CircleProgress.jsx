/* CircleProgress.jsx — animated SVG ring */
export default function CircleProgress({ value = 70, size = 56, stroke = 5, color = '#3DA16C', trackColor = '#E8F5EE', label = '' }) {
  const r = (size - stroke * 2) / 2
  const circ = 2 * Math.PI * r
  const offset = circ - (value / 100) * circ

  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={trackColor} strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke={color} strokeWidth={stroke}
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.6s ease' }}
        />
      </svg>
      <span style={{
        position: 'absolute', inset: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: label.length > 3 ? '11px' : '12px',
        fontWeight: 700,
        color: color,
        fontFamily: 'Plus Jakarta Sans, sans-serif'
      }}>
        {label}
      </span>
    </div>
  )
}
