import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import PersonalizePreferencesFlow from '../components/onboarding/PersonalizePreferencesFlow'
import financialAgentBadge from '../assets/icons/onboarding-financial-agent-badge.png'
import financialAgentHero from '../assets/icons/onboarding-financial-agent-hero.png'
import chatbotBadgeIcon from '../assets/icons/onboarding-chatbot-badge-icon.svg'
import wrappedStoriesBadge from '../assets/icons/onboarding-wrapped-stories-badge.png'
import wrappedStoriesHero from '../assets/icons/onboarding-wrapped-stories-hero.png'
import aiBenefitsBadge from '../assets/icons/onboarding-ai-benefits-badge.png'
import aiBenefitsHero from '../assets/icons/onboarding-ai-benefits-hero.png'
import offersBadgeIcon from '../assets/icons/onboarding-offers-badge-icon.svg'
import offersOn from '../assets/icons/offer-on.png'

import './OnboardingPage.css'

// NOTE: badge/hero images below are placeholders — swap the files in
// src/assets/icons/onboarding-*.svg with the real Figma exports (same
// filenames) once available; no code changes needed to pick them up.
const slides = [
  {
    badgeIcon: financialAgentBadge,
    hero: financialAgentHero,
    heroAlt: 'Financial agent',
    heroLarge: true,
    title: 'Financial agent',
    subtitle: 'Connect with trusted financial agent for loans, investments, insurance and more.',
    infoBox: { icon: offersBadgeIcon, line1: 'AI chatbot', line2: 'Smarter decisions' },
  },
  {
    badgeIcon: wrappedStoriesBadge,
    hero: wrappedStoriesHero,
    heroAlt: 'Monthly wrapped up stories',
    title: 'Monthly wrapped up stories',
    subtitle: 'Get your personalized monthly summary of savings, spending, benefits & progress.',
    infoBox: null,
  },
  {
    badgeIcon: aiBenefitsBadge,
    hero: aiBenefitsHero,
    heroAlt: 'AI personalized benefits',
    title: 'AI personalized benefits & many more features',
    subtitle: 'Our AI understands your preferences to recommend the right offers, just for you.',
    infoBox: { icon: offersOn, line1: 'More relevant offers.', line2: 'More savings.' },
  },
]

export default function OnboardingPage() {
  const [step, setStep] = useState(0)
  // The marketing slides above are just intro copy — the screen that
  // actually captures personalization signal is PersonalizePreferencesFlow,
  // shown once the slides are done (or skipped) and before the user ever
  // reaches Home.
  const [showPreferences, setShowPreferences] = useState(false)
  const navigate = useNavigate()
  const { completeOnboarding, savePreferences } = useAuth()
  const slide = slides[step]
  const isLast = step === slides.length - 1

  const next = () => isLast ? setShowPreferences(true) : setStep(s => s + 1)
  const skip = () => setShowPreferences(true)

  const handlePreferencesComplete = async ({ categories, financialGoal }) => {
    try {
      await savePreferences({ categories, financialGoal })
      await completeOnboarding()
    } catch (err) {
      console.error(err)
    }
    // Home shows the new-user welcome sheet once, driven by this nav state.
    navigate('/home', { state: { showWelcomeSheet: 'new' } })
  }

  if (showPreferences) {
    return <PersonalizePreferencesFlow onComplete={handlePreferencesComplete} />
  }

  return (
    <div className="ob-root">
      {/* Progress */}
      <div className="ob-progress">
        <span className="ob-step-label">{step + 1} of {slides.length}</span>
        <div className="ob-bar">
          <div className="ob-bar-fill" style={{ width: `${((step + 1) / slides.length) * 100}%` }} />
        </div>
      </div>

      <img className="ob-badge-icon" src={slide.badgeIcon} alt="" aria-hidden="true" />

      {/* Title */}
      <div className="ob-title-area">
        <h1 className="ob-title">{slide.title}</h1>
        <p className="ob-subtitle">{slide.subtitle}</p>
      </div>

      {/* Hero visual */}
      <div className={`ob-hero${slide.heroLarge ? ' ob-hero--lg' : ''}`}>
        <img src={slide.hero} alt={slide.heroAlt} />
      </div>

      {/* Info box */}
      {slide.infoBox && (
        <div className="ob-info-box">
          <img className="ob-info-box-icon" src={slide.infoBox.icon} alt="" aria-hidden="true" />
          <div className="ob-info-box-text">
            <p>{slide.infoBox.line1}</p>
            <p>{slide.infoBox.line2}</p>
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="ob-footer">
        <button className="ob-skip" onClick={skip}>Skip</button>
        <button className="ob-next" onClick={next}>Next</button>
      </div>
    </div>
  )
}
