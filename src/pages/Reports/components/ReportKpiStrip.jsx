import React from "react";
import { StatCard } from "../../../components/Card/Card";
import styles from "../Reports.module.css";

/**
 * ReportKpiStrip
 * Renders a responsive row of modern ERP KPI cards with optional accent tone,
 * icon, and contextual subtext.
 *
 * items: [{ label, value, subtext, tone?: "default" | "profit" | "expense" | "info" | "warning", icon?: ReactNode }]
 */
const ReportKpiStrip = ({ items = [] }) => {
  return (
    <div className={styles.kpiGrid}>
      {items.map((item, idx) => {
        const tone = { profit: "success", expense: "danger", warning: "warning" }[item.tone];
        return <StatCard key={idx} label={item.label} value={item.value} hint={item.subtext} icon={item.icon} tone={tone} />;
      })}
    </div>
  );
};

export default ReportKpiStrip;
