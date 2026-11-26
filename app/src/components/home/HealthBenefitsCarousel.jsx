import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { healthBenefitsApi } from "../../services/api";
import { useAutoScrollCarousel } from "../../hooks/useAutoScrollCarousel";
import HealthBenefitCard from "./HealthBenefitCard";
import HealthBenefitFormModal from "./HealthBenefitFormModal";
import "./HealthBenefitsCarousel.css";

// ── Icon imports — drop your Figma SVGs into src/assets/icons/ ──
import aiSparkleIcon from "../../assets/icons/ai-sparkle.svg";
import arrowRightIcon from "../../assets/icons/arrow-right.svg";

export default function HealthBenefitsCarousel() {
  const navigate = useNavigate();
  const [benefits, setBenefits] = useState([]);
  const [selectedBenefit, setSelectedBenefit] = useState(null);

  useEffect(() => {
    healthBenefitsApi
      .getAll()
      .then((res) => {
        if (res.success) setBenefits(res.benefits || []);
      })
      .catch((err) => console.error("Failed to load health benefits", err));
  }, []);

  const rowRef = useAutoScrollCarousel(benefits.length);

  if (!benefits.length) return null;

  return (
    <section className="health-reco">
      <div className="health-reco__header">
        <div className="health-reco__heading">
          <span className="health-reco__ai-badge">
            AI
            <img src={aiSparkleIcon} alt="" />

          </span>
          <h2 className="health-reco__title">Recommended for you</h2>
        </div>

        <button
          type="button"
          className="health-reco__view-all"
          onClick={() => navigate("/benefits-plus")}
        >
          View all
          <img src={arrowRightIcon} alt="" />
        </button>
      </div>

      <div className="health-reco__row" ref={rowRef}>
        {benefits.map((benefit) => (
          <HealthBenefitCard
            key={benefit.id}
            benefit={benefit}
            onSelect={setSelectedBenefit}
          />
        ))}
      </div>

      <HealthBenefitFormModal
        benefit={selectedBenefit}
        onClose={() => setSelectedBenefit(null)}
      />
    </section>
  );
}
