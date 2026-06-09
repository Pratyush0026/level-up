import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { insightsApi } from "../services/api";
import "./HiddenMoneyPage.css";

const categoryMap = {
  subscriptions: { emoji: "📺", bg: "#EDE0F8" },
  overpaying: { emoji: "📶", bg: "#FFF5EC" },
  duplicate: { emoji: "📋", bg: "#F1F9F3" },
  cashback: { emoji: "💰", bg: "#ECF5FD" },
  coupons: { emoji: "🎟️", bg: "#FFF5EC" },
  advance: { emoji: "💼", bg: "#ECF5FD" }
};

const getCategoryStyle = (catName) => {
  const normalized = String(catName || "").toLowerCase();
  for (const key of Object.keys(categoryMap)) {
    if (normalized.includes(key)) return categoryMap[key];
  }
  return { emoji: "💰", bg: "#ECF5FD" }; // fallback
};

export default function HiddenMoneyPage() {
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState(null);
  const [totalFound, setTotalFound] = useState(0);
  const [savingsItems, setSavingsItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    insightsApi.getHiddenMoney()
      .then(res => {
        if (res.success) {
          setTotalFound(res.totalFound || 0);
          setSavingsItems(res.items || []);
          if (res.items && res.items.length > 0) {
            setExpanded(res.items[0].title); // expand first item by default
          }
        }
      })
      .catch(err => {
        console.error(err);
        setError(err.message || "Failed to load hidden money insights");
      })
      .finally(() => setLoading(false));
  }, []);

  const toggle = (title) => setExpanded((prev) => (prev === title ? null : title));

  return (
    <div className="hm-root">
      <div className="hm-scroll">
        {/* Header */}
        <div className="hm-header">
          <button className="hm-back" onClick={() => navigate(-1)}>
            ←
          </button>
          <h2 className="hm-title">Hidden money detector</h2>
          <div style={{ width: 24 }} />
        </div>

        {loading ? (
          <div className="wallet-loader" style={{ padding: '120px 0' }}>
            <span className="btn-spinner" style={{ borderColor: 'rgba(129,0,209,0.3)', borderTopColor: '#8100D1' }} />
          </div>
        ) : error ? (
          <div className="wallet-error-alert" style={{ margin: '16px' }}>{error}</div>
        ) : (
          <>
            {/* Potential savings banner */}
            <div className="hm-banner">
              <div>
                <p className="hm-banner-label">Potential savings found</p>
                <p className="hm-banner-amount">
                  ₹{totalFound.toLocaleString('en-IN')}<span className="hm-banner-per">/month</span>
                </p>
                <p className="hm-banner-year">That's ₹{(totalFound * 12).toLocaleString('en-IN')} a year!</p>
              </div>
              <div className="hm-piggy">
                <span style={{ fontSize: '56px' }}>🐷</span>
              </div>
            </div>

            {/* Section title */}
            <p className="hm-section-title">Where you're losing money (AI Analysis)</p>

            {/* Accordion rows */}
            <div className="hm-list">
              {savingsItems.map((item, idx) => {
                const style = getCategoryStyle(item.category || item.title);
                const isExpanded = expanded === item.title;
                return (
                  <div key={idx} className="hm-card">
                    <button className="hm-card-row" onClick={() => toggle(item.title)}>
                      <div className="hm-card-icon" style={{ background: style.bg }}>
                        <span style={{ fontSize: "18px" }}>{style.emoji}</span>
                      </div>
                      <div className="hm-card-body">
                        <p className="hm-card-title">{item.title}</p>
                        <p className="hm-card-amount">
                          ₹{item.amount.toLocaleString('en-IN')}
                          <span className="hm-card-per">/month</span>
                        </p>
                        <p className="hm-card-sub" style={{ fontSize: '11px', color: 'var(--neutral-400)' }}>
                          Click to view details
                        </p>
                      </div>
                      <span className={`hm-chevron ${isExpanded ? "open" : ""}`}>
                        {isExpanded ? "∧" : "∨"}
                      </span>
                    </button>

                    {/* Expanded details */}
                    {isExpanded && (
                      <div className="hm-children" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px', background: '#F9F9FB', borderTop: '1px solid #ECECF1' }}>
                        <p style={{ fontSize: '13px', color: 'var(--neutral-600)', lineHeight: '1.5' }}>
                          {item.description}
                        </p>
                        <button className="btn-primary w-full" style={{ height: '40px', fontSize: '13px', margin: 0 }}>
                          {item.action || 'Take Action'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}

        <div style={{ height: 100 }} />
      </div>

      {/* CTA */}
      <div className="hm-cta-wrap">
        <button className="hm-cta" onClick={() => navigate('/wallet')}>Go to Wallet</button>
      </div>
    </div>
  );
}
