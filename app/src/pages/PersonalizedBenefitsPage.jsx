/**
 * PersonalizedBenefitsPage.jsx
 * Route: /personalized-benefits
 * Full grid of AI-ranked brand offers — opened from the Home screen's
 * "Personalized Benefits" → View all.
 */

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { benefitsApi } from "../services/api";
import OfferCard from "../components/home/OfferCard";
import "./PersonalizedBenefitsPage.css";

// ── Icon imports — drop your Figma SVGs into src/assets/icons/ ──
import aiSparkleIcon from "../assets/icons/ai-sparkle.svg";
import swiggyLogo from "../assets/icons/swiggy.svg";
import cultfitLogo from "../assets/icons/cultfit-logo.svg";
import zee5Logo from "../assets/icons/zee5.svg";
import zomatoLogo from "../assets/icons/zomato.svg";

const BRAND_LOGOS = {
  swiggy: swiggyLogo,
  cultfit: cultfitLogo,
  zee5: zee5Logo,
  zomato: zomatoLogo,
};

export default function PersonalizedBenefitsPage() {
  const navigate = useNavigate();
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    benefitsApi
      .getOffers()
      .then((res) => {
        if (res.success) setOffers(res.offers || []);
      })
      .catch((err) => console.error("Failed to load offers", err))
      .finally(() => setLoading(false));
  }, []);

  const handleUse = (offer) => {
    if (offer.route) navigate(offer.route);
  };

  return (
    <div className="pbp-root">
      <div className="pbp-header">
        <button
          type="button"
          className="pbp-back"
          onClick={() => navigate(-1)}
          aria-label="Go back"
        >
          <ArrowLeft size={20} />
        </button>

        <span className="pbp-ai-badge">
          AI
          <img src={aiSparkleIcon} alt="" />
        </span>

        <h1 className="pbp-title">Personalized Benefits</h1>
      </div>

      <div className="pbp-scroll">
        {loading ? (
          <div className="pbp-loader">
            <span className="btn-spinner btn-spinner--purple" />
          </div>
        ) : offers.length === 0 ? (
          <div className="pbp-empty">
            <p>No offers available right now. Check back soon!</p>
          </div>
        ) : (
          <div className="pbp-grid">
            {offers.map((offer) => (
              <OfferCard
                key={offer.id}
                offer={{ ...offer, logoSrc: BRAND_LOGOS[offer.logo] }}
                onUse={handleUse}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
