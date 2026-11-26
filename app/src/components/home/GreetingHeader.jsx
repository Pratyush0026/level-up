import "./GreetingHeader.css";

// ── Icon imports — drop your Figma SVGs into src/assets/icons/home/ ──
import notificationUnreadIcon from "../../assets/icons/notification-bell.svg";
import notificationReadIcon from "../../assets/icons/notification-bell-no-unread.svg";
import defaultAvatar from "../../assets/icons/default-avatar.svg";

export default function GreetingHeader({
  name,
  avatarUrl,
  hasUnreadNotifications,
  onNotificationClick,
  onProfileClick,
}) {
  return (
    <header className="greeting-header">
      <div className="greeting-header__text">
        <h1 className="greeting-header__hi">Hi, {name}!</h1>
        <p className="greeting-header__tagline">Let's make today count</p>
      </div>

      <div className="greeting-header__actions">
        <button
          type="button"
          className="greeting-header__icon-btn"
          onClick={onNotificationClick}
          aria-label="Notifications"
        >
          <img src={hasUnreadNotifications ? notificationUnreadIcon : notificationReadIcon} alt="" />
        </button>

        <button
          type="button"
          className="greeting-header__icon-btn"
          onClick={onProfileClick}
          aria-label="Profile"
        >
          <img src={avatarUrl || defaultAvatar} alt="" />
        </button>
      </div>
    </header>
  );
}
