
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { metalPricesApi } from "../services/api";
import stocksUpGraph from "../assets/icons/stocks-up-graph.svg";
import stocksDownGraph from "../assets/icons/stocks-down-graph.svg";
import quickInvestIcon from "../assets/icons/quick-invest.svg";
import ComingSoonBadge from "../components/ComingSoonBadge";
import "./GoldSilverTrackingPage.css";

function MetalRow({ label, metal }) {
  const isUp = metal.changePercent >= 0;

  return (
    <div className="gsp-metal-row">
      <div className="gsp-metal-row__top">
        <div className="gsp-metal-row__info">
          <span className="gsp-metal-row__label">{label}</span>
          <span className="gsp-metal-row__price">
            ₹{metal.pricePerGram.toLocaleString("en-IN")} /g
          </span>
          <span className={`gsp-metal-row__change ${isUp ? "is-up" : "is-down"}`}>
            {isUp ? "↗" : "↘"} {Math.abs(metal.changePercent)}%
          </span>
        </div>
        <img
          className="gsp-metal-row__graph"
          src={isUp ? stocksUpGraph : stocksDownGraph}
          alt={isUp ? "Upward trend" : "Downward trend"}
        />
      </div>

      <div className="gsp-metal-row__chips">
        <span className="gsp-chip gsp-chip--label">
          {metal.label === "Good time to buy" && <ShieldCheck size={12} />}
          {metal.label}
        </span>
        <span className="gsp-chip gsp-chip--confidence">{metal.confidence}</span>
      </div>
    </div>
  );
}

export default function GoldSilverTrackingPage() {
  const navigate = useNavigate();
  const [rates, setRates] = useState(null);
  const [journey, setJourney] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([metalPricesApi.getRates(), metalPricesApi.getJourney()])
      .then(([ratesRes, journeyRes]) => {
        if (ratesRes.success) setRates(ratesRes);
        else setError(ratesRes.message || "Rates are temporarily unavailable.");
        if (journeyRes.success) setJourney(journeyRes);
      })
      .catch(() => setError("Couldn't load gold/silver rates right now."))
      .finally(() => setLoading(false));
  }, []);

  const today = new Date().toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="gsp-root">
      <div className="gsp-header">
        <button type="button" className="gsp-back" onClick={() => navigate(-1)} aria-label="Go back">
          <ArrowLeft size={20} />
        </button>
        <h1 className="gsp-title">Gold</h1>
      </div>

      <div className="gsp-scroll">
        {loading ? (
          <div className="gsp-loader">
            <span className="btn-spinner" />
          </div>
        ) : (
          <>
            {journey && (
              <div className="gsp-card">
                <p className="gsp-card-title">Gold journey</p>

                <div className="gsp-journey-stats">
                  <div className="gsp-stat">
                    <span className="gsp-stat-label">Holdings</span>
                    <span className="gsp-stat-value">{journey.holdingsGrams.toFixed(3)}g</span>
                  </div>
                  <div className="gsp-stat">
                    <span className="gsp-stat-label">Invested</span>
                    <span className="gsp-stat-value">
                      ₹{journey.investedAmount.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="gsp-stat">
                    <span className="gsp-stat-label">Current value</span>
                    <span className="gsp-stat-value gsp-stat-value--positive">
                      {journey.currentValue != null
                        ? `₹${journey.currentValue.toLocaleString("en-IN")}`
                        : "—"}
                    </span>
                  </div>
                </div>

                {journey.investedAmount > 0 && journey.gainAmount != null ? (
                  <p className={`gsp-gain ${journey.gainAmount >= 0 ? "is-positive" : "is-negative"}`}>
                    {journey.gainAmount >= 0 ? "↗" : "↘"}{" "}
                    {journey.gainAmount >= 0 ? "+" : "-"}₹
                    {Math.abs(journey.gainAmount).toLocaleString("en-IN")} (
                    {journey.gainPercent >= 0 ? "+" : ""}
                    {journey.gainPercent}%) since you started
                  </p>
                ) : (
                  <p className="gsp-empty-note">
                    You haven't started your gold journey yet.
                  </p>
                )}
              </div>
            )}

            {rates && (
              <div className="gsp-card">
                <p className="gsp-card-title">Market insights</p>
                <p className="gsp-card-subtitle">Today, {today}</p>

                <MetalRow label="Gold (24K)" metal={rates.gold} />
                <MetalRow label="Silver" metal={rates.silver} />

                <p className="gsp-disclaimer">{rates.disclaimer}</p>
              </div>
            )}

            {/* Hackathon preview — SIP investing isn't wired up yet, this
                only teases it and links to the shared coming-soon page. */}
            <div className="gsp-card">
              <div className="gsp-card-header-row">
                <p className="gsp-card-title">Gold & Silver SIPs</p>
                <ComingSoonBadge />
              </div>
              <p className="gsp-card-subtitle">
                Auto-invest a fixed amount every month and grow your holdings without lifting a finger.
              </p>
              <button
                type="button"
                className="gsp-sip-cta"
                onClick={() =>
                  navigate("/coming-soon", {
                    state: {
                      title: "Gold & Silver SIPs",
                      description:
                        "Set up a recurring monthly investment in gold or silver and watch your holdings grow automatically. We're building this out — check back soon!",
                      icon: quickInvestIcon,
                    },
                  })
                }
              >
                Preview SIP investing
              </button>
            </div>

            {error && <p className="gsp-error">{error}</p>}
          </>
        )}
      </div>
    </div>
  );
}
