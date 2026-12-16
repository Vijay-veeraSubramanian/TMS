import React from "react";
import styles from "./Card.module.css";

/**
 * Card
 * Generic surface container used for dashboard stat cards, panels
 * and grouped content blocks throughout the app.
 *
 * Props:
 * - title, subtitle: optional header text
 * - actions: react node rendered on the top-right
 * - padded: boolean — apply default internal padding (default true)
 */
const Card = ({ title, subtitle, actions, padded = true, children, className = "" }) => {
  return (
    <div className={`${styles.card} ${className}`}>
      {(title || actions) && (
        <div className={styles.cardHeader}>
          <div>
            {title && <h5 className={styles.title}>{title}</h5>}
            {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
          </div>
          {actions && <div>{actions}</div>}
        </div>
      )}
      <div className={padded ? styles.cardBody : ""}>{children}</div>
    </div>
  );
};

/** One summary card for every screen. tone: info | success | warning | danger */
export const StatCard = ({ label, value, hint, icon, tone = "info", onClick }) => (
  <div
    className={`${styles.stat} ${styles[tone]} ${onClick ? styles.clickable : ""}`}
    onClick={onClick}
    role={onClick ? "button" : undefined}
    tabIndex={onClick ? 0 : undefined}
    onKeyDown={onClick ? (e) => e.key === "Enter" && onClick(e) : undefined}
  >
    <div className={styles.statTop}>
      <span className={styles.statLabel}>{label}</span>
      {icon && <span className={styles.statIcon}>{icon}</span>}
    </div>
    <strong className={styles.statValue}>{value}</strong>
    {hint && <span className={styles.statHint}>{hint}</span>}
  </div>
);

export default Card;
