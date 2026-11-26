import { useNavigate } from "react-router-dom";
import "./QuickActions.css";

// ── Icon imports — drop your Figma SVGs into src/assets/icons/ ──
import rechargeIcon from "../../assets/icons/quick-recharge.svg";
import healthIcon from "../../assets/icons/quick-health.svg";
import loanIcon from "../../assets/icons/quick-loan.svg";
import investIcon from "../../assets/icons/quick-invest.svg";
import chevronIcon from "../../assets/icons/chevron-right.svg";

const ACTIONS = [
  // {
  //   id: "recharge",
  //   icon: rechargeIcon,
  //   title: "Recharge & bills",
  //   subtitle: "Cashback up to ₹300",
  //   route: "/wallet",
  // },
  {
    id: "health",
    icon: healthIcon,
    title: "Book health checkup",
    subtitle: "Up to 60% off",
    route: "/benefits-plus",
  },
  {
    id: "loan",
    icon: loanIcon,
    title: "Apply for loan",
    subtitle: "Instant loan",
    route: "/loan-offers",
  },
  {
    id: "invest",
    icon: investIcon,
    title: "Invest & Grow",
    subtitle: "Start with ₹100",
    route: "/wallet",
  },
];

export default function QuickActions() {
  const navigate = useNavigate();

  return (
    <section className="quick-actions">
      <h2 className="quick-actions__title">Quick actions</h2>

      <div className="quick-actions__list">
        {ACTIONS.map((action) => (
          <button
            key={action.id}
            type="button"
            className="quick-actions__row"
            onClick={() => navigate(action.route)}
          >
            <img className="quick-actions__icon" src={action.icon} alt="" />
            <span className="quick-actions__text">
              <span className="quick-actions__row-title">{action.title}</span>
              <span className="quick-actions__row-subtitle">
                {action.subtitle}
              </span>
            </span>
            <img className="quick-actions__chevron" src={chevronIcon} alt="" />
          </button>
        ))}
      </div>
    </section>
  );
}
