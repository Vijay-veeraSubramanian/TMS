import { StatCard } from "../../components/Card/Card";
import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import {
  FiPlus,
  FiUsers,
  FiUserCheck,
  FiClock,
  FiDollarSign,
  FiEye,
  FiEdit2,
  FiShield,
  FiCalendar,
} from "react-icons/fi";
import PageTitle from "../../components/PageTitle/PageTitle";
import Button from "../../components/Buttons/Button";
import Badge from "../../components/Badge/Badge";
import ReportTable from "../../reporttable/ReportTable";
import AttendanceTab from "./components/AttendanceTab";
import PayrollTab from "./components/PayrollTab";
import RoleMatrixTab from "./components/RoleMatrixTab";
import {
  BRANCHES,
  DEPARTMENTS,
  getStaff,
  getStaffStats,
} from "./staffStore";
import styles from "./Staff.module.css";

const STATUS_VARIANT = {
  Active: "success",
  "On Leave": "warning",
  Inactive: "default",
};

const TABS = [
  { key: "directory", label: "Staff Directory", icon: FiUsers },
  { key: "attendance", label: "Attendance & Leaves", icon: FiCalendar },
  { key: "payroll", label: "Payroll & Advances", icon: FiDollarSign },
  { key: "roles", label: "Roles & Permissions", icon: FiShield },
];

const Staff = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("directory");
  const [staffList, setStaffList] = useState(() => getStaff());
  const [branchFilter, setBranchFilter] = useState("ALL");
  const [deptFilter, setDeptFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const refreshStaff = () => setStaffList(getStaff());

  const stats = useMemo(() => getStaffStats(staffList), [staffList]);

  const filteredStaff = useMemo(() => {
    return staffList.filter((s) => {
      if (branchFilter !== "ALL" && s.branch !== branchFilter) return false;
      if (deptFilter !== "ALL" && s.department !== deptFilter) return false;
      if (statusFilter !== "ALL" && s.status !== statusFilter) return false;
      return true;
    });
  }, [staffList, branchFilter, deptFilter, statusFilter]);

  const columns = [
    {
      key: "id",
      label: "Staff ID",
      render: (r) => (
        <button
          type="button"
          className={styles.linkBtn}
          onClick={() => navigate(`/staff/${r.id}`)}
        >
          {r.id}
        </button>
      ),
      exportValue: (r) => r.id,
    },
    { key: "name", label: "Staff Name" },
    { key: "designation", label: "Designation" },
    { key: "department", label: "Department" },
    { key: "branch", label: "Branch" },
    {
      key: "role",
      label: "Access Role",
      render: (r) => <Badge variant="info">{r.role}</Badge>,
      exportValue: (r) => r.role,
    },
    {
      key: "mobile",
      label: "Mobile",
      render: (r) => `+91 ${r.mobile}`,
      exportValue: (r) => r.mobile,
    },
    {
      key: "grossSalary",
      label: "Monthly Gross (₹)",
      align: "right",
      render: (r) => `₹${(Number(r.grossSalary) || 0).toLocaleString("en-IN")}`,
      exportValue: (r) => Number(r.grossSalary) || 0,
    },
    {
      key: "joiningDate",
      label: "Joined",
      render: (r) =>
        r.joiningDate ? dayjs(r.joiningDate).format("DD MMM YYYY") : "—",
      exportValue: (r) => r.joiningDate || "—",
    },
    {
      key: "status",
      label: "Status",
      render: (r) => (
        <Badge variant={STATUS_VARIANT[r.status] || "default"}>{r.status}</Badge>
      ),
      exportValue: (r) => r.status,
    },
    {
      key: "actions",
      label: "Actions",
      sortable: false,
      render: (r) => (
        <div className={styles.rowActions}>
          <button
            type="button"
            className={styles.viewBtn}
            onClick={() => navigate(`/staff/${r.id}`)}
          >
            <FiEye size={13} /> View
          </button>
          <button
            type="button"
            className={styles.editBtn}
            onClick={() => navigate(`/staff/${r.id}/edit`)}
          >
            <FiEdit2 size={13} />
          </button>
        </div>
      ),
      exportValue: () => "",
    },
  ];

  const totalFilteredGross = filteredStaff.reduce(
    (sum, s) => sum + (Number(s.grossSalary) || 0),
    0
  );

  const summaryRow = {
    id: "TOTAL",
    name: `${filteredStaff.length} staff`,
    grossSalary: `₹${totalFilteredGross.toLocaleString("en-IN")}`,
    exportValues: {
      id: "TOTAL",
      name: filteredStaff.length,
      grossSalary: totalFilteredGross,
    },
  };

  return (
    <div className={styles.page}>
      <PageTitle
        title="Staff Management &amp; Payroll"
        subtitle="Manage branch staff, access roles, daily attendance, advances &amp; monthly salaries"
        actions={
          <Button
            variant="primary"
            icon={<FiPlus size={16} />}
            onClick={() => navigate("/staff/new")}
          >
            Add Staff
          </Button>
        }
      />

      {/* KPI Strip */}
      <div className={styles.kpiGrid}>
        <StatCard label="Total Staff" value={stats.total} hint={<>Across {BRANCHES.length} branches</>} icon={<FiUsers size={16} />} tone="info" />

        <StatCard label="Active Staff" value={stats.active} hint={<>On duty operations &amp; accounts</>} icon={<FiUserCheck size={16} />} tone="success" />

        <StatCard label="On Leave / Inactive" value={stats.onLeave + stats.inactive} hint={<>{stats.onLeave} on leave &bull; {stats.inactive} inactive</>} icon={<FiClock size={16} />} tone="warning" />

        <StatCard label="Monthly Payroll Budget" value={<>₹{stats.monthlyPayrollLiability.toLocaleString("en-IN")}</>} hint="Auto-syncs to Office Expenses on payout" icon={<FiDollarSign size={16} />} tone="info" />
      </div>

      {/* Main Module Tabs */}
      <div className={styles.tabBar}>
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              className={`${styles.tabBtn} ${active ? styles.tabBtnActive : ""}`}
              onClick={() => setActiveTab(t.key)}
            >
              <Icon size={15} /> {t.label}
            </button>
          );
        })}
      </div>

      {activeTab === "directory" && (
        <div className={styles.tabSection}>
          <div className={styles.toolbarCard}>
            <div className={styles.statusChipRow}>
              {["ALL", "Active", "On Leave", "Inactive"].map((st) => (
                <button
                  key={st}
                  type="button"
                  className={`${styles.filterChip} ${
                    statusFilter === st ? styles.filterChipActive : ""
                  }`}
                  onClick={() => setStatusFilter(st)}
                >
                  {st === "ALL" ? "All Staff" : st}
                </button>
              ))}
            </div>

            <div className={styles.toolbarRight}>
              <select
                value={branchFilter}
                onChange={(e) => setBranchFilter(e.target.value)}
                className={styles.filterSelect}
              >
                <option value="ALL">All Branches</option>
                {BRANCHES.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>

              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className={styles.filterSelect}
              >
                <option value="ALL">All Departments</option>
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <ReportTable
            key="staff-directory"
            columns={columns}
            rows={filteredStaff}
            summaryRow={filteredStaff.length > 0 ? summaryRow : null}
            title="staff-directory"
          />
        </div>
      )}

      {activeTab === "attendance" && (
        <AttendanceTab onDataChanged={refreshStaff} />
      )}

      {activeTab === "payroll" && <PayrollTab onDataChanged={refreshStaff} />}

      {activeTab === "roles" && <RoleMatrixTab />}
    </div>
  );
};

export default Staff;
