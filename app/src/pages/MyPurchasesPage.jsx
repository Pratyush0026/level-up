/**
 * MyPurchasesPage.jsx
 * Route: /my-purchases
 * Profile tab's history of Store products bought with the wallet —
 * opened from the Profile screen's "My purchases" menu row.
 */

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ShoppingBag } from "lucide-react";
import { storeApi } from "../services/api";
import { resolveProductImage } from "../components/store/productImages";
import Navbar from "../components/Navbar";
import "./MyPurchasesPage.css";

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function MyPurchasesPage() {
  const navigate = useNavigate();
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    storeApi
      .getPurchases()
      .then((res) => {
        if (res.success) setPurchases(res.purchases || []);
      })
      .catch((err) => console.error("Failed to load purchases", err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mp-root">
      <div className="mp-scroll">
        <div className="mp-header">
          <button className="mp-back" onClick={() => navigate(-1)} aria-label="Go back">
            ←
          </button>
          <h2 className="mp-title">My purchases</h2>
          <div style={{ width: 36 }} />
        </div>

        {loading ? (
          <div className="wallet-loader" style={{ padding: "80px 0" }}>
            <span className="btn-spinner" style={{ borderColor: "rgba(129,0,209,0.3)", borderTopColor: "#8100D1" }} />
          </div>
        ) : purchases.length === 0 ? (
          <div className="wallet-empty-state" style={{ margin: "24px 0" }}>
            <ShoppingBag size={32} strokeWidth={1.5} style={{ marginBottom: 8, color: "var(--neutral-400)" }} />
            <p>Products you buy from the Store will show up here.</p>
            <button type="button" className="mp-browse-btn" onClick={() => navigate("/store")}>
              Browse Store
            </button>
          </div>
        ) : (
          <div className="mp-list">
            {purchases.map((purchase, i) => (
              <div key={purchase._id}>
                <div className="mp-row">
                  <div className="mp-image-wrap">
                    <img src={resolveProductImage(purchase.product.image)} alt={purchase.product.name} />
                  </div>
                  <div className="mp-body">
                    <p className="mp-item-name">
                      {purchase.product.name} {purchase.product.variant && `(${purchase.product.variant})`}
                    </p>
                    <p className="mp-item-brand">{purchase.product.brand}</p>
                    <p className="mp-item-date">{formatDate(purchase.createdAt)}</p>
                  </div>
                  <div className="mp-price-col">
                    <span className="mp-price">₹{purchase.amount.toLocaleString("en-IN")}</span>
                    <span className="mp-status">Purchased</span>
                  </div>
                </div>
                {i < purchases.length - 1 && <div className="mp-divider" />}
              </div>
            ))}
          </div>
        )}

        <div style={{ height: 24 }} />
      </div>

      <Navbar />
    </div>
  );
}
