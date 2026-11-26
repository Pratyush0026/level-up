import { useState } from "react";
import WellnessCheckIn from "./WellnessCheckIn";
import EnergyTrend from "./EnergyTrend";
import HealthBenefitsCarousel from "./HealthBenefitsCarousel";
import HealthCheckupCard from "./HealthCheckupCard";
import WellnessRecommendations from "./WellnessRecommendations";

// Owns the hand-off between the top two sections: EnergyTrend loads its
// own data on mount, then WellnessCheckIn's fresh post-submit trend flows
// straight in here so the chart updates immediately without a redundant
// refetch.
export default function WellnessSection() {
  const [trend, setTrend] = useState(null);

  return (
    <>
      <WellnessCheckIn onCheckedIn={setTrend} />
      <EnergyTrend initialTrend={trend} />
      <HealthBenefitsCarousel />
      <HealthCheckupCard />
      <WellnessRecommendations />
    </>
  );
}
