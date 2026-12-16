import React from "react";
import styles from "./PageTitle.module.css";

/**
 * PageTitle
 * Standard page heading block with optional breadcrumb subtitle and
 * a right-aligned action area (buttons, filters, etc.)
 *
 * Props:
 * - title: main heading text
 * - subtitle: small text shown under the title (e.g. breadcrumb)
 * - actions: react node rendered on the right side
 */
const PageTitle = ({ title, subtitle, actions }) => {
  return (
    <div className={styles.pageTitle}>
      <div>
        <h3 className={styles.heading}>{title}</h3>
        {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
      </div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </div>
  );
};

export default PageTitle;
