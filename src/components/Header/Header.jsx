import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FiMenu,
  FiSearch,
  FiBell,
  FiSun,
  FiMoon,
  FiSettings,
  FiLogOut,
  FiChevronDown,
  FiTruck,
  FiSmartphone,
} from "react-icons/fi";
import styles from "./Header.module.css";

/**
 * Header
 * Sticky top header — 70px tall.
 * Contains: company logo/name, sidebar toggle, global search,
 * notifications, theme toggle, user profile menu, settings, logout.
 *
 * Props:
 * - onToggleSidebar: fn — called when the hamburger icon is clicked
 * - user: { name, role, avatarUrl } — currently logged in user
 */
const Header = ({ onToggleSidebar, user = { name: "Arun Kumar", role: "Fleet Manager" } }) => {
  const navigate = useNavigate();
  const [isDark, setIsDark] = useState(
    () => localStorage.getItem("tms-theme") === "dark"
  );
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const notifications = [
    { id: 1, text: "Trip #TR-1042 has been delayed", time: "5 min ago" },
    { id: 2, text: "FASTag balance low for MH12AB1234", time: "1 hr ago" },
    { id: 3, text: "Invoice INV-2201 payment received", time: "3 hr ago" },
  ];

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle("dark-theme", next);
    localStorage.setItem("tms-theme", next ? "dark" : "light");
  };

  return (
    <header className={styles.header}>
      <div className={styles.left}>
        <button
          className={styles.iconBtn}
          onClick={onToggleSidebar}
          aria-label="Toggle sidebar"
        >
          <FiMenu size={20} />
        </button>

        <div className={styles.brand}>
          <span className={styles.logoMark}>
            <FiTruck size={20} />
          </span>
          <span className={styles.companyName}>TransLogix TMS</span>
        </div>
      </div>

      <div className={styles.center}>
        <div className={styles.searchBox}>
          <FiSearch size={16} className={styles.searchIcon} />
          <input
            type="text"
            placeholder="Search trips, vehicles, drivers, invoices..."
            className={styles.searchInput}
          />
        </div>
      </div>

      <div className={styles.right}>
        <Link to="/driver-app" target="_blank" className={styles.driverAppHeaderBtn}>
          <FiSmartphone size={15} /> Driver App
        </Link>

        <button className={styles.iconBtn} onClick={toggleTheme} aria-label="Toggle theme">
          {isDark ? <FiSun size={19} /> : <FiMoon size={19} />}
        </button>

        <div className={styles.dropdownWrap}>
          <button
            className={styles.iconBtn}
            onClick={() => setNotifOpen((p) => !p)}
            aria-label="Notifications"
          >
            <FiBell size={19} />
            <span className={styles.badgeDot}>{notifications.length}</span>
          </button>

          {notifOpen && (
            <div className={styles.dropdownPanel}>
              <div className={styles.dropdownHeader}>Notifications</div>
              {notifications.map((n) => (
                <div key={n.id} className={styles.notifItem}>
                  <p className={styles.notifText}>{n.text}</p>
                  <small>{n.time}</small>
                </div>
              ))}
            </div>
          )}
        </div>

        <button className={styles.iconBtn} aria-label="Settings" onClick={() => navigate("/settings")}>
          <FiSettings size={19} />
        </button>

        <div className={styles.dropdownWrap}>
          <button
            className={styles.profileBtn}
            onClick={() => setProfileOpen((p) => !p)}
          >
            <span className={styles.avatar}>{user.name.charAt(0)}</span>
            <span className={styles.profileText}>
              <span className={styles.profileName}>{user.name}</span>
              <small>{user.role}</small>
            </span>
            <FiChevronDown size={14} />
          </button>

          {profileOpen && (
            <div className={styles.dropdownPanel}>
              <button
                className={styles.dropdownAction}
                onClick={() => {
                  setProfileOpen(false);
                  navigate("/settings");
                }}
              >
                <FiSettings size={15} /> Account Settings
              </button>
              <button className={`${styles.dropdownAction} ${styles.logoutAction}`}>
                <FiLogOut size={15} /> Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
