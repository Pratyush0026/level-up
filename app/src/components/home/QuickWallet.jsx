import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { walletApi } from "../../services/api";
import "./QuickWallet.css";

// ── Icon imports — drop your Figma SVGs into src/assets/icons/ ──
import walletIcon from "../../assets/icons/wallet.svg";
import arrowRightIcon from "../../assets/icons/arrow-right.svg";
import trendUpIcon from "../../assets/icons/arrow-up-trend.svg";

export default function QuickWallet() {
  const navigate = useNavigate();
  const [wallet, setWallet] = useState(null);

  useEffect(() => {
    walletApi
      .getBalance()
      .then((res) => {
        if (res.success) setWallet(res.wallet);
      })
      .catch((err) => console.error("Failed to load wallet balance", err));
  }, []);

  if (!wallet) return null;

  const change = (wallet.monthSaved || 0) - (wallet.prevMonthSaved || 0);

  return (
    <section className="quick-wallet">
      <div className="quick-wallet__header">
        <h2 className="quick-wallet__title">Quick wallet</h2>
        {/* <button
          type="button"
          className="quick-wallet__view-all"
          onClick={() => navigate("/wallet")}
        >
          View wallet
          <img src={arrowRightIcon} alt="" />
        </button> */}
      </div>

      <div className="quick-wallet__card">
        <div className="quick-wallet__icon-wrap">
          <img src={walletIcon} alt="" />
        </div>

        <div className="quick-wallet__stats">
          <p className="quick-wallet__saved">
            ₹{wallet.monthSaved.toLocaleString("en-IN")}
            <span className="quick-wallet__saved-label"> saved this month</span>
          </p>

          <div className="quick-wallet__bottom-row">
            {change !== 0 && (
              <p
                className={`quick-wallet__change ${change < 0 ? "is-negative" : ""}`}
              >
                <img src={trendUpIcon} alt="" />
                <span className="quick-wallet__change-text">
                  ₹{Math.abs(change).toLocaleString("en-IN")} vs last month
                </span>
              </p>
            )}

            <button
              type="button"
              className="quick-wallet__add-btn"
              onClick={() => navigate("/wallet")}
            >
              + Add money
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
