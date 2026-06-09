import { useNavigate } from 'react-router-dom'
import './BenefitsPlusPage.css'

const perks = [
  'Higher cashback',
  'Exclusive coupons',
  'Priority support',
  'Special loan offers',
  'Wellness programs',
]

export default function BenefitsPlusPage() {
  const navigate = useNavigate()

  return (
    <div className="bp-root">
      <div className="bp-scroll">

        {/* Header */}
        <div className="bp-header">
          <button className="bp-back" onClick={() => navigate(-1)}>
            <img src="/src/assets/icons/icon-back.svg" width={20} height={20} alt=""
              onError={e => { e.target.style.display='none'; e.target.nextSibling.style.display='inline' }} />
            <span style={{display:'none'}}>←</span>
          </button>
          <h2 className="bp-header-title">Benefits plus</h2>
          <div style={{width:36}} />
        </div>

        {/* Main card */}
        <div className="bp-card">
          {/* Crown */}
          <div className="bp-crown">
            <img src="/src/assets/icons/icon-crown.svg" width={80} height={80} alt=""
              onError={e => { e.target.replaceWith(Object.assign(document.createElement('span'), { textContent: '👑', style: 'font-size:64px' })) }} />
          </div>

          <p className="bp-brand">
            <span className="bp-brand-accent">BENEFITS</span> PLUS+
          </p>
          <p className="bp-tagline">All perks in one premium plan</p>

          {/* Perks list */}
          <ul className="bp-perks">
            {perks.map((perk, i) => (
              <li key={i} className="bp-perk-item">
                <span className="bp-perk-star">✦</span>
                <span>{perk}</span>
              </li>
            ))}
          </ul>

          {/* Pricing box */}
          <div className="bp-pricing">
            <p className="bp-price">₹399<span className="bp-price-per">/year</span></p>
            <p className="bp-price-monthly">Only ₹33/month</p>
          </div>

          <button className="bp-subscribe">Subscribe now</button>
          <button className="bp-skip" onClick={() => navigate(-1)}>Skip for now</button>
        </div>

        <div style={{height: 32}} />
      </div>
    </div>
  )
}