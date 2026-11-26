import { useState } from "react";
import { benefitsApi } from "../../services/api";
import "./OfferCard.css";

export default function OfferCard({ offer }) {
  const [availing, setAvailing] = useState(false);
  const [availed, setAvailed] = useState(false);

  const handleUse = async () => {
    if (availing || availed) return;
    setAvailing(true);

    try {
      const res = await benefitsApi.availOffer(offer.id);
      if (res.success) setAvailed(true);
    } catch (err) {
      console.error("Failed to avail offer", err);
    } finally {
      setAvailing(false);
    }
  };

  const ctaVariant = availed ? "availed" : offer.ctaVariant === "outline" ? "outline" : "filled";

  return (
    <div className="offer-card">
      <img className="offer-card__logo" src={offer.logoSrc} alt={offer.brand} />
      <p className="offer-card__title">{offer.title}</p>
      <p className="offer-card__subtitle">{offer.subtitle}</p>
      {offer.reason && <p className="offer-card__reason">{offer.reason}</p>}
      <button
        type="button"
        className={`offer-card__cta offer-card__cta--${ctaVariant}`}
        onClick={handleUse}
        disabled={availing || availed}
      >
        {availing ? "…" : availed ? "Availed ✓" : offer.ctaLabel}
      </button>
    </div>
  );
}
