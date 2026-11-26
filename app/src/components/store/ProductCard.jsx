import { resolveProductImage } from "./productImages";
import "./ProductCard.css";

const LOW_STOCK_THRESHOLD = 5;

export default function ProductCard({ product, onClick }) {
  return (
    <button type="button" className="product-card" onClick={onClick}>
      <div className="product-card__image-wrap">
        <img className="product-card__image" src={resolveProductImage(product.image)} alt={product.name} />
      </div>

      <div className="product-card__body">
        <p className="product-card__name">
          {product.name} ({product.variant})
        </p>
        <p className="product-card__brand">{product.brandLabel}</p>

        <div className="product-card__meta">
          <span className="product-card__rating">
            <span className="product-card__rating-dot" />
            {product.rating}
          </span>
          {product.stockLeft <= LOW_STOCK_THRESHOLD && (
            <span className="product-card__stock">Only {product.stockLeft} left</span>
          )}
        </div>

        <p className="product-card__discount">{product.discountPercent}% OFF</p>

        <div className="product-card__price-row">
          <span className="product-card__price-original">₹{product.originalPrice.toLocaleString("en-IN")}</span>
          <span className="product-card__price">₹{product.price.toLocaleString("en-IN")}</span>
        </div>
      </div>
    </button>
  );
}
