import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { insightsApi } from "../services/api";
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
import Navbar from "../components/Navbar";
import CircleProgress from "../components/CircleProgress";
import "./HomePage.css";

export default function HomePage() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const name = user?.name?.split(" ")[0] || "User";

  // Dynamic States
  const [activeTab, setActiveTab] = useState("all");
  const [energyScore, setEnergyScore] = useState(70);

  useEffect(() => {
    // Refresh user profile stats on mount
    refreshUser();

    // Fetch monthly insights for energy score
    insightsApi
      .getMonthly()
      .then((res) => {
        if (res.success && res.insight?.energyScore) {
          setEnergyScore(res.insight.energyScore);
        }
      })
      .catch((err) => console.error(err));
  }, [refreshUser]);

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
            onNotificationClick={() => navigate("/notifications")}
            onProfileClick={() => navigate("/profile")}
          />
          <SmartSearchBar />
          <PersonalizedBenefits />
        </div>

        <HomeContentTabs activeTab={activeTab} onTabChange={setActiveTab} />

        <NextBestAction />
        <CouponsForYou />
        <LoanOffers />
        <ExpiringSoon />
        <QuickActions />
        <EnergyTip />

        {/* Life Score Card */}
        <div className="ls-card">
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
        </div>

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

        <FutureYouPreview />

        {/* Quick Wallet */}
        <QuickWallet />
        <MissedSavings />

        {/* Month Wrapped */}
        <MonthWrapped />

        <div style={{ height: 24 }} />
      </div>

      <Navbar />
    </div>
  );
}
