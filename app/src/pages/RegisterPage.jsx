import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { authApi } from '../services/api'
import './RegisterPage.css'

export default function RegisterPage() {
  const navigate  = useNavigate()
  const [form, setForm] = useState({
    empId: '', phone: '', name: '', gender: '', age: '', email: '', department: ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')

  const set = (k) => (e) => {
    setForm(p => ({ ...p, [k]: e.target.value }))
    setError('')
  }

  const isValid = form.empId && form.phone && form.name &&
                  form.gender && form.age && form.email

  const handleRegister = async (e) => {
    e.preventDefault()
    if (!isValid) return
    setError('')
    setLoading(true)

    try {
      const data = await authApi.register({
        empId:      form.empId.trim().toUpperCase(),
        phone:      form.phone.trim(),
        name:       form.name.trim(),
        gender:     form.gender,
        age:        Number(form.age),
        email:      form.email.trim().toLowerCase(),
        department: form.department.trim(),
      })

      // Registration success → go to OTP page
      navigate('/otp', {
        state: {
          empId:   form.empId.trim().toUpperCase(),
          phone:   data.maskedPhone || form.phone,
          purpose: 'register',
          devOtp:  data.devOtp || null,
        },
      })
    } catch (err) {
      if (err.status === 409) {
        setError(err.message) // "Employee ID already registered" etc.
      } else if (err.data?.errors?.length) {
        setError(err.data.errors[0].message)
      } else {
        setError(err.message || 'Registration failed. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="reg-root">
      <div className="reg-hero" />

      <div className="reg-sheet">
        <div className="reg-sheet-notch">
          <div className="reg-logo-badge">
            <svg width="32" height="32" viewBox="0 0 36 36" fill="none">
              <path d="M13 14C13 11.791 14.791 10 17 10H19C21.209 10 23 11.791 23 14C23 16.209 21.209 18 19 18H17C14.791 18 13 16.209 13 14Z" fill="white"/>
              <path d="M10 25C10 22 13.134 20 18 20C22.866 20 26 22 26 25" stroke="white" strokeWidth="2.5" strokeLinecap="round"/>
              <circle cx="27" cy="12" r="4" fill="#F4A230"/>
            </svg>
          </div>
        </div>

        <div className="reg-body">
          <h1 className="reg-title">Hello 👋</h1>
          <p className="reg-sub">Enter your credentials to create your account</p>

          {error && (
            <div className="reg-error-banner">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="#E53535" strokeWidth="2"/>
                <path d="M12 8v4M12 16h.01" stroke="#E53535" strokeWidth="2" strokeLinecap="round"/>
              </svg>
              {error}
            </div>
          )}

          <form className="reg-form" onSubmit={handleRegister}>
            <div className="reg-row">
              <div className="form-group">
                <label className="form-label">Employee ID <span className="req">*</span></label>
                <input
                  className="form-input"
                  placeholder="e.g. EMP002"
                  value={form.empId}
                  onChange={set('empId')}
                  autoCapitalize="characters"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Phone no. <span className="req">*</span></label>
                <input
                  className="form-input"
                  placeholder="10-digit mobile"
                  type="tel"
                  maxLength={10}
                  value={form.phone}
                  onChange={set('phone')}
                />
              </div>
            </div>

            <div className="reg-row">
              <div className="form-group">
                <label className="form-label">Name <span className="req">*</span></label>
                <input
                  className="form-input"
                  placeholder="Full name"
                  value={form.name}
                  onChange={set('name')}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Gender <span className="req">*</span></label>
                <select
                  className="form-input form-select"
                  value={form.gender}
                  onChange={set('gender')}
                >
                  <option value="">Select</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                  <option value="prefer_not_to_say">Prefer not to say</option>
                </select>
              </div>
            </div>

            <div className="reg-row">
              <div className="form-group">
                <label className="form-label">Age <span className="req">*</span></label>
                <input
                  className="form-input"
                  placeholder="Your age"
                  type="number"
                  min={18}
                  max={70}
                  value={form.age}
                  onChange={set('age')}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email <span className="req">*</span></label>
                <input
                  className="form-input"
                  placeholder="Work email"
                  type="email"
                  value={form.email}
                  onChange={set('email')}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Department</label>
              <input
                className="form-input"
                placeholder="e.g. Engineering, Sales"
                value={form.department}
                onChange={set('department')}
              />
            </div>

            <button
              type="submit"
              className={`btn-primary w-full ${loading ? 'loading' : ''}`}
              disabled={loading || !isValid}
            >
              {loading ? <span className="btn-spinner" /> : 'Register'}
            </button>
          </form>

          <p className="reg-login-link">
            Already have an account?{' '}
            <button className="link-btn" onClick={() => navigate('/login')}>Login</button>
          </p>
        </div>
      </div>
    </div>
  )
}
