import React, { useMemo, useState } from "react";
import { FiFileText, FiShield, FiPercent, FiCheckSquare } from "react-icons/fi";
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
import {
  COMPANY_STATE_CODE,
  formatInr,
  formatInrDecimal,
  getGstMonthlyReportData,
} from "../../../services/reportService";
import styles from "../Reports.module.css";

const GstReport = () => {
  const [monthKey, setMonthKey] = useState("ALL");
  const [gstMechanism, setGstMechanism] = useState("ALL");
  const [supplyType, setSupplyType] = useState("ALL");
  const [sourceType, setSourceType] = useState("ALL");

  const data = useMemo(
    () =>
      getGstMonthlyReportData({
        monthKey,
        gstMechanism,
        supplyType,
        sourceType,
      }),
    [monthKey, gstMechanism, supplyType, sourceType]
  );

  const { summary } = data;

  const kpiItems = [
    {
      label: "Taxable Freight Value",
      value: formatInr(summary.taxableValue),
      subtext: `${summary.docCount} document(s) • ${summary.b2bCount} B2B / ${summary.b2cCount} Unreg.`,
      tone: "info",
      icon: <FiFileText size={16} />,
    },
    {
      label: "RCM Freight (5% by Consignee)",
      value: formatInr(summary.rcmTaxable),
      subtext: `Recipient RCM Tax: ${formatInrDecimal(summary.rcmTax)}`,
      tone: "warning",
      icon: <FiShield size={16} />,
    },
    {
      label: "FCM Output Tax Liability",
      value: formatInrDecimal(summary.fcmTax),
      subtext: `On FCM Freight of ${formatInr(summary.fcmTaxable)}`,
      tone: "expense",
      icon: <FiPercent size={16} />,
    },
    {
      label: "CGST + SGST vs. IGST Split",
      value: `${formatInr(summary.cgst + summary.sgst)} / ${formatInr(summary.igst)}`,
      subtext: `CGST: ${formatInr(summary.cgst)} • SGST: ${formatInr(summary.sgst)} • E-Way: ${summary.ewayCount}`,
      tone: "profit",
      icon: <FiCheckSquare size={16} />,
    },
  ];

  const gstColumns = [
    { key: "docNo", label: "Doc / Inv / LR No." },
    { key: "docDate", label: "Date" },
    {
      key: "source",
      label: "Source",
      render: (r) => (
        <Badge variant={r.source === "Tax Invoice" ? "success" : "info"}>
          {r.source}
        </Badge>
      ),
      exportValue: (r) => r.source,
    },
    { key: "partyName", label: "Party Name" },
    { key: "partyGst", label: "Party GSTIN" },
    { key: "placeOfSupply", label: "Place of Supply" },
    { key: "sacCode", label: "SAC" },
    {
      key: "gstMechanism",
      label: "Mechanism",
      render: (r) => (
        <Badge variant={r.gstMechanism === "RCM" ? "warning" : "info"}>
          {r.gstMechanism} ({r.gstRate}%)
        </Badge>
      ),
      exportValue: (r) => `${r.gstMechanism} (${r.gstRate}%)`,
    },
    {
      key: "taxableValue",
      label: "Taxable (₹)",
      align: "right",
      render: (r) => formatInr(r.taxableValue),
      exportValue: (r) => r.taxableValue,
    },
    {
      key: "cgst",
      label: "CGST (₹)",
      align: "right",
      render: (r) => formatInrDecimal(r.cgst),
      exportValue: (r) => r.cgst,
    },
    {
      key: "sgst",
      label: "SGST (₹)",
      align: "right",
      render: (r) => formatInrDecimal(r.sgst),
      exportValue: (r) => r.sgst,
    },
    {
      key: "igst",
      label: "IGST (₹)",
      align: "right",
      render: (r) => formatInrDecimal(r.igst),
      exportValue: (r) => r.igst,
    },
    {
      key: "ewayBillNumber",
      label: "E-Way Bill",
      render: (r) =>
        r.ewayBillNumber !== "—" ? (
          <span className={styles.monoCode}>{r.ewayBillNumber}</span>
        ) : (
          "—"
        ),
      exportValue: (r) => r.ewayBillNumber,
    },
  ];

  const gstSummaryRow = {
    docNo: "TOTAL",
    taxableValue: formatInr(summary.taxableValue),
    cgst: formatInrDecimal(summary.cgst),
    sgst: formatInrDecimal(summary.sgst),
    igst: formatInrDecimal(summary.igst),
    exportValues: {
      docNo: "TOTAL",
      taxableValue: summary.taxableValue,
      cgst: summary.cgst,
      sgst: summary.sgst,
      igst: summary.igst,
    },
  };

  return (
    <div className={styles.tabContent}>
      <ReportKpiStrip items={kpiItems} />

      {/* Monthly GST Filters */}
      <div className={styles.subToolbar}>
        <div className={styles.gstMetaNote}>
          <Badge variant="info">GTA SAC: 996511</Badge>
          <span>
            Home State Code: <strong>{COMPANY_STATE_CODE} (Tamil Nadu)</strong> &mdash; Auto-splits Intra-State (CGST+SGST) vs Inter-State (IGST)
          </span>
        </div>

        <div className={styles.inlineFilters}>
          <select
            value={monthKey}
            onChange={(e) => setMonthKey(e.target.value)}
            className={styles.filterSelect}
          >
            <option value="ALL">All Months ({data.availableMonths.length})</option>
            {data.availableMonths.map((m) => (
              <option key={m.key} value={m.key}>
                {m.label}
              </option>
            ))}
          </select>

          <select
            value={gstMechanism}
            onChange={(e) => setGstMechanism(e.target.value)}
            className={styles.filterSelect}
          >
            <option value="ALL">All Mechanisms (RCM &amp; FCM)</option>
            <option value="RCM">RCM Only (Reverse Charge)</option>
            <option value="FCM">FCM Only (Forward Charge)</option>
          </select>

          <select
            value={supplyType}
            onChange={(e) => setSupplyType(e.target.value)}
            className={styles.filterSelect}
          >
            <option value="ALL">Intra &amp; Inter-State</option>
            <option value="INTRA">Intra-State (CGST + SGST)</option>
            <option value="INTER">Inter-State (IGST)</option>
          </select>

          <select
            value={sourceType}
            onChange={(e) => setSourceType(e.target.value)}
            className={styles.filterSelect}
          >
            <option value="ALL">Invoices + Unbilled LRs</option>
            <option value="INVOICED">Raised Tax Invoices Only</option>
            <option value="UNBILLED_LR">Unbilled LRs Only</option>
          </select>
        </div>
      </div>

      {/* Monthly Trend + Compliance Summary */}
      <div className={styles.chartsGrid}>
        <div className={styles.chartCard}>
          <div className={styles.chartHeader}>
            <h4>Monthly Taxable Freight &amp; GST Trend</h4>
            <span>Month-wise GSTR-1 freight &amp; RCM/FCM tax volume</span>
          </div>
          {data.monthlyTrend.length === 0 ? (
            <div className={styles.chartEmpty}>No GST records available.</div>
          ) : (
            <div className={styles.chartBody}>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={data.monthlyTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--line-slate-100-2)" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(val) => formatInr(val)} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="TaxableFreight" fill="var(--fg-sky-700)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="RcmTax" fill="var(--fg-amber-500)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="FcmTax" fill="var(--fg-green-600)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className={styles.chartCard}>
          <div className={styles.chartHeader}>
            <h4>Monthly GSTR-1 / GSTR-3B Summary Box</h4>
            <span>Quick tax filing breakdown for CA / Accountant</span>
          </div>
          <div className={styles.gstSummaryBox}>
            <div className={styles.gstSummaryRow}>
              <span>B2B Registered Supplies</span>
              <strong>{summary.b2bCount} docs</strong>
            </div>
            <div className={styles.gstSummaryRow}>
              <span>Unregistered / B2C Supplies</span>
              <strong>{summary.b2cCount} docs</strong>
            </div>
            <div className={styles.gstSummaryRow}>
              <span>Total Taxable GTA Freight</span>
              <strong>{formatInr(summary.taxableValue)}</strong>
            </div>
            <div className={styles.gstSummaryRow}>
              <span>RCM Supplies (Tax by Recipient)</span>
              <strong>
                {formatInr(summary.rcmTaxable)} (Tax: {formatInrDecimal(summary.rcmTax)})
              </strong>
            </div>
            <div className={styles.gstSummaryRow}>
              <span>FCM Supplies (Tax Payable by GTA)</span>
              <strong>
                {formatInr(summary.fcmTaxable)} (Tax: {formatInrDecimal(summary.fcmTax)})
              </strong>
            </div>
            <div className={styles.gstSummaryRow}>
              <span>CGST / SGST / IGST Total Tax</span>
              <strong>
                {formatInrDecimal(summary.cgst)} / {formatInrDecimal(summary.sgst)} /{" "}
                {formatInrDecimal(summary.igst)}
              </strong>
            </div>
          </div>
        </div>
      </div>

      {/* GST Register Table */}
      <div className={styles.tableCard}>
        <div className={styles.tableHeader}>
          <div>
            <h4>Monthly GST Register (Tax Invoices &amp; RCM LRs)</h4>
            <span>Includes Party GSTIN, Place of Supply, SAC 996511, CGST/SGST/IGST &amp; E-Way Bill</span>
          </div>
        </div>
        <ReportTable
          key="gst-register"
          columns={gstColumns}
          rows={data.rows}
          summaryRow={gstSummaryRow}
          title={`gst-monthly-report-${monthKey}`}
        />
      </div>
    </div>
  );
};

export default GstReport;
