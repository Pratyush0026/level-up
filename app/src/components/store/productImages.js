/**
 * productImages.js
 * Maps a product/brand's `image` key (sent by the backend catalog — see
 * store.controller.js) to a locally-imported asset, same pattern as
 * CouponsForYou.jsx's BRAND_LOGOS. Every Apple product shares one
 * placeholder for now — drop in per-product exported images later by
 * adding more keys here, no component changes needed.
 */

import appleProduct from "../../assets/products/apple-placeholder.svg";
import samsungProduct from "../../assets/products/samsung-placeholder.svg";
import googleProduct from "../../assets/products/google-placeholder.svg";
import vivoProduct from "../../assets/products/vivo-placeholder.svg";

export const PRODUCT_IMAGES = {
  apple: appleProduct,
  samsung: samsungProduct,
  google: googleProduct,
  vivo: vivoProduct,
};

export function resolveProductImage(imageKey) {
  return PRODUCT_IMAGES[imageKey] || appleProduct;
}
