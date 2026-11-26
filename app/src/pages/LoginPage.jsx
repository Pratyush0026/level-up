import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { authApi } from '../services/api'
import hbIcon from '../assets/login/hb-icon.png'
import hbInitial from '../assets/login/hb-initial.jpg'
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
      <img className="login-logo" src={hbIcon} alt="Hamara Benefits" />

      <div className="login-heading">
        <h1 className="login-title">Welcome</h1>
        <p className="login-subtitle">Login to start with benefits 👋</p>
      </div>

      <img className="login-hero" src={hbInitial} alt="" aria-hidden="true" />

      <div className="login-form-area">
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
            className={`login-cta w-full ${loading ? 'loading' : ''}`}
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
  )
}
