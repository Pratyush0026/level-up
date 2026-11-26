import { useNavigate } from "react-router-dom";
import "./FileITRCard.css";

// Placeholder — replace with the Figma export (same import path keeps this file untouched)
import taxIllustration from "../../assets/icons/tax-filing-card-illustration.svg";

export default function FileITRCard() {
  const navigate = useNavigate();

  return (
    <section className="file-itr-card">
      <img className="file-itr-card__illustration" src={taxIllustration} alt="" />

      <div className="file-itr-card__content">
        <h2 className="file-itr-card__title">File ITR</h2>
        <p className="file-itr-card__desc">
          ITR Filing is mandatory for those earning ₹2.5 Lakh+. Get expert CA
          Support.
        </p>
      </div>

      <button
        type="button"
        className="file-itr-card__cta"
        onClick={() => navigate("/tax-filing")}
      >
        Apply now
      </button>
    </section>
  );
}
