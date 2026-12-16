import React from "react";
import styles from "./Button.module.css";

/**
 * Button
 * Reusable button with variant, size and icon support.
 *
 * Props:
 * - variant: "primary" | "secondary" | "outline" | "danger" | "ghost"
 * - size: "small" | "normal" | "large"
 * - icon: optional react-icon element rendered before the label
 * - fullWidth: boolean
 * - disabled, type, onClick, children — standard button behavior
 */
const Button = ({
  children,
  variant = "primary",
  size = "normal",
  icon = null,
  fullWidth = false,
  disabled = false,
  type = "button",
  onClick,
  ...rest
}) => {
  const classes = [
    styles.btn,
    styles[variant],
    styles[size],
    fullWidth ? styles.fullWidth : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled}
      onClick={onClick}
      {...rest}
    >
      {icon && <span className={styles.icon}>{icon}</span>}
      {children}
    </button>
  );
};

export default Button;
