import { useEffect, useState } from "react";
import { healthBenefitsApi } from "../../services/api";
import HealthBenefitFormModal from "./HealthBenefitFormModal";
import "./HealthCheckupCard.css";

// Placeholder — replace with the Figma export (same import path keeps this file untouched)
import checkupIllustration from "../../assets/icons/health-checkup-card-illustration.svg";

const BENEFIT_ID = "health_checkup";

export default function HealthCheckupCard() {
  const [benefit, setBenefit] = useState(null);
  const [formOpen, setFormOpen] = useState(false);

  useEffect(() => {
    healthBenefitsApi
      .getAll()
      .then((res) => {
        if (res.success) setBenefit((res.benefits || []).find((b) => b.id === BENEFIT_ID) || null);
      })
      .catch((err) => console.error("Failed to load health checkup benefit", err));
  }, []);

  return (
    <>
      <section className="health-checkup-card">
        <img className="health-checkup-card__illustration" src={checkupIllustration} alt="" />

        <div className="health-checkup-card__content">
          <h2 className="health-checkup-card__title">Full body health checkup</h2>
          <p className="health-checkup-card__desc">
            Comprehensive tests at reasonable rates
          </p>
        </div>

        <button
          type="button"
          className="health-checkup-card__cta"
          onClick={() => setFormOpen(true)}
          disabled={!benefit}
        >
          Apply now
        </button>
      </section>

      {formOpen && (
        <HealthBenefitFormModal benefit={benefit} onClose={() => setFormOpen(false)} />
      )}
    </>
  );
}
