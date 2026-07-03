import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { benefitsApi } from "../../services/api";
import OfferCard from "./OfferCard";
import "./PersonalizedBenefits.css";

// ── Icon imports — drop your Figma SVGs into src/assets/icons/home/ ──
import aiSparkleIcon from "../../assets/icons/ai-sparkle.svg";
import arrowRightIcon from "../../assets/icons/arrow-right.svg";
import robotMascot from "../../assets/icons/robot-mascot.svg";
import swiggyLogo from "../../assets/icons/swiggy.svg";
import cultfitLogo from "../../assets/icons/cultfit-logo.svg";
import zee5Logo from "../../assets/icons/zee5.svg";
import zomatoLogo from "../../assets/icons/zomato.svg";

const BRAND_LOGOS = {
  swiggy: swiggyLogo,
  cultfit: cultfitLogo,
  zee5: zee5Logo,
  zomato: zomatoLogo,
};

export default function PersonalizedBenefits() {
  const navigate = useNavigate();
  const [offers, setOffers] = useState([]);

  useEffect(() => {
    benefitsApi
      .getOffers()
      .then((res) => {
        if (res.success) setOffers(res.offers || []);
      })
      .catch((err) => console.error("Failed to load offers", err));
  }, []);

  const handleUse = (offer) => {
    if (offer.route) navigate(offer.route);
  };

  return (
    <div className="pb-card">
      <div className="pb-card__header">
        <div className="pb-card__heading">
          <span className="pb-card__ai-badge">
            AI
            <img src={aiSparkleIcon} alt="" />
          </span>
          <h2 className="pb-card__title">Personalized Benefits</h2>
          <p className="pb-card__subtitle">
            Handpicked benefits for you based on your profile &amp; activity
          </p>
        </div>

        <button
          type="button"
          className="pb-card__view-all"
          onClick={() => navigate("/personalized-benefits")}
        >
          View all
          <img src={arrowRightIcon} alt="" />
        </button>
      </div>

      <div className="pb-card__content">
        <img className="pb-card__robot" src={robotMascot} alt="" />

        <div className="pb-card__offers">
          {offers.map((offer) => (
            <OfferCard
              key={offer.id}
              offer={{ ...offer, logoSrc: BRAND_LOGOS[offer.logo] }}
              onUse={handleUse}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
