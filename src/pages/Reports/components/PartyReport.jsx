import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiUsers,
  FiFileText,
  FiCheckCircle,
  FiAlertCircle,
  FiX,
  FiPrinter,
} from "react-icons/fi";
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
import { formatInr, getPartyReportData } from "../../../services/reportService";
import styles from "../Reports.module.css";

const PartyReport = ({ dateFrom, dateTo }) => {
  const navigate = useNavigate();
  const [subTab, setSubTab] = useState("summary"); // "summary" | "trips" | "ageing"
  const [selectedParty, setSelectedParty] = useState("ALL");
  const [billingStatus, setBillingStatus] = useState("ALL");
  const [soaParty, setSoaParty] = useState(null);

  const data = useMemo(
    () =>
      getPartyReportData({
        dateFrom,
        dateTo,
        partyId: selectedParty,
        billingStatus,
      }),
    [dateFrom, dateTo, selectedParty, billingStatus]
  );

  const { totals } = data;

  const kpiItems = [
    {
      label: "Total Party Business",
      value: formatInr(totals.totalFreight),
      subtext: `${totals.lrCount} LR(s) • Billed: ${formatInr(totals.billedFreight)}`,
      tone: "info",
      icon: <FiUsers size={16} />,
    },
    {
      label: "Collected (Advances + Bills)",
      value: formatInr(totals.receivedAmount),
      subtext: `TDS Deducted: ${formatInr(totals.tdsDeducted)}`,
      tone: "profit",
      icon: <FiCheckCircle size={16} />,
    },
    {
      label: "Unbilled LR Pipeline",
      value: formatInr(totals.unbilledFreight),
      subtext: `${totals.podPendingCount} LR(s) awaiting POD`,
      tone: "warning",
      icon: <FiFileText size={16} />,
    },
    {
      label: "Total Receivable Balance",
      value: formatInr(totals.balanceDue),
      subtext: `Overdue: ${formatInr(totals.overdueAmount)}`,
      tone: totals.overdueAmount > 0 ? "expense" : "default",
      icon: <FiAlertCircle size={16} />,
    },
  ];

  const partyColumns = [
    {
      key: "partyName",
      label: "Party",
      render: (r) => (
        <button
          type="button"
          className={styles.linkBtn}
          onClick={(e) => {
            e.stopPropagation();
            setSoaParty(r);
          }}
        >
          {r.partyName}
        </button>
      ),
      exportValue: (r) => r.partyName,
    },
    { key: "partyGst", label: "GSTIN" },
    { key: "lrCount", label: "LRs", align: "right" },
    {
      key: "totalFreight",
      label: "Total Freight (₹)",
      align: "right",
      render: (r) => formatInr(r.totalFreight),
      exportValue: (r) => r.totalFreight,
    },
    {
      key: "billedFreight",
      label: "Billed (₹)",
      align: "right",
      render: (r) => formatInr(r.billedFreight),
      exportValue: (r) => r.billedFreight,
    },
    {
      key: "unbilledFreight",
      label: "Unbilled (₹)",
      align: "right",
      render: (r) => formatInr(r.unbilledFreight),
      exportValue: (r) => r.unbilledFreight,
    },
    {
      key: "receivedAmount",
      label: "Received (₹)",
      align: "right",
      render: (r) => <span className={styles.profitGreen}>{formatInr(r.receivedAmount)}</span>,
      exportValue: (r) => r.receivedAmount,
    },
    {
      key: "balanceDue",
      label: "Balance Due (₹)",
      align: "right",
      render: (r) => (
        <span className={r.balanceDue > 0 ? styles.profitRed : styles.profitGreen}>
          {formatInr(r.balanceDue)}
        </span>
      ),
      exportValue: (r) => r.balanceDue,
    },
    {
      key: "podPendingCount",
      label: "POD Pending",
      align: "right",
      render: (r) =>
        r.podPendingCount > 0 ? (
          <Badge variant="warning">{r.podPendingCount} Pending</Badge>
        ) : (
          <Badge variant="success">All Clear</Badge>
        ),
      exportValue: (r) => r.podPendingCount,
    },
  ];

  const partySummaryRow = {
    partyName: "TOTAL",
    lrCount: totals.lrCount,
    totalFreight: formatInr(totals.totalFreight),
    billedFreight: formatInr(totals.billedFreight),
    unbilledFreight: formatInr(totals.unbilledFreight),
    receivedAmount: formatInr(totals.receivedAmount),
    balanceDue: formatInr(totals.balanceDue),
    exportValues: {
      partyName: "TOTAL",
      lrCount: totals.lrCount,
      totalFreight: totals.totalFreight,
      billedFreight: totals.billedFreight,
      unbilledFreight: totals.unbilledFreight,
      receivedAmount: totals.receivedAmount,
      balanceDue: totals.balanceDue,
    },
  };

  const lrDetailColumns = [
    {
      key: "lrNumber",
      label: "LR No.",
      render: (r) => (
        <button
          type="button"
          className={styles.linkBtn}
          onClick={() => navigate(`/lr/${r.id}`)}
        >
          {r.lrNumber}
        </button>
      ),
      exportValue: (r) => r.lrNumber,
    },
    { key: "lrDate", label: "Date" },
    { key: "partyName", label: "Party" },
    { key: "route", label: "Route" },
    { key: "vehicleNo", label: "Vehicle" },
    {
      key: "weightTon",
      label: "Wt (T)",
      align: "right",
      render: (r) => `${r.weightTon} T`,
      exportValue: (r) => r.weightTon,
    },
    {
      key: "freight",
      label: "Freight (₹)",
      align: "right",
      render: (r) => formatInr(r.freight),
      exportValue: (r) => r.freight,
    },
    {
      key: "advance",
      label: "Advance (₹)",
      align: "right",
      render: (r) => formatInr(r.advance),
      exportValue: (r) => r.advance,
    },
    {
      key: "balance",
      label: "Balance (₹)",
      align: "right",
      render: (r) => formatInr(r.balance),
      exportValue: (r) => r.balance,
    },
    {
      key: "podReceived",
      label: "POD",
      render: (r) => (
        <Badge variant={r.podReceived ? "success" : "warning"}>
          {r.podReceived ? r.podNumber || "Received" : "Pending"}
        </Badge>
      ),
      exportValue: (r) => (r.podReceived ? "Received" : "Pending"),
    },
    {
      key: "billingStatus",
      label: "Billing",
      render: (r) => (
        <Badge variant={r.billingStatus === "Billed" ? "info" : "default"}>
          {r.billingStatus}
        </Badge>
      ),
      exportValue: (r) => r.billingStatus,
    },
  ];

  const ageingColumns = [
    { key: "lrNumber", label: "LR / Doc No." },
    { key: "partyName", label: "Party" },
    { key: "lrDate", label: "LR Date" },
    { key: "dueDate", label: "Due Date" },
    {
      key: "overdueDays",
      label: "Overdue Days",
      align: "right",
      render: (r) =>
        r.overdueDays > 0 ? (
          <Badge variant="danger">{r.overdueDays} d</Badge>
        ) : (
          <Badge variant="success">On Time</Badge>
        ),
      exportValue: (r) => r.overdueDays,
    },
    { key: "ageingBucket", label: "Bucket" },
    {
      key: "balance",
      label: "Outstanding (₹)",
      align: "right",
      render: (r) => <strong className={styles.profitRed}>{formatInr(r.balance)}</strong>,
      exportValue: (r) => r.balance,
    },
  ];

  const ageingRows = useMemo(
    () => data.lrDetailRows.filter((r) => r.balance > 0).sort((a, b) => b.overdueDays - a.overdueDays),
    [data.lrDetailRows]
  );

  const soaLines = useMemo(() => {
    if (!soaParty) return [];
    return data.lrDetailRows.filter(
      (l) => l.partyId === soaParty.id || l.partyName === soaParty.partyName
    );
  }, [soaParty, data.lrDetailRows]);

  return (
    <div className={styles.tabContent}>
      <ReportKpiStrip items={kpiItems} />

      <div className={styles.subToolbar}>
        <div className={styles.subTabGroup}>
          <button
            type="button"
            className={`${styles.subTabBtn} ${subTab === "summary" ? styles.subTabActive : ""}`}
            onClick={() => setSubTab("summary")}
          >
            Party Earning Summary ({data.partySummaries.length})
          </button>
          <button
            type="button"
            className={`${styles.subTabBtn} ${subTab === "trips" ? styles.subTabActive : ""}`}
            onClick={() => setSubTab("trips")}
          >
            Trip &amp; LR Details ({data.lrDetailRows.length})
          </button>
          <button
            type="button"
            className={`${styles.subTabBtn} ${subTab === "ageing" ? styles.subTabActive : ""}`}
            onClick={() => setSubTab("ageing")}
          >
            Receivables Ageing ({ageingRows.length})
          </button>
        </div>

        <div className={styles.inlineFilters}>
          <select
            value={selectedParty}
            onChange={(e) => setSelectedParty(e.target.value)}
            className={styles.filterSelect}
          >
            <option value="ALL">All Parties ({data.availableParties.length})</option>
            {data.availableParties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            value={billingStatus}
            onChange={(e) => setBillingStatus(e.target.value)}
            className={styles.filterSelect}
          >
            <option value="ALL">All Billing States</option>
            <option value="Billed">Billed Only</option>
            <option value="Unbilled">Unbilled LRs</option>
          </select>
        </div>
      </div>

      {/* Charts */}
      <div className={styles.chartsGrid}>
        <div className={styles.chartCard}>
          <div className={styles.chartHeader}>
            <h4>Party-Wise Earnings vs. Collections</h4>
            <span>Top parties by freight volume</span>
          </div>
          {data.partyChartData.length === 0 ? (
            <div className={styles.chartEmpty}>No party freight in this period.</div>
          ) : (
            <div className={styles.chartBody}>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={data.partyChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--line-slate-100-2)" />
                  <XAxis dataKey="party" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(val) => formatInr(val)} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="Earned" fill="var(--fg-sky-700)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Received" fill="var(--fg-green-600)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Balance" fill="var(--fg-amber-500)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className={styles.chartCard}>
          <div className={styles.chartHeader}>
            <h4>Receivables Ageing Buckets</h4>
            <span>Outstanding dues by overdue duration</span>
          </div>
          <div className={styles.chartBody}>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={data.ageingChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line-slate-100-2)" />
                <XAxis dataKey="bucket" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(val) => formatInr(val)} />
                <Bar dataKey="Amount" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className={styles.tableCard}>
        <div className={styles.tableHeader}>
          <div>
            <h4>
              {subTab === "summary"
                ? "Party-Wise Revenue, Collections & Receivables"
                : subTab === "trips"
                ? "Party Trip & Consignment (LR) Register"
                : "Overdue Receivables Ageing Schedule"}
            </h4>
            <span>
              {subTab === "summary"
                ? "Click any party row to open their Statement of Account (SOA)"
                : "Includes POD tracking and billing status"}
            </span>
          </div>
        </div>

        {subTab === "summary" && (
          <ReportTable
            key="party-summary"
            columns={partyColumns}
            rows={data.partySummaries}
            summaryRow={partySummaryRow}
            onRowClick={(row) => setSoaParty(row)}
            title="party-earning-summary"
          />
        )}

        {subTab === "trips" && (
          <ReportTable
            key="party-trips"
            columns={lrDetailColumns}
            rows={data.lrDetailRows}
            title="party-trip-lr-details"
          />
        )}

        {subTab === "ageing" && (
          <ReportTable
            key="party-ageing"
            columns={ageingColumns}
            rows={ageingRows}
            title="party-receivables-ageing"
          />
        )}
      </div>

      {/* Statement of Account (SOA) Drawer */}
      {soaParty && (
        <div className={styles.drawerBackdrop} onClick={() => setSoaParty(null)}>
          <div className={styles.drawer} onClick={(e) => e.stopPropagation()}>
            <div className={styles.drawerHeader}>
              <div>
                <h3>{soaParty.partyName} — Statement of Account</h3>
                <p>
                  GSTIN: {soaParty.partyGst} &bull; Phone: {soaParty.phone}
                </p>
              </div>
              <div className={styles.drawerHeaderActions}>
                <button
                  type="button"
                  className={styles.printBtn}
                  onClick={() => window.print()}
                >
                  <FiPrinter size={14} /> Print
                </button>
                <button
                  type="button"
                  className={styles.drawerClose}
                  onClick={() => setSoaParty(null)}
                >
                  <FiX size={18} />
                </button>
              </div>
            </div>

            <div className={styles.drawerBody}>
              <div className={styles.drawerStats}>
                <div>
                  <span>Total Business</span>
                  <strong>{formatInr(soaParty.totalFreight)}</strong>
                </div>
                <div>
                  <span>Received</span>
                  <strong className={styles.profitText}>
                    {formatInr(soaParty.receivedAmount)}
                  </strong>
                </div>
                <div>
                  <span>Net Balance Due</span>
                  <strong className={styles.expenseText}>
                    {formatInr(soaParty.balanceDue)}
                  </strong>
                </div>
              </div>

              <h5 className={styles.drawerSectionTitle}>
                Consignment / Trip Ledger ({soaLines.length} LRs)
              </h5>
              {soaLines.length === 0 ? (
                <p className={styles.mutedText}>No LRs recorded for this party in range.</p>
              ) : (
                <div className={styles.drawerList}>
                  {soaLines.map((l) => (
                    <div key={l.id} className={styles.drawerListItem}>
                      <div>
                        <strong>
                          {l.lrNumber} ({l.billingStatus})
                        </strong>
                        <span>
                          {l.lrDate} &bull; {l.route} &bull; {l.vehicleNo}
                        </span>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <strong>{formatInr(l.freight)}</strong>
                        <span style={{ display: "block", fontSize: "0.75rem", color: "var(--fg-red-500)" }}>
                          Bal: {formatInr(l.balance)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PartyReport;
