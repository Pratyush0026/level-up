import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { walletApi } from '../services/api'
import './LoanDetailPage.css'

const WHY_CHOOSE = [
  'Minimal documentation',
  'Flexible tenure',
  'No hidden charges',
]

export default function LoanDetailPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { type = 'Personal loan' } = location.state || {}

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const details = {
    'Personal loan': {
      provider: 'KreditBee',
      initials: 'KB',
      rating: '4.6',
      users: '2.5M+',
      preApproved: true,
      preApprovedAmount: '₹ 2,50,000',
      interest: '11.5%',
      interestLabel: '11.5% p.a.',
      tenure: '35 months',
      emi: '₹ 6,500 per mo.',
    },
    'Salary advance': {
      provider: 'Hamara Pay',
      initials: 'HP',
      rating: '4.8',
      users: '1.2M+',
      preApproved: true,
      preApprovedAmount: '₹ 50,000',
      interest: '0%',
      interestLabel: '0% for first 3 months',
      tenure: '3 months',
      emi: '₹ 16,667 per mo.',
    },
    'Home loan': {
      provider: 'HDFC Ltd.',
      initials: 'HD',
      rating: '4.5',
      users: '5M+',
      preApproved: false,
      preApprovedAmount: '₹ 30,00,000',
      interest: '8.5%',
      interestLabel: '8.5% p.a.',
      tenure: '240 months',
      emi: '₹ 26,100 per mo.',
    },
    'Two wheeler loan': {
      provider: 'Bajaj Finance',
      initials: 'BF',
      rating: '4.3',
      users: '3M+',
      preApproved: true,
      preApprovedAmount: '₹ 1,50,000',
      interest: '14%',
      interestLabel: '14% p.a.',
      tenure: '24 months',
      emi: '₹ 7,200 per mo.',
    },
  }

  const d = details[type] || details['Personal loan']

  const handleApply = async () => {
    const amtString = d.preApprovedAmount.replace(/[₹\s,]/g, '')
    const amtNum = parseFloat(amtString)

    setLoading(true)
    setError('')

    try {
      const res = await walletApi.applyLoan({
        type,
        amount: amtNum
      })

      if (res.success) {
        alert(res.message)
        navigate('/wallet')
      }
    } catch (err) {
      setError(err.message || 'Application failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="ld-root">
      {/* Header */}
      <div className="ld-header">
        <button className="ld-back-btn" onClick={() => navigate(-1)}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M19 12H5M5 12L12 19M5 12L12 5" stroke="#1A1A2E" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
        <h2 className="ld-header-title">{type}</h2>
        <div style={{ width: 32 }} />
      </div>

      <div className="ld-scroll">
        {/* Provider card */}
        <div className="ld-provider-card">
          {/* Provider row */}
          <div className="ld-provider-row">
            <div className="ld-provider-avatar">
              <span>{d.initials}</span>
            </div>
            <div>
              <p className="ld-provider-name">{d.provider}</p>
              <div className="ld-provider-meta">
                <span className="ld-star">★</span>
                <span className="ld-rating">{d.rating}</span>
                <span className="ld-dot">|</span>
                <span className="ld-users">{d.users} Users</span>
              </div>
            </div>
          </div>

          {/* Pre-approved banner */}
          {d.preApproved && (
            <div className="ld-preapproved-banner">
              <div className="ld-pa-top">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                  <path d="M20 6L9 17l-5-5" stroke="#3DA16C" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <span className="ld-pa-label">Pre-approved offer</span>
              </div>
              <p className="ld-pa-amount">Up to {d.preApprovedAmount}</p>
              <p className="ld-pa-sub">At {d.interest} interest | {d.tenure}</p>
            </div>
          )}

          {/* Detail rows */}
          <div className="ld-detail-rows">
            <div className="ld-detail-row">
              <p className="ld-detail-label">Interest rate</p>
              <div className="ld-divider" />
              <p className="ld-detail-value">{d.interestLabel}</p>
            </div>
            <div className="ld-detail-row">
              <p className="ld-detail-label">Tenure</p>
              <div className="ld-divider" />
              <p className="ld-detail-value">{d.tenure}</p>
            </div>
            <div className="ld-detail-row no-border">
              <p className="ld-detail-label">EMI</p>
              <div className="ld-divider" />
              <p className="ld-detail-value strong">{d.emi}</p>
            </div>
          </div>
        </div>

        {/* Why choose this */}
        <div className="ld-why-section">
          <p className="ld-why-title">Why choose this?</p>
          <div className="ld-why-list">
            {WHY_CHOOSE.map(item => (
              <div key={item} className="ld-why-row">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path d="M20 6L9 17l-5-5" stroke="#3DA16C" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ height: 8 }} />
      </div>

      {/* Apply button */}
      <div className="ld-footer">
        {error && <div className="wallet-error-alert" style={{ width: '100%', marginBottom: '12px' }}>{error}</div>}
        <button className="ld-apply-btn" onClick={handleApply} disabled={loading}>
          {loading ? <span className="btn-spinner" /> : 'Apply now'}
        </button>
      </div>
    </div>
  )
}
