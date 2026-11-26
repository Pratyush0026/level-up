import { useNavigate, useLocation } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import ComingSoonBadge from "../components/ComingSoonBadge";
import quickInvestIcon from "../assets/icons/quick-invest.svg";
import "./ComingSoonPage.css";

// Generic "feature preview" placeholder — reused by every not-yet-built
// feature teaser (Gold/Silver SIPs, loan payment actions, etc.) instead of
// a one-off page per feature. Content is driven entirely by the state a
// caller passes via navigate(), e.g.:
//   navigate('/coming-soon', { state: { title: '...', description: '...', icon } })
export default function ComingSoonPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const {
    title = "This feature",
    description = "We're building this out. Check back soon!",
    icon = quickInvestIcon,
  } = location.state || {};

  return (
    <div className="csp-root">
      <div className="csp-header">
        <button type="button" className="csp-back" onClick={() => navigate(-1)} aria-label="Go back">
          <ArrowLeft size={20} />
        </button>
        <h1 className="csp-header-title">{title}</h1>
      </div>

      <div className="csp-body">
        <div className="csp-icon-wrap">
          <img src={icon} alt="" className="csp-icon" />
        </div>
        <ComingSoonBadge className="csp-badge" />
        <h2 className="csp-title">{title}</h2>
        <p className="csp-desc">{description}</p>
      </div>
    </div>
  );
}
