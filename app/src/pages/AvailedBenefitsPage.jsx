/**
 * AvailedBenefitsPage.jsx
 * Route: /availed-benefits
 * Profile tab's history of every benefit-shaped action a user has taken
 * — health-benefit form submissions and collected coupons — merged into
 * one chronological list. Opened from the Profile screen.
 */

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { benefitsApi } from "../services/api";
import Navbar from "../components/Navbar";
import "./AvailedBenefitsPage.css";

const TYPE_STYLE = {
  health_benefit: { emoji: "🩺", bg: "#F1F9F3" },
  coupon: { emoji: "🎟️", bg: "#FFF5EC" },
  offer: { emoji: "🎉", bg: "#ECF5FD" },
};

function formatTimeAgo(dateStr) {
  const seconds = Math.floor((new Date() - new Date(dateStr)) / 1000);
  if (seconds < 5) return "Just now";

  let interval = Math.floor(seconds / 31536000);
  if (interval >= 1) return `${interval}y ago`;
  interval = Math.floor(seconds / 2592000);
  if (interval >= 1) return `${interval}mo ago`;
  interval = Math.floor(seconds / 86400);
  if (interval >= 1) return `${interval}d ago`;
  interval = Math.floor(seconds / 3600);
  if (interval >= 1) return `${interval}h ago`;
  interval = Math.floor(seconds / 60);
  if (interval >= 1) return `${interval}m ago`;
  return "Just now";
}

export default function AvailedBenefitsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    benefitsApi
      .getAvailedBenefits()
      .then((res) => {
        if (res.success) setItems(res.items || []);
      })
      .catch((err) => console.error("Failed to load availed benefits", err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="ab-root">
      <div className="ab-scroll">
        <div className="ab-header">
          <button className="ab-back" onClick={() => navigate(-1)} aria-label="Go back">
            ←
          </button>
          <h2 className="ab-title">Availed benefits</h2>
          <div style={{ width: 36 }} />
        </div>

        {loading ? (
          <div className="wallet-loader" style={{ padding: "80px 0" }}>
            <span
              className="btn-spinner"
              style={{ borderColor: "rgba(129,0,209,0.3)", borderTopColor: "#8100D1" }}
            />
          </div>
        ) : items.length === 0 ? (
          <div className="wallet-empty-state" style={{ margin: "24px 0" }}>
            <span className="empty-emoji">🎁</span>
            <p>Benefits you request or coupons you collect will show up here.</p>
          </div>
        ) : (
          <div className="ab-list">
            {items.map((item, i) => {
              const style = TYPE_STYLE[item.type] || { emoji: "🎁", bg: "#F1F9F3" };
              return (
                <div key={item.id}>
                  <div className="ab-row">
                    <div className="ab-icon" style={{ background: style.bg }}>
                      <span style={{ fontSize: "18px" }}>{style.emoji}</span>
                    </div>
                    <div className="ab-body">
                      <p className="ab-item-title">{item.title}</p>
                      <p className="ab-item-desc">{item.desc}</p>
                    </div>
                    <span className="ab-time">{formatTimeAgo(item.date)}</span>
                  </div>
                  {i < items.length - 1 && <div className="ab-divider" />}
                </div>
              );
            })}
          </div>
        )}

        <div style={{ height: 24 }} />
      </div>

      <Navbar />
    </div>
  );
}
