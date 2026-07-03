import { useNavigate } from "react-router-dom";
import "./FutureYouPreview.css";

// ── Icon imports — drop your Figma SVGs into src/assets/icons/ ──
import aiSparkleIcon from "../../assets/icons/ai-sparkle.svg";
import aiSparkleWhiteIcon from "../../assets/icons/ai-sparkle-white.svg";
import trendDownIcon from "../../assets/icons/future-trend-down.svg";
import trendUpIcon from "../../assets/icons/future-trend-up.svg";
import pointPinkIcon from "../../assets/icons/future-point-pink.svg";
import pointGreenIcon from "../../assets/icons/future-point-green.svg";

const PATHS = [
  {
    id: "current",
    title: "Current path",
    trendIcon: trendDownIcon,
    pointIcon: pointPinkIcon,
    points: ["Stagnant savings", "Risk of burnout"],
  },
  {
    id: "optimized",
    title: "Optimized path",
    trendIcon: trendUpIcon,
    pointIcon: pointGreenIcon,
    points: [
      <>
        <strong>1.2L+</strong> more savings
      </>,
      "Better work-life",
    ],
  },
];

export default function FutureYouPreview() {
  const navigate = useNavigate();

  return (
    <section className="fyp">
      <div className="fyp__header">
        <img src={aiSparkleIcon} alt="" className="fyp__header-icon" />
        <div>
          <h2 className="fyp__title">AI future preview</h2>
          <p className="fyp__subtitle">See the impact of your choices</p>
        </div>
      </div>

      <div className="fyp__grid" onClick={() => navigate("/future-you")}>
        {PATHS.map((path) => (
          <div key={path.id} className={`fyp__card fyp__card--${path.id}`}>
            <p className="fyp__card-title">{path.title}</p>
            <img src={path.trendIcon} alt="" className="fyp__trend" />
            <ul className="fyp__points">
              {path.points.map((point, i) => (
                <li key={i}>
                  <img src={path.pointIcon} alt="" className="fyp__point-marker" />
                  {point}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <button
        type="button"
        className="fyp__cta"
        onClick={() => navigate("/future-you")}
      >
        <img src={aiSparkleWhiteIcon} alt="" className="fyp__cta-icon" />
        Plan my path
      </button>
    </section>
  );
}
