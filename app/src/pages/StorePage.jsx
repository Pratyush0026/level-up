/**
 * StorePage.jsx
 * Route: /store
 * Browse the product catalog by category or brand; tapping a product
 * opens the checkout screen for that single item. Reachable from the
 * bottom nav's "Store" tab and from search ("store", "shop").
 */

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PackageSearch } from "lucide-react";
import { storeApi } from "../services/api";
import AppHeader from "../components/AppHeader";
import Navbar from "../components/Navbar";
import ProductCard from "../components/store/ProductCard";
import brandApple from "../assets/products/apple.svg";
import brandSamsung from "../assets/products/samsung.svg";
import brandGoogle from "../assets/products/google.svg";
import brandVivo from "../assets/products/vivo.svg";
import "./StorePage.css";

const BRAND_LOGOS = {
  apple: brandApple,
  samsung: brandSamsung,
  google: brandGoogle,
  vivo: brandVivo,
};

export default function StorePage() {
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedBrand, setSelectedBrand] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    setError("");

    storeApi
      .getProducts({ category: selectedCategory, brand: selectedBrand })
      .then((res) => {
        if (!res.success) {
          setError(res.message || "Couldn't load the store right now.");
          return;
        }
        setProducts(res.products || []);
        setCategories(res.categories || []);
        setBrands(res.brands || []);
      })
      .catch((err) => setError(err.message || "Couldn't load the store right now."))
      .finally(() => setLoading(false));
  }, [selectedCategory, selectedBrand]);

  const toggleBrand = (brandId) => {
    setSelectedBrand((current) => (current === brandId ? null : brandId));
  };

  return (
    <div className="store-root">
      <AppHeader />

      <div className="store-scroll">
        {/* Categories */}
        <p className="store-section-title">Shop by Categories</p>
        <div className="store-categories">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`store-chip ${selectedCategory === cat.id ? "is-active" : ""}`}
              onClick={() => setSelectedCategory(cat.id)}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Best buy grid */}
        <p className="store-section-title">Best buy</p>

        {error && <p className="store-error">{error}</p>}

        {loading ? (
          <div className="store-loader">
            <span className="btn-spinner" style={{ borderColor: "rgba(129,0,209,0.3)", borderTopColor: "#8100D1" }} />
          </div>
        ) : products.length === 0 ? (
          <div className="wallet-empty-state" style={{ margin: "24px 0" }}>
            <PackageSearch size={32} strokeWidth={1.5} style={{ marginBottom: 8, color: "var(--neutral-400)" }} />
            <p>No products in this category yet. Check back soon!</p>
          </div>
        ) : (
          <div className="store-product-grid">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onClick={() => navigate(`/store/checkout/${product.id}`)}
              />
            ))}
          </div>
        )}

        {/* Shop by brand */}
        <p className="store-section-title">Shop by Brand</p>
        <div className="store-brand-grid">
          {brands.map((brand) => (
            <button
              key={brand.id}
              type="button"
              className={`store-brand-tile ${selectedBrand === brand.id ? "is-active" : ""}`}
              onClick={() => toggleBrand(brand.id)}
            >
              <img src={BRAND_LOGOS[brand.id]} alt={brand.label} />
            </button>
          ))}
        </div>

        <div style={{ height: 24 }} />
      </div>

      <Navbar />
    </div>
  );
}
