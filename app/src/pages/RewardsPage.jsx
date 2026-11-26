/**
 * RewardsPage.jsx
 * Route: /rewards
 * Shows reward balance, leaderboard preview, badge journey,
 * subscription redemptions, and how-it-works explainer.
 */

import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { rewardsApi } from "../services/api";
import AppHeader from "../components/AppHeader";
import Navbar from "../components/Navbar";
import "./RewardsPage.css";

// ── Icon imports — drop your SVGs into src/assets/icons/ ──
import coinIcon from "../assets/icons/coin.svg";
import trophyIcon from "../assets/icons/trophy.svg";
import medalGoldIcon from "../assets/icons/medal-gold.svg";
import medalSilverIcon from "../assets/icons/medal-silver.svg";
import medalBronzeIcon from "../assets/icons/medal-bronze.svg";
import badgeAchieverIcon from "../assets/icons/badge-achiever.png";
import badgeTrailblazerIcon from "../assets/icons/badge-trailblazer.png";
import badgePerformerIcon from "../assets/icons/badge-performer.png";
import spotifyIcon from "../assets/icons/spotify.svg";
import zee5Icon from "../assets/icons/zee5.svg";
import youtubeIcon from "../assets/icons/youtube.svg";
import swiggyIcon from "../assets/icons/swiggy.svg";
import earnIcon from "../assets/icons/earn-points.svg";
import redeemIcon from "../assets/icons/redeem-points.svg";
import enjoyIcon from "../assets/icons/enjoy-benefits.svg";

import piggyBankIcon from "../assets/icons/pig-icon.svg";

// ── Helpers ──────────────────────────────────────────────
const POINTS_TO_RUPEES = (pts) => (pts / 100).toLocaleString("en-IN");

const MEDAL_ICON = { 1: medalGoldIcon, 2: medalSilverIcon, 3: medalBronzeIcon };

const SUBSCRIPTIONS = [
  {
    id: "spotify",
    icon: spotifyIcon,
    name: "Spotify premium",
    duration: "1 month",
    cost: 650,
  },
  {
    id: "zee5",
    icon: zee5Icon,
    name: "Zee5 premium",
    duration: "1 month",
    cost: 450,
  },
  {
    id: "youtube",
    icon: youtubeIcon,
    name: "Youtube premium",
    duration: "1 month",
    cost: 750,
  },
  {
    id: "swiggy",
    icon: swiggyIcon,
    name: "Swiggy one",
    duration: "3 months",
    cost: 200,
  },
];

const BADGES = [
  {
    id: "achiever",
    icon: badgeAchieverIcon,
    label: "Achiever",
    pointThreshold: 0,
  },
  {
    id: "trailblazer",
    icon: badgeTrailblazerIcon,
    label: "Trailblazer",
    pointThreshold: 500,
  },
  {
    id: "performer",
    icon: badgePerformerIcon,
    label: "Performer",
    pointThreshold: 1500,
  },
];

const HOW_IT_WORKS = [
  { icon: earnIcon, title: "Earn points", sub: "Complete tasks, earn rewards" },
  { icon: redeemIcon, title: "Redeem points", sub: "Choose rewards you love" },
  { icon: enjoyIcon, title: "Enjoy benefits", sub: "Save more, get more" },
];

// ── Sub-components ──────────────────────────────────────

function LeaderboardRow({ rank, entry, isYou }) {
  return (
    <div className={`lb-row ${isYou ? "lb-row--you" : ""}`}>
      <span className="lb-rank">{rank}.</span>
      {rank <= 3 ? (
        <img src={MEDAL_ICON[rank]} alt={`rank ${rank}`} className="lb-medal" />
      ) : (
        <div className="lb-avatar-wrap">
          {entry.avatar ? (
            <img src={entry.avatar} alt={entry.name} className="lb-avatar" />
          ) : (
            <div className="lb-avatar-placeholder">
              {entry.name?.[0] ?? "?"}
            </div>
          )}
        </div>
      )}
      <div className="lb-info">
        <p className="lb-name">{isYou ? "You" : entry.name}</p>
        <p className="lb-dept">{entry.department}</p>
      </div>
      <span className={`lb-score ${isYou ? "lb-score--you" : ""}`}>
        {entry.lifeScore}
      </span>
    </div>
  );
}

function BadgeJourneyCard({ earnedBadges }) {
  return (
    <div className="badge-card">
      <div className="badge-card-header">
        <p className="badge-card-title">Your badge journey</p>
        {/* <button className="view-all-btn">View all &rsaquo;</button> */}
      </div>

      <div className="badge-track">
        {BADGES.map((badge, idx) => {
          const earned = earnedBadges.includes(badge.id);
          const isLast = idx === BADGES.length - 1;
          const nextEarned =
            !isLast && earnedBadges.includes(BADGES[idx + 1].id);

          return (
            <div key={badge.id} className="badge-step">
              <div className="badge-icon-row">
                <div className="badge-icon-wrap">
                  <img
                    src={badge.icon}
                    alt={badge.label}
                    className="badge-icon"
                  />
                  {!earned && (
                    <div className="badge-lock-overlay" aria-hidden="true">
                      <svg
                        width="14"
                        height="17"
                        viewBox="0 0 20 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <rect
                          x="1"
                          y="10"
                          width="18"
                          height="13"
                          rx="3"
                          fill="white"
                          fillOpacity="0.95"
                        />
                        <path
                          d="M5.5 10V7C5.5 4.515 7.515 2.5 10 2.5C12.485 2.5 14.5 4.515 14.5 7V10"
                          stroke="white"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                        />
                        <circle cx="10" cy="16.5" r="1.8" fill="#BDBDBD" />
                      </svg>
                    </div>
                  )}
                </div>

                {!isLast && (
                  <div className="badge-connector">
                    <div
                      className={`badge-connector-half ${earned ? "badge-connector-half--active" : ""}`}
                    />
                    <div
                      className={`badge-connector-half ${nextEarned ? "badge-connector-half--active" : ""}`}
                    />
                  </div>
                )}
              </div>

              <p className="badge-label">{badge.label}</p>
              <p
                className={`badge-status ${earned ? "badge-status--earned" : "badge-status--locked"}`}
              >
                {earned ? "Earned" : "Locked"}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}


export default function RewardsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [leaderboard, setLeaderboard] = useState([]);
  const [rewardPoints, setRewardPoints] = useState(user?.totalPoints ?? 0);
  const [earnedBadges, setEarnedBadges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [redeemingId, setRedeemingId] = useState(null);
  const [redeemMsg, setRedeemMsg] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      try {
        const [lbRes, badgeRes] = await Promise.all([
          rewardsApi.getLeaderboard("life-score", 5),
          rewardsApi.getBadges(),
        ]);
        if (cancelled) return;

        if (lbRes.success) setLeaderboard(lbRes.leaderboard ?? []);
        if (badgeRes.success) {
          setRewardPoints(badgeRes.totalPoints ?? user?.totalPoints ?? 0);
          setEarnedBadges(badgeRes.earnedBadges ?? []);
        }
      } catch (err) {
        console.error("[RewardsPage] load error:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [user?.totalPoints]);

  const handleRedeem = async (sub) => {
    if (rewardPoints < sub.cost) return;
    if (!window.confirm(`Redeem ${sub.name} for ${sub.cost} pts?`)) return;

    setRedeemingId(sub.id);
    setRedeemMsg("");
    try {
      const res = await rewardsApi.redeem(sub.id);
      if (res.success) {
        setRewardPoints((prev) => prev - sub.cost);
        setRedeemMsg(`✓ ${sub.name} redeemed!`);
        setTimeout(() => setRedeemMsg(""), 3000);
      }
    } catch (err) {
      setRedeemMsg(err.message || "Redemption failed. Try again.");
      setTimeout(() => setRedeemMsg(""), 3000);
    } finally {
      setRedeemingId(null);
    }
  };

  // Find the current user's leaderboard entry
  const myEntry = leaderboard.find((e) => e.empId === user?.empId);

  return (
    <div className="rewards-root">
      <AppHeader />

      <div className="rewards-scroll">
        {/* ── Top bar ── */}
        <div className="rewards-topbar">
          <div>
            <h2 className="rewards-heading">Rewards</h2>
            <p className="rewards-sub">Earn more. Save more. Unlock more.</p>
          </div>
          <div className="rewards-points-pill">
            <img src={coinIcon} alt="coins" className="rewards-coin-icon" />
            <span className="rewards-points-val">
              {rewardPoints.toLocaleString("en-IN")}
            </span>
          </div>
        </div>

        {/* ── Reward balance card ── */}
        <div className="balance-card">
          <div className="balance-card-left">
            <p className="balance-card-title">Reward balance</p>
            <p className="balance-pts">
              {rewardPoints.toLocaleString("en-IN")}
            </p>
            <p className="balance-label">Reward points</p>
            <div className="balance-footer">
              <span className="balance-rupee">
                ₹{rewardPoints.toLocaleString("en-IN")} value
              </span>
              <span className="balance-dot">•</span>
              <span className="balance-updated">Last updated today</span>
            </div>
          </div>
          <img
            src={piggyBankIcon}
            alt=""
            aria-hidden="true"
            className="balance-piggy-icon"
          />
        </div>

        {/* ── Leaderboard preview ── */}
        <div className="lb-card">
          <div className="lb-card-header">
            <div>
              <p className="lb-card-title">Leaderboard</p>
              <p className="lb-card-sub">Top performers in your company</p>
            </div>
          </div>

          {loading ? (
            <div className="rewards-loader">
              <span className="btn-spinner" />
            </div>
          ) : leaderboard.length === 0 ? (
            <p className="rewards-empty">No data yet. Be the first!</p>
          ) : (
            <div className="lb-list">
              {leaderboard.map((entry, idx) => {
                const rank = idx + 1;
                const isYou = entry.empId === user?.empId;
                return (
                  <LeaderboardRow
                    key={entry.empId}
                    rank={rank}
                    entry={entry}
                    isYou={isYou}
                  />
                );
              })}
            </div>
          )}

          <button
            className="lb-see-all-btn"
            onClick={() => navigate("/leaderboard")}
          >
            <img
              src={trophyIcon}
              alt=""
              aria-hidden="true"
              className="lb-trophy-icon"
            />
            See full leaderboard
          </button>
        </div>

        {/* ── Badge journey ── */}
        <BadgeJourneyCard earnedBadges={earnedBadges} />

        {/* ── Subscriptions ── */}
        <div className="sub-card">
          <div className="sub-card-header">
            <div>
              <p className="sub-card-title">Subscriptions</p>
              <p className="sub-card-sub">
                Subscribe to your favorite services
              </p>
            </div>
            {/* <button className="view-all-btn">View all &rsaquo;</button> */}
          </div>

          {redeemMsg && (
            <div
              className={`redeem-toast ${redeemMsg.startsWith("✓") ? "redeem-toast--success" : "redeem-toast--error"}`}
            >
              {redeemMsg}
            </div>
          )}

          <div className="sub-list">
            {SUBSCRIPTIONS.map((sub) => {
              const canAfford = rewardPoints >= sub.cost;
              const busy = redeemingId === sub.id;
              return (
                <div key={sub.id} className="sub-row">
                  <div className="sub-icon-wrap">
                    <img src={sub.icon} alt={sub.name} className="sub-icon" />
                  </div>
                  <div className="sub-info">
                    <p className="sub-name">{sub.name}</p>
                    <p className="sub-duration">{sub.duration}</p>
                  </div>
                  <button
                    className={`sub-cta ${!canAfford ? "sub-cta--disabled" : ""}`}
                    onClick={() => canAfford && !busy && handleRedeem(sub)}
                    disabled={!canAfford || !!redeemingId}
                    aria-label={`Redeem ${sub.name} for ${sub.cost} points`}
                  >
                    {busy ? (
                      <span className="btn-spinner btn-spinner--sm" />
                    ) : (
                      `${sub.cost.toLocaleString()} pts`
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* ── How it works ── */}
        <div className="how-card">
          <p className="how-title">How it works?</p>
          <div className="how-steps">
            {HOW_IT_WORKS.map((step) => (
              <div key={step.title} className="how-step">
                <div className="how-step-icon">
                  <img src={step.icon} alt="" aria-hidden="true" />
                </div>
                <p className="how-step-title">{step.title}</p>
                <p className="how-step-sub">{step.sub}</p>
              </div>
            ))}
          </div>
        </div>

        <div style={{ height: 24 }} />
      </div>

      <Navbar />
    </div>
  );
}
