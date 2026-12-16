import React from "react";
import styles from "./Badge.module.css";

/**
 * Badge
 * Small status pill used across tables and cards.
 * Variant maps directly to the app's status color tokens.
 *
 * Props:
 * - variant: "success" | "warning" | "danger" | "info" | "default"
 */
const Badge = ({ children, variant = "default" }) => {
  return <span className={`${styles.badge} ${styles[variant]}`}>{children}</span>;
};

export default Badge;
