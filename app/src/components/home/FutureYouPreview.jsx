import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { insightsApi } from "../../services/api";
import "./FutureYouPreview.css";

// ── Icon imports — drop your Figma SVGs into src/assets/icons/ ──
import aiSparkleIcon from "../../assets/icons/ai-sparkle.svg";
import aiSparkleWhiteIcon from "../../assets/icons/ai-sparkle-white.svg";
import trendDownIcon from "../../assets/icons/future-trend-down.svg";
import trendUpIcon from "../../assets/icons/future-trend-up.svg";
import pointPinkIcon from "../../assets/icons/future-point-pink.svg";
import pointGreenIcon from "../../assets/icons/future-point-green.svg";

export default function FutureYouPreview() {
  const navigate = useNavigate();
  const [teaser, setTeaser] = useState(null);

  useEffect(() => {
    // Cheap, non-AI teaser (real activity data, no OpenAI call) — see
    // insightsApi.getFutureYouTeaser and getFutureYouTeaser in
    // insights.controller.js. The full AI-backed analysis only runs once
    // the user taps through to /future-you.
    insightsApi
      .getFutureYouTeaser()
      .then((res) => {
        if (res.success) setTeaser(res);
      })
      .catch((err) => console.error("Failed to load Future You teaser", err));
  }, []);

  const strengthPoints = teaser?.topStrength
    ? [teaser.topStrength.title, teaser.topStrength.detail]
    : ["Use the app a bit more", "to see your strengths here"];

  const opportunityPoints = teaser?.topOpportunity
    ? [teaser.topOpportunity.title, teaser.topOpportunity.detail]
    : ["You're covering all", "the basics — nice work!"];

  return (
    <section className="fyp">
      <div className="fyp__header">
        <img src={aiSparkleIcon} alt="" className="fyp__header-icon" />
        <div>
          <h2 className="fyp__title">AI future preview</h2>
          <p className="fyp__subtitle">
            {teaser?.headline || "See what's working and what to improve"}
          </p>
        </div>
      </div>

      <div className="fyp__grid" onClick={() => navigate("/future-you")}>
        <div className="fyp__card fyp__card--optimized">
          <p className="fyp__card-title">Doing well</p>
          <img src={trendUpIcon} alt="" className="fyp__trend" />
          <ul className="fyp__points">
            {strengthPoints.map((point, i) => (
              <li key={i}>
                <img src={pointGreenIcon} alt="" className="fyp__point-marker" />
                {point}
              </li>
            ))}
          </ul>
        </div>

        <div className="fyp__card fyp__card--current">
          <p className="fyp__card-title">Could improve</p>
          <img src={trendDownIcon} alt="" className="fyp__trend" />
          <ul className="fyp__points">
            {opportunityPoints.map((point, i) => (
              <li key={i}>
                <img src={pointPinkIcon} alt="" className="fyp__point-marker" />
                {point}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <button
        type="button"
        className="fyp__cta"
        onClick={() => navigate("/future-you")}
      >
        <img src={aiSparkleWhiteIcon} alt="" className="fyp__cta-icon" />
        See full analysis
      </button>
    </section>
  );
}
