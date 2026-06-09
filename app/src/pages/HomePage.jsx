import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { tasksApi, insightsApi } from "../services/api";
import Navbar from "../components/Navbar";
import CircleProgress from "../components/CircleProgress";
import "./HomePage.css";
import loopIcon from "../assets/loop-icon.svg"; // your path

// Get the previous month name dynamically (stories = last month's wrap)
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
function getPrevMonthName() {
  const d = new Date();
  d.setMonth(d.getMonth() - 1);
  return MONTHS[d.getMonth()];
}

export default function HomePage() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const name = user?.name?.split(" ")[0] || "User";
  const prevMonth = getPrevMonthName();

  // Dynamic States
  const [nextTask, setNextTask] = useState(null);
  const [energyScore, setEnergyScore] = useState(70);
  const [hiddenMoney, setHiddenMoney] = useState(3200);

  useEffect(() => {
    // Refresh user profile stats on mount
    refreshUser();

    // Fetch pending tasks
    tasksApi
      .getAll("pending")
      .then((res) => {
        if (res.success) {
          const pending = res.pending || {};
          const allPending = [
            ...(pending.today || []),
            ...(pending.week || []),
            ...(pending.later || []),
          ];
          if (allPending.length > 0) {
            // Sort by priority (descending)
            allPending.sort((a, b) => (b.priority || 0) - (a.priority || 0));
            setNextTask(allPending[0]);
          } else {
            setNextTask(null);
          }
        }
      })
      .catch((err) => console.error("Failed to load tasks", err));

    // Fetch monthly insights for energy score
    insightsApi
      .getMonthly()
      .then((res) => {
        if (res.success && res.insight?.energyScore) {
          setEnergyScore(res.insight.energyScore);
        }
      })
      .catch((err) => console.error(err));

    // Fetch hidden money
    insightsApi
      .getHiddenMoney()
      .then((res) => {
        if (res.success) {
          setHiddenMoney(res.totalFound || 0);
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
        {/* Top bar */}
        <div className="home-topbar">
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <h2 className="home-hi">Hi, {name}!</h2>
              {/* {user?.role === 'admin' && (
                <span className="home-admin-badge">ADMIN</span>
              )} */}
            </div>
            <p className="home-tagline">Let's make today count</p>
          </div>
          <div className="home-topbar-right">
            <button
              className="home-plus-btn"
              onClick={() => navigate("/benefits-plus")}
            >
              Join <span className="home-plus-text">PLUS+</span> 👑
            </button>
            <button
              className="home-bell-btn"
              onClick={() => navigate("/notifications")}
            >
              🔔
            </button>
          </div>
        </div>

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
        <div className="streak-bar">
          <span className="streak-fire">🔥</span>
          <span className="streak-text">
            <strong>{user?.currentStreak || 0}-day streak</strong>
          </span>
          <span className="streak-dot">•</span>
          <span className="streak-sub">Keep going!</span>
        </div>

        {/* Next best action */}
        <div className="section-header">
          <span className="section-icon">⚡</span>
          <span className="section-title">Next best action</span>
        </div>

        {nextTask ? (
          <div className="nba-card">
            <div className="nba-icon-wrap">
              <span style={{ fontSize: "28px" }}>🎯</span>
            </div>
            <div className="nba-body">
              <p className="nba-title">{nextTask.title}</p>
              <p className="nba-reward">Unlock +{nextTask.rewardAmount} pts</p>
              <div className="nba-time">
                <span className="nba-clock">🕐</span>
                <span>
                  Due &nbsp;<strong>{nextTask.dueDateLabel || "soon"}</strong>
                </span>
              </div>
            </div>
            <button
              className="nba-cta"
              onClick={() =>
                navigate("/complete-task", { state: { task: nextTask } })
              }
            >
              Complete ›
            </button>
          </div>
        ) : (
          <div
            className="nba-card nba-empty-card"
            style={{
              padding: "16px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              textAlign: "center",
              background: "#fff",
              borderRadius: "16px",
              border: "1px dashed var(--neutral-300)",
            }}
          >
            <span style={{ fontSize: "28px", marginBottom: "8px" }}>🎉</span>
            <p
              className="nba-title"
              style={{
                fontWeight: "700",
                color: "var(--neutral-700)",
                fontSize: "14px",
              }}
            >
              All caught up!
            </p>
            <p
              className="nba-reward"
              style={{
                fontSize: "12px",
                color: "var(--neutral-500)",
                marginTop: "4px",
              }}
            >
              You have completed all pending tasks for now.
            </p>
          </div>
        )}

        {/* Your Signals */}
        <div className="section-header">
          <span className="section-title">Your signals</span>
          <button className="view-all-btn">View all</button>
        </div>

        {/* Energy Index */}
        <div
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
        </div>

        {/* Work-Life Balance */}
        <div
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
        </div>

        {/* Hidden Money */}
        <div
          className="signal-card"
          onClick={() => navigate("/hidden-money")}
          style={{ cursor: "pointer" }}
        >
          <div className="signal-icon-wrap" style={{ background: "#FFF5EC" }}>
            <span style={{ fontSize: "20px" }}>👁️</span>
          </div>
          <div className="signal-body">
            <p className="signal-title">Hidden money</p>
            <p className="signal-stat">
              ₹{hiddenMoney.toLocaleString("en-IN")} found
            </p>
            <p className="signal-sub">Monthly leakage detected</p>
          </div>
          <button
            className="check-now-btn"
            onClick={(e) => {
              e.stopPropagation();
              navigate("/hidden-money");
            }}
          >
            Check now
          </button>
        </div>

        {/* Future You Preview */}
        <div className="section-header">
          <div className="section-sub-header">
            <span className="section-icon-diamond">✦</span>
            <span className="section-title">Future you preview</span>
            <p className="section-sub">See the impact of your choices</p>
          </div>
          <button
            className="view-all-btn section-sub-header"
            onClick={() => navigate("/future-you")}
          >
            View all
          </button>
        </div>

        <div
          className="future-grid"
          onClick={() => navigate("/future-you")}
          style={{ cursor: "pointer" }}
        >
          <div className="future-card future-current">
            <p className="future-card-title">Current path</p>
            <div className="future-graph-down">
              <svg viewBox="0 0 80 40" fill="none">
                <path
                  d="M4 8 L30 18 L55 30 L76 36"
                  stroke="#C084FC"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <path d="M66 28 L76 36 L68 37" fill="#C084FC" />
              </svg>
            </div>
            <ul className="future-list">
              <li>
                <span className="future-diamond" style={{ color: "#8100D1" }}>
                  ◆
                </span>{" "}
                Stagnant savings
              </li>
              <li>
                <span className="future-diamond" style={{ color: "#8100D1" }}>
                  ◆
                </span>{" "}
                Risk of burnout
              </li>
              <li>
                <span className="future-diamond" style={{ color: "#8100D1" }}>
                  ◆
                </span>{" "}
                Score at risk
              </li>
            </ul>
          </div>
          <div className="future-card future-optimized">
            <p className="future-card-title">Optimized path</p>
            <div className="future-graph-up">
              <svg viewBox="0 0 80 40" fill="none">
                <path
                  d="M4 36 L28 24 L55 14 L76 4"
                  stroke="#3DA16C"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <path d="M66 3 L76 4 L74 13" fill="#3DA16C" />
              </svg>
            </div>
            <ul className="future-list">
              <li>
                <span className="future-diamond" style={{ color: "#3DA16C" }}>
                  ◆
                </span>{" "}
                More savings unlocked
              </li>
              <li>
                <span className="future-diamond" style={{ color: "#3DA16C" }}>
                  ◆
                </span>{" "}
                Better work-life
              </li>
              <li>
                <span className="future-diamond" style={{ color: "#3DA16C" }}>
                  ◆
                </span>{" "}
                Score could soar 🚀
              </li>
            </ul>
          </div>
        </div>
        <button
          className="future-cta-btn"
          onClick={() => navigate("/future-you")}
        >
          ✦ See your AI prediction for 1 year →
        </button>

        {/* Quick Wallet */}
        <div className="section-header">
          <span className="section-title">Quick wallet</span>
          <button className="view-all-btn" onClick={() => navigate("/wallet")}>
            View wallet ›
          </button>
        </div>

        <div className="wallet-card">
          <div className="wallet-top">
            <div className="wallet-top-left">
              <div className="wallet-icon-wrap">
                <span>👛</span>
              </div>
              <div>
                <p className="wallet-amount">
                  ₹{(user?.wallet?.balance || 0).toLocaleString("en-IN")}{" "}
                  <span className="wallet-label">balance</span>
                </p>
                <p className="wallet-change">
                  Total saved: ₹
                  {(user?.wallet?.totalSaved || 0).toLocaleString("en-IN")}
                </p>
              </div>
            </div>
            <button
              className="wallet-add-btn"
              onClick={() => navigate("/wallet")}
            >
              + Add money
            </button>
          </div>
          <div className="wallet-bottom">
            <div className="wallet-mini-card">
              <div className="wmc-icon" style={{ background: "#FFF5EC" }}>
                📥
              </div>
              <p className="wmc-title">Auto deposit</p>
              <p className="wmc-val">
                ₹
                {(user?.wallet?.autoDeposit?.amount || 0).toLocaleString(
                  "en-IN",
                )}{" "}
                &nbsp;
                <span
                  className={`wmc-status ${user?.wallet?.autoDeposit?.enabled ? "active" : ""}`}
                >
                  {user?.wallet?.autoDeposit?.enabled ? "Active" : "Inactive"}
                </span>
              </p>
            </div>
            <div className="wallet-mini-card">
              <div className="wmc-icon" style={{ background: "#ECF5FD" }}>
                🎉
              </div>
              <p className="wmc-title">Cashback earned</p>
              <p className="wmc-val">
                ₹{(user?.wallet?.cashbackEarned || 0).toLocaleString("en-IN")}{" "}
                <span className="wmc-sub">Saved</span>
              </p>
            </div>
          </div>
        </div>

        {/* Month Wrapped */}

        <div
          className="wrapped-card"
          onClick={() => navigate("/stories")}
          style={{ cursor: "pointer" }}
        >
          <div className="wrapped-icon">
            <img src={loopIcon} alt="" aria-hidden="true" />
          </div>
          <div className="wrapped-body">
            <p className="wrapped-title">{prevMonth} Wrapped Up</p>
            <p className="wrapped-sub">See your monthly report</p>
          </div>
          <button
            className="wrapped-btn"
            onClick={(e) => {
              e.stopPropagation();
              navigate("/stories");
            }}
          >
            Check out
          </button>
        </div>

        <div style={{ height: 24 }} />
      </div>

      <Navbar />
    </div>
  );
}
