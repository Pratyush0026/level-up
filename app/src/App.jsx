import { Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import LoginPage from "./pages/LoginPage";
import OtpPage from "./pages/OtpPage";
import RegisterPage from "./pages/RegisterPage";
import OnboardingPage from "./pages/OnboardingPage";
import HomePage from "./pages/HomePage";
import ProfilePage from "./pages/ProfilePage";
import ProgressPage from "./pages/ProgressPage";
import WalletPage from "./pages/WalletPage";
import HiddenMoneyPage from "./pages/HiddenMoneyPage";
import BenefitsPlusPage from "./pages/BenefitsPlusPage";
import PersonalizedBenefitsPage from "./pages/PersonalizedBenefitsPage";
import EnergyIndexPage from "./pages/EnergyIndexPage";
import WorkLifePage from "./pages/WorkLifePage";
import NotificationsPage from "./pages/NotificationsPage";
import CompleteTaskPage from "./pages/CompleteTaskPage";
import TaskDetailPage from "./pages/TaskDetailPage";
import LoanOffersPage from "./pages/LoanOffersPage";
import LoanDetailPage from "./pages/LoanDetailPage";
import StoriesPage from "./pages/StoriesPage";
import FutureYouPage from "./pages/FutureYouPage";
import RewardsPage from "./pages/RewardsPage";
import LeaderboardPage from "./pages/LeaderboardPage";

function Guard({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}

function AppRoutes() {
  const { user, isNewUser } = useAuth();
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
              <Navigate to="/login" replace />
            )
          }
        />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/otp" element={<OtpPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/onboarding" element={<OnboardingPage />} />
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
          path="/leaderboard"
          element={
            <Guard>
              <LeaderboardPage />
            </Guard>
          }
        />
      </Routes>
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
