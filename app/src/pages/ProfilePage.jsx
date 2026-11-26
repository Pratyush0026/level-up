import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { userApi, feedbackApi } from '../services/api'
import Navbar from '../components/Navbar'
import FeedbackModal from '../components/feedback/FeedbackModal'
import './ProfilePage.css'

const menuItems = [
  { id: 'my-purchases',  icon: 'icon-store',         label: 'My purchases',       emoji: '🛍️', route: '/my-purchases' },
  { id: 'availed-benefits', icon: 'icon-offer',      label: 'Availed benefits',   emoji: '🎁', route: '/availed-benefits' },
  { id: 'feedback',      icon: 'icon-feedback',       label: 'Feedback',           emoji: '💬' },
  { id: 'subscriptions', icon: 'icon-subscriptions', label: 'My subscriptions',   emoji: '≡' },
  { id: 'cards',         icon: 'icon-cards',         label: 'Saved cards & bank', emoji: '🪪' },
  { id: 'help',          icon: 'icon-help',           label: 'Help center',        emoji: '?' },
  { id: 'settings',      icon: 'icon-settings',       label: 'Settings',           emoji: '⚙' },
]

function MenuRow({ item, onClick }) {
  return (
    <button className="profile-menu-row" onClick={onClick}>
      <div className="pmr-icon-wrap">
        <img
          src={`/src/assets/icons/${item.icon}.svg`}
          width={20} height={20} alt=""
          onError={e => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'inline' }}
        />
        <span style={{ display: 'none', fontSize: '16px' }}>{item.emoji}</span>
      </div>
      <span className="pmr-label">{item.label}</span>
      <span className="pmr-chevron">›</span>
    </button>
  )
}

export default function ProfilePage() {
  const { user, refreshUser, logout } = useAuth()
  const navigate = useNavigate()

  // Modal State
  const [showEditModal, setShowEditModal] = useState(false)
  const [editForm, setEditForm] = useState({
    name: user?.name || '',
    gender: user?.gender || '',
    age: user?.age || '',
    email: user?.email || '',
    department: user?.department || ''
  })
  const [editLoading, setEditLoading] = useState(false)
  const [editError, setEditError] = useState('')

  // Feedback: one submission per calendar month, enforced server-side —
  // check status before opening so an already-done month shows a toast
  // instead of the form. See FeedbackModal.jsx for the other entry point
  // (auto-opened from HomePage 2s after the Stories/Wrapped recap ends).
  const [showFeedbackModal, setShowFeedbackModal] = useState(false)
  const [feedbackToast, setFeedbackToast] = useState('')

  const handleFeedbackClick = async () => {
    try {
      const res = await feedbackApi.getStatus()
      if (res.success && res.hasSubmittedThisMonth) {
        setFeedbackToast('Feedback already submitted')
        setTimeout(() => setFeedbackToast(''), 2500)
        return
      }
    } catch (err) {
      console.error('Failed to check feedback status', err)
      // Fail open — the backend's unique index still enforces "once a
      // month" even if this status check couldn't be reached.
    }
    setShowFeedbackModal(true)
  }

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  const openEditModal = () => {
    setEditForm({
      name: user?.name || '',
      gender: user?.gender || '',
      age: user?.age || '',
      email: user?.email || '',
      department: user?.department || ''
    })
    setEditError('')
    setShowEditModal(true)
  }

  const handleUpdateProfile = async (e) => {
    e.preventDefault()
    if (!editForm.name || !editForm.gender || !editForm.age || !editForm.email) {
      setEditError('All required fields (*) must be filled.')
      return
    }

    setEditLoading(true)
    setEditError('')

    try {
      const res = await userApi.updateMe({
        name: editForm.name.trim(),
        gender: editForm.gender,
        age: Number(editForm.age),
        email: editForm.email.trim().toLowerCase(),
        department: editForm.department.trim()
      })

      if (res.success) {
        await refreshUser()
        setShowEditModal(false)
      } else {
        setEditError(res.message || 'Failed to update profile')
      }
    } catch (err) {
      setEditError(err.message || 'Failed to update profile')
    } finally {
      setEditLoading(false)
    }
  }

  // Calculate milestones
  const points = user?.totalPoints || 0
  const getNextMilestone = (pts) => {
    if (pts >= 5000) return { max: pts, nextTitle: 'Max Level' }
    if (pts >= 3500) return { max: 5000, nextTitle: 'Legend' }
    if (pts >= 2500) return { max: 3500, nextTitle: 'Elite Performer' }
    if (pts >= 1500) return { max: 2500, nextTitle: 'Rising Star' }
    if (pts >= 800)  return { max: 1500, nextTitle: 'Go-Getter' }
    if (pts >= 300)  return { max: 800,  nextTitle: 'Momentum Builder' }
    return { max: 300,  nextTitle: 'Explorer' }
  }
  const milestone = getNextMilestone(points)

  return (
    <div className="profile-root">
      <div className="profile-scroll">

        {/* Header */}
        <p className="profile-heading">Profile</p>

        {/* Avatar */}
        <div className="profile-avatar-wrap">
          <div className="profile-avatar">
            <span className="profile-avatar-emoji">🧑</span>
          </div>
          <button className="profile-edit-btn" aria-label="Edit profile" onClick={openEditModal}>
            ✏️
          </button>
        </div>

        {/* Name + EMP ID */}
        <div className="profile-name-area">
          <h2 className="profile-name">{user?.name || 'User'}</h2>
          <p className="profile-empid">EMP ID: {user?.empId || 'N/A'}</p>
        </div>

        {/* Level badge */}
        <div className="profile-level-badge">
          <span className="plb-medal">🏅</span>
          <div>
            <p className="plb-level">
              Level {user?.level || 1} &nbsp;
              <span className="plb-title">{user?.levelTitle || 'Newcomer'}</span>
            </p>
            <p className="plb-pts">{points} Pts / {milestone.max} Pts</p>
          </div>
        </div>

        {/* Divider */}
        <div className="profile-divider" />

        {/* Menu */}
        <div className="profile-menu">
          {menuItems.map(item => (
            <MenuRow
              key={item.id}
              item={item}
              onClick={() => (item.id === 'feedback' ? handleFeedbackClick() : item.route && navigate(item.route))}
            />
          ))}

          {/* Divider before logout */}
          <div style={{ height: 1, background: 'var(--neutral-200)', margin: '4px 0' }} />

          {/* Logout */}
          <button className="profile-menu-row logout-row" onClick={handleLogout}>
            <div className="pmr-icon-wrap">
              <span style={{ fontSize: '16px' }}>🚪</span>
            </div>
            <span className="pmr-label">Logout</span>
            <span className="pmr-chevron">›</span>
          </button>
        </div>

        <div style={{ height: 24 }} />
      </div>

      {/* EDIT PROFILE MODAL */}
      {showEditModal && (
        <div className="wallet-modal-overlay" onClick={() => !editLoading && setShowEditModal(false)}>
          <div className="wallet-modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Edit Profile</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)} disabled={editLoading}>&times;</button>
            </div>
            
            {editError && <div className="modal-error-alert">{editError}</div>}
            
            <form onSubmit={handleUpdateProfile} className="modal-form">
              <div className="form-group">
                <label className="form-label">Full Name <span className="req">*</span></label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.name}
                  onChange={e => setEditForm(p => ({ ...p, name: e.target.value }))}
                  disabled={editLoading}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Gender <span className="req">*</span></label>
                <select
                  className="form-input"
                  value={editForm.gender}
                  onChange={e => setEditForm(p => ({ ...p, gender: e.target.value }))}
                  disabled={editLoading}
                  required
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                  <option value="prefer_not_to_say">Prefer not to say</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Age <span className="req">*</span></label>
                <input
                  type="number"
                  className="form-input"
                  value={editForm.age}
                  onChange={e => setEditForm(p => ({ ...p, age: e.target.value }))}
                  disabled={editLoading}
                  min="18"
                  max="70"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Work Email <span className="req">*</span></label>
                <input
                  type="email"
                  className="form-input"
                  value={editForm.email}
                  onChange={e => setEditForm(p => ({ ...p, email: e.target.value }))}
                  disabled={editLoading}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Department</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.department}
                  onChange={e => setEditForm(p => ({ ...p, department: e.target.value }))}
                  disabled={editLoading}
                />
              </div>

              <button type="submit" className="btn-primary w-full" disabled={editLoading}>
                {editLoading ? <span className="btn-spinner" /> : 'Save Changes'}
              </button>
            </form>
          </div>
        </div>
      )}

      {showFeedbackModal && (
        <FeedbackModal
          onClose={() => setShowFeedbackModal(false)}
          onSubmitted={() => setShowFeedbackModal(false)}
        />
      )}

      {feedbackToast && <div className="profile-toast">{feedbackToast}</div>}

      <Navbar />
    </div>
  )
}
