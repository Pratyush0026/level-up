/**
 * AppHeader.jsx
 * The greeting + notification bell + avatar + "Ask anything" search bar
 * — shared across every main bottom-nav route (Home, Store, Rewards,
 * Progress, Wallet). Profile is reached via this header's own avatar
 * button, not a bottom-nav tab, so it doesn't render this itself.
 *
 * Self-contained: fetches its own unread-notifications flag and owns its
 * own navigation, so any page can drop in `<AppHeader />` with no props.
 */

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { notificationApi } from "../services/api";
import GreetingHeader from "./home/GreetingHeader";
import SmartSearchBar from "./home/SmartSearchBar";
import "./AppHeader.css";

export default function AppHeader() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const name = user?.name?.split(" ")[0] || "User";

  const [hasUnreadNotifications, setHasUnreadNotifications] = useState(false);

  useEffect(() => {
    // getAll() doesn't mark anything read, so this is safe to check on every visit.
    notificationApi
      .getAll()
      .then((res) => {
        if (res.success) setHasUnreadNotifications((res.data || []).some((n) => !n.isRead));
      })
      .catch((err) => console.error("Failed to load notifications", err));
  }, []);

  return (
    <div className="app-header">
      <GreetingHeader
        name={name}
        avatarUrl={user?.avatar}
        hasUnreadNotifications={hasUnreadNotifications}
        onNotificationClick={() => navigate("/notifications")}
        onProfileClick={() => navigate("/profile")}
      />
      <SmartSearchBar />
    </div>
  );
}
