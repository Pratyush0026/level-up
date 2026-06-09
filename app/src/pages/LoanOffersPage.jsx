import { useNavigate } from 'react-router-dom'
import './LoanOffersPage.css'

const FEATURED_LOAN = {
  id: 'personal',
  type: 'Personal loan',
  amount: '₹5,00,000',
  highlights: ['Low interest rates', 'Quick approval'],
  route: '/loan-detail',
}

const MORE_OFFERS = [
  {
    id: 'salary',
    icon: 'icon-salary-advance',
    emoji: '💳',
    label: 'Salary advance',
    amount: 'Up to ₹1,00,000',
    route: '/loan-detail',
    params: { type: 'Salary advance', maxAmount: '₹1,00,000' },
  },
  {
    id: 'home',
    icon: 'icon-home-loan',
    emoji: '🏠',
    label: 'Home loan',
    amount: 'Up to ₹50,00,000',
    route: '/loan-detail',
    params: { type: 'Home loan', maxAmount: '₹50,00,000' },
  },
  {
    id: 'two-wheeler',
    icon: 'icon-two-wheeler',
    emoji: '🛵',
    label: 'Two wheeler loan',
    amount: 'Up to ₹2,00,000',
    route: '/loan-detail',
    params: { type: 'Two wheeler loan', maxAmount: '₹2,00,000' },
  },
]

export default function LoanOffersPage() {
  const navigate = useNavigate()

  return (
    <div className="loan-root">
      {/* Header */}
      <div className="loan-header">
        <button className="loan-back-btn" onClick={() => navigate(-1)}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M19 12H5M5 12L12 19M5 12L12 5" stroke="#1A1A2E" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
        <h2 className="loan-header-title">Loan offers</h2>
        <div style={{ width: 32 }} />
      </div>

      <div className="loan-scroll">
        {/* Featured personal loan card */}
        <div className="loan-featured-card">
          {/* Text side */}
          <div className="lfc-left">
            <p className="lfc-type">{FEATURED_LOAN.type}</p>
            <p className="lfc-label">Up to</p>
            <p className="lfc-amount">{FEATURED_LOAN.amount}</p>
            <div className="lfc-highlights">
              {FEATURED_LOAN.highlights.map(h => (
                <p key={h} className="lfc-highlight">{h}</p>
              ))}
            </div>
            <button
              className="lfc-apply-btn"
              onClick={() => navigate(FEATURED_LOAN.route, {
                state: { type: 'Personal loan', maxAmount: '₹2,50,000' }
              })}
            >
              Apply now
            </button>
          </div>

          {/* Illustration side */}
          <div className="lfc-right">
            <div className="lfc-illustration">
              {/* Phone + coins illustration */}
              <svg width="100" height="110" viewBox="0 0 100 110" fill="none">
                {/* Phone */}
                <rect x="28" y="10" width="44" height="72" rx="8" fill="white" opacity="0.25"/>
                <rect x="30" y="12" width="40" height="68" rx="7" fill="white" opacity="0.15"/>
                {/* Screen */}
                <rect x="34" y="18" width="32" height="42" rx="4" fill="white" opacity="0.2"/>
                {/* Check circle */}
                <circle cx="50" cy="39" r="12" fill="#3DA16C"/>
                <path d="M44 39l4 4 8-8" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                {/* Home button */}
                <circle cx="50" cy="74" r="3" fill="white" opacity="0.3"/>
                {/* Coins */}
                <ellipse cx="75" cy="55" rx="10" ry="5" fill="#F4A230" opacity="0.9"/>
                <rect x="65" y="42" width="20" height="13" rx="0" fill="#F4A230" opacity="0.9"/>
                <ellipse cx="75" cy="42" rx="10" ry="5" fill="#F8C783"/>
                <ellipse cx="22" cy="65" rx="8" ry="4" fill="#F4A230" opacity="0.8"/>
                <rect x="14" y="55" width="16" height="10" fill="#F4A230" opacity="0.8"/>
                <ellipse cx="22" cy="55" rx="8" ry="4" fill="#F8C783"/>
                <ellipse cx="80" cy="75" rx="7" ry="3.5" fill="#F4A230" opacity="0.7"/>
                <rect x="73" y="67" width="14" height="8" fill="#F4A230" opacity="0.7"/>
                <ellipse cx="80" cy="67" rx="7" ry="3.5" fill="#F8C783"/>
              </svg>
            </div>
          </div>
        </div>

        {/* More offers section */}
        <div className="loan-section-title">More offers</div>
        <div className="loan-more-list">
          {MORE_OFFERS.map((offer, i) => (
            <div key={offer.id}>
              <div className="loan-offer-row">
                <div className="lor-icon-wrap">
                  <img
                    src={`/src/assets/icons/${offer.icon}.svg`}
                    width={32} height={32} alt=""
                    onError={e => {
                      e.target.style.display = 'none'
                      e.target.nextSibling.style.display = 'flex'
                    }}
                  />
                  <div className="lor-emoji-fallback" style={{ display: 'none' }}>
                    <span style={{ fontSize: '20px' }}>{offer.emoji}</span>
                  </div>
                </div>
                <div className="lor-body">
                  <p className="lor-label">{offer.label}</p>
                  <p className="lor-amount">{offer.amount}</p>
                </div>
                <button
                  className="lor-apply-btn"
                  onClick={() => navigate(offer.route, { state: offer.params })}
                >
                  Apply
                </button>
              </div>
              {i < MORE_OFFERS.length - 1 && <div className="loan-divider" />}
            </div>
          ))}
        </div>

        <div style={{ height: 32 }} />
      </div>
    </div>
  )
}
