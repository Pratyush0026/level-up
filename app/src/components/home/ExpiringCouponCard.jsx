import { useState } from "react";
import { benefitsApi } from "../../services/api";
import "./ExpiringCouponCard.css";

export default function ExpiringCouponCard({ coupon }) {
  const [using, setUsing] = useState(false);
  const [used, setUsed] = useState(false);

  const handleUse = async () => {
    if (using || used) return;
    setUsing(true);

    // Copying the code is the actual point of "using" a coupon — worth
    // doing even if the collect call below fails.
    try {
      await navigator.clipboard.writeText(coupon.code);
    } catch {
      // Clipboard API unavailable (e.g. insecure context) — nothing to fall back to.
    }

    try {
      const res = await benefitsApi.collectCoupon(coupon.id);
      if (res.success) setUsed(true);
    } catch (err) {
      console.error("Failed to record coupon collection", err);
    } finally {
      setUsing(false);
    }
  };

  return (
    <div className="ecc-card">
      <div className="ecc-card__brand-row">
        <span className="ecc-card__logo-wrap" style={{ background: coupon.brandColor }}>
          <img src={coupon.logoSrc} alt="" />
        </span>
        <span className="ecc-card__brand-name">{coupon.brandLabel}</span>
      </div>

      <p className="ecc-card__headline">{coupon.description}</p>
      <p className="ecc-card__code">
        Code: <strong>{coupon.code}</strong>
      </p>

      <p className="ecc-card__expiry">
        Expiring in {coupon.expiresInDays} day{coupon.expiresInDays === 1 ? "" : "s"}
      </p>

      <button
        type="button"
        className={`ecc-card__cta ${used ? "ecc-card__cta--used" : ""}`}
        onClick={handleUse}
        disabled={using || used}
      >
        {using ? "Applying…" : used ? "Used ✓" : "Use now"}
      </button>
    </div>
  );
}
