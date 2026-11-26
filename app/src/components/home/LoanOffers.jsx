import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { walletApi } from "../../services/api";
import { useAutoScrollCarousel } from "../../hooks/useAutoScrollCarousel";
import LoanOfferCard from "./LoanOfferCard";
import "./LoanOfferCard.css";
import "./LoanOffers.css";

export default function LoanOffers() {
  const navigate = useNavigate();
  const [offers, setOffers] = useState([]);

  useEffect(() => {
    walletApi
      .getLoanOffers()
      .then((res) => {
        if (res.success) setOffers(res.offers || []);
      })
      .catch((err) => console.error("Failed to load loan offers", err));
  }, []);

  const rowRef = useAutoScrollCarousel(offers.length);

  if (!offers.length) return null;

  const handleApply = (offer) => {
    navigate("/loan-detail", {
      state: { type: offer.type, maxAmount: offer.maxAmount },
    });
  };

  return (
    <section className="loan-offers">
      <h2 className="loan-offers__title">Loan offers</h2>

      <div className="loan-offers__row" ref={rowRef}>
        {offers.map((offer) => (
          <LoanOfferCard key={offer.id} offer={offer} onApply={handleApply} />
        ))}
      </div>
    </section>
  );
}
