import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { notificationApi } from '../services/api'
import Navbar from '../components/Navbar'
import './NotificationsPage.css'

const formatTimeAgo = (dateStr) => {
  if (!dateStr) return 'Just now'
  const date = new Date(dateStr)
  const seconds = Math.floor((new Date() - date) / 1000)
  
  if (seconds < 5) return 'Just now'
  
  let interval = Math.floor(seconds / 31536000)
  if (interval >= 1) return `${interval}y ago`
  interval = Math.floor(seconds / 2592000)
  if (interval >= 1) return `${interval}mo ago`
  interval = Math.floor(seconds / 86400)
  if (interval >= 1) return `${interval}d ago`
  interval = Math.floor(seconds / 3600)
  if (interval >= 1) return `${interval}h ago`
  interval = Math.floor(seconds / 60)
  if (interval >= 1) return `${interval}m ago`
  return 'Just now'
}

export default function NotificationsPage() {
  const navigate = useNavigate()
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchNotifications = async () => {
    setLoading(true)
    try {
      const res = await notificationApi.getAll()
      if (res.success) {
        setNotifications(res.data || [])
        // Auto-mark all as read on mount
        await notificationApi.readAll()
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchNotifications()
  }, [])

  return (
    <div className="notif-root">
      <div className="notif-scroll">

        <div className="notif-header">
          <button className="notif-back" onClick={() => navigate(-1)}>
            ←
          </button>
          <h2 className="notif-title">Notifications</h2>
          <div style={{ width: 36 }} />
        </div>

        {loading ? (
          <div className="wallet-loader" style={{ padding: '80px 0' }}>
            <span className="btn-spinner" style={{ borderColor: 'rgba(129,0,209,0.3)', borderTopColor: '#8100D1' }} />
          </div>
        ) : notifications.length === 0 ? (
          <div className="wallet-empty-state" style={{ margin: '24px 0' }}>
            <span className="empty-emoji">🔔</span>
            <p>No notifications yet.</p>
          </div>
        ) : (
          <div className="notif-list">
            {notifications.map((n, i) => (
              <div key={n._id || i}>
                <div className="notif-row" style={{ opacity: n.isRead ? 0.75 : 1 }}>
                  <div className="notif-icon" style={{ background: n.bg || '#F1F9F3' }}>
                    <span style={{ fontSize: '18px' }}>{n.emoji}</span>
                  </div>
                  <div className="notif-body">
                    <p className="notif-name">
                      {n.title}
                      {!n.isRead && <span className="notif-unread-dot" style={{ display: 'inline-block', width: '6px', height: '6px', background: 'var(--primary-base)', borderRadius: '50%', marginLeft: '6px', verticalAlign: 'middle' }} />}
                    </p>
                    <p className="notif-desc">{n.desc}</p>
                  </div>
                  <span className="notif-time">{formatTimeAgo(n.createdAt)}</span>
                </div>
                {i < notifications.length - 1 && <div className="notif-divider" />}
              </div>
            ))}
          </div>
        )}

        <div style={{ height: 24 }} />
      </div>

      <Navbar />
    </div>
  )
}