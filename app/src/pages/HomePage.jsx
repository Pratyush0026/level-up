import { useState, useEffect } from "react";
import { useNavigate, useSearchParams, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { insightsApi, notificationApi, feedbackApi } from "../services/api";
import WelcomeBenefitsSheet from "../components/onboarding/WelcomeBenefitsSheet";
import FeedbackModal from "../components/feedback/FeedbackModal";
import GreetingHeader from "../components/home/GreetingHeader";
import SmartSearchBar from "../components/home/SmartSearchBar";
import PersonalizedBenefits from "../components/home/PersonalizedBenefits";
import HomeContentTabs from "../components/home/HomeContentTabs";
import NextBestAction from "../components/home/NextBestAction";
import CouponsForYou from "../components/home/CouponsForYou";
import LoanOffers from "../components/home/LoanOffers";
import ExpiringSoon from "../components/home/ExpiringSoon";
import QuickActions from "../components/home/QuickActions";
import EnergyTip from "../components/home/EnergyTip";
import QuickWallet from "../components/home/QuickWallet";
import MissedSavings from "../components/home/MissedSavings";
import MonthWrapped from "../components/home/MonthWrapped";
import FutureYouPreview from "../components/home/FutureYouPreview";
import MoneyAssistantCard from "../components/home/MoneyAssistantCard";
import LoanQuickCards from "../components/home/LoanQuickCards";
import LoanTrackingCard from "../components/home/LoanTrackingCard";
import MoneyQuickActions from "../components/home/MoneyQuickActions";
import MoneyRecommendations from "../components/home/MoneyRecommendations";
import FileITRCard from "../components/home/FileITRCard";
import WellnessSection from "../components/home/WellnessSection";
import Navbar from "../components/Navbar";
import CircleProgress from "../components/CircleProgress";
import "./HomePage.css";

const VALID_TABS = ["all", "money", "offers", "wellness"];

export default function HomePage() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const name = user?.name?.split(" ")[0] || "User";


  const tabParam = searchParams.get("tab");
  const activeTab = VALID_TABS.includes(tabParam) ? tabParam : "all";

  const handleTabChange = (tab) => {
    setSearchParams(tab === "all" ? {} : { tab });
  };

  const [energyScore, setEnergyScore] = useState(70);
  const [hasUnreadNotifications, setHasUnreadNotifications] = useState(false);

  // Show the "Welcome to Hamara Benefits" sheet once, right after a brand
  // new user finishes onboarding — OnboardingPage navigates here with this
  // nav state. Onboarding (and the preferences screen within it) is only
  // ever shown to new signups, never nudged onto existing accounts.
  const [welcomeSheetVariant, setWelcomeSheetVariant] = useState(() =>
    location.state?.showWelcomeSheet === "new" ? "new" : null
  );

  useEffect(() => {
    refreshUser();

    insightsApi
      .getMonthly()
      .then((res) => {
        if (res.success && res.insight?.energyScore) {
          setEnergyScore(res.insight.energyScore);
        }
      })
      .catch((err) => console.error(err));


    notificationApi
      .getAll()
      .then((res) => {
        if (res.success) setHasUnreadNotifications((res.data || []).some((n) => !n.isRead));
      })
      .catch((err) => console.error(err));
  }, [refreshUser]);

  // showFeedback: StoriesPage navigates here right as the monthly Wrapped
  // recap ends; the popup itself appears 2s after landing (not instantly)
  // so it doesn't feel like a jarring interruption. Checked against the
  // server (not just "did we see the flag") since the once-a-month limit
  // is enforced there — if they've already submitted this month (e.g. via
  // Profile > Feedback earlier), this silently does nothing.
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);

  // Clears both one-shot nav flags so a back navigation or refresh on
  // /home doesn't re-trigger the welcome sheet or the feedback prompt.
  useEffect(() => {
    let feedbackTimer = null;

    if (location.state?.showFeedback) {
      feedbackTimer = setTimeout(() => {
        feedbackApi
          .getStatus()
          .then((res) => {
            if (res.success && !res.hasSubmittedThisMonth) setShowFeedbackModal(true);
          })
          .catch((err) => console.error("Failed to check feedback status", err));
      }, 2000);
    }
    if (location.state?.showWelcomeSheet === "new" || location.state?.showFeedback) {
      navigate(location.pathname, { replace: true, state: {} });
    }

    return () => clearTimeout(feedbackTimer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleWelcomeProceed = () => {
    setWelcomeSheetVariant(null);
  };


  // Compute breakdown points
  const scoreBreakdown = user?.lifeScoreBreakdown || {
    work: 0,
    recognition: 0,
    benefits: 0,
    wellness: 0,
  };

  return (
    <div className="home-root">
      <div className="home-scroll">
        {/* Hero — greeting, smart search, personalized benefits */}
        <div className="home-hero">
          <GreetingHeader
            name={name}
            avatarUrl={user?.avatar}
            hasUnreadNotifications={hasUnreadNotifications}
            onNotificationClick={() => navigate("/notifications")}
            onProfileClick={() => navigate("/profile")}
          />
          <SmartSearchBar />
          <PersonalizedBenefits />
        </div>

        <HomeContentTabs activeTab={activeTab} onTabChange={handleTabChange} />

        {activeTab === "money" ? (
          <>
            <MoneyAssistantCard />
            <LoanQuickCards />
            <LoanTrackingCard />
            <MoneyQuickActions />
            <MoneyRecommendations />
            <QuickWallet />
            <MissedSavings />
            <FileITRCard />
          </>
        ) : activeTab === "offers" ? (
          <>
            <CouponsForYou />
            <ExpiringSoon />
          </>
        ) : activeTab === "wellness" ? (
          <WellnessSection />
        ) : (
          <>
        <NextBestAction />
      
        <MonthWrapped />
          <QuickWallet />
        <MissedSavings />
        <FutureYouPreview />
        <CouponsForYou />

        <LoanOffers />
        <ExpiringSoon />
        <QuickActions />

        {/* Life Score Card */}
       {/* <div className="ls-card">
          <div className="ls-card-left">
            <div className="ls-card-label">
              Life score &nbsp;<span className="ls-info-btn">ℹ</span>
            </div>
            <div className="ls-card-num">
              {user?.lifeScore || 0} <span className="ls-up-arrow">↑</span>
            </div>
            <div className="ls-card-week">
              Streaks &amp; Tasks &nbsp;<span>active</span>
            </div>
            <div className="ls-card-rank">
              ✦ {user?.lifeScoreRank || "Top percentile in your company"}
            </div>
          </div>
          <div className="ls-card-right">
            {[
              { icon: "🎯", label: "Work", val: scoreBreakdown.work, max: 400 },
              {
                icon: "⭐",
                label: "Recognition",
                val: scoreBreakdown.recognition,
                max: 250,
              },
              {
                icon: "🎁",
                label: "Benefits",
                val: scoreBreakdown.benefits,
                max: 200,
              },
            ].map((r) => (
              <div key={r.label} className="ls-row">
                <div className="ls-row-icon-fallback">
                  <span style={{ fontSize: "12px" }}>{r.icon}</span>
                </div>
                <div className="ls-row-info">
                  <span className="ls-row-label">{r.label}</span>
                  <span className="ls-row-val">
                    {r.val}
                    <span className="ls-row-max">/{r.max}</span>
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>*/}

        <EnergyTip />


        {/* Streak bar */}
        {/* <div className="streak-bar">
          <span className="streak-fire">🔥</span>
          <span className="streak-text">
            <strong>{user?.currentStreak || 0}-day streak</strong>
          </span>
          <span className="streak-dot">•</span>
          <span className="streak-sub">Keep going!</span>
        </div> */}

        {/* Your Signals */}
        {/* <div className="section-header">
          <span className="section-title">Your signals</span>
          <button className="view-all-btn">View all</button>
        </div> */}

        {/* Energy Index */}
        {/* <div
          className="signal-card"
          onClick={() => navigate("/energy-index")}
          style={{ cursor: "pointer" }}
        >
          <div className="signal-icon-wrap" style={{ background: "#F1F9F3" }}>
            <span style={{ fontSize: "20px" }}>⚡</span>
          </div>
          <div className="signal-body">
            <p className="signal-title">Energy index</p>
            <p className="signal-stat">
              {energyScore}% <span className="signal-badge good">● Good</span>
            </p>
            <p className="signal-sub">Keep going!</p>
          </div>
          <CircleProgress
            value={energyScore}
            size={56}
            stroke={5}
            color="#3DA16C"
            trackColor="#E8F5EE"
            label={`${energyScore}%`}
          />
        </div> */}

        {/* Work-Life Balance */}
        {/* <div
          className="signal-card"
          onClick={() => navigate("/work-life")}
          style={{ cursor: "pointer" }}
        >
          <div className="signal-icon-wrap" style={{ background: "#ECF5FD" }}>
            <span style={{ fontSize: "20px" }}>⚖️</span>
          </div>
          <div className="signal-body">
            <p className="signal-title">Work-Life balance</p>
            <p className="signal-stat">
              8.2<span style={{ fontSize: "11px" }}>/10</span>{" "}
              <span className="signal-badge balanced">● Balanced</span>
            </p>
            <p className="signal-sub">Great balance! Keep it up</p>
          </div>
          <CircleProgress
            value={82}
            size={56}
            stroke={5}
            color="#539CEC"
            trackColor="#EAF3FD"
            label="8.2"
          />
        </div> */}


        {/* Quick Wallet */}
      

       

        <div style={{ height: 24 }} />
          </>
        )}
      </div>

      <Navbar />

      {welcomeSheetVariant && (
        <WelcomeBenefitsSheet
          variant={welcomeSheetVariant}
          onProceed={handleWelcomeProceed}
        />
      )}

      {showFeedbackModal && (
        <FeedbackModal
          onClose={() => setShowFeedbackModal(false)}
          onSubmitted={() => setShowFeedbackModal(false)}
        />
      )}
    </div>
  );
}
