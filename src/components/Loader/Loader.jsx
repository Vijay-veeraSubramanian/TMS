import React from "react";
import styles from "./Loader.module.css";

/**
 * Loader
 * Reusable loading spinner used inside tables, cards, pages, and buttons.
 *
 * Props:
 * - size: "small" | "normal" | "large"
 * - fullPage: boolean — renders centered within the full viewport height
 * - label: optional text shown below the spinner
 */
const Loader = ({ size = "normal", fullPage = false, label = "" }) => {
  const wrapperClass = fullPage ? styles.fullPage : styles.inline;

  return (
    <div className={wrapperClass}>
      <div className={`${styles.spinner} ${styles[size]}`} role="status" aria-label="Loading" />
      {label && <span className={styles.label}>{label}</span>}
    </div>
  );
};

export default Loader;
