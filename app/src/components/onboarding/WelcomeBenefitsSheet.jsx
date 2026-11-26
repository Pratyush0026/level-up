import handCoinIllustration from "../../assets/icons/bottomsheet-handcoin.svg";
import coinIllustration from "../../assets/icons/bottomsheet-coin.svg";
import "./WelcomeBenefitsSheet.css";

/**
 * The "Welcome to Hamara Benefits" bottom sheet shown once right before a
 * user lands on Home — a different illustration for brand-new users (just
 * finished onboarding) vs. existing users (haven't set preferences yet).
 * See HomePage.jsx for when each variant is shown.
 */
export default function WelcomeBenefitsSheet({ variant, onProceed }) {
  const illustration = variant === "new" ? handCoinIllustration : coinIllustration;

  return (
    <div className="wbs-root">
      <div className="wbs-scrim" />

      <div className="wbs-sheet">
        <div className="wbs-title">
          <p className="wbs-title-line1">Welcome to</p>
          <p className="wbs-title-line2">Hamara Benefits</p>
        </div>

        <img className="wbs-illustration" src={illustration} alt="" />

        <p className="wbs-subtitle">
          Your all-in-one platform for growth, well-being, savings and
          recognition.
        </p>

        <button type="button" className="wbs-cta" onClick={onProceed}>
          Proceed to benefits
        </button>
      </div>
    </div>
  );
}
