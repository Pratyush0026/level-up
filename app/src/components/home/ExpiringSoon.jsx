import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { benefitsApi } from "../../services/api";
import "./ExpiringSoon.css";

// ── Icon imports — drop your Figma SVGs into src/assets/icons/ ──
import clockIcon from "../../assets/icons/expiring-clock.svg";
import giftIllustration from "../../assets/icons/gift-illustration.svg";

export default function ExpiringSoon() {
  const navigate = useNavigate();
  const [expiringCount, setExpiringCount] = useState(0);

  useEffect(() => {
    benefitsApi
      .getExpiringCoupons()
      .then((res) => {
        if (res.success) setExpiringCount((res.coupons || []).length);
      })
      .catch((err) => console.error("Failed to load expiring coupons", err));
  }, []);

  if (!expiringCount) return null;

  return (
    <div className="expiring-soon">
      <div className="expiring-soon__body">
        <div className="expiring-soon__heading">
          <img src={clockIcon} alt="" />
          <span>Expiring soon</span>
        </div>
        <p className="expiring-soon__desc">
          You have {expiringCount} coupon{expiringCount === 1 ? "" : "s"}{" "}
          expiring this week
        </p>
        <button
          type="button"
          className="expiring-soon__view-all"
          onClick={() => navigate("/expiring-soon")}
        >
          View all
        </button>
      </div>

      <img className="expiring-soon__gift" src={giftIllustration} alt="" />
    </div>
  );
}
