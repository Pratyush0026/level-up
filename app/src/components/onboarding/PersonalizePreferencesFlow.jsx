import { useState } from "react";
import { PiggyBank, Landmark, TrendingUp, Compass } from "lucide-react";
import "./PersonalizePreferencesFlow.css";

import fitnessIcon from "../../assets/icons/pref-fitness-gym.svg";
import foodIcon from "../../assets/icons/pref-food-drinks.svg";
import wellnessIcon from "../../assets/icons/pref-mental-wellness.svg";
import healthIcon from "../../assets/icons/pref-health-insurance.svg";
import shoppingIcon from "../../assets/icons/pref-shopping.svg";
import travelIcon from "../../assets/icons/pref-travel.svg";
import fitnessIconActive from "../../assets/icons/pref-fitness-gym-active.svg";
import foodIconActive from "../../assets/icons/pref-food-drinks-active.svg";

// Only two active-state (white, for the filled-indigo selected chip) icons
// exist so far — alternate them across all six chips until the rest are
// exported from Figma under their own pref-*-active.svg filenames.
const ACTIVE_ICONS = [fitnessIconActive, foodIconActive];

// Keep in sync with CATEGORY_OPTIONS in backend/src/controllers/benefits.controller.js —
// that's what offers/coupons are actually scored against.
const CATEGORY_OPTIONS = [
  { id: "fitness", label: "Fitness & gym", icon: fitnessIcon },
  { id: "food", label: "Food & drinks", icon: foodIcon },
  { id: "wellness", label: "Mental wellness", icon: wellnessIcon },
  { id: "health", label: "Health insurance", icon: healthIcon },
  { id: "shopping", label: "Shopping", icon: shoppingIcon },
  { id: "travel", label: "Travel", icon: travelIcon },
].map((option, index) => ({ ...option, activeIcon: ACTIVE_ICONS[index % ACTIVE_ICONS.length] }));

// Keep in sync with FINANCIAL_GOAL_OPTIONS in benefits.controller.js.
const FINANCIAL_GOAL_OPTIONS = [
  { id: "save_more", label: "Save more each month", Icon: PiggyBank },
  { id: "pay_off_loans", label: "Pay off loans/EMIs faster", Icon: Landmark },
  { id: "grow_investments", label: "Grow my investments", Icon: TrendingUp },
  { id: "exploring", label: "Just exploring for now", Icon: Compass },
];

/**
 * Two-step personalization flow: pick benefit categories, then a primary
 * financial goal. Used both as the final step of onboarding (new users)
 * and standalone at /preferences (existing users who haven't set this yet).
 */
export default function PersonalizePreferencesFlow({ onComplete }) {
  const [phase, setPhase] = useState("categories"); // 'categories' | 'goal'
  const [categories, setCategories] = useState([]);
  const [financialGoal, setFinancialGoal] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const toggleCategory = (id) => {
    setCategories((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  };

  const handleCategoriesContinue = () => {
    if (categories.length === 0) return;
    setPhase("goal");
  };

  const handleGoalContinue = async () => {
    if (!financialGoal || submitting) return;
    setSubmitting(true);
    try {
      await onComplete({ categories, financialGoal });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="ppf-root">
      {phase === "categories" ? (
        <div className="ppf-screen">
          <div className="ppf-header">
            <h1 className="ppf-title">
              Let's <span className="ppf-accent">personalize</span> your
              experience
            </h1>
            <p className="ppf-subtitle">
              Select for recommendations as per your preferences.
            </p>
          </div>

          <div className="ppf-chip-grid">
            {CATEGORY_OPTIONS.map((option) => {
              const selected = categories.includes(option.id);
              return (
                <button
                  key={option.id}
                  type="button"
                  className={`ppf-chip ${selected ? "is-selected" : ""}`}
                  onClick={() => toggleCategory(option.id)}
                  aria-pressed={selected}
                >
                  <img
                    className="ppf-chip__icon"
                    src={selected ? option.activeIcon : option.icon}
                    alt=""
                  />
                  <span>{option.label}</span>
                </button>
              );
            })}
          </div>

          {categories.length > 0 && (
            <div className="ppf-footer">
              <button
                type="button"
                className="ppf-continue"
                onClick={handleCategoriesContinue}
              >
                Continue
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="ppf-screen">
          <div className="ppf-header">
            <h1 className="ppf-title">
              What's your <span className="ppf-accent">#1 financial goal</span>?
            </h1>
            <p className="ppf-subtitle">
              We'll tailor tips and benefits around this.
            </p>
          </div>

          <div className="ppf-goal-list">
            {FINANCIAL_GOAL_OPTIONS.map(({ id, label, Icon }) => {
              const selected = financialGoal === id;
              return (
                <button
                  key={id}
                  type="button"
                  className={`ppf-goal-row ${selected ? "is-selected" : ""}`}
                  onClick={() => setFinancialGoal(id)}
                  aria-pressed={selected}
                >
                  <span className="ppf-goal-row__icon">
                    <Icon size={18} />
                  </span>
                  <span className="ppf-goal-row__label">{label}</span>
                </button>
              );
            })}
          </div>

          {financialGoal && (
            <div className="ppf-footer">
              <button
                type="button"
                className={`ppf-continue ${submitting ? "loading" : ""}`}
                onClick={handleGoalContinue}
                disabled={submitting}
              >
                {submitting ? <span className="btn-spinner" /> : "Continue"}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
