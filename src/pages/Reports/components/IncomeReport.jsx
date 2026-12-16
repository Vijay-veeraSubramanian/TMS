import React, { useMemo, useState } from "react";
import { FiTrendingUp, FiDollarSign, FiCreditCard, FiMapPin } from "react-icons/fi";
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import Badge from "../../../components/Badge/Badge";
import ReportTable from "../../../reporttable/ReportTable";
import ReportKpiStrip from "./ReportKpiStrip";
import { formatInr, getIncomeReportData } from "../../../services/reportService";
import styles from "../Reports.module.css";

const IncomeReport = ({ dateFrom, dateTo }) => {
  const [subTab, setSubTab] = useState("statement"); // "statement" | "cashflow" | "lanes"

  const data = useMemo(
    () => getIncomeReportData({ dateFrom, dateTo }),
    [dateFrom, dateTo]
  );

  const { pnl, cashVsAccrual } = data;

  const kpiItems = [
    {
      label: "Gross Turnover (Earned)",
      value: formatInr(pnl.totalRevenue),
      subtext: `Own: ${formatInr(pnl.ownRevenue)} • Brokerage: ${formatInr(pnl.brokerageRevenue)}`,
      tone: "info",
      icon: <FiTrendingUp size={16} />,
    },
    {
      label: "Gross Operating Profit",
      value: formatInr(pnl.grossProfit),
      subtext: `${pnl.grossMarginPct}% Gross Margin (${pnl.tripCount} trips)`,
      tone: pnl.grossProfit >= 0 ? "profit" : "expense",
      icon: <FiDollarSign size={16} />,
    },
    {
      label: "Net Operating Income (EBIT)",
      value: formatInr(pnl.netOperatingProfit),
      subtext: `${pnl.netMarginPct}% Net Margin after ${formatInr(pnl.officeOverheads)} overheads`,
      tone: pnl.netOperatingProfit >= 0 ? "profit" : "expense",
      icon: <FiTrendingUp size={16} />,
    },
    {
      label: "Actual Cash Collected",
      value: formatInr(cashVsAccrual.totalCashCollected),
      subtext: `Pending Receivables: ${formatInr(cashVsAccrual.pendingReceivables)}`,
      tone: "warning",
      icon: <FiCreditCard size={16} />,
    },
  ];

  const laneColumns = [
    {
      key: "lane",
      label: "Route / Lane",
      render: (r) => (
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontWeight: 600 }}>
          <FiMapPin size={13} color="var(--fg-sky-700)" /> {r.lane}
        </span>
      ),
      exportValue: (r) => r.lane,
    },
    { key: "tripsCount", label: "Trips", align: "right" },
    {
      key: "totalKms",
      label: "Total KMs",
      align: "right",
      render: (r) => r.totalKms.toLocaleString("en-IN"),
      exportValue: (r) => r.totalKms,
    },
    {
      key: "revenue",
      label: "Revenue (₹)",
      align: "right",
      render: (r) => formatInr(r.revenue),
      exportValue: (r) => r.revenue,
    },
    {
      key: "cost",
      label: "Direct Cost (₹)",
      align: "right",
      render: (r) => formatInr(r.cost),
      exportValue: (r) => r.cost,
    },
    {
      key: "netProfit",
      label: "Net Income (₹)",
      align: "right",
      render: (r) => (
        <span className={r.netProfit >= 0 ? styles.profitGreen : styles.profitRed}>
          {formatInr(r.netProfit)}
        </span>
      ),
      exportValue: (r) => r.netProfit,
    },
    {
      key: "marginPct",
      label: "Margin %",
      align: "right",
      render: (r) => (
        <Badge variant={r.marginPct >= 30 ? "success" : r.marginPct >= 15 ? "info" : "warning"}>
          {r.marginPct}%
        </Badge>
      ),
      exportValue: (r) => `${r.marginPct}%`,
    },
  ];

  const laneSummaryRow = {
    lane: "TOTAL",
    tripsCount: pnl.tripCount,
    revenue: formatInr(pnl.totalRevenue),
    cost: formatInr(pnl.directCosts - pnl.truckMaintenance),
    netProfit: formatInr(pnl.totalRevenue - (pnl.directCosts - pnl.truckMaintenance)),
    exportValues: {
      lane: "TOTAL",
      tripsCount: pnl.tripCount,
      revenue: pnl.totalRevenue,
      cost: pnl.directCosts - pnl.truckMaintenance,
      netProfit: pnl.totalRevenue - (pnl.directCosts - pnl.truckMaintenance),
    },
  };

  return (
    <div className={styles.tabContent}>
      <ReportKpiStrip items={kpiItems} />

      <div className={styles.subToolbar}>
        <div className={styles.subTabGroup}>
          <button
            type="button"
            className={`${styles.subTabBtn} ${subTab === "statement" ? styles.subTabActive : ""}`}
            onClick={() => setSubTab("statement")}
          >
            Consolidated P&amp;L Statement
          </button>
          <button
            type="button"
            className={`${styles.subTabBtn} ${subTab === "cashflow" ? styles.subTabActive : ""}`}
            onClick={() => setSubTab("cashflow")}
          >
            Monthly Trend &amp; Cash vs. Accrual
          </button>
          <button
            type="button"
            className={`${styles.subTabBtn} ${subTab === "lanes" ? styles.subTabActive : ""}`}
            onClick={() => setSubTab("lanes")}
          >
            Route / Lane Profitability ({data.laneProfitability.length})
          </button>
        </div>
      </div>

      {/* Monthly Income Trend Chart (visible on Statement & Cashflow) */}
      {subTab !== "lanes" && (
        <div className={styles.chartCard}>
          <div className={styles.chartHeader}>
            <h4>Monthly Revenue, Direct Costs &amp; Net Income Trend</h4>
            <span>Own Fleet + Brokerage combined monthly performance</span>
          </div>
          {data.monthlySeries.length === 0 ? (
            <div className={styles.chartEmpty}>No income data in selected range.</div>
          ) : (
            <div className={styles.chartBody}>
              <ResponsiveContainer width="100%" height={250}>
                <ComposedChart data={data.monthlySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--line-slate-100-2)" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(val) => formatInr(val)} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="OwnRevenue" stackId="rev" fill="var(--fg-sky-700)" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="BrokerageRevenue" stackId="rev" fill="var(--fg-sky-500)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="TotalExpense" fill="#ef4444" radius={[4, 4, 0, 0]} />
                  <Line
                    type="monotone"
                    dataKey="NetProfit"
                    stroke="#16a34a"
                    strokeWidth={3}
                    dot={{ r: 4 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}

      {subTab === "statement" && (
        <div className={styles.statementSheet} data-keep-light>
          <div className={styles.statementHeader}>
            <h3>WHEEL TRUCKERZ LOGISTICS</h3>
            <p>Consolidated Live Profit &amp; Loss Statement (Own Fleet + Brokerage)</p>
          </div>

          <table className={styles.stmtTable}>
            <tbody>
              <tr className={styles.stmtSectionHeader}>
                <td colSpan={2}>A. OWN / LEASED TRIPS</td>
              </tr>
              <tr>
                <td>Own Fleet Freight Revenue (LR Booked)</td>
                <td style={{ textAlign: "right" }}>{formatInr(pnl.ownRevenue)}</td>
              </tr>
              <tr>
                <td>Party Claims (Charged − Paid)</td>
                <td style={{ textAlign: "right" }}>{formatInr(pnl.ownClaimsNet || 0)}</td>
              </tr>
              <tr>
                <td>Less: Fuel / Diesel (Direct &amp; Fuel Out)</td>
                <td style={{ textAlign: "right" }}>-{formatInr(pnl.fuelCost)}</td>
              </tr>
              <tr>
                <td>Less: Toll Plazas (FASTag)</td>
                <td style={{ textAlign: "right" }}>-{formatInr(pnl.tollCost)}</td>
              </tr>
              <tr>
                <td>Less: Driver Bata, Hamali &amp; Trip Charges</td>
                <td style={{ textAlign: "right" }}>-{formatInr(pnl.bataOtherTripCost)}</td>
              </tr>
              <tr>
                <td>Add: Other Trip Charges / Receipts / Driver Fines</td>
                <td style={{ textAlign: "right" }}>{formatInr(pnl.ownOtherCharges || 0)}</td>
              </tr>
              <tr>
                <td>Less: Truck Servicing, Tyres, Permits &amp; Documents</td>
                <td style={{ textAlign: "right" }}>-{formatInr(pnl.truckMaintenance)}</td>
              </tr>
              {(pnl.driverSalaryCost || 0) > 0 && (
                <tr>
                  <td>Less: Driver Salaries</td>
                  <td style={{ textAlign: "right" }}>-{formatInr(pnl.driverSalaryCost)}</td>
                </tr>
              )}
              <tr className={styles.stmtSubTotal}>
                <td>PROFIT FROM OWN TRIPS (A)</td>
                <td style={{ textAlign: "right" }}>{formatInr(pnl.netOwnProfit ?? 0)}</td>
              </tr>

              <tr className={styles.stmtSectionHeader}>
                <td colSpan={2}>B. MARKET / BROKERAGE TRIPS</td>
              </tr>
              <tr>
                <td>Brokerage Consignment Freight Revenue</td>
                <td style={{ textAlign: "right" }}>{formatInr(pnl.brokerageRevenue)}</td>
              </tr>
              {(pnl.marketClaimsNet || 0) !== 0 && (
                <tr>
                  <td>Party Claims (Market Trips)</td>
                  <td style={{ textAlign: "right" }}>{formatInr(pnl.marketClaimsNet)}</td>
                </tr>
              )}
              <tr>
                <td>Less: Broker Lorry Hire Freight</td>
                <td style={{ textAlign: "right" }}>-{formatInr(pnl.vendorHireCost)}</td>
              </tr>
              {(pnl.marketExtraTripCost || 0) > 0 && (
                <tr>
                  <td>Less: Extra Market Trip Charges</td>
                  <td style={{ textAlign: "right" }}>-{formatInr(pnl.marketExtraTripCost)}</td>
                </tr>
              )}
              {(pnl.marketOtherCharges || 0) !== 0 && (
                <tr>
                  <td>Add: Other Market Trip Receipts</td>
                  <td style={{ textAlign: "right" }}>{formatInr(pnl.marketOtherCharges)}</td>
                </tr>
              )}
              <tr className={styles.stmtSubTotal}>
                <td>PROFIT FROM MARKET TRIPS (B)</td>
                <td style={{ textAlign: "right" }}>{formatInr(pnl.netMarketProfit ?? 0)}</td>
              </tr>

              <tr className={styles.stmtSectionHeader}>
                <td colSpan={2}>C. GENERAL EXPENSES &amp; COMPANY RECEIPTS</td>
              </tr>
              {(pnl.generalOtherIncome || 0) > 0 && (
                <tr>
                  <td>Add: General Company Receipts / Misc Income</td>
                  <td style={{ textAlign: "right" }}>{formatInr(pnl.generalOtherIncome)}</td>
                </tr>
              )}
              <tr>
                <td>Less: Branch Office &amp; Yard Rent, Staff Salaries &amp; Overheads (C)</td>
                <td style={{ textAlign: "right" }}>-{formatInr(pnl.officeOverheads)}</td>
              </tr>

              <tr className={styles.stmtGrandTotal}>
                <td>TOTAL NET P&amp;L [A + B − C]</td>
                <td style={{ textAlign: "right" }}>
                  {formatInr(pnl.netOperatingProfit)} ({pnl.netMarginPct}%)
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {subTab === "cashflow" && (
        <div className={styles.chartsGrid}>
          <div className={styles.chartCard}>
            <div className={styles.chartHeader}>
              <h4>Accrual vs. Realized Cash Flow</h4>
              <span>Earned freight compared to actual bank/cash movement</span>
            </div>
            <div className={styles.gstSummaryBox}>
              <div className={styles.gstSummaryRow}>
                <span>Total Freight Earned (Accrual)</span>
                <strong>{formatInr(cashVsAccrual.earnedRevenue)}</strong>
              </div>
              <div className={styles.gstSummaryRow}>
                <span>Cash Collected (Vouchers + LR Advances)</span>
                <strong className={styles.profitGreen}>
                  {formatInr(cashVsAccrual.totalCashCollected)}
                </strong>
              </div>
              <div className={styles.gstSummaryRow}>
                <span>Uncollected Freight / Receivables</span>
                <strong className={styles.profitRed}>
                  {formatInr(cashVsAccrual.pendingReceivables)}
                </strong>
              </div>
              <div className={styles.gstSummaryRow}>
                <span>Cash Outflow (Expenses + Vendor Payouts)</span>
                <strong className={styles.expenseText}>
                  {formatInr(cashVsAccrual.totalCashOutflow)}
                </strong>
              </div>
              <div className={styles.gstSummaryRow}>
                <span>Net Cash Position (Inflow − Outflow)</span>
                <strong
                  className={
                    cashVsAccrual.netCashFlow >= 0 ? styles.profitGreen : styles.profitRed
                  }
                >
                  {formatInr(cashVsAccrual.netCashFlow)}
                </strong>
              </div>
            </div>
          </div>

          <div className={styles.chartCard}>
            <div className={styles.chartHeader}>
              <h4>Revenue Mix &amp; Cost Efficiency</h4>
              <span>Share of Own Fleet vs. Brokerage operations</span>
            </div>
            <div className={styles.gstSummaryBox}>
              <div className={styles.gstSummaryRow}>
                <span>Own Fleet Share of Revenue</span>
                <strong>
                  {pnl.totalRevenue > 0
                    ? `${((pnl.ownRevenue / pnl.totalRevenue) * 100).toFixed(1)}%`
                    : "0.0%"}
                </strong>
              </div>
              <div className={styles.gstSummaryRow}>
                <span>Brokerage Share of Revenue</span>
                <strong>
                  {pnl.totalRevenue > 0
                    ? `${((pnl.brokerageRevenue / pnl.totalRevenue) * 100).toFixed(1)}%`
                    : "0.0%"}
                </strong>
              </div>
              <div className={styles.gstSummaryRow}>
                <span>Direct Cost Ratio</span>
                <strong>
                  {pnl.totalRevenue > 0
                    ? `${((pnl.directCosts / pnl.totalRevenue) * 100).toFixed(1)}%`
                    : "0.0%"}
                </strong>
              </div>
              <div className={styles.gstSummaryRow}>
                <span>Overhead Ratio</span>
                <strong>
                  {pnl.totalRevenue > 0
                    ? `${((pnl.officeOverheads / pnl.totalRevenue) * 100).toFixed(1)}%`
                    : "0.0%"}
                </strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === "lanes" && (
        <div className={styles.tableCard}>
          <div className={styles.tableHeader}>
            <div>
              <h4>Route / Lane-Wise Income &amp; Margin Analysis</h4>
              <span>Discover which corridors generate the highest net profit</span>
            </div>
          </div>
          <ReportTable
            key="income-lanes"
            columns={laneColumns}
            rows={data.laneProfitability}
            summaryRow={laneSummaryRow}
            title="route-lane-profitability"
          />
        </div>
      )}
    </div>
  );
};

export default IncomeReport;
