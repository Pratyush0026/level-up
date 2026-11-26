/**
 * CheckoutPage.jsx
 * Route: /store/checkout/:productId
 * Single-product checkout — shows the product being bought and pays for
 * it out of the wallet balance. Opened by tapping a product on the Store
 * screen.
 */

import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Wallet } from "lucide-react";
import { storeApi, walletApi } from "../services/api";
import { resolveProductImage } from "../components/store/productImages";
import "./CheckoutPage.css";

export default function CheckoutPage() {
  const { productId } = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [walletBalance, setWalletBalance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState("");
  const [result, setResult] = useState(null); // { newBalance } once purchased

  useEffect(() => {
    setLoading(true);
    setLoadError("");

    Promise.all([storeApi.getProduct(productId), walletApi.getBalance()])
      .then(([productRes, walletRes]) => {
        if (!productRes.success) {
          setLoadError(productRes.message || "This product is no longer available.");
          return;
        }
        setProduct(productRes.product);
        if (walletRes.success) setWalletBalance(walletRes.wallet.balance);
      })
      .catch((err) => setLoadError(err.message || "Couldn't load checkout right now."))
      .finally(() => setLoading(false));
  }, [productId]);

  const handlePay = async () => {
    setPaying(true);
    setPayError("");
    try {
      const res = await storeApi.purchase(productId);
      if (res.success) {
        setResult({ newBalance: res.newBalance });
      } else {
        setPayError(res.message || "Purchase failed. Please try again.");
      }
    } catch (err) {
      setPayError(err.message || "Purchase failed. Please try again.");
    } finally {
      setPaying(false);
    }
  };

  const insufficientBalance = product != null && walletBalance != null && walletBalance < product.price;

  return (
    <div className="checkout-root">
      <div className="checkout-header">
        <button type="button" className="checkout-back" onClick={() => navigate(-1)} aria-label="Go back">
          <ArrowLeft size={20} />
        </button>
        <h1 className="checkout-title">Checkout</h1>
        <div style={{ width: 32 }} />
      </div>

      <div className="checkout-scroll">
        {loading ? (
          <div className="checkout-loader">
            <span className="btn-spinner" style={{ borderColor: "rgba(129,0,209,0.3)", borderTopColor: "#8100D1" }} />
          </div>
        ) : loadError ? (
          <p className="checkout-error">{loadError}</p>
        ) : result ? (
          <div className="checkout-success">
            <CheckCircle2 size={56} strokeWidth={1.5} color="#3da16c" />
            <h2>Order placed!</h2>
            <p>
              {product.brandLabel} {product.name} ({product.variant}) is on its way.
            </p>
            <p className="checkout-success__balance">
              New wallet balance: ₹{result.newBalance.toLocaleString("en-IN")}
            </p>
            <div className="checkout-success__actions">
              <button type="button" className="btn-primary w-full" onClick={() => navigate("/my-purchases")}>
                View my purchases
              </button>
              <button type="button" className="checkout-secondary-btn" onClick={() => navigate("/store")}>
                Back to Store
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="checkout-product-card">
              <div className="checkout-product-card__image-wrap">
                <img src={resolveProductImage(product.image)} alt={product.name} />
              </div>
              <div className="checkout-product-card__body">
                <p className="checkout-product-card__name">
                  {product.name} ({product.variant})
                </p>
                <p className="checkout-product-card__brand">{product.brandLabel}</p>
                <div className="checkout-product-card__price-row">
                  <span className="checkout-product-card__price-original">
                    ₹{product.originalPrice.toLocaleString("en-IN")}
                  </span>
                  <span className="checkout-product-card__price">₹{product.price.toLocaleString("en-IN")}</span>
                  <span className="checkout-product-card__discount">{product.discountPercent}% OFF</span>
                </div>
              </div>
            </div>

            <div className="checkout-summary">
              <p className="checkout-summary__title">Order summary</p>
              <div className="checkout-summary__row">
                <span>Item price</span>
                <span>₹{product.price.toLocaleString("en-IN")}</span>
              </div>
              <div className="checkout-summary__row checkout-summary__row--total">
                <span>Total payable</span>
                <span>₹{product.price.toLocaleString("en-IN")}</span>
              </div>
            </div>

            <div className="checkout-wallet-card">
              <div className="checkout-wallet-card__icon">
                <Wallet size={20} color="#8100D1" />
              </div>
              <div className="checkout-wallet-card__info">
                <p className="checkout-wallet-card__label">Pay using wallet</p>
                <p className="checkout-wallet-card__balance">
                  Balance: ₹{(walletBalance ?? 0).toLocaleString("en-IN")}
                </p>
              </div>
            </div>

            {insufficientBalance && (
              <div className="checkout-insufficient">
                <p>Your wallet balance isn't enough to complete this purchase.</p>
                <button type="button" className="checkout-secondary-btn" onClick={() => navigate("/wallet")}>
                  Add money to wallet
                </button>
              </div>
            )}

            {payError && <p className="checkout-error">{payError}</p>}

            <button
              type="button"
              className="btn-primary w-full"
              disabled={paying || insufficientBalance}
              onClick={handlePay}
            >
              {paying ? <span className="btn-spinner" /> : `Pay ₹${product.price.toLocaleString("en-IN")}`}
            </button>
          </>
        )}

        <div style={{ height: 24 }} />
      </div>
    </div>
  );
}
