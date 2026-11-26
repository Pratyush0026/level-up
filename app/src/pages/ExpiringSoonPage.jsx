/**
 * ExpiringSoonPage.jsx
 * Route: /expiring-soon
 * Full list of coupons expiring within a week — opened from the Home
 * screen's "Expiring soon" → View all.
 */

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { benefitsApi } from "../services/api";
import ExpiringCouponCard from "../components/home/ExpiringCouponCard";
import "./ExpiringSoonPage.css";

// ── Icon imports — drop your Figma SVGs into src/assets/icons/ ──
import clockIcon from "../assets/icons/expiring-clock.svg";
import cultfitLogo from "../assets/icons/cultfit-logo.svg";
import zee5Logo from "../assets/icons/zee5.svg";
import swiggyLogo from "../assets/icons/swiggy.svg";

const BRAND_LOGOS = {
  cultfit: cultfitLogo,
  zee5: zee5Logo,
  swiggy: swiggyLogo,
};

const BRAND_COLORS = {
  cultfit: "linear-gradient(135deg, #6366f1 0%, #4e50bb 100%)",
  zee5: "#141414",
  swiggy: "#fc8019",
};

const BRAND_LABELS = {
  cultfit: "cult.fit",
  zee5: "Zee5",
  swiggy: "Swiggy",
};

export default function ExpiringSoonPage() {
  const navigate = useNavigate();
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    benefitsApi
      .getExpiringCoupons()
      .then((res) => {
        if (res.success) setCoupons(res.coupons || []);
      })
      .catch((err) => console.error("Failed to load expiring coupons", err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="esp-root">
      <div className="esp-header">
        <button type="button" className="esp-back" onClick={() => navigate(-1)} aria-label="Go back">
          <ArrowLeft size={20} />
        </button>
        <h1 className="esp-title">Expiring soon</h1>
        <div style={{ width: 32 }} />
      </div>

      <div className="esp-scroll">
        {loading ? (
          <div className="esp-loader">
            <span className="btn-spinner btn-spinner--purple" />
          </div>
        ) : coupons.length === 0 ? (
          <div className="esp-empty">
            <p>No coupons expiring in the next 7 days. Check back soon!</p>
          </div>
        ) : (
          <>
            <div className="esp-banner">
              <img src={clockIcon} alt="" />
              <div>
                <p className="esp-banner__title">
                  {coupons.length} coupon{coupons.length === 1 ? "" : "s"} expiring soon
                </p>
                <p className="esp-banner__subtitle">Use them before they expire within 7 days</p>
              </div>
            </div>

            <div className="esp-grid">
              {coupons.map((coupon) => (
                <ExpiringCouponCard
                  key={coupon.id}
                  coupon={{
                    ...coupon,
                    logoSrc: BRAND_LOGOS[coupon.brand],
                    brandColor: BRAND_COLORS[coupon.brand],
                    brandLabel: BRAND_LABELS[coupon.brand] || coupon.brand,
                  }}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
