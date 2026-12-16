import { StatCard } from "../../../components/Card/Card";
import React, { useMemo } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { FiTruck, FiTrendingUp, FiCreditCard, FiExternalLink, FiCheckCircle } from "react-icons/fi";
import Card from "../../../components/Card/Card";
import Badge from "../../../components/Badge/Badge";
import { getVehicleStats } from "../../Vehicle/vehicleStore";
import styles from "../Dashboard.module.css";

const PIE_COLORS = ["var(--chart-primary)", "#2563eb", "#0ea5e9", "#f59e0b", "#10b981", "#8b5cf6", "#ef4444"];

const AnalyticsTab = ({
  trips = [],
  expenses = [],
  vehicles = [],
  receivables = [],
  payables = [],
  executiveInsights = [],
  onNavigate,
}) => {
  const tripChartData = useMemo(() => {
    return trips.slice(0, 8).map((t) => ({
      name: t.id,
      route: t.route || "",
      Freight: Number(t.freight) || 0,
      Expense: Number(t.totalExpense) || 0,
      Profit: Number(t.profit ?? ((Number(t.freight) || 0) - (Number(t.totalExpense) || 0))),
    }));
  }, [trips]);

  const expenseBreakdown = useMemo(() => {
    const map = new Map();
    expenses
      .filter((e) => e.status !== "Rejected")
      .forEach((e) => {
        const cat = e.category || "Other";
        map.set(cat, (map.get(cat) || 0) + (Number(e.amount) || 0));
      });
    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [expenses]);

  const vehicleStats = useMemo(() => getVehicleStats(vehicles), [vehicles]);

  const ownSummary = useMemo(() => {
    const list = trips.filter((t) => t.category === "Own Truck");
    const rev = list.reduce((s, t) => s + (Number(t.freight) || 0), 0);
    const prof = list.reduce((s, t) => s + (Number(t.profit) || 0), 0);
    return { count: list.length, rev, prof, margin: rev > 0 ? ((prof / rev) * 100).toFixed(1) : "0.0" };
  }, [trips]);

  const brokSummary = useMemo(() => {
    const list = trips.filter((t) => t.category === "Brokerage");
    const rev = list.reduce((s, t) => s + (Number(t.freight) || 0), 0);
    const prof = list.reduce((s, t) => s + (Number(t.profit) || 0), 0);
    return { count: list.length, rev, prof, margin: rev > 0 ? ((prof / rev) * 100).toFixed(1) : "0.0" };
  }, [trips]);

  return (
    <div className={styles.analyticsTabContent}>
      {/* Executive Summary Strip */}
      <div className={styles.analyticsKpiGrid}>
        <StatCard label={<>Own Fleet Margin ({ownSummary.count} Trips)</>} value={<>₹{ownSummary.prof.toLocaleString("en-IN")}</>} hint={<>Revenue ₹{ownSummary.rev.toLocaleString("en-IN")} • {ownSummary.margin}% Margin</>} icon={<FiTrendingUp size={20} />} tone="success" />

        <StatCard label={<>Brokerage Commission ({brokSummary.count} Trips)</>} value={<>₹{brokSummary.prof.toLocaleString("en-IN")}</>} hint={<>Billing ₹{brokSummary.rev.toLocaleString("en-IN")} • {brokSummary.margin}% Spread</>} icon={<FiCreditCard size={20} />} tone="info" />

        <StatCard label="Fleet Readiness" value={<>{vehicleStats.available} Free / {vehicleStats.total} Total</>} hint={<>{vehicleStats.onTrip} On Trip • {vehicleStats.maintenance} Maintenance</>} icon={<FiTruck size={20} />} tone="info" />
      </div>

      {/* Charts Row */}
      <div className={styles.chartsGrid}>
        <Card className={styles.chartCard}>
          <div className={styles.chartHeader}>
            <div>
              <h4>Trip-Wise Freight vs Expense &amp; Net Profit</h4>
              <p>Live P&amp;L across recent Own Fleet &amp; Brokerage dispatches</p>
            </div>
            <button type="button" className={styles.viewAllBtn} onClick={() => onNavigate("/reports")}>
              Full Reports <FiExternalLink size={13} />
            </button>
          </div>
          <div className={styles.chartBody}>
            {tripChartData.length === 0 ? (
              <div className={styles.emptyChartMsg}>No trip data yet. Dispatch a trip to see P&amp;L bars.</div>
            ) : (
              <ResponsiveContainer width="100%" height={290}>
                <BarChart data={tripChartData} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--line-slate-100)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "var(--fg-slate-700-2)" }} />
                  <YAxis tick={{ fontSize: 11, fill: "var(--fg-slate-700-2)" }} />
                  <Tooltip
                    formatter={(value) => `₹${Number(value).toLocaleString("en-IN")}`}
                    contentStyle={{ borderRadius: 8, borderColor: "var(--line-slate-200)", fontSize: 12 }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="Freight" fill="var(--fg-blue-500-2)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Expense" fill="var(--fg-amber-500)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Profit" fill="var(--fg-emerald-600)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card className={styles.chartCard}>
          <div className={styles.chartHeader}>
            <div>
              <h4>Operating Expense Mix</h4>
              <p>Derived live from Trip, Truck &amp; Driver App expenses</p>
            </div>
            <button type="button" className={styles.viewAllBtn} onClick={() => onNavigate("/tripexpenses")}>
              Expense Ledger <FiExternalLink size={13} />
            </button>
          </div>
          <div className={styles.chartBody}>
            {expenseBreakdown.length === 0 ? (
              <div className={styles.emptyChartMsg}>No expenses logged yet.</div>
            ) : (
              <ResponsiveContainer width="100%" height={290}>
                <PieChart>
                  <Pie
                    data={expenseBreakdown}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={95}
                    paddingAngle={3}
                  >
                    {expenseBreakdown.map((entry, index) => (
                      <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => `₹${Number(value).toLocaleString("en-IN")}`}
                    contentStyle={{ borderRadius: 8, borderColor: "var(--line-slate-200)", fontSize: 12 }}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>

      {/* Bottom Interactive Lists: Fleet Readiness + Receivables & Payables + AI Insights */}
      <div className={styles.analyticsBottomGrid}>
        <Card className={styles.accountCard}>
          <div className={styles.accountCardHeader}>
            <FiTruck size={17} className={styles.accIcon} />
            <h4>Own Fleet Availability Board</h4>
          </div>
          <div className={styles.accItemsList}>
            {vehicles.slice(0, 5).map((v) => {
              const badgeVar =
                v.status === "Available" ? "success" : v.status === "In Transit" ? "info" : "warning";
              return (
                <div key={v.id} className={styles.accItem}>
                  <div className={styles.accItemLeft}>
                    <span className={styles.accItemName}>{v.regNo || v.truckNumber}</span>
                    <span className={styles.accItemSub}>{v.name || v.type}</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                    <Badge variant={badgeVar}>{v.status}</Badge>
                    <button
                      type="button"
                      className={styles.miniActionBtn}
                      onClick={() => onNavigate(v.status === "Available" ? "/trips/new" : `/vehicles/${v.id}`)}
                    >
                      {v.status === "Available" ? "Book" : "Inspect"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className={styles.accountCard}>
          <div className={styles.accountCardHeader}>
            <FiCreditCard size={17} className={styles.accIcon} />
            <h4>Top Party Receivables &amp; Vendor Payables</h4>
          </div>
          <div className={styles.accItemsList}>
            {receivables
              .filter((r) => r.balanceDue > 0)
              .slice(0, 3)
              .map((r) => (
                <div key={r.id} className={styles.accItem}>
                  <div className={styles.accItemLeft}>
                    <span className={styles.accItemName}>Receivable: {r.name}</span>
                    <span className={styles.accItemSub}>
                      {r.invoiceCount} Inv • {r.unbilledLrCount} Unbilled LR
                    </span>
                  </div>
                  <span className={styles.accItemAmount}>₹{r.balanceDue.toLocaleString("en-IN")}</span>
                </div>
              ))}
            {payables
              .filter((p) => p.amountPayable > 0)
              .slice(0, 2)
              .map((p) => (
                <div key={p.id} className={styles.accItem}>
                  <div className={styles.accItemLeft}>
                    <span className={styles.accItemName}>Payable: {p.name}</span>
                    <span className={styles.accItemSub}>{p.tripCount} Brokerage trip(s)</span>
                  </div>
                  <span className={`${styles.accItemAmount} ${styles.amberText}`}>
                    ₹{p.amountPayable.toLocaleString("en-IN")}
                  </span>
                </div>
              ))}
          </div>
          <div className={styles.accountCardFooter}>
            <button type="button" className={styles.pnlReportBtn} onClick={() => onNavigate("/accounting")}>
              <FiCheckCircle size={14} /> Open Full Accounts &amp; Settlements
            </button>
          </div>
        </Card>

        <Card className={styles.accountCard}>
          <div className={styles.accountCardHeader}>
            <FiTrendingUp size={17} className={styles.accIcon} />
            <h4>AI Executive P&amp;L Highlights</h4>
          </div>
          <ul className={styles.insightsList}>
            {executiveInsights.map((ins, i) => (
              <li key={i}>{ins}</li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
};

export default AnalyticsTab;
