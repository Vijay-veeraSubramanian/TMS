// ==========================================================================
// Color Constants
// Mirrors styles/variables.css — used where JS needs raw color values
// (e.g. Recharts fills/strokes, inline SVGs) instead of CSS variables.
// ==========================================================================

export const COLORS = {
  primary: "#0F4C81",
  primaryDark: "#0A3A63",
  primaryLight: "#E7F0F8",

  secondary: "#1D9BF0",
  accent: "#1D9BF0",

  background: "#F5F7FA",
  surface: "#FFFFFF",
  sidebarBg: "#111827",
  headerBg: "#FFFFFF",

  textPrimary: "#1F2937",
  textSecondary: "#6B7280",
  textLight: "#9CA3AF",

  success: "#16A34A",
  warning: "#F59E0B",
  danger: "#DC2626",
  info: "#1D9BF0",

  border: "#E5E7EB",
};

// Ordered palette used for multi-series charts (Recharts, etc.)
export const CHART_PALETTE = [
  COLORS.primary,
  COLORS.secondary,
  COLORS.success,
  COLORS.warning,
  COLORS.danger,
  COLORS.primaryDark,
];

export default COLORS;
