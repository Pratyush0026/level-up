import "./HomeContentTabs.css";

// ── Icon imports — drop your Figma SVGs into src/assets/icons/ ──
import tabAllIcon from "../../assets/icons/tab-all.svg";
import tabMoneyIcon from "../../assets/icons/tab-money.svg";
import tabOffersIcon from "../../assets/icons/tab-offers.svg";
import tabWellnessIcon from "../../assets/icons/tab-wellness.svg";
import tabMoneyActiveIcon from "../../assets/icons/money-active.svg";
import tabOffersActiveIcon from "../../assets/icons/offer-active.svg";
import tabWellnessActiveIcon from "../../assets/icons/wellness-active.svg";

const TABS = [
  { id: "all", label: "All", icon: tabAllIcon },
  { id: "money", label: "Money", icon: tabMoneyActiveIcon, activeIcon: tabMoneyActiveIcon },
  { id: "offers", label: "Offers", icon: tabOffersIcon, activeIcon: tabOffersActiveIcon },
  { id: "wellness", label: "Wellness", icon: tabWellnessIcon, activeIcon: tabWellnessActiveIcon },
];

export default function HomeContentTabs({ activeTab, onTabChange }) {
  return (
    <nav className="home-content-tabs">
      {TABS.map((tab) => {
        const isActive = tab.id === activeTab;
        const icon = isActive && tab.activeIcon ? tab.activeIcon : tab.icon;
        return (
          <button
            key={tab.id}
            type="button"
            className={`home-content-tabs__item ${isActive ? "is-active" : ""}`}
            onClick={() => onTabChange(tab.id)}
          >
            <img className="home-content-tabs__icon" src={icon} alt="" />
            <span className="home-content-tabs__label">{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
