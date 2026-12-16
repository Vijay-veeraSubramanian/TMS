import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiShare2, FiDollarSign, FiPercent, FiShield } from "react-icons/fi";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import Badge from "../../../components/Badge/Badge";
import ReportTable from "../../../reporttable/ReportTable";
import ReportKpiStrip from "./ReportKpiStrip";
import { formatInr, getVendorReportData } from "../../../services/reportService";
import styles from "../Reports.module.css";

const VendorReport = ({ dateFrom, dateTo }) => {
  const navigate = useNavigate();
  const [subTab, setSubTab] = useState("trips"); // "summary" | "trips" | "payments"
  const [selectedVendor, setSelectedVendor] = useState("ALL");

  const data = useMemo(
    () => getVendorReportData({ dateFrom, dateTo, vendorId: selectedVendor }),
    [dateFrom, dateTo, selectedVendor]
  );

  const { totals } = data;

  const kpiItems = [
    {
      label: "Party Freight (Brokerage)",
      value: formatInr(totals.customerFreight),
      subtext: `${totals.tripCount} Brokerage trip(s)`,
      tone: "info",
      icon: <FiShare2 size={16} />,
    },
    {
      label: "Vendor Lorry Hire Payable",
      value: formatInr(totals.vendorHire),
      subtext: `Paid: ${formatInr(totals.totalPaid)} • Balance: ${formatInr(totals.balancePayable)}`,
      tone: "expense",
      icon: <FiDollarSign size={16} />,
    },
    {
      label: "TDS Deducted (194C)",
      value: formatInr(totals.tdsDeducted),
      subtext: `POD Pending: ${totals.podPendingCount} trip(s)`,
      tone: "warning",
      icon: <FiShield size={16} />,
    },
    {
      label: "Net Brokerage Commission",
      value: formatInr(totals.commissionSpread),
      subtext: `${totals.marginPct}% Commission Margin`,
      tone: totals.commissionSpread >= 0 ? "profit" : "expense",
      icon: <FiPercent size={16} />,
    },
  ];

  const vendorSummaryColumns = [
    { key: "vendorName", label: "Vendor / Fleet Owner" },
    { key: "gst", label: "GSTIN" },
    { key: "tripCount", label: "Trips", align: "right" },
    {
      key: "customerFreight",
      label: "Party Freight (₹)",
      align: "right",
      render: (r) => formatInr(r.customerFreight),
      exportValue: (r) => r.customerFreight,
    },
    {
      key: "vendorHire",
      label: "Lorry Hire (₹)",
      align: "right",
      render: (r) => formatInr(r.vendorHire),
      exportValue: (r) => r.vendorHire,
    },
    {
      key: "commissionSpread",
      label: "Spread (₹)",
      align: "right",
      render: (r) => (
        <span className={r.commissionSpread >= 0 ? styles.profitGreen : styles.profitRed}>
          {formatInr(r.commissionSpread)}
        </span>
      ),
      exportValue: (r) => r.commissionSpread,
    },
    {
      key: "marginPct",
      label: "Margin %",
      align: "right",
      render: (r) => <Badge variant="warning">{r.marginPct}%</Badge>,
      exportValue: (r) => `${r.marginPct}%`,
    },
    {
      key: "tdsDeducted",
      label: "TDS (₹)",
      align: "right",
      render: (r) => formatInr(r.tdsDeducted),
      exportValue: (r) => r.tdsDeducted,
    },
    {
      key: "totalPaid",
      label: "Paid (₹)",
      align: "right",
      render: (r) => formatInr(r.totalPaid),
      exportValue: (r) => r.totalPaid,
    },
    {
      key: "balancePayable",
      label: "Bal. Payable (₹)",
      align: "right",
      render: (r) => (
        <span className={r.balancePayable > 0 ? styles.profitRed : styles.profitGreen}>
          {formatInr(r.balancePayable)}
        </span>
      ),
      exportValue: (r) => r.balancePayable,
    },
  ];

  const vendorSummaryFooter = {
    vendorName: "TOTAL",
    tripCount: totals.tripCount,
    customerFreight: formatInr(totals.customerFreight),
    vendorHire: formatInr(totals.vendorHire),
    commissionSpread: formatInr(totals.commissionSpread),
    marginPct: `${totals.marginPct}%`,
    tdsDeducted: formatInr(totals.tdsDeducted),
    totalPaid: formatInr(totals.totalPaid),
    balancePayable: formatInr(totals.balancePayable),
    exportValues: {
      vendorName: "TOTAL",
      tripCount: totals.tripCount,
      customerFreight: totals.customerFreight,
      vendorHire: totals.vendorHire,
      commissionSpread: totals.commissionSpread,
      marginPct: `${totals.marginPct}%`,
      tdsDeducted: totals.tdsDeducted,
      totalPaid: totals.totalPaid,
      balancePayable: totals.balancePayable,
    },
  };

  const tripColumns = [
    {
      key: "id",
      label: "Trip ID",
      render: (r) => (
        <button
          type="button"
          className={styles.linkBtn}
          onClick={() => navigate(`/trips/${r.id}`)}
        >
          {r.id}
        </button>
      ),
      exportValue: (r) => r.id,
    },
    { key: "date", label: "Date" },
    { key: "vendorName", label: "Hired Vendor" },
    { key: "vehicle", label: "Lorry No." },
    { key: "customer", label: "Party" },
    { key: "route", label: "Route" },
    {
      key: "customerFreight",
      label: "Party Freight (₹)",
      align: "right",
      render: (r) => formatInr(r.customerFreight),
      exportValue: (r) => r.customerFreight,
    },
    {
      key: "vendorHire",
      label: "Vendor Hire (₹)",
      align: "right",
      render: (r) => formatInr(r.vendorHire),
      exportValue: (r) => r.vendorHire,
    },
    {
      key: "spread",
      label: "Commission (₹)",
      align: "right",
      render: (r) => (
        <span className={r.spread >= 0 ? styles.profitGreen : styles.profitRed}>
          {formatInr(r.spread)}
        </span>
      ),
      exportValue: (r) => r.spread,
    },
    {
      key: "balancePayable",
      label: "Vendor Bal. (₹)",
      align: "right",
      render: (r) => formatInr(r.balancePayable),
      exportValue: (r) => r.balancePayable,
    },
    {
      key: "podReceived",
      label: "POD",
      render: (r) => (
        <Badge variant={r.podReceived ? "success" : "warning"}>
          {r.podReceived ? "Verified" : "Pending"}
        </Badge>
      ),
      exportValue: (r) => (r.podReceived ? "Verified" : "Pending"),
    },
  ];

  const paymentColumns = [
    { key: "id", label: "Payment ID" },
    { key: "date", label: "Date" },
    { key: "vendorName", label: "Vendor" },
    {
      key: "tripId",
      label: "Trip ID",
      render: (r) =>
        r.tripId ? (
          <button
            type="button"
            className={styles.linkBtn}
            onClick={() => navigate(`/trips/${r.tripId}`)}
          >
            {r.tripId}
          </button>
        ) : (
          "—"
        ),
      exportValue: (r) => r.tripId || "—",
    },
    { key: "type", label: "Type" },
    { key: "paymentMode", label: "Mode" },
    { key: "referenceNo", label: "UTR / Ref No." },
    {
      key: "tdsDeducted",
      label: "TDS (₹)",
      align: "right",
      render: (r) => formatInr(r.tdsDeducted),
      exportValue: (r) => r.tdsDeducted || 0,
    },
    {
      key: "amount",
      label: "Paid Amount (₹)",
      align: "right",
      render: (r) => <strong className={styles.profitGreen}>{formatInr(r.amount)}</strong>,
      exportValue: (r) => r.amount || 0,
    },
  ];

  return (
    <div className={styles.tabContent}>
      <ReportKpiStrip items={kpiItems} />

      <div className={styles.subToolbar}>
        <div className={styles.subTabGroup}>
          <button
            type="button"
            className={`${styles.subTabBtn} ${subTab === "trips" ? styles.subTabActive : ""}`}
            onClick={() => setSubTab("trips")}
          >
            Brokerage Trip Details ({data.tripRows.length})
          </button>
          <button
            type="button"
            className={`${styles.subTabBtn} ${subTab === "summary" ? styles.subTabActive : ""}`}
            onClick={() => setSubTab("summary")}
          >
            Vendor Earnings &amp; Payables ({data.vendorSummaries.length})
          </button>
          <button
            type="button"
            className={`${styles.subTabBtn} ${subTab === "payments" ? styles.subTabActive : ""}`}
            onClick={() => setSubTab("payments")}
          >
            Settlement &amp; TDS Ledger ({data.paymentRows.length})
          </button>
        </div>

        <div className={styles.inlineFilters}>
          <select
            value={selectedVendor}
            onChange={(e) => setSelectedVendor(e.target.value)}
            className={styles.filterSelect}
          >
            <option value="ALL">All Hired Vendors ({data.availableVendors.length})</option>
            {data.availableVendors.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Chart */}
      <div className={styles.chartCard}>
        <div className={styles.chartHeader}>
          <h4>Vendor Freight vs. Lorry Hire &amp; Commission Spread</h4>
          <span>Brokerage margin performance per hired vendor</span>
        </div>
        {data.vendorChartData.length === 0 ? (
          <div className={styles.chartEmpty}>No brokerage trips in selected range.</div>
        ) : (
          <div className={styles.chartBody}>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={data.vendorChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line-slate-100-2)" />
                <XAxis dataKey="vendor" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(val) => formatInr(val)} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="CustomerFreight" fill="var(--fg-sky-700)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="VendorHire" fill="var(--fg-amber-500)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Spread" fill="var(--fg-green-600)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Table */}
      <div className={styles.tableCard}>
        <div className={styles.tableHeader}>
          <div>
            <h4>
              {subTab === "trips"
                ? "Vendor Trip-Wise Spread & Hire Statement"
                : subTab === "summary"
                ? "Vendor-Wise Summary & Payables"
                : "Vendor Settlement, Advance & TDS Register"}
            </h4>
            <span>Party billing vs. market lorry hire &amp; Section 194C TDS</span>
          </div>
        </div>

        {subTab === "trips" && (
          <ReportTable
            key="vendor-trips"
            columns={tripColumns}
            rows={data.tripRows}
            title="vendor-brokerage-trips"
          />
        )}

        {subTab === "summary" && (
          <ReportTable
            key="vendor-summary"
            columns={vendorSummaryColumns}
            rows={data.vendorSummaries}
            summaryRow={vendorSummaryFooter}
            title="vendor-summary-payables"
          />
        )}

        {subTab === "payments" && (
          <ReportTable
            key="vendor-payments"
            columns={paymentColumns}
            rows={data.paymentRows}
            title="vendor-payment-ledger"
          />
        )}
      </div>
    </div>
  );
};

export default VendorReport;
