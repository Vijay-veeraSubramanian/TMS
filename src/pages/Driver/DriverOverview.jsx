import { StatCard } from "../../components/Card/Card";
import React, { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import dayjs from "dayjs";
import {
  FiArrowLeft,
  FiMessageSquare,
  FiTruck,
  FiNavigation,
  FiDollarSign,
  FiCreditCard,
  FiClock,
  FiFileText,
  FiShield,
  FiStar,
  FiAlertTriangle,
  FiCheckCircle,
  FiEdit2,
  FiUser,
  FiDownload,
} from "react-icons/fi";
import Badge from "../../components/Badge/Badge";
import EmptyState from "../../components/EmptyState/EmptyState";
import DriverSlidePanel from "./components/DriverSlidePanel";
import { getDriverById } from "./driverStore";
import { getVehicles } from "../Vehicle/vehicleStore";
import { generateDriverOverview, filterByPeriod } from "./driverOverviewData";
import { getPartyLedgerEntries } from "../../services/accountingStore";
import styles from "./DriverOverview.module.css";

const STATUS_VARIANT = { Active: "success", Inactive: "default" };
const REIMB_VARIANT = { Approved: "success", Pending: "warning", Rejected: "danger" };
const PERIODS = [
  { key: "week", label: "This Week" },
  { key: "month", label: "This Month" },
  { key: "year", label: "This Year" },
];

const daysUntil = (dateStr) => (dateStr ? dayjs(dateStr).diff(dayjs(), "day") : null);

/**
 * DriverOverview
 * Opened by clicking "View" on a Driver.jsx row (/drivers/:driverId).
 * Trips completed/ongoing, earnings vs. amount paid, and reimbursement
 * claims are all re-computed from the same mock history whenever the
 * Week / Month / Year filter changes. Also surfaces compliance (license
 * expiry), the vehicle currently assigned (cross-referenced from the
 * Vehicle module), and basic performance/safety indicators.
 */
const DriverOverview = () => {
  const { driverId } = useParams();
  const navigate = useNavigate();
  const [refreshTick, setRefreshTick] = useState(0);
  const [editOpen, setEditOpen] = useState(false);
  const driver = useMemo(() => {
    void refreshTick;
    return getDriverById(driverId);
  }, [driverId, refreshTick]);
  const [period, setPeriod] = useState("month");

  const overview = useMemo(() => generateDriverOverview(driverId), [driverId]);
  const assignedVehicle = useMemo(() => {
    if (!driver) return null;
    return getVehicles().find((v) => v.driver?.name === driver.name) || null;
  }, [driver]);

  const trips = useMemo(() => filterByPeriod(overview.trips, period), [overview, period]);
  const payments = useMemo(() => filterByPeriod(overview.payments, period), [overview, period]);
  const reimbursements = useMemo(
    () => filterByPeriod(overview.reimbursements, period),
    [overview, period]
  );
  const khataEntries = useMemo(() => {
    if (!driver) return [];
    return getPartyLedgerEntries({ id: driver.id, name: driver.name, type: "driver" });
  }, [driver, refreshTick]);
  const khataBalance = khataEntries.length ? khataEntries[khataEntries.length - 1].balance : 0;

  if (!driver) {
    return (
      <EmptyState title="Driver not found" message="This driver may have been removed from the roster." />
    );
  }

  const tripsCompleted = trips.filter((t) => t.status === "Completed").length;
  const tripsOngoing = trips.filter((t) => t.status === "Ongoing").length;
  const totalEarnings = trips.reduce((sum, t) => sum + t.earning, 0);
  const amountPaid = payments.reduce((sum, p) => sum + p.amount, 0);
  const pendingPayout = Math.max(totalEarnings - amountPaid, 0);
  const reimbursementClaimed = reimbursements.reduce((sum, r) => sum + r.amount, 0);
  const reimbursementApproved = reimbursements
    .filter((r) => r.status === "Approved")
    .reduce((sum, r) => sum + r.amount, 0);
  const reimbursementPending = reimbursements
    .filter((r) => r.status === "Pending")
    .reduce((sum, r) => sum + r.amount, 0);

  const licenseDaysLeft = daysUntil(driver.licenseExpiryDate);
  const licenseStatus =
    licenseDaysLeft === null
      ? { label: "Unknown", variant: "default" }
      : licenseDaysLeft < 0
      ? { label: "Expired", variant: "danger" }
      : licenseDaysLeft <= 30
      ? { label: `Expires in ${licenseDaysLeft}d`, variant: "warning" }
      : { label: "Valid", variant: "success" };

  return (
    <div className={styles.page}>
      <button className={styles.backBtn} onClick={() => navigate("/drivers")}>
        <FiArrowLeft size={14} /> Back to Driver Management
      </button>

      {/* ================= Header ================= */}
      <div className={styles.headerRow}>
        <div className={styles.headerLeft}>
          <div className={styles.avatar}>
            {driver.photoDataUrl ? (
              <img src={driver.photoDataUrl} alt={driver.name} className={styles.avatarImg} />
            ) : (
              driver.name
                .split(" ")
                .map((n) => n[0])
                .join("")
            )}
          </div>
          <div>
            <div className={styles.titleRow}>
              <h2>{driver.name}</h2>
              <Badge variant={STATUS_VARIANT[driver.status] || "default"}>{driver.status}</Badge>
            </div>
            <p className={styles.subRow}>
              {driver.licenseNumber} <span className={styles.subDivider}>|</span> +91 {driver.mobile}
              <span className={styles.subDivider}>|</span> {driver.yearsOfExperience} yrs experience
            </p>
          </div>
        </div>
        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.messageBtn}
            onClick={() => setEditOpen(true)}
          >
            <FiEdit2 size={14} /> Edit Driver
          </button>
          <button type="button" className={styles.messageBtn}>
            <FiMessageSquare size={14} /> Message Driver
          </button>
        </div>
      </div>

      {/* ================= Period filter ================= */}
      <div className={styles.periodRow}>
        <p className={styles.periodLabel}>Showing activity for</p>
        <div className={styles.segmentedTabs}>
          {PERIODS.map((p) => (
            <button
              key={p.key}
              type="button"
              className={`${styles.segmentBtn} ${period === p.key ? styles.segmentBtnActive : ""}`}
              onClick={() => setPeriod(p.key)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* ================= KPI stats ================= */}
      <div className={styles.statsGrid}>
        <StatCard label="Trips Completed" value={tripsCompleted} icon={<FiCheckCircle size={16} />} tone="success" />

        <StatCard label="Trips Ongoing" value={tripsOngoing} icon={<FiNavigation size={16} />} tone="info" />

        <StatCard label="Total Earnings" value={<>₹{totalEarnings.toLocaleString("en-IN")}</>} icon={<FiDollarSign size={16} />} tone="info" />

        <StatCard label="Amount Paid" value={<>₹{amountPaid.toLocaleString("en-IN")}</>} icon={<FiCreditCard size={16} />} tone="success" />

        <StatCard label="Pending Payout" value={<>₹{pendingPayout.toLocaleString("en-IN")}</>} icon={<FiClock size={16} />} tone="warning" />

        <StatCard label="Reimbursement Claimed" value={<>₹{reimbursementClaimed.toLocaleString("en-IN")}</>} hint={<>₹{reimbursementApproved.toLocaleString("en-IN")} approved · ₹ {reimbursementPending.toLocaleString("en-IN")} pending</>} icon={<FiFileText size={16} />} tone="danger" />
      </div>

      <div className={styles.layout}>
        {/* ================= LEFT — trips + reimbursements ================= */}
        <div className={styles.leftCol}>
          <div className={styles.card}>
            <div className={styles.cardHeading}>
              <span className={styles.cardHeadingLabel}>
                <FiTruck size={14} /> Recent Trips
              </span>
              <span className={styles.updatedTag}>{trips.length} in range</span>
            </div>

            {trips.length === 0 ? (
              <EmptyState title="No trips in this period" message="Try a wider date range." />
            ) : (
              <div className={styles.tableWrap}>
                <table className={styles.miniTable}>
                  <thead>
                    <tr>
                      <th>Trip ID</th>
                      <th>Date</th>
                      <th>Route</th>
                      <th>Status</th>
                      <th>Earning</th>
                    </tr>
                  </thead>
                  <tbody>
                    {trips.slice(0, 8).map((t) => (
                      <tr key={t.id}>
                        <td>{t.id}</td>
                        <td>{dayjs(t.date).format("DD MMM YYYY")}</td>
                        <td>{t.route}</td>
                        <td>
                          <Badge variant={t.status === "Completed" ? "success" : "warning"}>
                            {t.status}
                          </Badge>
                        </td>
                        <td>{t.earning > 0 ? `₹${t.earning.toLocaleString("en-IN")}` : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className={styles.card}>
            <div className={styles.cardHeading}>
              <span className={styles.cardHeadingLabel}>
                <FiDollarSign size={14} /> Live Driver Khata Ledger (TMS Accounts)
              </span>
              <Badge variant={khataBalance < 0 ? "danger" : khataBalance > 0 ? "warning" : "success"}>
                {khataBalance < 0
                  ? `Pay Driver ₹${Math.abs(khataBalance).toLocaleString("en-IN")}`
                  : khataBalance > 0
                  ? `Driver Owes ₹${khataBalance.toLocaleString("en-IN")}`
                  : "Settled ₹0"}
              </Badge>
            </div>
            {khataEntries.length === 0 ? (
              <EmptyState title="No live Khata entries" message="Post Pay Driver, Trip Charges (Driver Khata), or Driver Claims to see live Khata." />
            ) : (
              <div className={styles.tableWrap}>
                <table className={styles.miniTable}>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Particulars</th>
                      <th>Dr</th>
                      <th>Cr</th>
                      <th>Balance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {khataEntries.slice(-8).map((k, idx) => (
                      <tr key={idx}>
                        <td>{k.date}</td>
                        <td>{k.description}</td>
                        <td>{k.debit > 0 ? `₹${k.debit.toLocaleString("en-IN")}` : "—"}</td>
                        <td>{k.credit > 0 ? `₹${k.credit.toLocaleString("en-IN")}` : "—"}</td>
                        <td>
                          ₹{Math.abs(k.balance).toLocaleString("en-IN")}{" "}
                          {k.balance < 0 ? "Cr" : k.balance > 0 ? "Dr" : ""}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className={styles.card}>
            <div className={styles.cardHeading}>
              <span className={styles.cardHeadingLabel}>
                <FiFileText size={14} /> Reimbursement Claims
              </span>
              <span className={styles.updatedTag}>{reimbursements.length} in range</span>
            </div>

            {reimbursements.length === 0 ? (
              <EmptyState title="No claims in this period" message="Nothing submitted for this range." />
            ) : (
              <div className={styles.tableWrap}>
                <table className={styles.miniTable}>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Category</th>
                      <th>Amount</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reimbursements.slice(0, 8).map((r) => (
                      <tr key={r.id}>
                        <td>{dayjs(r.date).format("DD MMM YYYY")}</td>
                        <td>{r.category}</td>
                        <td>₹{r.amount.toLocaleString("en-IN")}</td>
                        <td>
                          <Badge variant={REIMB_VARIANT[r.status] || "default"}>{r.status}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* ================= RIGHT — compliance, vehicle, performance ================= */}
        <div className={styles.rightCol}>
          <div className={styles.card}>
            <div className={styles.cardHeading}>
              <span className={styles.cardHeadingLabel}>
                <FiTruck size={14} /> Currently Assigned Vehicle
              </span>
            </div>
            {assignedVehicle ? (
              <div className={styles.assignedVehicle}>
                <p className={styles.assignedVehicleName}>{assignedVehicle.name}</p>
                <p className={styles.assignedVehicleMeta}>{assignedVehicle.regNo}</p>
                <div className={styles.assignedVehicleFooter}>
                  <Badge variant={assignedVehicle.status === "Available" ? "success" : "warning"}>
                    {assignedVehicle.status}
                  </Badge>
                  <span>{assignedVehicle.location}</span>
                </div>
              </div>
            ) : (
              <p className={styles.mutedText}>No vehicle currently assigned to this driver.</p>
            )}
          </div>

          <div className={styles.card}>
            <div className={styles.cardHeading}>
              <span className={styles.cardHeadingLabel}>
                <FiShield size={14} /> Compliance &amp; Documents
              </span>
              <button
                type="button"
                className={styles.editInlineBtn}
                onClick={() => setEditOpen(true)}
              >
                <FiEdit2 size={12} /> Update
              </button>
            </div>
            <div className={styles.complianceRow}>
              <span>Driving License ({driver.licenseClass || "—"})</span>
              <Badge variant={licenseStatus.variant}>{licenseStatus.label}</Badge>
            </div>
            <div className={styles.complianceRow}>
              <span>Background Check</span>
              <Badge
                variant={
                  driver.backgroundCheckStatus === "Cleared"
                    ? "success"
                    : driver.backgroundCheckStatus === "Pending"
                    ? "warning"
                    : "danger"
                }
              >
                {driver.backgroundCheckStatus}
              </Badge>
            </div>
            <div className={styles.complianceRow}>
              <span>Aadhar Document</span>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Badge variant={driver.aadharDocName ? "success" : "danger"}>
                  {driver.aadharDocName ? "On File" : "Missing"}
                </Badge>
                {driver.aadharDocDataUrl && (
                  <a
                    href={driver.aadharDocDataUrl}
                    download={driver.aadharDocName || "aadhar"}
                    className={styles.docDownloadBtn}
                    title="Download Aadhar document"
                  >
                    <FiDownload size={12} />
                  </a>
                )}
              </div>
            </div>
            {licenseStatus.variant !== "success" && (
              <p className={styles.complianceWarn}>
                <FiAlertTriangle size={12} />
                {licenseStatus.variant === "danger"
                  ? "License has expired — this driver should not be dispatched until renewed."
                  : "License is expiring soon — schedule a renewal before the next long trip."}
              </p>
            )}
          </div>

          <div className={styles.card}>
            <div className={styles.cardHeading}>
              <span className={styles.cardHeadingLabel}>
                <FiUser size={14} /> Personal &amp; Address
              </span>
              <button
                type="button"
                className={styles.editInlineBtn}
                onClick={() => setEditOpen(true)}
              >
                <FiEdit2 size={12} /> Edit
              </button>
            </div>
            <div className={styles.complianceRow}>
              <span>Aadhar No.</span>
              <span>{driver.aadharNumber || "Not added"}</span>
            </div>
            <div className={styles.complianceRow}>
              <span>Emergency Contact</span>
              <span>{driver.emergencyNumber ? `+91 ${driver.emergencyNumber}` : "Not added"}</span>
            </div>
            <div className={styles.complianceRow}>
              <span>DOB / Blood Group</span>
              <span>
                {driver.dob ? dayjs(driver.dob).format("DD MMM YYYY") : "—"}
                {driver.bloodGroup ? ` · ${driver.bloodGroup}` : ""}
              </span>
            </div>
            <div className={styles.complianceRow}>
              <span>Address</span>
              <span style={{ textAlign: "right", maxWidth: "60%" }}>
                {driver.currentAddress || driver.permanentAddress || "Not added"}
              </span>
            </div>
          </div>

          <div className={styles.card}>
            <div className={styles.cardHeading}>
              <span className={styles.cardHeadingLabel}>
                <FiStar size={14} /> Performance &amp; Safety
              </span>
              <span className={styles.updatedTag}>Indicative</span>
            </div>
            <div className={styles.miniStatsRow}>
              <div className={styles.miniStat}>
                <p className={styles.miniLabel}>Avg Rating</p>
                <p className={styles.miniValue}>{overview.performance.avgRating} / 5</p>
              </div>
              <div className={styles.miniStat}>
                <p className={styles.miniLabel}>On-Time</p>
                <p className={styles.miniValue}>{overview.performance.onTimePercent}%</p>
              </div>
              <div className={styles.miniStat}>
                <p className={styles.miniLabel}>Safety Score</p>
                <p className={styles.miniValue}>{overview.performance.safetyScore}</p>
              </div>
            </div>
            <div className={styles.complianceRow}>
              <span>Incidents (12 mo)</span>
              <Badge variant={overview.performance.incidentCount > 0 ? "danger" : "success"}>
                {overview.performance.incidentCount}
              </Badge>
            </div>
            <div className={styles.complianceRow}>
              <span>Leaves this month</span>
              <span className={styles.mutedText}>{overview.performance.leavesTakenThisMonth} days</span>
            </div>
          </div>
        </div>
      </div>

      <DriverSlidePanel
        open={editOpen}
        mode="edit"
        initialDriver={driver}
        onClose={() => setEditOpen(false)}
        onSaved={() => setRefreshTick((t) => t + 1)}
      />
    </div>
  );
};

export default DriverOverview;
