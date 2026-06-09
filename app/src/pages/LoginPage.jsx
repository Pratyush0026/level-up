import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { authApi } from '../services/api'
import './LoginPage.css'

export default function LoginPage() {
  const [empId, setEmpId]   = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError]   = useState('')
  const navigate = useNavigate()

  const handleSendOtp = async (e) => {
    e.preventDefault()
    if (!empId.trim()) return
    setError('')
    setLoading(true)

    try {
      const data = await authApi.sendOtp(empId.trim().toUpperCase())
      // Navigate to OTP page — pass masked phone + devOtp (dev only)
      navigate('/otp', {
        state: {
          empId:   empId.trim().toUpperCase(),
          phone:   data.maskedPhone || 'your number',
          purpose: 'login',
          devOtp:  data.devOtp || null, // auto-fills OTP in dev mode
        },
      })
    } catch (err) {
      // 404 = employee not found → guide to register
      if (err.status === 404) {
        setError("Employee not found. Please register first.")
      } else {
        setError(err.message || 'Something went wrong. Try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-root">
      {/* Hero gradient area */}
      <div className="login-hero">
        <div className="login-hero-content">
          <div className="login-logo-area">
            <div className="login-logo-bg">
              <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
                <path d="M18 4C10.268 4 4 10.268 4 18C4 25.732 10.268 32 18 32C25.732 32 32 25.732 32 18C32 10.268 25.732 4 18 4Z" fill="white" fillOpacity="0.3"/>
                <path d="M13 14C13 11.791 14.791 10 17 10H19C21.209 10 23 11.791 23 14V14C23 16.209 21.209 18 19 18H17C14.791 18 13 16.209 13 14V14Z" fill="white"/>
                <path d="M10 25C10 22 13.134 20 18 20C22.866 20 26 22 26 25" stroke="white" strokeWidth="2.5" strokeLinecap="round"/>
                <circle cx="27" cy="12" r="4" fill="#F4A230"/>
                <path d="M25.5 12H28.5M27 10.5V13.5" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* White card sheet */}
      <div className="login-sheet">
        <div className="login-sheet-notch">
          <div className="login-logo-badge">
            <svg width="32" height="32" viewBox="0 0 36 36" fill="none">
              <path d="M18 4C10.268 4 4 10.268 4 18C4 25.732 10.268 32 18 32C25.732 32 32 25.732 32 18C32 10.268 25.732 4 18 4Z" fill="white" fillOpacity="0.25"/>
              <path d="M13 14C13 11.791 14.791 10 17 10H19C21.209 10 23 11.791 23 14V14C23 16.209 21.209 18 19 18H17C14.791 18 13 16.209 13 14V14Z" fill="white"/>
              <path d="M10 25C10 22 13.134 20 18 20C22.866 20 26 22 26 25" stroke="white" strokeWidth="2.5" strokeLinecap="round"/>
              <circle cx="27" cy="12" r="4" fill="#F4A230"/>
              <path d="M25.5 12H28.5M27 10.5V13.5" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </div>
        </div>

        <div className="login-form-area">
          <h1 className="login-title">Welcome</h1>
          <p className="login-subtitle">Login to start with benefits 👋</p>

          <form onSubmit={handleSendOtp} className="login-form">
            <div className="form-group">
              <label className="form-label">Employee ID</label>
              <input
                type="text"
                className={`form-input ${error ? 'input-error' : ''}`}
                placeholder="Enter emp ID (e.g. EMP001)"
                value={empId}
                onChange={e => { setEmpId(e.target.value); setError('') }}
                autoComplete="off"
                autoCapitalize="characters"
              />
              {error && <p className="field-error">{error}</p>}
            </div>

            <button
              type="submit"
              className={`btn-primary w-full ${loading ? 'loading' : ''}`}
              disabled={loading || !empId.trim()}
            >
              {loading ? <span className="btn-spinner" /> : 'Send OTP'}
            </button>
          </form>

          <p className="login-register-link">
            Don't have an account?{' '}
            <button className="link-btn" onClick={() => navigate('/register')}>
              Register
            </button>
          </p>
        </div>
      </div>
    </div>
  )
}
