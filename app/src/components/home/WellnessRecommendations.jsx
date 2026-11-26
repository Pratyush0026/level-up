import { useEffect, useState } from "react";
import { wellnessApi } from "../../services/api";
import "./WellnessRecommendations.css";

// ── Icon imports — drop your Figma SVGs into src/assets/icons/ ──
import walkIcon from "../../assets/icons/wellness-tip-walk.svg";
import starIcon from "../../assets/icons/wellness-tip-star.svg";
import clipboardIcon from "../../assets/icons/wellness-tip-clipboard.svg";


const ICONS = {
  break: walkIcon,
  boost: walkIcon,
  load: clipboardIcon,
  checkin: clipboardIcon,
  benefits: starIcon,
  streak: starIcon,
};

export default function WellnessRecommendations() {
  const [tips, setTips] = useState([]);

  useEffect(() => {
    wellnessApi
      .getRecommendations()
      .then((res) => {
        if (res.success) setTips(res.recommendations || []);
      })
      .catch((err) => console.error("Failed to load wellness recommendations", err));
  }, []);

  if (!tips.length) return null;

  return (
    <section className="wellness-tips">
      <h2 className="wellness-tips__title">Recommendations for you</h2>

      <div className="wellness-tips__row">
        {tips.map((tip) => (
          <article key={tip.id} className={`wellness-tip-card wellness-tip-card--${tip.theme}`}>
            <img className="wellness-tip-card__icon" src={ICONS[tip.icon]} alt="" />
            <p className="wellness-tip-card__title">{tip.title}</p>
            <p className="wellness-tip-card__desc">{tip.desc}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
