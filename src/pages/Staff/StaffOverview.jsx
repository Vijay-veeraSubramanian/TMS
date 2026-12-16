import React, { useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import dayjs from "dayjs";
import { FiArrowLeft, FiEdit2, FiShield } from "react-icons/fi";
import Badge from "../../components/Badge/Badge";
import EmptyState from "../../components/EmptyState/EmptyState";
import ReportTable from "../../reporttable/ReportTable";
import {
  PERMISSION_MODULES,
  getMonthlyAttendanceSummary,
  getPayrollRuns,
  getRolePermissions,
  getStaffAdvances,
  getStaffById,
} from "./staffStore";
import styles from "./Staff.module.css";

const formatInr = (val) => `₹${Math.round(Number(val) || 0).toLocaleString("en-IN")}`;

const StaffOverview = () => {
  const { staffId } = useParams();
  const navigate = useNavigate();

  const staff = useMemo(() => getStaffById(staffId), [staffId]);

  const monthKey = dayjs().format("YYYY-MM");
  const attendance = useMemo(
    () => (staff ? getMonthlyAttendanceSummary(staff.id, monthKey) : null),
    [staff, monthKey]
  );

  const payrollHistory = useMemo(
    () => (staff ? getPayrollRuns().filter((p) => p.staffId === staff.id) : []),
    [staff]
  );

  const advances = useMemo(
    () => (staff ? getStaffAdvances().filter((a) => a.staffId === staff.id) : []),
    [staff]
  );

  const roleMatrix = useMemo(() => getRolePermissions(), []);

  if (!staff) {
    return (
      <div className={styles.page}>
        <div className={styles.toolbarCard}>
          <button
            type="button"
            className={styles.secondaryActionBtn}
            onClick={() => navigate("/staff")}
          >
            <FiArrowLeft size={14} /> Back to Staff
          </button>
        </div>
        <EmptyState
          title="Staff member not found"
          message="This employee record does not exist or was removed."
        />
      </div>
    );
  }

  const initials = (staff.name || "ST")
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const rolePerms = roleMatrix[staff.role] || {};

  const payrollCols = [
    { key: "monthKey", label: "Month" },
    {
      key: "grossSalary",
      label: "Gross (₹)",
      align: "right",
      render: (r) => formatInr(r.grossSalary),
      exportValue: (r) => r.grossSalary,
    },
    {
      key: "lopDeduction",
      label: "LOP Ded.",
      align: "right",
      render: (r) => formatInr(r.lopDeduction),
      exportValue: (r) => r.lopDeduction,
    },
    {
      key: "advanceRecovery",
      label: "Adv. Recov.",
      align: "right",
      render: (r) => formatInr(r.advanceRecovery),
      exportValue: (r) => r.advanceRecovery,
    },
    {
      key: "netPayable",
      label: "Net Paid (₹)",
      align: "right",
      render: (r) => <strong>{formatInr(r.netPayable)}</strong>,
      exportValue: (r) => r.netPayable,
    },
    {
      key: "status",
      label: "Status",
      render: (r) => (
        <Badge variant={r.status === "Paid" ? "success" : "warning"}>{r.status}</Badge>
      ),
    },
    { key: "paidDate", label: "Paid Date", render: (r) => r.paidDate || "—" },
  ];

  const openAdvanceBal = advances.reduce((s, a) => s + (Number(a.balance) || 0), 0);

  return (
    <div className={styles.page}>
      <div className={styles.toolbarCard}>
        <button
          type="button"
          className={styles.secondaryActionBtn}
          onClick={() => navigate("/staff")}
        >
          <FiArrowLeft size={14} /> Back to Staff
        </button>

        <button
          type="button"
          className={styles.primaryActionBtn}
          onClick={() => navigate(`/staff/${staff.id}/edit`)}
        >
          <FiEdit2 size={14} /> Edit Profile
        </button>
      </div>

      <div className={styles.overviewHeader}>
        <div className={styles.overviewIdentity}>
          <div className={styles.avatarCircle}>{initials}</div>
          <div>
            <h2 style={{ margin: "0 0 4px 0", fontSize: "1.2rem" }}>{staff.name}</h2>
            <p style={{ margin: 0, fontSize: "0.84rem", color: "var(--fg-slate-500)" }}>
              {staff.id} &bull; {staff.designation} &bull; {staff.branch}
            </p>
          </div>
        </div>

        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
          <Badge variant="info">{staff.role}</Badge>
          <Badge
            variant={
              staff.status === "Active"
                ? "success"
                : staff.status === "On Leave"
                ? "warning"
                : "default"
            }
          >
            {staff.status}
          </Badge>
        </div>
      </div>

      <div className={styles.overviewGrid}>
        <div className={styles.infoCard}>
          <h4>Employment &amp; Contact</h4>
          <div className={styles.infoList}>
            <div className={styles.infoRow}><span>Department</span><strong>{staff.department}</strong></div>
            <div className={styles.infoRow}><span>Mobile</span><strong>+91 {staff.mobile}</strong></div>
            <div className={styles.infoRow}><span>Email</span><strong>{staff.email || "—"}</strong></div>
            <div className={styles.infoRow}><span>Joining Date</span><strong>{staff.joiningDate || "—"}</strong></div>
            <div className={styles.infoRow}><span>Emergency Contact</span><strong>{staff.emergencyContact || "—"}</strong></div>
            <div className={styles.infoRow}><span>PAN / Aadhaar</span><strong>{staff.panNumber || "—"} / XXXX-{staff.aadharLast4 || "XXXX"}</strong></div>
          </div>
        </div>

        <div className={styles.infoCard}>
          <h4>Compensation &amp; Banking</h4>
          <div className={styles.infoList}>
            <div className={styles.infoRow}><span>Monthly Gross</span><strong>{formatInr(staff.grossSalary)}</strong></div>
            <div className={styles.infoRow}><span>Basic / HRA / Allow.</span><strong>{formatInr(staff.basicPay)} / {formatInr(staff.hra)} / {formatInr(staff.allowances)}</strong></div>
            <div className={styles.infoRow}><span>PF / Statutory Ded.</span><strong>{formatInr(staff.pfDeduction)}</strong></div>
            <div className={styles.infoRow}><span>Open Advance Balance</span><strong className={styles.dangerText}>{formatInr(openAdvanceBal)}</strong></div>
            <div className={styles.infoRow}><span>Payment Mode</span><strong>{staff.paymentMode}</strong></div>
            <div className={styles.infoRow}><span>Bank / UPI</span><strong>{staff.bankAccount || staff.upiId || "—"}</strong></div>
          </div>
        </div>

        <div className={styles.infoCard}>
          <h4>
            {dayjs(`${monthKey}-01`).format("MMM YYYY")} Attendance &amp; Access
          </h4>
          <div className={styles.infoList}>
            <div className={styles.infoRow}><span>Days Marked</span><strong>{attendance.markedDays} / {attendance.workingDays}</strong></div>
            <div className={styles.infoRow}><span>Present / Half Day</span><strong>{attendance.present} P / {attendance.halfDay} H</strong></div>
            <div className={styles.infoRow}><span>Leaves / LOP Days</span><strong>{attendance.leave} L / {attendance.lopDays} LOP</strong></div>
            <div className={styles.infoRow} style={{ marginTop: 6 }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                <FiShield size={13} /> Permitted Modules
              </span>
              <strong>
                {PERMISSION_MODULES.filter((m) => rolePerms[m.key]?.view)
                  .map((m) => m.label.split(" ")[0])
                  .join(", ") || "None"}
              </strong>
            </div>
          </div>
        </div>
      </div>

      <div className={styles.sectionBlock}>
        <div className={styles.sectionSubHead}>
          <h4>Payroll History ({payrollHistory.length})</h4>
        </div>
        <ReportTable
          key={`staff-pay-${staff.id}`}
          columns={payrollCols}
          rows={payrollHistory}
          title={`staff-payroll-${staff.id}`}
          pageSize={5}
        />
      </div>
    </div>
  );
};

export default StaffOverview;
