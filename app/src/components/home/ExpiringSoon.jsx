import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { insightsApi } from "../../services/api";
import "./ExpiringSoon.css";

// ── Icon imports — drop your Figma SVGs into src/assets/icons/ ──
import clockIcon from "../../assets/icons/expiring-clock.svg";
import giftIllustration from "../../assets/icons/gift-illustration.svg";

export default function ExpiringSoon() {
  const navigate = useNavigate();
  const [expiringAmount, setExpiringAmount] = useState(null);

  useEffect(() => {
    insightsApi
      .getHiddenMoney()
      .then((res) => {
        if (!res.success) return;
        const couponItem = (res.items || []).find(
          (item) => item.category === "coupons",
        );
        if (couponItem) setExpiringAmount(couponItem.amount);
      })
      .catch((err) => console.error("Failed to load expiring coupons", err));
  }, []);

  if (!expiringAmount) return null;

  return (
    <div className="expiring-soon">
      <div className="expiring-soon__body">
        <div className="expiring-soon__heading">
          <img src={clockIcon} alt="" />
          <span>Expiring soon</span>
        </div>
        <p className="expiring-soon__desc">
          You have ₹{expiringAmount.toLocaleString("en-IN")} worth of coupons
          expiring this week
        </p>
        <button
          type="button"
          className="expiring-soon__view-all"
          onClick={() => navigate("/benefits-plus")}
        >
          View all
        </button>
      </div>

      <img className="expiring-soon__gift" src={giftIllustration} alt="" />
    </div>
  );
}
