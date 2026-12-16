import React from "react";
import { FiInbox } from "react-icons/fi";
import styles from "./EmptyState.module.css";

/**
 * EmptyState
 * Shown when a table or page has no data to display.
 *
 * Props:
 * - icon: optional react-icon element (defaults to an inbox icon)
 * - title: heading text
 * - message: supporting description text
 * - action: optional react node (e.g. a "Create New" button)
 */
const EmptyState = ({
  icon = <FiInbox size={38} />,
  title = "No records found",
  message = "There is no data to display right now.",
  action = null,
}) => {
  return (
    <div className={styles.emptyState}>
      <div className={styles.iconWrap}>{icon}</div>
      <h5 className={styles.title}>{title}</h5>
      <p className={styles.message}>{message}</p>
      {action && <div className={styles.action}>{action}</div>}
    </div>
  );
};

export default EmptyState;
