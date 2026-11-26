import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import WelcomePage from "./pages/WelcomePage";
import LoginPage from "./pages/LoginPage";
import OtpPage from "./pages/OtpPage";
import RegisterPage from "./pages/RegisterPage";
import OnboardingPage from "./pages/OnboardingPage";
import PreferencesPage from "./pages/PreferencesPage";
import HomePage from "./pages/HomePage";
import ProfilePage from "./pages/ProfilePage";
import ProgressPage from "./pages/ProgressPage";
import WalletPage from "./pages/WalletPage";
import HiddenMoneyPage from "./pages/HiddenMoneyPage";
import BenefitsPlusPage from "./pages/BenefitsPlusPage";
import PersonalizedBenefitsPage from "./pages/PersonalizedBenefitsPage";
import ExpiringSoonPage from "./pages/ExpiringSoonPage";
import GoldSilverTrackingPage from "./pages/GoldSilverTrackingPage";
import TaxFilingPage from "./pages/TaxFilingPage";
import EnergyIndexPage from "./pages/EnergyIndexPage";
import WorkLifePage from "./pages/WorkLifePage";
import NotificationsPage from "./pages/NotificationsPage";
import CompleteTaskPage from "./pages/CompleteTaskPage";
import TaskDetailPage from "./pages/TaskDetailPage";
import LoanOffersPage from "./pages/LoanOffersPage";
import LoanDetailPage from "./pages/LoanDetailPage";
import LoanTrackingPage from "./pages/LoanTrackingPage";
import LoanForeclosureSuccessPage from "./pages/LoanForeclosureSuccessPage";
import ComingSoonPage from "./pages/ComingSoonPage";
import StoriesPage from "./pages/StoriesPage";
import FutureYouPage from "./pages/FutureYouPage";
import RewardsPage from "./pages/RewardsPage";
import StorePage from "./pages/StorePage";
import CheckoutPage from "./pages/CheckoutPage";
import MyPurchasesPage from "./pages/MyPurchasesPage";
import LeaderboardPage from "./pages/LeaderboardPage";
import AvailedBenefitsPage from "./pages/AvailedBenefitsPage";
import FinancialAgentSheet from "./components/financial-agent/FinancialAgentSheet";
import AIFloater from "./components/AIFloater";

function Guard({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}

// Onboarding must only ever be shown to users who haven't finished it yet.
// Unlike the other routes, /onboarding previously had no gating at all, so
// any navigation that landed a logged-in user here directly (back/forward,
// a stale link, a restored PWA tab) would show it even to fully onboarded
// employees. Checked off the `user` object itself (not the AuthContext
// `isNewUser` state) since `user` is hydrated synchronously from
// localStorage on load, while `isNewUser` briefly defaults to false until
// the /users/me check resolves — using `user` avoids that race.
function OnboardingGuard({ children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  const needsOnboarding = user.isNewUser && !user.onboardingCompleted;
  return needsOnboarding ? children : <Navigate to="/home" replace />;
}

// /preferences is the personalization step of the first-run flow — reached
// only from within OnboardingPage for brand-new signups. Same gating as
// OnboardingGuard above so it can't be reached (e.g. via a direct URL or a
// stale link) by a user who has already completed onboarding.
function PreferencesGuard({ children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  const needsPreferences = user.isNewUser && !user.onboardingCompleted;
  return needsPreferences ? children : <Navigate to="/home" replace />;
}

const NAVBAR_ROUTES = ["/home", "/store", "/rewards", "/progress", "/wallet"];

function AppRoutes() {
  const { user, isNewUser } = useAuth();
  const location = useLocation();
  const showFloater = NAVBAR_ROUTES.includes(location.pathname);
  return (
    <div className="app-shell">
      <Routes>
        <Route
          path="/"
          element={
            user ? (
              isNewUser ? (
                <Navigate to="/onboarding" replace />
              ) : (
                <Navigate to="/home" replace />
              )
            ) : (
              <Navigate to="/welcome" replace />
            )
          }
        />
        <Route path="/welcome" element={<WelcomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/otp" element={<OtpPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route
          path="/onboarding"
          element={
            <OnboardingGuard>
              <OnboardingPage />
            </OnboardingGuard>
          }
        />
        <Route
          path="/preferences"
          element={
            <PreferencesGuard>
              <PreferencesPage />
            </PreferencesGuard>
          }
        />
        <Route
          path="/home"
          element={
            <Guard>
              <HomePage />
            </Guard>
          }
        />
        <Route
          path="/progress"
          element={
            <Guard>
              <ProgressPage />
            </Guard>
          }
        />
        <Route
          path="/wallet"
          element={
            <Guard>
              <WalletPage />
            </Guard>
          }
        />
        <Route
          path="/profile"
          element={
            <Guard>
              <ProfilePage />
            </Guard>
          }
        />
        <Route
          path="/hidden-money"
          element={
            <Guard>
              <HiddenMoneyPage />
            </Guard>
          }
        />
        <Route
          path="/availed-benefits"
          element={
            <Guard>
              <AvailedBenefitsPage />
            </Guard>
          }
        />
        <Route
          path="/benefits-plus"
          element={
            <Guard>
              <BenefitsPlusPage />
            </Guard>
          }
        />
        <Route
          path="/personalized-benefits"
          element={
            <Guard>
              <PersonalizedBenefitsPage />
            </Guard>
          }
        />
        <Route
          path="/expiring-soon"
          element={
            <Guard>
              <ExpiringSoonPage />
            </Guard>
          }
        />
        <Route
          path="/gold-silver"
          element={
            <Guard>
              <GoldSilverTrackingPage />
            </Guard>
          }
        />
        <Route
          path="/tax-filing"
          element={
            <Guard>
              <TaxFilingPage />
            </Guard>
          }
        />
        <Route
          path="/energy-index"
          element={
            <Guard>
              <EnergyIndexPage />
            </Guard>
          }
        />
        <Route
          path="/work-life"
          element={
            <Guard>
              <WorkLifePage />
            </Guard>
          }
        />
        <Route
          path="/notifications"
          element={
            <Guard>
              <NotificationsPage />
            </Guard>
          }
        />
        <Route
          path="/complete-task"
          element={
            <Guard>
              <CompleteTaskPage />
            </Guard>
          }
        />
        <Route
          path="/task-detail"
          element={
            <Guard>
              <TaskDetailPage />
            </Guard>
          }
        />
        <Route path="/loan-offers" element={<LoanOffersPage />} />
        <Route path="/loan-detail" element={<LoanDetailPage />} />
        <Route path="/loan-tracking" element={<LoanTrackingPage />} />
        <Route path="/loan-foreclosure-success" element={<LoanForeclosureSuccessPage />} />
        <Route
          path="/coming-soon"
          element={
            <Guard>
              <ComingSoonPage />
            </Guard>
          }
        />
        <Route
          path="/stories"
          element={
            <Guard>
              <StoriesPage />
            </Guard>
          }
        />
        <Route
          path="/future-you"
          element={
            <Guard>
              <FutureYouPage />
            </Guard>
          }
        />
        <Route
          path="/rewards"
          element={
            <Guard>
              <RewardsPage />
            </Guard>
          }
        />
        <Route
          path="/store"
          element={
            <Guard>
              <StorePage />
            </Guard>
          }
        />
        <Route
          path="/store/checkout/:productId"
          element={
            <Guard>
              <CheckoutPage />
            </Guard>
          }
        />
        <Route
          path="/my-purchases"
          element={
            <Guard>
              <MyPurchasesPage />
            </Guard>
          }
        />
        <Route
          path="/leaderboard"
          element={
            <Guard>
              <LeaderboardPage />
            </Guard>
          }
        />
      </Routes>

      {user && showFloater && <AIFloater />}
      {user && <FinancialAgentSheet />}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}
