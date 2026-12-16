import React, { useEffect } from "react";
import { FiX } from "react-icons/fi";
import styles from "./SlidePanel.module.css";

/**
 * SlidePanel
 * Reusable right-side slide-over drawer modeled on AddPartyModal.
 * Keeps header and footer pinned while body scrolls independently.
 */
const SlidePanel = ({
  open,
  title,
  subtitle = null,
  headerActions = null,
  onClose,
  onSubmit = null,
  noValidate = false,
  footer = null,
  width = "500px",
  zIndex = 1050,
  children,
}) => {
  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && onClose) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const content = (
    <>
      <div className={styles.body}>{children}</div>
      {footer && <div className={styles.footer}>{footer}</div>}
    </>
  );

  return (
    <div
      className={styles.overlay}
      style={{ zIndex }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={styles.drawer}
        style={{ width }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.header}>
          <div className={styles.headerText}>
            <h3>{title}</h3>
            {subtitle && <div className={styles.sub}>{subtitle}</div>}
          </div>
          <div className={styles.headerRight}>
            {headerActions}
            <button
              type="button"
              className={styles.closeBtn}
              onClick={onClose}
              aria-label="Close panel"
            >
              <FiX size={18} />
            </button>
          </div>
        </div>

        {onSubmit ? (
          <form
            className={styles.formWrap}
            onSubmit={onSubmit}
            noValidate={noValidate}
          >
            {content}
          </form>
        ) : (
          <div className={styles.formWrap}>{content}</div>
        )}
      </div>
    </div>
  );
};

export default SlidePanel;
