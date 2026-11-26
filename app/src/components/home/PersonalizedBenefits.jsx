import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { benefitsApi } from "../../services/api";
import { useAutoScrollCarousel } from "../../hooks/useAutoScrollCarousel";
import OfferCard from "./OfferCard";
import "./PersonalizedBenefits.css";

// ── Icon imports — drop your Figma SVGs into src/assets/icons/home/ ──
import aiSparkleIcon from "../../assets/icons/ai-sparkle.svg";
import arrowRightIcon from "../../assets/icons/arrow-right.svg";
import robotMascot from "../../assets/icons/robot-mascot.svg";
import swiggyLogo from "../../assets/icons/offer-swiggy.svg";
import zomatoLogo from "../../assets/icons/offer-zomato.svg";
import dominosLogo from "../../assets/icons/offer-dominos.svg";
import burgerSinghLogo from "../../assets/icons/offer-burgersingh.svg";
import californiaBurritoLogo from "../../assets/icons/offer-californiab.svg";
import cultfitLogo from "../../assets/icons/offer-cult.svg";
import goldsGymLogo from "../../assets/icons/offer-goldgym.svg";
import apolloHospitalsLogo from "../../assets/icons/offer-apollo.svg";
import anytimeFitnessLogo from "../../assets/icons/offer-anytimef.svg";
import muscleblazeLogo from "../../assets/icons/offer-mb.svg";

const BRAND_LOGOS = {
  swiggy: swiggyLogo,
  zomato: zomatoLogo,
  dominos: dominosLogo,
  burgersingh: burgerSinghLogo,
  california_burrito: californiaBurritoLogo,
  cultfit: cultfitLogo,
  golds_gym: goldsGymLogo,
  apollo_hospitals: apolloHospitalsLogo,
  anytime_fitness: anytimeFitnessLogo,
  muscleblaze: muscleblazeLogo,
};

export default function PersonalizedBenefits() {
  const navigate = useNavigate();
  const [offers, setOffers] = useState([]);
  const [isFallback, setIsFallback] = useState(false);

  useEffect(() => {
    // scope: 'home' — filters to the user's picked categories (onboarding
    // "Let's personalize your experience"), not just reorders. See
    // benefitsApi.getOffers and benefits.controller.js's getOffers handler.
    benefitsApi
      .getOffers({ scope: "home" })
      .then((res) => {
        if (res.success) {
          setOffers(res.offers || []);
          setIsFallback(Boolean(res.isFallback));
        }
      })
      .catch((err) => console.error("Failed to load offers", err));
  }, []);

  const rowRef = useAutoScrollCarousel(offers.length);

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

        <div className="pb-card__offers" ref={rowRef}>
          {offers.map((offer) => (
            <OfferCard
              key={offer.id}
              offer={{ ...offer, logoSrc: BRAND_LOGOS[offer.logo] }}
            />
          ))}
        </div>
      </div>

      {isFallback && (
        <p className="pb-card__fallback-note">
          More deals for your picks are on the way — here's what's trending
          meanwhile.
        </p>
      )}
    </div>
  );
}
