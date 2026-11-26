import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { walletApi } from "../../services/api";
import { useAutoScrollCarousel } from "../../hooks/useAutoScrollCarousel";
import "./MoneyRecommendations.css";

// ── Icon imports — drop your Figma SVGs into src/assets/icons/ ──
import aiSparkleIcon from "../../assets/icons/ai-sparkle.svg";
import arrowRightIcon from "../../assets/icons/arrow-right.svg";

const RECOMMENDATIONS = [
  {
    id: "personal-loan",
    theme: "purple",
    tag: "Best loan for you",
    title: "Personal loan",
    ctaLabel: "Apply now",
    route: "/loan-offers",
    points: ["Salary advance", "Lowest repayment"],
  },
  {
    id: "sip",
    theme: "green",
    tag: "Best loan for you",
    title: "Build with SIP",
    amount: "₹500",
    amountSuffix: " / month",
    ctaLabel: "Start now",
    route: "/gold-silver",
    points: ["Potential returns", "₹3.2Cr in 20 yrs"],
  },
];

export default function MoneyRecommendations() {
  const navigate = useNavigate();
  const [personalLoanLimit, setPersonalLoanLimit] = useState(null);

  useEffect(() => {
    walletApi
      .getQuickLimits()
      .then((res) => {
        if (res.success) setPersonalLoanLimit(res.personalLoan.limit);
      })
      .catch((err) => console.error("Failed to load quick limits", err));
  }, []);

  const rowRef = useAutoScrollCarousel(RECOMMENDATIONS.length);

  if (personalLoanLimit === null) return null;

  const cardAmount = (card) =>
    card.id === "personal-loan"
      ? `₹${personalLoanLimit.toLocaleString("en-IN")}`
      : card.amount;

  return (
    <section className="money-reco">
      <div className="money-reco__header">
        <div className="money-reco__heading">
          <h2 className="money-reco__title">Recommended for you</h2>
          <span className="money-reco__ai-badge">
            AI
            <img src={aiSparkleIcon} alt="" />
          </span>
        </div>

        <button
          type="button"
          className="money-reco__view-all"
          onClick={() => navigate("/loan-offers")}
        >
          View all
          <img src={arrowRightIcon} alt="" />
        </button>
      </div>

      <div className="money-reco__row" ref={rowRef}>
        {RECOMMENDATIONS.map((card) => (
          <article
            key={card.id}
            className={`reco-card reco-card--${card.theme}`}
          >
            <p className="reco-card__tag">
              <span className="reco-card__dot" />
              {card.tag}
            </p>

            <p className="reco-card__title">{card.title}</p>
            <p className="reco-card__amount">
              {cardAmount(card)}
              {card.amountSuffix && (
                <span className="reco-card__amount-suffix">
                  {card.amountSuffix}
                </span>
              )}
            </p>

            <ul className="reco-card__points">
              {card.points.map((point) => (
                <li key={point}>
                  <span className="reco-card__point-marker" />
                  {point}
                </li>
              ))}
            </ul>

            <button
              type="button"
              className="reco-card__cta"
              onClick={() => navigate(card.route)}
            >
              {card.ctaLabel}
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
