import "./HealthBenefitCard.css";

// ── Image imports — drop your own exports into src/assets/icons/ ──
import cultfitImage from "../../assets/icons/health-benefit-cultfit.svg";
import healthCheckupImage from "../../assets/icons/health-benefit-healthcheckup.svg";
import dentistImage from "../../assets/icons/health-benefit-dentist.svg";

const IMAGES = {
  cultfit: cultfitImage,
  healthcheckup: healthCheckupImage,
  dentist: dentistImage,
};

export default function HealthBenefitCard({ benefit, onSelect }) {
  return (
    <button
      type="button"
      className="health-benefit-card"
      onClick={() => onSelect(benefit)}
    >
      <img className="health-benefit-card__image" src={IMAGES[benefit.image]} alt="" />

      <div className="health-benefit-card__body">
        <p className="health-benefit-card__title">{benefit.title}</p>
        <p className="health-benefit-card__discount">{benefit.discountLabel}</p>
        <p className="health-benefit-card__category">{benefit.category}</p>
      </div>
    </button>
  );
}
