import { useNavigate, useLocation } from 'react-router-dom'
import './Navbar.css'

const tabs = [
  {
    id: 'home', label: 'Home', path: '/home',
    icon: (active) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill={active ? '#F4A230' : 'none'} stroke={active ? '#F4A230' : '#94A3B8'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 9.5L12 3l9 6.5V20a1 1 0 01-1 1H4a1 1 0 01-1-1V9.5z"/>
        <path d="M9 21V12h6v9"/>
      </svg>
    )
  },
  {
    id: 'progress', label: 'Progress', path: '/progress',
    icon: (active) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={active ? '#F4A230' : '#94A3B8'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="20" x2="18" y2="10"/>
        <line x1="12" y1="20" x2="12" y2="4"/>
        <line x1="6" y1="20" x2="6" y2="14"/>
      </svg>
    )
  },
  {
    id: 'rewards', label: 'Rewards', path: '/rewards',
    icon: (active) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill={active ? '#F4A230' : 'none'} stroke={active ? '#F4A230' : '#94A3B8'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="8" r="6"/>
        <path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11"/>
      </svg>
    ),
    center: true
  },
  {
    id: 'wallet', label: 'Wallet', path: '/wallet',
    icon: (active) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill={active ? '#F4A230' : 'none'} stroke={active ? '#F4A230' : '#94A3B8'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="5" width="20" height="14" rx="2"/>
        <path d="M16 13a1 1 0 100-2 1 1 0 000 2z" fill={active ? '#F4A230' : '#94A3B8'}/>
      </svg>
    )
  },
  {
    id: 'profile', label: 'Profile', path: '/profile',
    icon: (active) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={active ? '#F4A230' : '#94A3B8'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/>
        <circle cx="12" cy="7" r="4"/>
      </svg>
    )
  }
]

export default function Navbar() {
  const navigate = useNavigate()
  const location = useLocation()

  return (
    <nav className="navbar">
      {tabs.map(tab => {
        const active = location.pathname === tab.path
        return (
          <button
            key={tab.id}
            className={`nav-tab ${active ? 'active' : ''} ${tab.center ? 'nav-center' : ''}`}
            onClick={() => navigate(tab.path)}
          >
            {tab.center ? (
              <div className="nav-center-btn">
                {tab.icon(active)}
              </div>
            ) : (
              <>
                <div className="nav-icon">{tab.icon(active)}</div>
                <span className="nav-label">{tab.label}</span>
              </>
            )}
            {tab.center && <span className="nav-label" style={{ color: active ? '#F4A230' : '#94A3B8' }}>{tab.label}</span>}
          </button>
        )
      })}
    </nav>
  )
}
