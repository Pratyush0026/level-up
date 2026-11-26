import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import { insightsApi, walletApi } from "../services/api";
import "./HiddenMoneyPage.css";

const CATEGORY_STYLE = {
  auto_deposit: { emoji: "🐷", bg: "#ECF5FD" },
  recurring: { emoji: "🔁", bg: "#FFF5EC" },
  subscription: { emoji: "📺", bg: "#EDE0F8" },
  coupons: { emoji: "🎟️", bg: "#FFF5EC" },
  advance: { emoji: "💼", bg: "#ECF5FD" },
  investment: { emoji: "🪙", bg: "#F1F9F3" },
};
const DEFAULT_CATEGORY_STYLE = { emoji: "💰", bg: "#ECF5FD" };

export default function HiddenMoneyPage() {
  const navigate = useNavigate();
  const [expandedId, setExpandedId] = useState(null);
  const [totalFound, setTotalFound] = useState(0);
  const [savingsItems, setSavingsItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Per-item state for the one action that runs in place (auto-deposit)
  // instead of navigating away — keyed by item id so each card tracks its
  // own in-flight/done/error state independently.
  const [actionState, setActionState] = useState({});

  useEffect(() => {
    insightsApi.getHiddenMoney()
      .then(res => {
        if (res.success) {
          setTotalFound(res.totalFound || 0);
          setSavingsItems(res.items || []);
          if (res.items && res.items.length > 0) {
            setExpandedId(res.items[0].id);
          }
        }
      })
      .catch(err => {
        console.error(err);
        setError(err.message || "Failed to load hidden money insights");
      })
      .finally(() => setLoading(false));
  }, []);

  const toggle = (id) => setExpandedId((prev) => (prev === id ? null : id));

  const handleAction = async (item) => {
    if (item.actionType === "navigate") {
      navigate(item.route);
      return;
    }

    if (item.actionType === "auto_deposit_toggle") {
      setActionState((prev) => ({ ...prev, [item.id]: { status: "loading" } }));
      try {
        const res = await walletApi.updateAutoDeposit({ enabled: true, amount: item.amount });
        if (res.success) {
          setActionState((prev) => ({ ...prev, [item.id]: { status: "done", message: res.message } }));
        } else {
          setActionState((prev) => ({ ...prev, [item.id]: { status: "error", message: res.message || "Something went wrong" } }));
        }
      } catch (err) {
        setActionState((prev) => ({ ...prev, [item.id]: { status: "error", message: err.message || "Something went wrong" } }));
      }
    }
  };

  return (
    <div className="hm-root">
      <div className="hm-scroll">
        {/* Header */}
        <div className="hm-header">
          <button className="hm-back" onClick={() => navigate(-1)} aria-label="Go back">
            ←
          </button>
          <h2 className="hm-title">Hidden Savings</h2>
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
            <p className="hm-section-title">Where you're losing money</p>

            {/* Accordion rows */}
            <div className="hm-list">
              {savingsItems.map((item) => {
                const style = CATEGORY_STYLE[item.category] || DEFAULT_CATEGORY_STYLE;
                const isExpanded = expandedId === item.id;
                const state = actionState[item.id] || { status: "idle" };

                return (
                  <div key={item.id} className="hm-card">
                    <button className="hm-card-row" onClick={() => toggle(item.id)}>
                      <div className="hm-card-icon" style={{ background: style.bg }}>
                        <span style={{ fontSize: "18px" }}>{style.emoji}</span>
                      </div>
                      <div className="hm-card-body">
                        <p className="hm-card-title">{item.title}</p>
                        {item.amount != null && (
                          <p className="hm-card-amount">
                            ₹{item.amount.toLocaleString('en-IN')}
                            <span className="hm-card-per">/month</span>
                          </p>
                        )}
                        <p className="hm-card-sub">Click to view details</p>
                      </div>
                      <ChevronDown size={18} className={`hm-chevron ${isExpanded ? "open" : ""}`} />
                    </button>

                    <div className={`hm-children-wrap ${isExpanded ? "open" : ""}`}>
                      <div className="hm-children-inner">
                        <div className="hm-children">
                          <p className="hm-children-desc">{item.description}</p>

                          {state.status === "done" ? (
                            <p className="hm-action-done">✓ {state.message}</p>
                          ) : (
                            <button
                              type="button"
                              className="hm-action-btn"
                              disabled={state.status === "loading"}
                              onClick={() => handleAction(item)}
                            >
                              {state.status === "loading" ? <span className="btn-spinner" /> : item.action}
                            </button>
                          )}

                          {state.status === "error" && <p className="hm-action-error">{state.message}</p>}
                        </div>
                      </div>
                    </div>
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
