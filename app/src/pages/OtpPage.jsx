import { useState, useRef, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { authApi } from '../services/api'
import hbIcon from '../assets/login/hb-icon.png'
import hbOtp from '../assets/login/hb-otp.png'
import otpShield from '../assets/login/otp-shield.png'
import './OtpPage.css'

export default function OtpPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login } = useAuth()

  const { phone = '+91 ******3210', empId = '', purpose = 'login', devOtp: initialDevOtp = null } = location.state || {}

  const [otp, setOtp] = useState(['', '', '', '', '', ''])
  const [timer, setTimer] = useState(56)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [devOtp, setDevOtp] = useState(initialDevOtp)
  
  const inputs = useRef([])
  const isFilled = otp.every(d => d !== '')

  useEffect(() => {
    if (timer <= 0) return
    const t = setInterval(() => setTimer(p => p - 1), 1000)
    return () => clearInterval(t)
  }, [timer])

  const handleChange = (i, val) => {
    if (!/^\d?$/.test(val)) return
    const next = [...otp]
    next[i] = val
    setOtp(next)
    setError('')
    if (val && i < 5) inputs.current[i + 1]?.focus()
  }

  const handleKeyDown = (i, e) => {
    if (e.key === 'Backspace' && !otp[i] && i > 0) {
      inputs.current[i - 1]?.focus()
    }
  }

  const handlePaste = (e) => {
    const data = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (data.length === 6) {
      setOtp(data.split(''))
      inputs.current[5]?.focus()
    }
    e.preventDefault()
  }

  const handleVerify = async () => {
    if (!isFilled) return
    setLoading(true)
    setError('')
    try {
      const otpString = otp.join('')
      const response = await authApi.verifyOtp(empId, otpString, purpose)
      
      // Store user and tokens in AuthContext
      login(response.user, response.accessToken, response.refreshToken)
      
      // Navigate based on onboarding status
      if (response.user.isNewUser && !response.user.onboardingCompleted) {
        navigate('/onboarding')
      } else {
        navigate('/home')
      }
    } catch (err) {
      setError(err.message || 'Invalid OTP. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleResend = async () => {
    setError('')
    try {
      const data = await authApi.sendOtp(empId)
      setTimer(56)
      if (data.devOtp) {
        setDevOtp(data.devOtp)
      }
    } catch (err) {
      setError(err.message || 'Failed to resend OTP')
    }
  }

  const pad = n => String(n).padStart(2, '0')

  return (
    <div className="otp-root">
      <img className="otp-logo" src={hbIcon} alt="Hamara Benefits" />

      <div className="otp-heading">
        <h2 className="otp-title">
          Enter OTP <img className="otp-title-icon" src={otpShield} alt="" aria-hidden="true" />
        </h2>
        <p className="otp-sub">Enter the security code we sent to</p>
        <p className="otp-phone">{phone}</p>
      </div>

      <img className="otp-hero" src={hbOtp} alt="" aria-hidden="true" />

      <div className="otp-body">
        {/* Dev-only helper display */}
        {devOtp && (
          <div className="dev-otp-banner">
            <span>Development Mode OTP: <strong>{devOtp}</strong></span>
          </div>
        )}

        {/* OTP boxes */}
        <div className="otp-boxes" onPaste={handlePaste}>
          {otp.map((digit, i) => (
            <input
              key={i}
              ref={el => (inputs.current[i] = el)}
              type="tel"
              inputMode="numeric"
              maxLength={1}
              className={`otp-box ${digit ? 'filled' : ''} ${error ? 'error' : ''}`}
              value={digit}
              onChange={e => handleChange(i, e.target.value)}
              onKeyDown={e => handleKeyDown(i, e)}
            />
          ))}
        </div>

        {error && <p className="otp-error">{error}</p>}

        <button
          className={`otp-cta w-full ${!isFilled ? 'outline' : ''}`}
          onClick={handleVerify}
          disabled={!isFilled || loading}
        >
          {loading ? <span className="btn-spinner" /> : 'Verify'}
        </button>

        <p className="otp-resend">
          Didn't receive code?{' '}
          {timer > 0 ? (
            <span>
              <button className="link-btn disabled" disabled>Resend</button>
              {' '}- 00:{pad(timer)}
            </span>
          ) : (
            <button className="link-btn" onClick={handleResend}>Resend</button>
          )}
        </p>
      </div>
    </div>
  )
}
