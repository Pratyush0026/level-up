import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { benefitsApi } from "../../services/api";
import { useAutoScrollCarousel } from "../../hooks/useAutoScrollCarousel";
import CouponCard from "./CouponCard";
import "./CouponsForYou.css";

// ── Icon imports — drop your Figma SVGs into src/assets/icons/ ──
import arrowRightIcon from "../../assets/icons/arrow-right.svg";
import cultfitLogo from "../../assets/icons/cultfit-logo.svg";
import zee5Logo from "../../assets/icons/zee5.svg";
import swiggyLogo from "../../assets/icons/swiggy.svg";

const BRAND_LOGOS = {
  cultfit: cultfitLogo,
  zee5: zee5Logo,
  swiggy: swiggyLogo,
};

const BRAND_COLORS = {
  cultfit: "linear-gradient(135deg, #6366f1 0%, #4e50bb 100%)",
  zee5: "#141414",
  swiggy: "#fc8019",
};

export default function CouponsForYou() {
  const navigate = useNavigate();
  const [coupons, setCoupons] = useState([]);

  useEffect(() => {
    benefitsApi
      .getCoupons()
      .then((res) => {
        if (res.success) setCoupons(res.coupons || []);
      })
      .catch((err) => console.error("Failed to load coupons", err));
  }, []);

  const rowRef = useAutoScrollCarousel(coupons.length);

  if (!coupons.length) return null;

  return (
    <section className="coupons">
      <div className="coupons__header">
        <h2 className="coupons__title">Coupons for you</h2>
        {/* <button
          type="button"
          className="coupons__view-all"
          onClick={() => navigate("/benefits-plus")}
        >
          View all
          <img src={arrowRightIcon} alt="" />
        </button> */}
      </div>

      <div className="coupons__row" ref={rowRef}>
        {coupons.map((coupon) => (
          <CouponCard
            key={coupon.id}
            coupon={{
              ...coupon,
              logoSrc: BRAND_LOGOS[coupon.brand],
              brandColor: BRAND_COLORS[coupon.brand],
            }}
          />
        ))}
      </div>
    </section>
  );
}
