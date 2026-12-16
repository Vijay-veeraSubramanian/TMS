import { StatCard } from "../../components/Card/Card";
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import dayjs from "dayjs";
import Swal from "sweetalert2";
import {
  FiArrowLeft,
  FiMapPin,
  FiMessageSquare,
  FiNavigation,
  FiPlus,
  FiTool,
  FiTrendingUp,
  FiDollarSign,
  FiDroplet,
  FiShield,
  FiAlertTriangle,
  FiCheckCircle,
  FiTruck,
  FiPhone,
  FiActivity,
  FiExternalLink,
  FiCreditCard,
  FiEdit2,
  FiFileText,
  FiEye,
  FiDownload,
  FiSliders,
  FiX,
} from "react-icons/fi";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import Badge from "../../components/Badge/Badge";
import EmptyState from "../../components/EmptyState/EmptyState";
import VehicleGraphic from "./components/VehicleGraphic";
import VehicleExpenseModal from "./components/VehicleExpenseModal";
import VehicleSlidePanel from "./components/VehicleSlidePanel";
import VehicleDocumentsSlidePanel from "./components/VehicleDocumentsSlidePanel";
import VehicleFinanceSlidePanel from "./components/VehicleFinanceSlidePanel";
import { getVehicleById, updateVehicle } from "./vehicleStore";
import {
  buildVehicleOverviewData,
  filterByPeriod,
  formatInr,
} from "./vehicleOverviewData";
import styles from "./VehicleDetail.module.css";

const STATUS_VARIANT = {
  Available: "success",
  "In Transit": "warning",
  Maintenance: "danger",
  Inactive: "default",
};

const STATUS_LABEL = {
  "In Transit": "Active En Route",
};

const PERIODS = [
  { key: "week", label: "This Week" },
  { key: "month", label: "This Month" },
  { key: "year", label: "This Year" },
];

const EXPENSE_COLORS = ["var(--chart-primary)", "#1d9bf0", "#f59e0b", "#16a34a"];

/**
 * VehicleDetail
 * Comprehensive single-vehicle overview (/vehicles/:vehicleId).
 * Combines an interactive SVG truck graphic, live status & route progress,
 * period-filtered P&L & Recharts visualizations, vehicle health/GPS signals,
 * statutory compliance countdowns, driver cross-link, and operational logs.
 */
const VehicleDetail = () => {
  const { vehicleId } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [refreshTick, setRefreshTick] = useState(0);
  const [period, setPeriod] = useState("month");
  const [chartView, setChartView] = useState("trend"); // "trend" | "breakdown"
  const [logTab, setLogTab] = useState("trips"); // "trips" | "fuel" | "maintenance"
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [editPanelOpen, setEditPanelOpen] = useState(false);
  const [docsPanelOpen, setDocsPanelOpen] = useState(false);
  const [financePanelTab, setFinancePanelTab] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);

  useEffect(() => {
    const action = searchParams.get("action");
    if (action === "documents") {
      setDocsPanelOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const vehicle = useMemo(() => {
    void refreshTick;
    return getVehicleById(vehicleId);
  }, [vehicleId, refreshTick]);

  const overview = useMemo(() => {
    void refreshTick;
    return buildVehicleOverviewData(vehicle);
  }, [vehicle, refreshTick]);

  const periodTrips = useMemo(
    () => (overview ? filterByPeriod(overview.trips, period) : []),
    [overview, period]
  );

  const periodFuelLogs = useMemo(
    () => (overview ? filterByPeriod(overview.fuelLogs, period) : []),
    [overview, period]
  );

  const periodMaintLogs = useMemo(
    () => (overview ? filterByPeriod(overview.maintenanceLogs, period) : []),
    [overview, period]
  );

  // Aggregate financial KPIs
  const kpis = useMemo(() => {
    const grossIncome = periodTrips.reduce((s, t) => s + t.freight, 0);
    const tripExpenses = periodTrips.reduce((s, t) => s + t.expense, 0);
    const maintCost = periodMaintLogs.reduce((s, m) => s + m.amount, 0);
    const totalExpense = tripExpenses + maintCost;
    const netProfit = grossIncome - totalExpense;
    const marginPct = grossIncome > 0 ? Math.round((netProfit / grossIncome) * 100) : 0;
    const totalKm = periodTrips.reduce((s, t) => s + t.distanceKm, 0);
    const revPerKm = totalKm > 0 ? Math.round(grossIncome / totalKm) : 0;
    const costPerKm = totalKm > 0 ? Math.round(totalExpense / totalKm) : 0;
    const profitPerKm = totalKm > 0 ? Math.round(netProfit / totalKm) : 0;

    const totalDays = period === "week" ? 7 : period === "month" ? 30 : 365;
    const activeDays = Math.min(totalDays, Math.max(periodTrips.length * 2, periodTrips.length));
    const utilizationPct =
      vehicle?.status === "Maintenance"
        ? Math.min(35, Math.round((activeDays / totalDays) * 100))
        : Math.min(96, Math.round((activeDays / totalDays) * 100));

    const fuelRowsWithMileage = periodFuelLogs.filter((f) => f.mileageKmL);
    const avgMileage =
      fuelRowsWithMileage.length > 0
        ? (
            fuelRowsWithMileage.reduce((s, f) => s + f.mileageKmL, 0) /
            fuelRowsWithMileage.length
          ).toFixed(1)
        : overview?.specs.avgMileageKmL || "4.2";

    return {
      grossIncome,
      totalExpense,
      netProfit,
      marginPct,
      totalKm,
      revPerKm,
      costPerKm,
      profitPerKm,
      utilizationPct,
      activeDays,
      totalDays,
      avgMileage,
      maintCost,
    };
  }, [periodTrips, periodMaintLogs, periodFuelLogs, period, vehicle, overview]);

  // Chart data: Income vs Expense trend
  const trendChartData = useMemo(() => {
    if (!periodTrips.length && !periodMaintLogs.length) return [];

    if (period === "year") {
      const buckets = {};
      for (let i = 5; i >= 0; i--) {
        const m = dayjs().subtract(i, "month");
        buckets[m.format("YYYY-MM")] = { label: m.format("MMM"), income: 0, expense: 0 };
      }
      periodTrips.forEach((t) => {
        const key = dayjs(t.date).format("YYYY-MM");
        if (buckets[key]) {
          buckets[key].income += t.freight;
          buckets[key].expense += t.expense;
        }
      });
      periodMaintLogs.forEach((m) => {
        const key = dayjs(m.date).format("YYYY-MM");
        if (buckets[key]) buckets[key].expense += m.amount;
      });
      return Object.values(buckets);
    }

    // Weekly buckets for "week" or "month"
    const count = period === "week" ? 7 : 4;
    const buckets = [];
    for (let i = count - 1; i >= 0; i--) {
      if (period === "week") {
        const day = dayjs().subtract(i, "day");
        buckets.push({
          key: day.format("YYYY-MM-DD"),
          label: day.format("ddd"),
          income: 0,
          expense: 0,
        });
      } else {
        buckets.push({
          label: `W${count - i}`,
          start: dayjs().subtract((i + 1) * 7, "day"),
          end: dayjs().subtract(i * 7, "day"),
          income: 0,
          expense: 0,
        });
      }
    }

    periodTrips.forEach((t) => {
      if (period === "week") {
        const b = buckets.find((x) => x.key === t.date);
        if (b) {
          b.income += t.freight;
          b.expense += t.expense;
        }
      } else {
        const d = dayjs(t.date);
        const b = buckets.find((x) => !d.isBefore(x.start, "day") && !d.isAfter(x.end, "day")) || buckets[0];
        if (b) {
          b.income += t.freight;
          b.expense += t.expense;
        }
      }
    });

    periodMaintLogs.forEach((m) => {
      if (period === "week") {
        const b = buckets.find((x) => x.key === m.date);
        if (b) b.expense += m.amount;
      } else {
        const d = dayjs(m.date);
        const b = buckets.find((x) => !d.isBefore(x.start, "day") && !d.isAfter(x.end, "day")) || buckets[0];
        if (b) b.expense += m.amount;
      }
    });

    return buckets.map(({ label, income, expense }) => ({ label, income, expense }));
  }, [periodTrips, periodMaintLogs, period]);

  // Chart data: Expense breakdown donut
  const expenseSplitData = useMemo(() => {
    const fuel = periodTrips.reduce((s, t) => s + (t.expensesBreakdown?.fuelCost || 0), 0);
    const toll = periodTrips.reduce((s, t) => s + (t.expensesBreakdown?.tollExpense || 0), 0);
    const bata = periodTrips.reduce(
      (s, t) => s + (t.expensesBreakdown?.driverBata || 0) + (t.expensesBreakdown?.otherExpense || 0),
      0
    );
    const maint = kpis.maintCost;

    return [
      { name: "Fuel / Diesel", value: fuel },
      { name: "FASTag / Toll", value: toll },
      { name: "Maintenance", value: maint },
      { name: "Driver Bata & Other", value: bata },
    ].filter((d) => d.value > 0);
  }, [periodTrips, kpis.maintCost]);

  if (!vehicle || !overview) {
    return (
      <EmptyState
        title="Vehicle not found"
        message="This vehicle may have been removed from the fleet."
      />
    );
  }

  const { telemetry, driver, status } = vehicle;
  const { specs, compliance, activeTrip, matchedDriver } = overview;
  const complianceAlerts = compliance.filter(
    (c) => c.variant === "danger" || c.variant === "warning"
  );
  const loan = vehicle.loan || {};
  const loanEmiPct =
    loan.totalEmis > 0 ? Math.min(100, Math.round(((loan.paidEmis || 0) / loan.totalEmis) * 100)) : 0;

  const handleToggleMaintenance = () => {
    const nextStatus = status === "Maintenance" ? "Available" : "Maintenance";
    const nextLocation =
      nextStatus === "Maintenance" ? "Fleet Workshop Bay" : "Main Dispatch Hub";
    updateVehicle(vehicle.id, {
      status: nextStatus,
      location: nextLocation,
      telemetry: {
        ...telemetry,
        speedMph: 0,
        heading: nextStatus === "Maintenance" ? "In Shop" : "Parked",
      },
    });
    setRefreshTick((t) => t + 1);
    Swal.fire({
      icon: "success",
      title: `Status updated to ${nextStatus}`,
      timer: 1600,
      showConfirmButton: false,
    });
  };

  const handleMessageDriver = () => {
    if (!driver) return;
    Swal.fire({
      icon: "info",
      title: `Message ${driver.name}`,
      text: `Dispatch notification ready for ${driver.phone} (${vehicle.truckNumber}).`,
      confirmButtonColor: "var(--fg-sky-700)",
    });
  };

  return (
    <div className={styles.page}>
      {/* ================= Top Navigation & Quick Actions ================= */}
      <div className={styles.topActionBar}>
        <button className={styles.backBtn} onClick={() => navigate("/vehicles")}>
          <FiArrowLeft size={14} /> Back to Vehicle Inventory
        </button>

        <div className={styles.quickActions}>
          <button
            type="button"
            className={styles.outlineActionBtn}
            onClick={() => setEditPanelOpen(true)}
          >
            <FiEdit2 size={14} /> Edit Vehicle
          </button>
          <button
            type="button"
            className={styles.outlineActionBtn}
            onClick={() => setDocsPanelOpen(true)}
          >
            <FiShield size={14} /> Documents
          </button>
          <button
            type="button"
            className={styles.outlineActionBtn}
            onClick={handleToggleMaintenance}
          >
            <FiTool size={14} />
            {status === "Maintenance" ? "Mark Available" : "Send to Maintenance"}
          </button>
          <button
            type="button"
            className={styles.outlineActionBtn}
            onClick={() => setShowExpenseModal(true)}
          >
            <FiDollarSign size={14} /> Log Expense
          </button>
          <button
            type="button"
            className={styles.primaryActionBtn}
            onClick={() => navigate("/trips/new")}
          >
            <FiPlus size={14} /> Assign Trip
          </button>
        </div>
      </div>

      {/* ================= HERO SHOWCASE CARD ================= */}
      <div className={styles.heroCard}>
        <div className={styles.heroGraphicCol}>
          <VehicleGraphic
            status={status}
            fuelPercent={specs.fuelPercent}
            tyrePressurePercent={telemetry.tyrePressurePercent}
            loadPercent={specs.loadPercent}
            speedKmh={specs.speedKmh}
            truckNumber={vehicle.truckNumber}
          />
        </div>

        <div className={styles.heroInfoCol}>
          <div className={styles.heroHeader}>
            <div>
              <div className={styles.titleRow}>
                <h2>{vehicle.truckNumber}</h2>
                <span className={styles.regPill}>{vehicle.regNo}</span>
                <Badge variant={STATUS_VARIANT[status] || "default"}>
                  {STATUS_LABEL[status] || status}
                </Badge>
              </div>
              <p className={styles.vehicleModel}>
                {vehicle.name} <span className={styles.subDivider}>·</span> {specs.bodyType}
              </p>
              <p className={styles.locationLine}>
                <FiMapPin size={13} /> {vehicle.location}
              </p>
            </div>
          </div>

          <div className={styles.specGrid}>
            <div className={styles.specItem}>
              <span className={styles.specLabel}>Payload Capacity</span>
              <strong className={styles.specValue}>
                {specs.capacityTons} Tons ({specs.capacityCubicFt} cu.ft)
              </strong>
            </div>
            <div className={styles.specItem}>
              <span className={styles.specLabel}>Odometer</span>
              <strong className={styles.specValue}>
                {specs.odometerKm.toLocaleString("en-IN")} km
              </strong>
            </div>
            <div className={styles.specItem}>
              <span className={styles.specLabel}>Avg Mileage</span>
              <strong className={styles.specValue}>{specs.avgMileageKmL} km/L</strong>
            </div>
            <div className={styles.specItem}>
              <span className={styles.specLabel}>FASTag Balance</span>
              <strong
                className={
                  specs.fastagBalance < 1000 ? styles.specValueWarn : styles.specValue
                }
              >
                {formatInr(specs.fastagBalance)}
              </strong>
            </div>
            <div className={styles.specItem}>
              <span className={styles.specLabel}>Chassis No.</span>
              <strong className={styles.specValueMono}>{specs.chassisNumber}</strong>
            </div>
            <div className={styles.specItem}>
              <span className={styles.specLabel}>Engine No.</span>
              <strong className={styles.specValueMono}>{specs.engineNumber}</strong>
            </div>
          </div>

          {/* Live Active Trip Progress Strip when In Transit */}
          {activeTrip && (
            <div className={styles.liveTripStrip}>
              <div className={styles.liveTripTop}>
                <span className={styles.liveTripBadge}>
                  <FiNavigation size={12} /> Active Trip · {activeTrip.id}
                </span>
                <span className={styles.liveTripMeta}>
                  {activeTrip.lrId ? `LR: ${activeTrip.lrId} · ` : ""}
                  ETA: {activeTrip.eta}
                </span>
              </div>
              <div className={styles.liveTripRoute}>
                <strong>{activeTrip.route}</strong>
                <span>{activeTrip.customer}</span>
              </div>
              <div className={styles.progressTrack}>
                <div
                  className={styles.progressFill}
                  style={{ width: `${activeTrip.progressPct}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ================= PERIOD FILTER & FINANCIAL KPI STRIP ================= */}
      <div className={styles.periodRow}>
        <div>
          <h4 className={styles.sectionTitle}>Vehicle Income &amp; Performance</h4>
          <p className={styles.periodHint}>
            {periodTrips.length} trip(s) · {kpis.totalKm.toLocaleString("en-IN")} km covered
          </p>
        </div>
        <div className={styles.segmentedTabs}>
          {PERIODS.map((p) => (
            <button
              key={p.key}
              type="button"
              className={`${styles.segmentBtn} ${
                period === p.key ? styles.segmentBtnActive : ""
              }`}
              onClick={() => setPeriod(p.key)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.kpiGrid}>
        <StatCard label="Gross Freight Income" value={formatInr(kpis.grossIncome)} hint={<>₹{kpis.revPerKm}/km · {periodTrips.length} trips</>} icon={<FiTrendingUp size={18} />} tone="info" />

        <StatCard label="Total Expenses" value={formatInr(kpis.totalExpense)} hint={<>₹{kpis.costPerKm}/km (Fuel, Toll, Maint.)</>} icon={<FiDroplet size={18} />} tone="warning" />

        <StatCard label="Net Vehicle Profit" value={<>{kpis.netProfit >= 0 ? "" : "-"} {formatInr(Math.abs(kpis.netProfit))}</>} hint={<>{kpis.marginPct}% Margin · ₹{kpis.profitPerKm}/km</>} icon={<FiDollarSign size={18} />} tone="danger" />

        <StatCard label={<>Utilization &amp; Mileage</>} value={<>{kpis.utilizationPct}%</>} hint={<>{kpis.activeDays}/{kpis.totalDays} days active · {kpis.avgMileage} km/L</>} icon={<FiActivity size={18} />} tone="info" />
      </div>

      {/* ================= MAIN 2-COLUMN DASHBOARD ================= */}
      <div className={styles.layout}>
        {/* ================= LEFT COLUMN: Charts + Operational Logs ================= */}
        <div className={styles.leftCol}>
          {/* Income vs Expense Analytics */}
          <div className={styles.card}>
            <div className={styles.cardHeading}>
              <span className={styles.cardHeadingLabel}>
                <FiTrendingUp size={15} /> Income &amp; Expense Analytics
              </span>
              <div className={styles.miniSegmented}>
                <button
                  type="button"
                  className={`${styles.miniSegBtn} ${
                    chartView === "trend" ? styles.miniSegActive : ""
                  }`}
                  onClick={() => setChartView("trend")}
                >
                  Income vs Expense
                </button>
                <button
                  type="button"
                  className={`${styles.miniSegBtn} ${
                    chartView === "breakdown" ? styles.miniSegActive : ""
                  }`}
                  onClick={() => setChartView("breakdown")}
                >
                  Cost Split
                </button>
              </div>
            </div>

            {chartView === "trend" ? (
              trendChartData.length === 0 ? (
                <EmptyState
                  title="No financial data in range"
                  message="Switch the period filter or log a trip to see trends."
                />
              ) : (
                <div className={styles.chartWrap}>
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={trendChartData} barGap={6}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--line-slate-100-2)" />
                      <XAxis dataKey="label" tick={{ fontSize: 12, fill: "var(--fg-slate-500-2)" }} />
                      <YAxis
                        tick={{ fontSize: 11, fill: "var(--fg-slate-500-2)" }}
                        tickFormatter={(v) => (v >= 1000 ? `₹${Math.round(v / 1000)}k` : `₹${v}`)}
                      />
                      <Tooltip
                        formatter={(val, name) => [
                          formatInr(val),
                          name === "income" ? "Gross Income" : "Total Expense",
                        ]}
                      />
                      <Legend
                        formatter={(v) => (v === "income" ? "Gross Income" : "Total Expense")}
                      />
                      <Bar dataKey="income" fill="var(--fg-sky-700)" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="expense" fill="var(--fg-amber-500)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )
            ) : expenseSplitData.length === 0 ? (
              <EmptyState title="No expenses recorded" message="No cost items in this period." />
            ) : (
              <div className={styles.splitGrid}>
                <div className={styles.donutWrap}>
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie
                        data={expenseSplitData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={52}
                        outerRadius={78}
                        paddingAngle={3}
                      >
                        {expenseSplitData.map((entry, idx) => (
                          <Cell
                            key={entry.name}
                            fill={EXPENSE_COLORS[idx % EXPENSE_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val) => formatInr(val)} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className={styles.splitLegend}>
                  {expenseSplitData.map((item, idx) => (
                    <div key={item.name} className={styles.splitRow}>
                      <span className={styles.splitName}>
                        <span
                          className={styles.splitDot}
                          style={{
                            backgroundColor: EXPENSE_COLORS[idx % EXPENSE_COLORS.length],
                          }}
                        />
                        {item.name}
                      </span>
                      <strong>{formatInr(item.value)}</strong>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Tabbed Operational Logs */}
          <div className={styles.card}>
            <div className={styles.cardHeading}>
              <div className={styles.miniSegmented}>
                <button
                  type="button"
                  className={`${styles.miniSegBtn} ${
                    logTab === "trips" ? styles.miniSegActive : ""
                  }`}
                  onClick={() => setLogTab("trips")}
                >
                  Trips &amp; P&amp;L ({periodTrips.length})
                </button>
                <button
                  type="button"
                  className={`${styles.miniSegBtn} ${
                    logTab === "fuel" ? styles.miniSegActive : ""
                  }`}
                  onClick={() => setLogTab("fuel")}
                >
                  Fuel &amp; FASTag ({periodFuelLogs.length})
                </button>
                <button
                  type="button"
                  className={`${styles.miniSegBtn} ${
                    logTab === "maintenance" ? styles.miniSegActive : ""
                  }`}
                  onClick={() => setLogTab("maintenance")}
                >
                  Maintenance ({periodMaintLogs.length})
                </button>
              </div>
            </div>

            {logTab === "trips" &&
              (periodTrips.length === 0 ? (
                <EmptyState title="No trips in this period" message="Try a wider period filter." />
              ) : (
                <div className={styles.tableWrap}>
                  <table className={styles.miniTable}>
                    <thead>
                      <tr>
                        <th>Trip</th>
                        <th>Date</th>
                        <th>Route &amp; Client</th>
                        <th>Freight</th>
                        <th>Net Profit</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {periodTrips.slice(0, 8).map((t) => (
                        <tr
                          key={t.id}
                          className={t.isReal ? styles.clickableRow : ""}
                          onClick={() => t.isReal && navigate(`/trips/${t.id}`)}
                        >
                          <td>
                            <span className={styles.monoStrong}>{t.id}</span>
                          </td>
                          <td>{dayjs(t.date).format("DD MMM")}</td>
                          <td>
                            <div className={styles.routeCell}>{t.route}</div>
                            <div className={styles.subCell}>{t.customer}</div>
                          </td>
                          <td>{formatInr(t.freight)}</td>
                          <td className={t.profit >= 0 ? styles.profitCell : styles.lossCell}>
                            {formatInr(t.profit)}
                          </td>
                          <td>
                            <Badge variant={t.status === "Delivered" ? "success" : "warning"}>
                              {t.status}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}

            {logTab === "fuel" &&
              (periodFuelLogs.length === 0 ? (
                <EmptyState
                  title="No fuel or FASTag logs"
                  message="Log fuel or toll expenses to track mileage."
                />
              ) : (
                <div className={styles.tableWrap}>
                  <table className={styles.miniTable}>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Type</th>
                        <th>Station / Plaza</th>
                        <th>Mileage</th>
                        <th>Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {periodFuelLogs.slice(0, 8).map((f) => (
                        <tr key={f.id}>
                          <td>{dayjs(f.date).format("DD MMM")}</td>
                          <td>
                            <Badge variant={f.type === "Diesel" ? "info" : "default"}>
                              {f.type}
                            </Badge>
                          </td>
                          <td>
                            <div className={styles.routeCell}>{f.station}</div>
                            <div className={styles.subCell}>{f.notes}</div>
                          </td>
                          <td>{f.mileageKmL ? `${f.mileageKmL} km/L` : "—"}</td>
                          <td className={styles.monoStrong}>{formatInr(f.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}

            {logTab === "maintenance" &&
              (periodMaintLogs.length === 0 ? (
                <EmptyState
                  title="No service records"
                  message="Use 'Log Expense' above to add workshop service history."
                />
              ) : (
                <div className={styles.tableWrap}>
                  <table className={styles.miniTable}>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Service Job</th>
                        <th>Type</th>
                        <th>Status</th>
                        <th>Cost</th>
                      </tr>
                    </thead>
                    <tbody>
                      {periodMaintLogs.slice(0, 8).map((m) => (
                        <tr key={m.id}>
                          <td>{dayjs(m.date).format("DD MMM YYYY")}</td>
                          <td>
                            <div className={styles.routeCell}>{m.job}</div>
                            <div className={styles.subCell}>{m.workshop}</div>
                          </td>
                          <td>{m.type}</td>
                          <td>
                            <Badge variant={m.status === "In Shop" ? "danger" : "success"}>
                              {m.status}
                            </Badge>
                          </td>
                          <td className={styles.monoStrong}>{formatInr(m.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}
          </div>
        </div>

        {/* ================= RIGHT COLUMN: Health, Compliance, Driver ================= */}
        <div className={styles.rightCol}>
          {/* Vehicle Health & GPS Telemetry */}
          <div className={styles.card}>
            <div className={styles.cardHeading}>
              <span className={styles.cardHeadingLabel}>
                <FiNavigation size={15} /> Live Health &amp; GPS Telemetry
              </span>
              <span className={styles.updatedTag}>{specs.lastPing}</span>
            </div>

            <div className={styles.healthBars}>
              <div className={styles.healthItem}>
                <div className={styles.healthTop}>
                  <span>Fuel Tank Level</span>
                  <strong>
                    {specs.fuelPercent}% ({specs.fuelLiters} / {specs.tankCapacityLiters} L)
                  </strong>
                </div>
                <div className={styles.rangeBar}>
                  <div
                    className={styles.rangeBarFill}
                    style={{
                      width: `${specs.fuelPercent}%`,
                      backgroundColor:
                        specs.fuelPercent >= 50
                          ? "var(--success)"
                          : specs.fuelPercent >= 25
                          ? "var(--warning)"
                          : "var(--danger)",
                    }}
                  />
                </div>
              </div>

              <div className={styles.healthItem}>
                <div className={styles.healthTop}>
                  <span>Tyre Pressure &amp; Tread</span>
                  <Badge variant={telemetry.tyrePressurePercent >= 80 ? "success" : "warning"}>
                    {telemetry.tyrePressurePercent}% ·{" "}
                    {telemetry.tyrePressurePercent >= 80 ? "Optimal" : "Inspect"}
                  </Badge>
                </div>
                <div className={styles.rangeBar}>
                  <div
                    className={styles.rangeBarFill}
                    style={{
                      width: `${telemetry.tyrePressurePercent}%`,
                      backgroundColor:
                        telemetry.tyrePressurePercent >= 80
                          ? "var(--success)"
                          : "var(--warning)",
                    }}
                  />
                </div>
              </div>
            </div>

            <div className={styles.infoList}>
              <div className={styles.infoRow}>
                <span>
                  <FiCreditCard size={13} /> FASTag Wallet
                </span>
                <div className={styles.inlineRight}>
                  <strong>{formatInr(specs.fastagBalance)}</strong>
                  {specs.fastagBalance < 1000 && <Badge variant="warning">Low</Badge>}
                </div>
              </div>
              <div className={styles.infoRow}>
                <span>
                  <FiTool size={13} /> Next PM Service
                </span>
                <strong>
                  {telemetry.nextPmMiles > 0
                    ? `In ${Math.round(telemetry.nextPmMiles * 1.609).toLocaleString("en-IN")} km`
                    : "Due Now (In Shop)"}
                </strong>
              </div>
              <div className={styles.infoRow}>
                <span>Diagnostics</span>
                <Badge variant={telemetry.systemsStatus === "All Normal" ? "success" : "danger"}>
                  {telemetry.systemsStatus}
                </Badge>
              </div>
              <div className={styles.infoRow}>
                <span>GPS Device ({specs.gpsProvider})</span>
                <span className={styles.monoSmall}>
                  {specs.gpsDeviceNumber} · Ign{" "}
                  <strong>{specs.ignition}</strong>
                </span>
              </div>
            </div>
          </div>

          {/* Compliance & Statutory Documents */}
          <div className={styles.card}>
            <div className={styles.cardHeading}>
              <span className={styles.cardHeadingLabel}>
                <FiShield size={15} /> Compliance &amp; Documents
              </span>
              <div className={styles.cardHeadingActions}>
                {complianceAlerts.length === 0 ? (
                  <Badge variant="success">OK</Badge>
                ) : (
                  <Badge variant="warning">{complianceAlerts.length} Alert(s)</Badge>
                )}
                <button
                  type="button"
                  className={styles.linkBtn}
                  onClick={() => setDocsPanelOpen(true)}
                >
                  <FiEdit2 size={12} /> Update
                </button>
              </div>
            </div>

            {vehicle.ownerName && (
              <div className={styles.ownerRow}>
                <span>Owner Name</span>
                <strong>{vehicle.ownerName}</strong>
              </div>
            )}

            <div className={styles.complianceList}>
              {compliance.map((doc) => (
                <div key={doc.key} className={styles.complianceRow}>
                  <div className={styles.docInfoCol}>
                    <p className={styles.docLabel}>{doc.label}</p>
                    <p className={styles.docMeta}>
                      {doc.number || "No number"}
                      {doc.expiryDate
                        ? ` · Exp ${dayjs(doc.expiryDate).format("DD MMM YYYY")}`
                        : ""}
                    </p>
                    {doc.fileName && (
                      <div className={styles.docFileRow}>
                        <span className={styles.docFileName}>
                          <FiFileText size={11} /> {doc.fileName}
                        </span>
                        {doc.fileDataUrl && (
                          <>
                            <button
                              type="button"
                              className={styles.docFileBtn}
                              onClick={() => setPreviewDoc(doc)}
                              title="Preview uploaded document"
                            >
                              <FiEye size={11} /> View
                            </button>
                            <a
                              href={doc.fileDataUrl}
                              download={doc.fileName}
                              className={styles.docFileBtn}
                              title="Download document"
                            >
                              <FiDownload size={11} />
                            </a>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                  <Badge variant={doc.variant}>{doc.statusLabel}</Badge>
                </div>
              ))}
            </div>

            {complianceAlerts.length > 0 && (
              <p className={styles.complianceWarn}>
                <FiAlertTriangle size={13} />
                Renew expiring or expired documents before dispatching on interstate routes.
              </p>
            )}
          </div>

          {/* Loan & Finance Details */}
          <div className={styles.card}>
            <div className={styles.cardHeading}>
              <span className={styles.cardHeadingLabel}>
                <FiCreditCard size={15} /> Loan &amp; Finance Details
              </span>
              <button
                type="button"
                className={styles.linkBtn}
                onClick={() => setFinancePanelTab("loan")}
              >
                <FiEdit2 size={12} /> {loan.financierName ? "Edit Loan" : "Add Loan"}
              </button>
            </div>

            {loan.status === "Active Loan" || loan.financierName || loan.loanAmount ? (
              <div className={styles.loanBox}>
                <div className={styles.infoRow}>
                  <span>Loan Status</span>
                  <Badge
                    variant={
                      loan.status === "Active Loan"
                        ? "warning"
                        : loan.status === "Closed"
                        ? "success"
                        : "default"
                    }
                  >
                    {loan.status || "Active Loan"}
                  </Badge>
                </div>
                {loan.financierName && (
                  <div className={styles.infoRow}>
                    <span>Financier / Bank</span>
                    <strong>{loan.financierName}</strong>
                  </div>
                )}
                {loan.loanAccountNo && (
                  <div className={styles.infoRow}>
                    <span>Loan A/C No.</span>
                    <span className={styles.monoSmall}>{loan.loanAccountNo}</span>
                  </div>
                )}
                {loan.loanAmount > 0 && (
                  <div className={styles.infoRow}>
                    <span>Loan Amount</span>
                    <strong>{formatInr(loan.loanAmount)}</strong>
                  </div>
                )}
                {loan.emiAmount > 0 && (
                  <div className={styles.infoRow}>
                    <span>Monthly EMI</span>
                    <strong>
                      {formatInr(loan.emiAmount)}
                      {loan.interestRate ? ` @ ${loan.interestRate}%` : ""}
                    </strong>
                  </div>
                )}
                {loan.nextEmiDate && (
                  <div className={styles.infoRow}>
                    <span>Next EMI Due</span>
                    <strong>{dayjs(loan.nextEmiDate).format("DD MMM YYYY")}</strong>
                  </div>
                )}
                {loan.totalEmis > 0 && (
                  <div className={styles.healthItem} style={{ marginTop: 4 }}>
                    <div className={styles.healthTop}>
                      <span>EMI Progress</span>
                      <strong>
                        {loan.paidEmis || 0} / {loan.totalEmis} EMIs ({loanEmiPct}%)
                      </strong>
                    </div>
                    <div className={styles.rangeBar}>
                      <div
                        className={styles.rangeBarFill}
                        style={{ width: `${loanEmiPct}%`, backgroundColor: "var(--primary-color)" }}
                      />
                    </div>
                  </div>
                )}
                {loan.remarks && <p className={styles.loanRemarks}>{loan.remarks}</p>}
              </div>
            ) : (
              <div className={styles.unassignedDriver}>
                <p>No active loan recorded (Owned Outright).</p>
                <button
                  type="button"
                  className={styles.outlineActionBtn}
                  onClick={() => setFinancePanelTab("loan")}
                >
                  <FiPlus size={13} /> Add Loan / Finance Details
                </button>
              </div>
            )}
          </div>

          {/* Other Vehicle Details & Trip Rules */}
          <div className={styles.card}>
            <div className={styles.cardHeading}>
              <span className={styles.cardHeadingLabel}>
                <FiSliders size={15} /> Other Details &amp; Trip Rules
              </span>
              <button
                type="button"
                className={styles.linkBtn}
                onClick={() => setFinancePanelTab("other")}
              >
                <FiEdit2 size={12} /> Edit Details
              </button>
            </div>

            <div className={styles.infoList}>
              <div className={styles.infoRow}>
                <span>Fleet / Tyre Type</span>
                <strong>
                  {vehicle.fleetType || "Truck"} · {vehicle.tyreType || specs.bodyType}
                </strong>
              </div>
              <div className={styles.infoRow}>
                <span>Vehicle Group</span>
                <strong>{vehicle.vehicleGroup || "Default"}</strong>
              </div>
              <div className={styles.infoRow}>
                <span>Manage Trip Kms</span>
                <Badge variant={vehicle.tripSettings?.manageTripKms ? "info" : "default"}>
                  {vehicle.tripSettings?.manageTripKms
                    ? vehicle.tripSettings.tripKmsMode || "Mandatory"
                    : "Off"}
                </Badge>
              </div>
              <div className={styles.infoRow}>
                <span>Fuel Out at Trip End</span>
                <Badge variant={vehicle.tripSettings?.manageFuelOut ? "info" : "default"}>
                  {vehicle.tripSettings?.manageFuelOut
                    ? vehicle.tripSettings.fuelOutMode || "Non Editable"
                    : "Off"}
                </Badge>
              </div>
              {vehicle.notes && (
                <div className={styles.loanRemarks}>
                  <strong>Notes:</strong> {vehicle.notes}
                </div>
              )}
            </div>
          </div>

          {/* Assigned Driver Card */}
          <div className={styles.card}>
            <div className={styles.cardHeading}>
              <span className={styles.cardHeadingLabel}>
                <FiTruck size={15} /> Assigned Driver
              </span>
              {matchedDriver && (
                <button
                  type="button"
                  className={styles.linkBtn}
                  onClick={() => navigate(`/drivers/${matchedDriver.id}`)}
                >
                  View Profile <FiExternalLink size={12} />
                </button>
              )}
            </div>

            {driver ? (
              <div className={styles.driverBox}>
                <div className={styles.driverInfo}>
                  <div className={styles.avatar}>
                    {driver.name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")}
                  </div>
                  <div>
                    <div className={styles.driverNameRow}>
                      <p className={styles.driverName}>{driver.name}</p>
                      <Badge variant="success">
                        <FiCheckCircle size={10} /> Active
                      </Badge>
                    </div>
                    <p className={styles.driverMeta}>
                      License: {driver.cdlNumber} · {driver.experienceYears} yrs exp
                    </p>
                    <p className={styles.driverMeta}>
                      <FiPhone size={11} /> {driver.phone}
                    </p>
                  </div>
                </div>

                <div className={styles.driverActions}>
                  <button
                    type="button"
                    className={styles.driverBtn}
                    onClick={handleMessageDriver}
                  >
                    <FiMessageSquare size={13} /> Message Driver
                  </button>
                </div>
              </div>
            ) : (
              <div className={styles.unassignedDriver}>
                <p>No driver currently assigned to this vehicle.</p>
                <button
                  type="button"
                  className={styles.outlineActionBtn}
                  onClick={() => navigate("/drivers")}
                >
                  Browse Driver Roster
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {showExpenseModal && (
        <VehicleExpenseModal
          vehicle={vehicle}
          onClose={() => setShowExpenseModal(false)}
          onSaved={() => {
            setShowExpenseModal(false);
            setRefreshTick((t) => t + 1);
            Swal.fire({
              icon: "success",
              title: "Expense logged",
              text: `Updated P&L and logs for ${vehicle.regNo}.`,
              timer: 1800,
              showConfirmButton: false,
            });
          }}
        />
      )}

      <VehicleSlidePanel
        open={editPanelOpen}
        mode="edit"
        initialVehicle={vehicle}
        onClose={() => setEditPanelOpen(false)}
        onSaved={() => setRefreshTick((t) => t + 1)}
      />

      <VehicleDocumentsSlidePanel
        open={docsPanelOpen}
        vehicle={vehicle}
        onClose={() => setDocsPanelOpen(false)}
        onSaved={() => setRefreshTick((t) => t + 1)}
      />

      <VehicleFinanceSlidePanel
        open={Boolean(financePanelTab)}
        vehicle={vehicle}
        initialTab={financePanelTab || "loan"}
        onClose={() => setFinancePanelTab(null)}
        onSaved={() => setRefreshTick((t) => t + 1)}
      />

      {previewDoc && (
        <div className={styles.previewOverlay} onClick={() => setPreviewDoc(null)}>
          <div className={styles.previewModal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.previewHeader}>
              <div>
                <strong>{previewDoc.label}</strong>
                <span>{previewDoc.fileName}</span>
              </div>
              <button
                type="button"
                className={styles.previewCloseBtn}
                onClick={() => setPreviewDoc(null)}
              >
                <FiX size={18} />
              </button>
            </div>
            <div className={styles.previewBody}>
              {previewDoc.fileDataUrl?.startsWith("data:image/") ? (
                <img
                  src={previewDoc.fileDataUrl}
                  alt={previewDoc.fileName}
                  className={styles.previewImg}
                />
              ) : (
                <iframe
                  src={previewDoc.fileDataUrl}
                  title={previewDoc.fileName}
                  className={styles.previewFrame}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VehicleDetail;
