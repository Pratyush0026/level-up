import { useNavigate } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import ComingSoonBadge from "../ComingSoonBadge";
import clockIcon from "../../assets/icons/clock-icon.svg";
import "./LoanTrackingCard.css";

// Hackathon preview entry point — links to LoanTrackingPage, which shows
// mock EMI/outstanding data (real loan tracking doesn't exist yet, see
// that page's header comment). Kept as its own standalone card rather
// than squeezed into LoanQuickCards' fixed 2-column grid above.
export default function LoanTrackingCard() {
  const navigate = useNavigate();

  return (
    <button type="button" className="loan-tracking-card" onClick={() => navigate("/loan-tracking")}>
      <div className="loan-tracking-card__icon">
        <img src={clockIcon} alt="" />
      </div>
      <div className="loan-tracking-card__body">
        <div className="loan-tracking-card__title-row">
          <p className="loan-tracking-card__title">Track your loans</p>
          <ComingSoonBadge />
        </div>
        <p className="loan-tracking-card__desc">EMI schedules, outstanding balances & overdue alerts, all in one place</p>
      </div>
      <ChevronRight size={18} className="loan-tracking-card__chevron" />
    </button>
  );
}
