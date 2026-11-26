import { useNavigate } from "react-router-dom";
import "./MoneyQuickActions.css";

// ── Icon imports — drop your Figma SVGs into src/assets/icons/ ──
import loansIcon from "../../assets/icons/quick-action-loans.svg";
import goldIcon from "../../assets/icons/quick-action-gold.svg";
import silverIcon from "../../assets/icons/quick-action-silver.svg";
import taxFilingIcon from "../../assets/icons/quick-action-tax-filing.svg";

const ACTIONS = [
  { id: "loans", label: "Loans", icon: loansIcon, route: "/loan-offers" },
  { id: "gold", label: "Gold", icon: goldIcon, route: "/gold-silver" },
  { id: "silver", label: "Silver", icon: silverIcon, route: "/gold-silver" },
  { id: "tax-filing", label: "Tax Filing", icon: taxFilingIcon, route: "/tax-filing" },
];

export default function MoneyQuickActions() {
  const navigate = useNavigate();

  return (
    <div className="money-quick-actions">
      <h3 className="money-quick-actions__title">Quick actions</h3>

      <div className="money-quick-actions__grid">
        {ACTIONS.map((action) => (
          <button
            key={action.id}
            type="button"
            className="money-quick-actions__item"
            onClick={() => navigate(action.route)}
          >
            <img src={action.icon} alt="" />
            <span>{action.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
