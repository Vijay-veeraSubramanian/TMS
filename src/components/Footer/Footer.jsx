import React from "react";
import styles from "./Footer.module.css";

/**
 * Footer
 * Simple application footer shown at the bottom of the content area.
 */
const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <footer className={styles.footer}>
      <p>© {year} TransLogix TMS. All rights reserved.</p>
      <p className={styles.version}>v1.0.0</p>
    </footer>
  );
};

export default Footer;
