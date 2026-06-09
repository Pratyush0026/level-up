import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import './OnboardingPage.css'

const slides = [
  {
    step: 1,
    title: 'Welcome to',
    accent: 'Hamara Benefits',
    subtitle: 'Your all-in-one platform for growth, well-being, savings and recognition.',
    visual: 'people',
    items: [
      { icon: '📈', bg: '#ECF5FD', title: 'Grow everyday',      desc: 'Complete tasks, learn and improve your life score.' },
      { icon: '💚', bg: '#F1F9F3', title: 'Save more',          desc: 'Discover exclusive offers, track savings and earn cashback' },
      { icon: '❤️', bg: '#FFF1F3', title: 'Feel good, do good', desc: 'Balance work and life, build healthy habits and get recognized' },
    ]
  },
  {
    step: 2,
    title: 'One score.',
    accent: 'Many benefits.',
    subtitle: 'Your life score brings everything together and unlocks better rewards and opportunities.',
    visual: 'score',
  },
  {
    step: 3,
    title: 'Personalized',
    accent: 'for you',
    subtitle: 'We understand your work style, habits and goals to give you smart suggestions.',
    visual: 'personalized',
  },
  {
    step: 4,
    title: "Let's make\ntoday count!",
    accent: '',
    subtitle: 'Small steps every day lead to big changes tomorrow.',
    visual: 'rocket',
    actionItems: [
      { icon: '✅', label: 'Complete tasks & earn points' },
      { icon: '🎁', label: 'Unlock exclusive benefits' },
      { icon: '📈', label: 'Improve your life score' },
      { icon: '🔥', label: 'Build habits, live better' },
    ]
  }
]

export default function OnboardingPage() {
  const [step, setStep] = useState(0)
  const navigate = useNavigate()
  const { completeOnboarding } = useAuth()
  const slide = slides[step]
  const isLast = step === slides.length - 1

  const handleFinish = async () => {
    try {
      await completeOnboarding()
      navigate('/home')
    } catch (err) {
      console.error(err)
      navigate('/home')
    }
  }

  const next = () => isLast ? handleFinish() : setStep(s => s + 1)
  const skip = () => handleFinish()


  return (
    <div className="ob-root">
      {/* Progress */}
      <div className="ob-progress">
        <span className="ob-step-label">{step + 1} of {slides.length}</span>
        <div className="ob-bar">
          <div className="ob-bar-fill" style={{ width: `${((step + 1) / slides.length) * 100}%` }} />
        </div>
      </div>

      {/* Title */}
      <div className="ob-title-area">
        {slide.visual === 'rocket' ? (
          <h1 className="ob-title" style={{ whiteSpace: 'pre-line' }}>{slide.title}</h1>
        ) : (
          <h1 className="ob-title">
            {slide.title}<br />
            <span className="ob-title-accent">{slide.accent}</span>
          </h1>
        )}
        <p className="ob-subtitle">{slide.subtitle}</p>
      </div>

      {/* Visual */}
      <div className="ob-visual">
        {slide.visual === 'people'      && <PeopleVisual />}
        {slide.visual === 'score'       && <ScoreVisual />}
        {slide.visual === 'personalized'&& <PersonalizedVisual />}
        {slide.visual === 'rocket'      && <RocketVisual />}
      </div>

      {/* Content */}
      <div className="ob-content">
        {slide.visual === 'people' && (
          <div className="ob-items">
            {slide.items.map((item, i) => (
              <div key={i} className="ob-item">
                <span className="ob-item-icon" style={{ background: item.bg }}>{item.icon}</span>
                <div>
                  <p className="ob-item-title">{item.title}</p>
                  <p className="ob-item-desc">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {slide.visual === 'score' && (
          <div className="ob-score-tip">
            <span style={{ fontSize: 22 }}>🏆</span>
            <p>The higher your score, the better the perks!</p>
          </div>
        )}

        {slide.visual === 'personalized' && (
          <div className="ob-privacy">
            <div className="ob-privacy-shield">🛡️</div>
            <p>Your data is safe and always in your control.</p>
          </div>
        )}

        {slide.visual === 'rocket' && (
          <div className="ob-actions">
            {slide.actionItems.map((item, i) => (
              <div key={i} className="ob-action-item">
                <span className="ob-action-icon">{item.icon}</span>
                <span className="ob-action-label">{item.label}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="ob-footer">
        <button className="ob-skip" onClick={skip}>Skip</button>
        <button className="ob-next" onClick={next}>
          {isLast ? 'Get started' : 'Next'}
        </button>
      </div>
    </div>
  )
}

/* ── Slide 1: People ── */
function PeopleVisual() {
  return (
    <div className="vis-people">
      <div className="vis-bubble" style={{ top: 8, left: 48 }}>⭐</div>
      <div className="vis-bubble" style={{ top: 8, right: 60, animationDelay: '0.5s' }}>💚</div>
      <div className="vis-bubble" style={{ bottom: 28, left: 20, animationDelay: '1s' }}>₹</div>
      <div className="vis-avatars">
        <div className="av-circle" style={{ background: 'linear-gradient(135deg,#c084fc,#7c3aed)', width: 60, height: 60, fontSize: 28 }}>👩</div>
        <div className="av-circle" style={{ background: 'linear-gradient(135deg,#4ade80,#16a34a)', width: 72, height: 72, fontSize: 34 }}>👨</div>
        <div className="av-circle" style={{ background: 'linear-gradient(135deg,#93c5fd,#3b82f6)', width: 66, height: 66, fontSize: 30 }}>🧔</div>
        <div className="av-circle" style={{ background: 'linear-gradient(135deg,#fcd34d,#f59e0b)', width: 60, height: 60, fontSize: 28 }}>👩‍💼</div>
      </div>
    </div>
  )
}

/* ── Slide 2: Score ── */
function ScoreVisual() {
  return (
    <div className="vis-score-wrap">
      <div className="score-card">
        <p className="sc-label">Life score &nbsp;<span className="sc-info">ℹ</span></p>
        <p className="sc-num">742 <span className="sc-arrow">↑</span></p>
        <p className="sc-week">↑ 24 &nbsp;this week</p>
        <div className="sc-badge">✦ Top 18% in your company</div>
      </div>
      {[
        { icon: '🎯', label: 'Grow everyday',  val: '320', max: '400' },
        { icon: '🔶', label: 'Recognition',    val: '180', max: '250' },
        { icon: '⭐', label: 'Benefits',       val: '140', max: '200' },
      ].map(r => (
        <div key={r.label} className="sc-row">
          <span className="sc-row-icon">{r.icon}</span>
          <span className="sc-row-label">{r.label}</span>
          <span className="sc-row-val">{r.val}<span className="sc-row-max">/{r.max}</span></span>
        </div>
      ))}
    </div>
  )
}

/* ── Slide 3: Personalized ── */
function PersonalizedVisual() {
  return (
    <div className="vis-pers">
      {/* Top chip */}
      <div className="pers-chip" style={{ top: 0, left: '50%', transform: 'translateX(-50%)' }}>
        <span style={{ fontSize: 20 }}>⚡</span>
        <div>
          <p className="pc-title">Smart actions</p>
          <p className="pc-sub">for your day</p>
        </div>
      </div>
      {/* Center avatar */}
      <div className="pers-avatar">🧑‍💻</div>
      {/* Left chip */}
      <div className="pers-chip" style={{ left: 0, top: '50%', transform: 'translateY(-50%)' }}>
        <span style={{ fontSize: 20 }}>❤️</span>
        <div>
          <p className="pc-title">Wellness</p>
          <p className="pc-sub">insights</p>
        </div>
      </div>
      {/* Right chip */}
      <div className="pers-chip" style={{ right: 0, top: '50%', transform: 'translateY(-50%)' }}>
        <span style={{ fontSize: 20 }}>💹</span>
        <div>
          <p className="pc-title">Savings</p>
          <p className="pc-sub">opportunities</p>
        </div>
      </div>
      {/* Bottom chip */}
      <div className="pers-chip" style={{ bottom: 0, left: '50%', transform: 'translateX(-50%)' }}>
        <span style={{ fontSize: 20 }}>👥</span>
        <div>
          <p className="pc-title">Work-life</p>
          <p className="pc-sub">balance tips</p>
        </div>
      </div>
    </div>
  )
}

/* ── Slide 4: Rocket ── */
function RocketVisual() {
  return (
    <div className="vis-rocket">
      <div className="rocket-emoji">🚀</div>
    </div>
  )
}
