import React, { useMemo, useState } from "react";
import {
  FiCalendar,
  FiTruck,
  FiUsers,
  FiShare2,
  FiFileText,
  FiTrendingUp,
  FiPrinter,
  FiCpu,
  FiRotateCcw,
} from "react-icons/fi";
import PageTitle from "../../components/PageTitle/PageTitle";
import { getExecutiveInsights } from "../../services/aiAssistantService";
import { resolveDatePreset } from "../../services/reportService";
import OwnVehicleReport from "./components/OwnVehicleReport";
import PartyReport from "./components/PartyReport";
import VendorReport from "./components/VendorReport";
import GstReport from "./components/GstReport";
import IncomeReport from "./components/IncomeReport";
import styles from "./Reports.module.css";

const REPORT_DOMAINS = [
  { key: "ownVehicle", label: "Own Vehicle Report", icon: FiTruck, desc: "Expenses, Earnings & Per-Km P&L" },
  { key: "party", label: "Party Report", icon: FiUsers, desc: "Trips, Earnings & Ageing" },
  { key: "vendor", label: "Vendor Trip Report", icon: FiShare2, desc: "Brokerage, Spread & TDS" },
  { key: "gst", label: "GST Monthly Report", icon: FiFileText, desc: "GSTR-1, RCM/FCM & E-Way" },
  { key: "income", label: "Income & P&L", icon: FiTrendingUp, desc: "Statement, Cash Flow & Lanes" },
];

const DATE_PRESETS = [
  { key: "all", label: "All Recorded" },
  { key: "thisMonth", label: "This Month" },
  { key: "lastMonth", label: "Last Month" },
  { key: "thisQuarter", label: "This Quarter" },
  { key: "thisFy", label: "This FY" },
  { key: "custom", label: "Custom Range" },
];

const Reports = () => {
  const [activeDomain, setActiveDomain] = useState("ownVehicle");
  const [datePreset, setDatePreset] = useState("all");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [showAiInsights, setShowAiInsights] = useState(true);

  const aiInsights = useMemo(() => getExecutiveInsights(), []);

  const { dateFrom, dateTo, rangeLabel } = useMemo(() => {
    if (datePreset === "custom") {
      return {
        dateFrom: customFrom,
        dateTo: customTo,
        rangeLabel:
          customFrom || customTo
            ? `${customFrom || "Start"} → ${customTo || "Today"}`
            : "Custom Range",
      };
    }
    const resolved = resolveDatePreset(datePreset);
    return {
      dateFrom: resolved.dateFrom,
      dateTo: resolved.dateTo,
      rangeLabel: resolved.label,
    };
  }, [datePreset, customFrom, customTo]);

  const handleResetFilters = () => {
    setDatePreset("all");
    setCustomFrom("");
    setCustomTo("");
  };

  return (
    <div className={styles.page}>
      <PageTitle
        title="ERP Reports &amp; Financial Analytics"
        subtitle="Real-time Own Fleet, Party, Vendor Brokerage, Monthly GST &amp; Income Intelligence"
        actions={
          <div className={styles.titleActions}>
            <button
              type="button"
              className={styles.aiToggleBtn}
              onClick={() => setShowAiInsights((p) => !p)}
            >
              <FiCpu size={14} />
              {showAiInsights ? "Hide AI Insights" : "Show AI Insights"}
            </button>
            <button type="button" className={styles.printBtn} onClick={() => window.print()}>
              <FiPrinter size={14} /> Print View
            </button>
          </div>
        }
      />

      {/* AI Financial Intelligence Card */}
      {showAiInsights && aiInsights.length > 0 && (
        <div className={styles.aiCard}>
          <div className={styles.aiCardTitle}>
            <FiCpu size={16} /> AI Financial Intelligence &amp; Margin Summary
          </div>
          <ul className={styles.aiCardList}>
            {aiInsights.map((line, idx) => (
              <li key={idx}>{line}</li>
            ))}
          </ul>
        </div>
      )}

      {/* 5-Module Domain Navigation */}
      <div className={styles.domainGrid}>
        {REPORT_DOMAINS.map((dom) => {
          const Icon = dom.icon;
          const isActive = activeDomain === dom.key;
          return (
            <button
              key={dom.key}
              type="button"
              className={`${styles.domainCardBtn} ${isActive ? styles.domainCardActive : ""}`}
              onClick={() => setActiveDomain(dom.key)}
            >
              <div className={styles.domainIconWrap}>
                <Icon size={18} />
              </div>
              <div className={styles.domainTextWrap}>
                <span className={styles.domainLabel}>{dom.label}</span>
                <span className={styles.domainDesc}>{dom.desc}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Global Date Filter Bar (GST uses dedicated monthly selector inside GstReport) */}
      {activeDomain !== "gst" && (
        <div className={styles.filterBar}>
          <div className={styles.datePresets}>
            <FiCalendar size={16} className={styles.calIcon} />
            {DATE_PRESETS.map((p) => (
              <button
                key={p.key}
                type="button"
                className={`${styles.presetBtn} ${
                  datePreset === p.key ? styles.presetBtnActive : ""
                }`}
                onClick={() => setDatePreset(p.key)}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className={styles.filterBarRight}>
            {datePreset === "custom" && (
              <div className={styles.customRangeInputs}>
                <input
                  type="date"
                  value={customFrom}
                  onChange={(e) => setCustomFrom(e.target.value)}
                  className={styles.dateInput}
                  aria-label="From date"
                />
                <span>to</span>
                <input
                  type="date"
                  value={customTo}
                  onChange={(e) => setCustomTo(e.target.value)}
                  className={styles.dateInput}
                  aria-label="To date"
                />
              </div>
            )}

            <span className={styles.activeRangeChip}>Period: {rangeLabel}</span>

            {datePreset !== "all" && (
              <button
                type="button"
                className={styles.resetBtn}
                onClick={handleResetFilters}
                title="Reset date filter"
              >
                <FiRotateCcw size={13} /> Reset
              </button>
            )}
          </div>
        </div>
      )}

      {/* Active Domain Report Module */}
      {activeDomain === "ownVehicle" && (
        <OwnVehicleReport dateFrom={dateFrom} dateTo={dateTo} />
      )}
      {activeDomain === "party" && (
        <PartyReport dateFrom={dateFrom} dateTo={dateTo} />
      )}
      {activeDomain === "vendor" && (
        <VendorReport dateFrom={dateFrom} dateTo={dateTo} />
      )}
      {activeDomain === "gst" && <GstReport />}
      {activeDomain === "income" && (
        <IncomeReport dateFrom={dateFrom} dateTo={dateTo} />
      )}
    </div>
  );
};

export default Reports;
