import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiTruck,
  FiDroplet,
  FiTool,
  FiTrendingUp,
  FiX,
  FiExternalLink,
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
  PieChart,
  Pie,
  Cell,
} from "recharts";
import Badge from "../../../components/Badge/Badge";
import ReportTable from "../../../reporttable/ReportTable";
import ReportKpiStrip from "./ReportKpiStrip";
import { formatInr, getOwnVehicleReportData } from "../../../services/reportService";
import styles from "../Reports.module.css";

const OwnVehicleReport = ({ dateFrom, dateTo }) => {
  const navigate = useNavigate();
  const [subTab, setSubTab] = useState("summary"); // "summary" | "trips" | "expenses"
  const [selectedVehicle, setSelectedVehicle] = useState("ALL");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [drawerVehicle, setDrawerVehicle] = useState(null);

  const data = useMemo(
    () =>
      getOwnVehicleReportData({
        dateFrom,
        dateTo,
        vehicleNo: selectedVehicle,
        expenseCategory: selectedCategory,
      }),
    [dateFrom, dateTo, selectedVehicle, selectedCategory]
  );

  const { totals } = data;

  const kpiItems = [
    {
      label: "Own Fleet Revenue",
      value: formatInr(totals.revenue),
      subtext: `${totals.tripsCount} trip(s) • ${totals.totalKms.toLocaleString("en-IN")} KMs`,
      tone: "info",
      icon: <FiTruck size={16} />,
    },
    {
      label: "Fuel & Running Cost",
      value: formatInr(totals.fuelCost),
      subtext: `${totals.revenue > 0 ? ((totals.fuelCost / totals.revenue) * 100).toFixed(1) : "0.0"}% of Revenue • Toll: ${formatInr(totals.tollCost)}`,
      tone: "expense",
      icon: <FiDroplet size={16} />,
    },
    {
      label: "Bata, Maint. & Other",
      value: formatInr(totals.bataCost + totals.otherTripCost + totals.maintenanceCost),
      subtext: `Truck Maint: ${formatInr(totals.maintenanceCost)} • Cost/Km: ₹${totals.costPerKm}`,
      tone: "warning",
      icon: <FiTool size={16} />,
    },
    {
      label: "Net Fleet Profit",
      value: formatInr(totals.netProfit),
      subtext: `${totals.marginPct}% Margin • ₹${totals.profitPerKm}/Km • ${totals.activeVehicles} active / ${totals.idleVehicles} idle`,
      tone: totals.netProfit >= 0 ? "profit" : "expense",
      icon: <FiTrendingUp size={16} />,
    },
  ];

  // Vehicle P&L Columns
  const vehicleColumns = [
    {
      key: "vehicleNo",
      label: "Vehicle Reg No.",
      render: (r) => (
        <button
          type="button"
          className={styles.linkBtn}
          onClick={(e) => {
            e.stopPropagation();
            setDrawerVehicle(r);
          }}
        >
          {r.vehicleNo}
        </button>
      ),
      exportValue: (r) => r.vehicleNo,
    },
    { key: "driverName", label: "Driver" },
    {
      key: "status",
      label: "Status",
      render: (r) => (
        <Badge
          variant={
            r.status === "Available"
              ? "success"
              : r.status === "In Transit"
              ? "info"
              : r.status === "Maintenance"
              ? "danger"
              : "default"
          }
        >
          {r.status}
        </Badge>
      ),
      exportValue: (r) => r.status,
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
      label: "Earning (₹)",
      align: "right",
      render: (r) => formatInr(r.revenue),
      exportValue: (r) => r.revenue,
    },
    {
      key: "fuelCost",
      label: "Fuel (₹)",
      align: "right",
      render: (r) => formatInr(r.fuelCost),
      exportValue: (r) => r.fuelCost,
    },
    {
      key: "maintenanceCost",
      label: "Maint. (₹)",
      align: "right",
      render: (r) => formatInr(r.maintenanceCost),
      exportValue: (r) => r.maintenanceCost,
    },
    {
      key: "totalCost",
      label: "Total Exp. (₹)",
      align: "right",
      render: (r) => formatInr(r.totalCost),
      exportValue: (r) => r.totalCost,
    },
    {
      key: "netProfit",
      label: "Net Profit (₹)",
      align: "right",
      render: (r) => (
        <span className={r.netProfit >= 0 ? styles.profitGreen : styles.profitRed}>
          {formatInr(r.netProfit)}
        </span>
      ),
      exportValue: (r) => r.netProfit,
    },
    {
      key: "profitPerKm",
      label: "Profit/Km",
      align: "right",
      render: (r) => `₹${r.profitPerKm}`,
      exportValue: (r) => r.profitPerKm,
    },
    {
      key: "marginPct",
      label: "Margin %",
      align: "right",
      render: (r) => (
        <Badge variant={r.marginPct >= 30 ? "success" : r.marginPct > 0 ? "info" : "default"}>
          {r.marginPct}%
        </Badge>
      ),
      exportValue: (r) => `${r.marginPct}%`,
    },
  ];

  const vehicleSummaryRow = {
    vehicleNo: "TOTAL",
    tripsCount: totals.tripsCount,
    totalKms: totals.totalKms.toLocaleString("en-IN"),
    revenue: formatInr(totals.revenue),
    fuelCost: formatInr(totals.fuelCost),
    maintenanceCost: formatInr(totals.maintenanceCost),
    totalCost: formatInr(totals.totalCost),
    netProfit: formatInr(totals.netProfit),
    profitPerKm: `₹${totals.profitPerKm}`,
    marginPct: `${totals.marginPct}%`,
    exportValues: {
      vehicleNo: "TOTAL",
      tripsCount: totals.tripsCount,
      totalKms: totals.totalKms,
      revenue: totals.revenue,
      fuelCost: totals.fuelCost,
      maintenanceCost: totals.maintenanceCost,
      totalCost: totals.totalCost,
      netProfit: totals.netProfit,
      profitPerKm: totals.profitPerKm,
      marginPct: `${totals.marginPct}%`,
    },
  };

  // Trip-wise Columns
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
    { key: "vehicle", label: "Vehicle" },
    { key: "driverOrVendor", label: "Driver" },
    { key: "customer", label: "Party" },
    { key: "route", label: "Route" },
    {
      key: "distanceKm",
      label: "KMs",
      align: "right",
      render: (r) => (r.distanceKm || 0).toLocaleString("en-IN"),
      exportValue: (r) => r.distanceKm || 0,
    },
    {
      key: "freight",
      label: "Freight (₹)",
      align: "right",
      render: (r) => formatInr(r.freight),
      exportValue: (r) => r.freight || 0,
    },
    {
      key: "totalExpense",
      label: "Expense (₹)",
      align: "right",
      render: (r) => formatInr(r.totalExpense),
      exportValue: (r) => r.totalExpense || 0,
    },
    {
      key: "profit",
      label: "Net Profit (₹)",
      align: "right",
      render: (r) => {
        const net = (r.freight || 0) - (r.totalExpense || 0);
        return (
          <span className={net >= 0 ? styles.profitGreen : styles.profitRed}>
            {formatInr(net)}
          </span>
        );
      },
      exportValue: (r) => (r.freight || 0) - (r.totalExpense || 0),
    },
    {
      key: "status",
      label: "Status",
      render: (r) => (
        <Badge variant={r.status === "Delivered" ? "success" : "info"}>{r.status}</Badge>
      ),
    },
  ];

  // Expense Register Columns
  const expenseColumns = [
    { key: "id", label: "Voucher ID" },
    { key: "date", label: "Date" },
    {
      key: "scope",
      label: "Scope",
      render: (r) => (
        <Badge variant={r.scope === "Truck" ? "warning" : "info"}>{r.scope}</Badge>
      ),
    },
    { key: "vehicleNo", label: "Vehicle" },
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
    { key: "category", label: "Category" },
    { key: "paidTo", label: "Paid To / Pump" },
    { key: "paymentMode", label: "Mode" },
    {
      key: "amount",
      label: "Amount (₹)",
      align: "right",
      render: (r) => formatInr(r.amount),
      exportValue: (r) => r.amount || 0,
    },
  ];

  const expenseTotal = data.expenseRows.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const expenseSummaryRow = {
    id: "TOTAL",
    amount: formatInr(expenseTotal),
    exportValues: { id: "TOTAL", amount: expenseTotal },
  };

  // Drawer trips & expenses for clicked vehicle
  const drawerTrips = useMemo(() => {
    if (!drawerVehicle) return [];
    return data.tripRows.filter(
      (t) => t.vehicle?.replace(/\s+/g, "").toUpperCase() === drawerVehicle.id
    );
  }, [drawerVehicle, data.tripRows]);

  const drawerExpenses = useMemo(() => {
    if (!drawerVehicle) return [];
    return data.expenseRows.filter(
      (e) => e.vehicleNo?.replace(/\s+/g, "").toUpperCase() === drawerVehicle.id
    );
  }, [drawerVehicle, data.expenseRows]);

  return (
    <div className={styles.tabContent}>
      <ReportKpiStrip items={kpiItems} />

      {/* Contextual Sub-Filters & Sub-Report Switcher */}
      <div className={styles.subToolbar}>
        <div className={styles.subTabGroup}>
          <button
            type="button"
            className={`${styles.subTabBtn} ${subTab === "summary" ? styles.subTabActive : ""}`}
            onClick={() => setSubTab("summary")}
          >
            Vehicle-Wise P&amp;L ({data.vehicleSummaries.length})
          </button>
          <button
            type="button"
            className={`${styles.subTabBtn} ${subTab === "trips" ? styles.subTabActive : ""}`}
            onClick={() => setSubTab("trips")}
          >
            Trip-Wise Earnings ({data.tripRows.length})
          </button>
          <button
            type="button"
            className={`${styles.subTabBtn} ${subTab === "expenses" ? styles.subTabActive : ""}`}
            onClick={() => setSubTab("expenses")}
          >
            Vehicle Expense Register ({data.expenseRows.length})
          </button>
        </div>

        <div className={styles.inlineFilters}>
          <select
            value={selectedVehicle}
            onChange={(e) => setSelectedVehicle(e.target.value)}
            className={styles.filterSelect}
          >
            <option value="ALL">All Vehicles ({data.availableVehicles.length})</option>
            {data.availableVehicles.map((reg) => (
              <option key={reg} value={reg}>
                {reg}
              </option>
            ))}
          </select>

          {subTab === "expenses" && (
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className={styles.filterSelect}
            >
              <option value="ALL">All Expense Categories</option>
              {data.availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Charts Row */}
      <div className={styles.chartsGrid}>
        <div className={styles.chartCard}>
          <div className={styles.chartHeader}>
            <h4>Vehicle Revenue vs. Expenses</h4>
            <span>Active trucks earning &amp; cost comparison</span>
          </div>
          {data.vehicleChartData.length === 0 ? (
            <div className={styles.chartEmpty}>No trip revenue recorded in this period.</div>
          ) : (
            <div className={styles.chartBody}>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={data.vehicleChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--line-slate-100-2)" />
                  <XAxis dataKey="vehicle" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(val) => formatInr(val)} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="Revenue" fill="var(--fg-sky-700)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Expenses" fill="#ef4444" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="NetProfit" fill="var(--fg-green-600)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className={styles.chartCard}>
          <div className={styles.chartHeader}>
            <h4>Fleet Cost Breakdown</h4>
            <span>Fuel, Toll, Bata, Hamali &amp; Maintenance split</span>
          </div>
          {data.expenseMixChart.length === 0 ? (
            <div className={styles.chartEmpty}>No fleet expenses in this period.</div>
          ) : (
            <div className={styles.chartBody}>
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie
                    data={data.expenseMixChart}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={84}
                    paddingAngle={3}
                  >
                    {data.expenseMixChart.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val) => formatInr(val)} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Main Data Table */}
      <div className={styles.tableCard}>
        <div className={styles.tableHeader}>
          <div>
            <h4>
              {subTab === "summary"
                ? "Vehicle-Wise Performance, Utilization & P&L"
                : subTab === "trips"
                ? "Own Fleet Trip-Wise Earnings"
                : "Own Vehicle Expense Register (Trip & Truck Maintenance)"}
            </h4>
            <span>
              {subTab === "summary"
                ? "Click any vehicle row to open its Expense & Trip drill-down drawer"
                : "Exportable to Excel, CSV, PDF or Print"}
            </span>
          </div>
        </div>

        {subTab === "summary" && (
          <ReportTable
            key="own-summary"
            columns={vehicleColumns}
            rows={data.vehicleSummaries}
            summaryRow={vehicleSummaryRow}
            onRowClick={(row) => setDrawerVehicle(row)}
            title="own-vehicle-pnl-summary"
          />
        )}

        {subTab === "trips" && (
          <ReportTable
            key="own-trips"
            columns={tripColumns}
            rows={data.tripRows}
            title="own-vehicle-trip-earnings"
          />
        )}

        {subTab === "expenses" && (
          <ReportTable
            key="own-expenses"
            columns={expenseColumns}
            rows={data.expenseRows}
            summaryRow={expenseSummaryRow}
            title="own-vehicle-expense-register"
          />
        )}
      </div>

      {/* Slide-Over Drill-Down Drawer */}
      {drawerVehicle && (
        <div className={styles.drawerBackdrop} onClick={() => setDrawerVehicle(null)}>
          <div className={styles.drawer} onClick={(e) => e.stopPropagation()}>
            <div className={styles.drawerHeader}>
              <div>
                <h3>{drawerVehicle.vehicleNo} — Vehicle Statement</h3>
                <p>
                  {drawerVehicle.modelName} &bull; Driver: {drawerVehicle.driverName}
                </p>
              </div>
              <button
                type="button"
                className={styles.drawerClose}
                onClick={() => setDrawerVehicle(null)}
              >
                <FiX size={18} />
              </button>
            </div>

            <div className={styles.drawerBody}>
              <div className={styles.drawerStats}>
                <div>
                  <span>Revenue</span>
                  <strong>{formatInr(drawerVehicle.revenue)}</strong>
                </div>
                <div>
                  <span>Total Expenses</span>
                  <strong className={styles.expenseText}>
                    {formatInr(drawerVehicle.totalCost)}
                  </strong>
                </div>
                <div>
                  <span>Net Profit</span>
                  <strong className={styles.profitText}>
                    {formatInr(drawerVehicle.netProfit)} ({drawerVehicle.marginPct}%)
                  </strong>
                </div>
              </div>

              <h5 className={styles.drawerSectionTitle}>
                Expense Breakdown ({drawerExpenses.length} vouchers)
              </h5>
              {drawerExpenses.length === 0 ? (
                <p className={styles.mutedText}>No expense vouchers recorded in this period.</p>
              ) : (
                <div className={styles.drawerList}>
                  {drawerExpenses.map((e) => (
                    <div key={e.id} className={styles.drawerListItem}>
                      <div>
                        <strong>{e.category}</strong>
                        <span>
                          {e.date} &bull; {e.paidTo || e.paymentMode}
                        </span>
                      </div>
                      <strong className={styles.expenseText}>{formatInr(e.amount)}</strong>
                    </div>
                  ))}
                </div>
              )}

              <h5 className={styles.drawerSectionTitle}>
                Trips Executed ({drawerTrips.length})
              </h5>
              {drawerTrips.length === 0 ? (
                <p className={styles.mutedText}>No trips in selected date range.</p>
              ) : (
                <div className={styles.drawerList}>
                  {drawerTrips.map((t) => (
                    <div key={t.id} className={styles.drawerListItem}>
                      <div>
                        <button
                          type="button"
                          className={styles.linkBtn}
                          onClick={() => navigate(`/trips/${t.id}`)}
                        >
                          {t.id} <FiExternalLink size={12} />
                        </button>
                        <span>
                          {t.date} &bull; {t.route}
                        </span>
                      </div>
                      <strong className={styles.profitGreen}>
                        {formatInr(t.freight)}
                      </strong>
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

export default OwnVehicleReport;
