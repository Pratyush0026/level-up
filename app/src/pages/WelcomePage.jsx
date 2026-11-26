import { useNavigate } from 'react-router-dom'
import hbIcon from '../assets/login/hb-icon.png'
import hbInitial from '../assets/login/hb-initial.jpg'
import './WelcomePage.css'

export default function WelcomePage() {
  const navigate = useNavigate()

  return (
    <div className="welcome-root">
      <img className="welcome-logo" src={hbIcon} alt="Hamara Benefits" />

      <div className="welcome-heading">
        <h1 className="welcome-title">Your benefits.</h1>
        <p className="welcome-title-accent">Smarter. Personal. Proactive</p>
        <p className="welcome-subtitle">
          Discover, save and grow with benefits that truly matter.
        </p>
      </div>

      <img className="welcome-hero" src={hbInitial} alt="" aria-hidden="true" />

      <button type="button" className="welcome-cta" onClick={() => navigate('/register')}>
        <span>Get started</span>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M9 6l6 6-6 6" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      <p className="welcome-login-link">
        Already have an account?{' '}
        <button type="button" className="link-btn" onClick={() => navigate('/login')}>
          Login
        </button>
      </p>
    </div>
  )
}
