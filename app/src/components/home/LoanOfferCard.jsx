import loanIllustration from "../../assets/icons/loan-illustration.svg";

export default function LoanOfferCard({ offer, onApply }) {
  return (
    <div className="loan-offer-card">
      <img className="loan-offer-card__illustration" src={loanIllustration} alt="" />

      <div className="loan-offer-card__content">
        <p className="loan-offer-card__type">{offer.type}</p>
        <p className="loan-offer-card__label">Up to</p>
        <p className="loan-offer-card__amount">{offer.maxAmount}</p>

        <div className="loan-offer-card__highlights">
          {offer.highlights.map((highlight) => (
            <p key={highlight} className="loan-offer-card__highlight">
              {highlight}
            </p>
          ))}
        </div>
      </div>

      <button
        type="button"
        className="loan-offer-card__apply"
        onClick={() => onApply(offer)}
      >
        Apply now
      </button>
    </div>
  );
}
