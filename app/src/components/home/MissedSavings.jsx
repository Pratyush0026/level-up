import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { insightsApi } from "../../services/api";
import "./MissedSavings.css";

import piggyIcon from "../../assets/icons/piggy-bank.svg";
import aiSparkleIcon from "../../assets/icons/ai-sparkle.svg";
import arrowRightIcon from "../../assets/icons/arrow-right.svg";

export default function MissedSavings() {
  const navigate = useNavigate();
  const [amount, setAmount] = useState(null);

  useEffect(() => {
    insightsApi
      .getHiddenMoney()
      .then((res) => {
        if (res.success) setAmount(res.totalFound || 0);
      })
      .catch((err) => console.error("Failed to load hidden money", err));
  }, []);

  if (!amount) return null;

  return (
    <div className="missed-savings">
      <div className="missed-savings__header">
        <img className="missed-savings__icon" src={piggyIcon} alt="" />
        <span className="missed-savings__title">Missed savings</span>
        <span className="missed-savings__ai-badge">
          AI
          <img src={aiSparkleIcon} alt="" />
        </span>
      </div>

      <div className="missed-savings__footer">
        <div className="missed-savings__amount-block">
          <p className="missed-savings__lead">You could have saved</p>
          <p className="missed-savings__amount">
            ₹{amount.toLocaleString("en-IN")}
          </p>
          <p className="missed-savings__period">In the last 30 days</p>
        </div>

        <button
          type="button"
          className="missed-savings__cta"
          onClick={() => navigate("/hidden-money")}
        >
          See how
          <img src={arrowRightIcon} alt="" />
        </button>
      </div>
    </div>
  );
}
