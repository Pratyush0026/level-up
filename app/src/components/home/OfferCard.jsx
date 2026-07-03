import "./OfferCard.css";

export default function OfferCard({ offer, onUse }) {
  return (
    <div className="offer-card">
      <img className="offer-card__logo" src={offer.logoSrc} alt={offer.brand} />
      <p className="offer-card__title">{offer.title}</p>
      <p className="offer-card__subtitle">{offer.subtitle}</p>
      <button
        type="button"
        className={`offer-card__cta offer-card__cta--${offer.ctaVariant === "outline" ? "outline" : "filled"}`}
        onClick={() => onUse(offer)}
      >
        {offer.ctaLabel}
      </button>
    </div>
  );
}
