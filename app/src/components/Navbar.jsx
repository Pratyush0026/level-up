import { useNavigate, useLocation } from 'react-router-dom'
import { Home, Store, Trophy, BarChart3, Wallet } from 'lucide-react'
import './Navbar.css'

const ACTIVE_COLOR = 'var(--Secondary-0, #F4A230)'
const INACTIVE_COLOR = '#959596'

const tabs = [
  { id: 'home', label: 'Home', path: '/home', Icon: Home },
  { id: 'store', label: 'Store', path: '/store', Icon: Store },
  { id: 'rewards', label: 'Rewards', path: '/rewards', Icon: Trophy },
  { id: 'progress', label: 'Progress', path: '/progress', Icon: BarChart3 },
  { id: 'wallet', label: 'Wallet', path: '/wallet', Icon: Wallet },
]

export default function Navbar() {
  const navigate = useNavigate()
  const location = useLocation()

  return (
    <nav className="navbar">
      {tabs.map(({ id, label, path, Icon }) => {
        const active = location.pathname === path
        const color = active ? ACTIVE_COLOR : INACTIVE_COLOR

        return (
          <button
            key={id}
            type="button"
            className={`nav-tab ${active ? 'active' : ''}`}
            onClick={() => navigate(path)}
          >
            <Icon size={24} strokeWidth={1.75} color={color} />
            <span className="nav-label" style={{ color }}>
              {label}
            </span>
          </button>
        )
      })}
    </nav>
  )
}
