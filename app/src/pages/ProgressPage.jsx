import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { tasksApi } from '../services/api'
import AppHeader from '../components/AppHeader'
import Navbar from '../components/Navbar'
import './ProgressPage.css'

function TaskRow({ task, onClick, isCompleted }) {
  const isMoney = task.rewardType === 'money'
  const rewardLabel = isCompleted
    ? `+${task.pointsAwarded || task.rewardAmount} pts`
    : `+${task.rewardAmount} pts`
  
  let subtitle = task.dueDateLabel || 'No due date'
  if (isCompleted && task.completion?.completedAt) {
    subtitle = `Completed ${new Date(task.completion.completedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`
  }

  return (
    <button className="task-row task-row-btn" onClick={onClick}>
      <div className="task-row-left">
        <p className="task-title">{task.title}</p>
        <div className="task-due">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none">
            <rect x="3" y="4" width="18" height="18" rx="2" stroke="#94A3B8" strokeWidth="1.8"/>
            <path d="M8 2v4M16 2v4M3 10h18" stroke="#94A3B8" strokeWidth="1.8" strokeLinecap="round"/>
          </svg>
          <span>{subtitle}</span>
        </div>
      </div>
      <span className={`task-reward ${isMoney ? 'money' : ''}`}>
        {rewardLabel}
      </span>
    </button>
  )
}

export default function ProgressPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [tab, setTab] = useState('my')
  const [loading, setLoading] = useState(true)
  
  // Tasks lists from backend
  const [pendingTasks, setPendingTasks] = useState({ today: [], week: [], later: [] })
  const [completedTasks, setCompletedTasks] = useState([])
  
  // Add task states
  const [showAddModal, setShowAddModal] = useState(false)
  const [newTask, setNewTask] = useState({
    title: '',
    rewardAmount: '',
    category: 'performance',
    dueDate: '',
    empId: '',
  })
  const [addLoading, setAddLoading] = useState(false)
  const [addError, setAddError] = useState('')

  const fetchTasks = async () => {
    setLoading(true)
    try {
      const res = await tasksApi.getAll()
      if (res.success) {
        setPendingTasks(res.pending || { today: [], week: [], later: [] })
        setCompletedTasks(res.completed || [])
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTasks()
  }, [])

  const handleMyTaskClick = (task) => {
    navigate('/complete-task', { state: { task } })
  }

  const handleCompletedTaskClick = (t) => {
    const formattedDate = t.completion?.dateCompleted 
      ? new Date(t.completion.dateCompleted).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
      : ''
      
    navigate('/task-detail', { 
      state: { 
        task: {
          title: t.title,
          reward: `+${t.pointsAwarded || t.rewardAmount} pts`,
        },
        achievement: t.completion?.achievement || '',
        outcome: t.completion?.outcome || '',
        timeSpent: t.completion?.timeSpent || '',
        dateCompleted: formattedDate,
        impact: t.completion?.impact || 'medium',
        note: t.completion?.note || '',
        readOnly: true
      } 
    })
  }

  const handleAddTaskSubmit = async (e) => {
    e.preventDefault()
    if (!newTask.title || !newTask.rewardAmount) {
      setAddError('Title and reward points are required')
      return
    }

    setAddLoading(true)
    setAddError('')

    const dateObj = newTask.dueDate ? new Date(newTask.dueDate) : null
    let dueDateLabel = 'Due soon'
    if (dateObj) {
      const day = dateObj.getDate()
      const suffix = day === 1 ? 'st' : day === 2 ? 'nd' : day === 3 ? 'rd' : 'th'
      const month = dateObj.toLocaleString('en-IN', { month: 'short' })
      dueDateLabel = `Due ${day}${suffix} ${month}`
    }

    try {
      const res = await tasksApi.create({
        title: newTask.title.trim(),
        rewardAmount: parseFloat(newTask.rewardAmount),
        category: newTask.category,
        dueDate: dateObj ? dateObj.toISOString() : undefined,
        dueDateLabel,
        rewardType: 'points',
        empId: newTask.empId.trim() || undefined,
      })

      if (res.success) {
        setShowAddModal(false)
        setNewTask({ title: '', rewardAmount: '', category: 'performance', dueDate: '', empId: '' })
        fetchTasks()
      }
    } catch (err) {
      setAddError(err.message || 'Failed to add task')
    } finally {
      setAddLoading(false)
    }
  }

  return (
    <div className="progress-root">
      <AppHeader />

      <div className="progress-scroll">
        <h2 className="progress-heading">Tasks</h2>

        {/* Tab switcher */}
        <div className="task-tabs">
          <button
            className={`task-tab ${tab === 'my' ? 'active' : ''}`}
            onClick={() => setTab('my')}
          >
            My tasks
          </button>
          <button
            className={`task-tab ${tab === 'completed' ? 'active' : ''}`}
            onClick={() => setTab('completed')}
          >
            Completed
          </button>
        </div>

        {loading ? (
          <div className="wallet-loader" style={{ padding: '80px 0' }}>
            <span className="btn-spinner" style={{ borderColor: 'rgba(129,0,209,0.3)', borderTopColor: '#8100D1' }} />
          </div>
        ) : (
          <>
            {tab === 'my' && (
              <>
                {pendingTasks.today.length === 0 && pendingTasks.week.length === 0 && pendingTasks.later.length === 0 ? (
                  <div className="wallet-empty-state" style={{ margin: '24px 0' }}>
                    <span className="empty-emoji">🎉</span>
                    <p>No pending tasks!</p>
                  </div>
                ) : (
                  <>
                    {pendingTasks.today.length > 0 && (
                      <>
                        <p className="task-section-label">Today</p>
                        <div className="task-group">
                          {pendingTasks.today.map((t, i) => (
                            <div key={t._id || i}>
                              <TaskRow task={t} onClick={() => handleMyTaskClick(t)} isCompleted={false} />
                              {i < pendingTasks.today.length - 1 && <div className="task-divider" />}
                            </div>
                          ))}
                        </div>
                      </>
                    )}

                    {pendingTasks.week.length > 0 && (
                      <>
                        <p className="task-section-label">This week</p>
                        <div className="task-group">
                          {pendingTasks.week.map((t, i) => (
                            <div key={t._id || i}>
                              <TaskRow task={t} onClick={() => handleMyTaskClick(t)} isCompleted={false} />
                              {i < pendingTasks.week.length - 1 && <div className="task-divider" />}
                            </div>
                          ))}
                        </div>
                      </>
                    )}

                    {pendingTasks.later.length > 0 && (
                      <>
                        <p className="task-section-label">Later</p>
                        <div className="task-group">
                          {pendingTasks.later.map((t, i) => (
                            <div key={t._id || i}>
                              <TaskRow task={t} onClick={() => handleMyTaskClick(t)} isCompleted={false} />
                              {i < pendingTasks.later.length - 1 && <div className="task-divider" />}
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </>
                )}
              </>
            )}

            {tab === 'completed' && (
              <>
                {completedTasks.length === 0 ? (
                  <div className="wallet-empty-state" style={{ margin: '24px 0' }}>
                    <span className="empty-emoji">📝</span>
                    <p>No completed tasks yet.</p>
                  </div>
                ) : (
                  <div className="task-group" style={{ marginTop: '16px' }}>
                    {completedTasks.map((t, i) => (
                      <div key={t._id || i}>
                        <TaskRow task={t} onClick={() => handleCompletedTaskClick(t)} isCompleted={true} />
                        {i < completedTasks.length - 1 && <div className="task-divider" />}
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </>
        )}

        {tab === 'my' && user?.role === 'admin' && (
          <button className="add-task-btn" onClick={() => { setAddError(''); setShowAddModal(true); }}>
            + Add task
          </button>
        )}

        <div style={{ height: 24 }} />
      </div>

      {/* Add Task Modal */}
      {showAddModal && (
        <div className="wallet-modal-overlay" onClick={() => !addLoading && setShowAddModal(false)}>
          <div className="wallet-modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Add New Task</h3>
              <button className="modal-close" onClick={() => setShowAddModal(false)} disabled={addLoading}>&times;</button>
            </div>
            
            {addError && <div className="modal-error-alert">{addError}</div>}
            
            <form onSubmit={handleAddTaskSubmit} className="modal-form">
              <div className="form-group">
                <label className="form-label">Task Title <span className="req">*</span></label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Finish sales deck"
                  value={newTask.title}
                  onChange={e => setNewTask(p => ({ ...p, title: e.target.value }))}
                  disabled={addLoading}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Reward Points <span className="req">*</span></label>
                <input
                  type="number"
                  className="form-input"
                  placeholder="e.g. 100"
                  value={newTask.rewardAmount}
                  onChange={e => setNewTask(p => ({ ...p, rewardAmount: e.target.value }))}
                  disabled={addLoading}
                  min="1"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Category</label>
                <select
                  className="form-input"
                  value={newTask.category}
                  onChange={e => setNewTask(p => ({ ...p, category: e.target.value }))}
                  disabled={addLoading}
                >
                  <option value="performance">Performance</option>
                  <option value="learning">Learning</option>
                  <option value="wellness">Wellness</option>
                  <option value="engagement">Engagement</option>
                  <option value="financial">Financial</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={newTask.dueDate}
                  onChange={e => setNewTask(p => ({ ...p, dueDate: e.target.value }))}
                  disabled={addLoading}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Assign to Employee ID (optional)</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. EMP002 (Leave empty for all)"
                  value={newTask.empId}
                  onChange={e => setNewTask(p => ({ ...p, empId: e.target.value }))}
                  disabled={addLoading}
                  autoCapitalize="characters"
                />
              </div>

              <button type="submit" className="btn-primary w-full" disabled={addLoading || !newTask.title || !newTask.rewardAmount}>
                {addLoading ? <span className="btn-spinner" /> : 'Create Task'}
              </button>
            </form>
          </div>
        </div>
      )}

      <Navbar />
    </div>
  )
}
