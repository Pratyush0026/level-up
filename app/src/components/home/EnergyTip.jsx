import "./EnergyTip.css";

// ── Icon imports — drop your Figma SVGs into src/assets/icons/ ──
import batteryIllustration from "../../assets/icons/energy-tip-battery.svg";

const TIP_TEXT = "Small breaks today, big energy tomorrow.";

export default function EnergyTip() {
  return (
    <div className="energy-tip">
      <div className="energy-tip__body">
        <span className="energy-tip__quote-mark" aria-hidden="true">
          &ldquo;
        </span>
        <p className="energy-tip__label">Energy tip</p>
        <p className="energy-tip__text">{TIP_TEXT}</p>
      </div>

      <img
        className="energy-tip__illustration"
        src={batteryIllustration}
        alt=""
      />
    </div>
  );
}
