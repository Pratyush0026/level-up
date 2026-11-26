import { useState } from "react";
import { benefitsApi } from "../../services/api";
import "./CouponCard.css";

export default function CouponCard({ coupon }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(coupon.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard API unavailable (e.g. insecure context) — nothing to fall back to.
    }

    // Fire-and-forget: records the collection for Profile > Availed benefits
    // and triggers a notification. Copying the code already worked above,
    // so this shouldn't block or fail the user-visible action either way.
    benefitsApi.collectCoupon(coupon.id).catch((err) => console.error("Failed to record coupon collection", err));
  };

  return (
    <div className="coupon-card">
      <div className="coupon-card__brand" style={{ background: coupon.brandColor }}>
        <div className="coupon-card__logo-wrap">
          <img className="coupon-card__logo" src={coupon.logoSrc} alt={coupon.brand} />
        </div>
      </div>

      <div className="coupon-card__details">
        <p className="coupon-card__code">{coupon.code}</p>
        <p className="coupon-card__desc">{coupon.description}</p>
        <button type="button" className="coupon-card__copy" onClick={handleCopy}>
          {copied ? "Copied!" : "Copy code"}
        </button>
      </div>
    </div>
  );
}
