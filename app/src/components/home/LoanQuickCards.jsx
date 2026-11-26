import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronRight, Zap } from "lucide-react";
import { walletApi } from "../../services/api";
import "./LoanQuickCards.css";

// ── Icon imports — drop your Figma SVGs into src/assets/icons/ ──
import personalLoanIcon from "../../assets/icons/loan-card-personal.svg";
import salaryAdvanceIcon from "../../assets/icons/loan-card-salary.svg";

export default function LoanQuickCards() {
  const navigate = useNavigate();
  const [limits, setLimits] = useState(null);

  useEffect(() => {
    walletApi
      .getQuickLimits()
      .then((res) => {
        if (res.success) setLimits(res);
      })
      .catch((err) => console.error("Failed to load quick limits", err));
  }, []);

  if (!limits) return null;

  const goToLoans = () => navigate("/loan-offers");

  return (
    <div className="loan-quick-cards">
      <button type="button" className="loan-quick-card loan-quick-card--personal" onClick={goToLoans}>
        <div className="loan-quick-card__icon">
          <img src={personalLoanIcon} alt="" />
        </div>
        <p className="loan-quick-card__title">Personal loan</p>
        <p className="loan-quick-card__subtitle">Pre-approved limit</p>
        <div className="loan-quick-card__amount-row">
          <span className="loan-quick-card__amount">
            ₹{limits.personalLoan.limit.toLocaleString("en-IN")}
          </span>
          <span className="loan-quick-card__arrow">
            <ChevronRight size={16} />
          </span>
        </div>
        <div className="loan-quick-card__banner">
          <Zap size={12} />
          Instant disbursal
        </div>
      </button>

      <button type="button" className="loan-quick-card loan-quick-card--salary" onClick={goToLoans}>
        <div className="loan-quick-card__icon">
          <img src={salaryAdvanceIcon} alt="" />
        </div>
        <p className="loan-quick-card__title">Salary advance</p>
        <p className="loan-quick-card__subtitle">Your wallet limit</p>
        <div className="loan-quick-card__amount-row">
          <span className="loan-quick-card__amount">
            ₹{limits.salaryAdvance.limit.toLocaleString("en-IN")}
          </span>
          <span className="loan-quick-card__arrow">
            <ChevronRight size={16} />
          </span>
        </div>
        <div className="loan-quick-card__banner">
          <Zap size={12} />
          Quick access
        </div>
      </button>
    </div>
  );
}
