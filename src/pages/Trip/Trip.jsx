import { StatCard } from "../../components/Card/Card";
import React, { useMemo, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { FiPlus, FiTruck, FiShare2, FiEye, FiPrinter, FiLayers, FiEdit2 } from "react-icons/fi";
import PageTitle from "../../components/PageTitle/PageTitle";
import Button from "../../components/Buttons/Button";
import Badge from "../../components/Badge/Badge";
import ReportTable from "../../reporttable/ReportTable";
import { getTrips } from "./data/tripStore";
import { getLRsByTrip } from "../../services/lrStore";
import { getExpensesByTrip } from "../../services/expenseStore";
import { getVendorPayments } from "../../services/accountingStore";
import TripSheetModal from "./components/TripSheetModal";
import dayjs from "dayjs";
import styles from "./Trip.module.css";

const STATUS_VARIANT = {
  Running: "info",
  "In Transit": "info",
  Loading: "warning",
  "At Party Point": "purple",
  Delivered: "success",
  Completed: "success",
  Unbilled: "default",
  Closed: "default",
  Delayed: "danger",
};

const CATEGORY_VARIANT = {
  "Own Truck": "info",
  Brokerage: "warning",
};

const Trip = () => {
  const [trips] = useState(() => getTrips());
  const navigate = useNavigate();
  const location = useLocation();

  const [activeTab, setActiveTab] = useState(
    location.pathname.includes("broker") ? "brokerage" : "all"
  );
  const [sheetTrip, setSheetTrip] = useState(null);

  const ownTrips = useMemo(() => trips.filter((t) => t.category === "Own Truck"), [trips]);
  const brokerageTrips = useMemo(() => trips.filter((t) => t.category === "Brokerage"), [trips]);

  const visibleTrips = useMemo(() => {
    if (activeTab === "own") return ownTrips;
    if (activeTab === "brokerage") return brokerageTrips;
    return trips;
  }, [activeTab, trips, ownTrips, brokerageTrips]);

  const stats = useMemo(() => {
    const rev = visibleTrips.reduce((s, t) => s + (Number(t.freight) || 0), 0);
    const exp = visibleTrips.reduce((s, t) => s + (Number(t.totalExpense) || 0), 0);
    const profit = rev - exp;
    return { rev, exp, profit };
  }, [visibleTrips]);

  const columns = [
    {
      key: "id",
      label: "Trip ID",
      render: (row) => (
        <button
          type="button"
          className={styles.tripIdLink}
          onClick={() => navigate(`/trips/${row.id}`)}
        >
          {row.id}
        </button>
      ),
    },
    {
      key: "date",
      label: "Date",
      render: (row) => dayjs(row.date).format("DD MMM YYYY"),
    },
    {
      key: "category",
      label: "Mode",
      render: (row) => (
        <Badge variant={CATEGORY_VARIANT[row.category] || "default"}>{row.category}</Badge>
      ),
    },
    {
      key: "lrIds",
      label: "LRs",
      render: (row) => `${(row.lrIds || []).length || 1} LR(s)`,
    },
    { key: "route", label: "Route" },
    { key: "vehicle", label: "Vehicle No." },
    { key: "driverOrVendor", label: "Driver / Vendor" },
    {
      key: "freight",
      label: "Freight (₹)",
      render: (row) => `₹${(row.freight || 0).toLocaleString("en-IN")}`,
    },
    {
      key: "totalExpense",
      label: "Cost / Hire",
      render: (row) => `₹${(row.totalExpense || 0).toLocaleString("en-IN")}`,
    },
    {
      key: "profit",
      label: "Net Profit",
      render: (row) => {
        const p = (Number(row.freight) || 0) - (Number(row.totalExpense) || 0);
        return (
          <span className={p >= 0 ? styles.profitPos : styles.profitNeg}>
            ₹{p.toLocaleString("en-IN")}
          </span>
        );
      },
    },
    {
      key: "status",
      label: "Status",
      render: (row) => <Badge variant={STATUS_VARIANT[row.status] || "default"}>{row.status}</Badge>,
    },
    {
      key: "actions",
      label: "Actions",
      sortable: false,
      render: (row) => (
        <div className={styles.actionRow}>
          <button
            type="button"
            className={styles.viewBtn}
            onClick={() => navigate(`/trips/${row.id}`)}
            title="Open Trip Overview"
          >
            <FiEye size={14} /> Overview
          </button>
          <button
            type="button"
            className={styles.pdfMiniBtn}
            onClick={() => navigate(`/trips/${row.id}/edit`)}
            title="Edit Trip"
          >
            <FiEdit2 size={14} />
          </button>
          <button
            type="button"
            className={styles.pdfMiniBtn}
            onClick={() => setSheetTrip(row)}
            title="Print PDF Trip Sheet"
          >
            <FiPrinter size={14} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageTitle
        title="Trip Management"
        subtitle="Dispatch verified trips against LRs with Own Fleet vs Brokerage P&L tracking"
        actions={
          <Button variant="primary" icon={<FiPlus size={16} />} onClick={() => navigate("/trips/new")}>
            Create Trip (Against LR)
          </Button>
        }
      />

      {/* KPI Strip */}
      <div className={styles.kpiStrip}>
        <StatCard label="Visible Trips" value={visibleTrips.length} tone="info" />
        <StatCard label="Gross LR Freight" value={<>₹{stats.rev.toLocaleString("en-IN")}</>} tone="info" />
        <StatCard label="Actual Cost / Vendor Hire" value={<>₹{stats.exp.toLocaleString("en-IN")}</>} tone="info" />
        <StatCard label="Net Trip Profit" value={<>₹{stats.profit.toLocaleString("en-IN")}</>} tone="success" />
      </div>

      <div className={styles.tabBar}>
        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === "all" ? styles.tabBtnActive : ""}`}
          onClick={() => setActiveTab("all")}
        >
          <FiLayers size={15} />
          All Trips
          <span className={styles.tabCount}>{trips.length}</span>
        </button>
        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === "own" ? styles.tabBtnActive : ""}`}
          onClick={() => setActiveTab("own")}
        >
          <FiTruck size={15} />
          Own Vehicle Trip
          <span className={styles.tabCount}>{ownTrips.length}</span>
        </button>
        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === "brokerage" ? styles.tabBtnActive : ""}`}
          onClick={() => setActiveTab("brokerage")}
        >
          <FiShare2 size={15} />
          Brokerage Vehicle Trip
          <span className={styles.tabCount}>{brokerageTrips.length}</span>
        </button>
      </div>

      <div className={styles.tableWrap}>
        <ReportTable
          columns={columns}
          rows={visibleTrips}
          title={activeTab === "own" ? "own-vehicle-trips" : activeTab === "brokerage" ? "brokerage-vehicle-trips" : "all-trips"}
        />
      </div>

      <TripSheetModal
        open={Boolean(sheetTrip)}
        trip={sheetTrip}
        lrs={sheetTrip ? getLRsByTrip(sheetTrip.id) : []}
        expenses={sheetTrip ? getExpensesByTrip(sheetTrip.id) : []}
        vendorPayments={sheetTrip ? getVendorPayments().filter((p) => p.tripId === sheetTrip.id) : []}
        onClose={() => setSheetTrip(null)}
      />
    </div>
  );
};

export default Trip;
