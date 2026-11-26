/**
 * PreferencesPage.jsx
 * Route: /preferences
 * Standalone version of the onboarding personalization screen, for
 * accounts that existed before this feature shipped — reached by tapping
 * "Proceed to benefits" on the existing-user WelcomeBenefitsSheet.
 */
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import PersonalizePreferencesFlow from "../components/onboarding/PersonalizePreferencesFlow";

export default function PreferencesPage() {
  const navigate = useNavigate();
  const { savePreferences } = useAuth();

  const handleComplete = async ({ categories, financialGoal }) => {
    try {
      await savePreferences({ categories, financialGoal });
    } catch (err) {
      console.error("Failed to save preferences", err);
    }
    navigate("/home", { replace: true });
  };

  return <PersonalizePreferencesFlow onComplete={handleComplete} />;
}
