import { StatCard } from "../../components/Card/Card";
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import Swal from "sweetalert2";
import {
  FiPlus,
  FiUsers,
  FiUserCheck,
  FiUserX,
  FiClock,
  FiEye,
  FiFilter,
  FiPower,
} from "react-icons/fi";
import PageTitle from "../../components/PageTitle/PageTitle";
import Button from "../../components/Buttons/Button";
import Badge from "../../components/Badge/Badge";
import ReportTable from "../../reporttable/ReportTable";
import DriverSlidePanel from "./components/DriverSlidePanel";
import { getDrivers, getDriverStats, updateDriver } from "./driverStore";
import styles from "./Driver.module.css";

const STATUS_VARIANT = {
  Active: "success",
  Inactive: "default",
};

const BACKGROUND_VARIANT = {
  Cleared: "success",
  Pending: "warning",
  Rejected: "danger",
};

const FILTERS = ["All", "Active", "Inactive", "Pending Verification"];

/**
 * Driver
 * Driver Management (Own Fleet) list page — KPI stat cards + segmented
 * status filter + ReportTable. "New Driver" opens DriverSlidePanel, and
 * each row provides View + Active/Inactive toggle actions.
 */
const Driver = ({ initialOpenCreate = false }) => {
  const [drivers, setDrivers] = useState(() => getDrivers());
  const [activeFilter, setActiveFilter] = useState("All");
  const [createPanelOpen, setCreatePanelOpen] = useState(initialOpenCreate);
  const navigate = useNavigate();

  useEffect(() => {
    if (initialOpenCreate) {
      setCreatePanelOpen(true);
    }
  }, [initialOpenCreate]);

  const stats = useMemo(() => getDriverStats(drivers), [drivers]);

  const visibleDrivers = useMemo(() => {
    if (activeFilter === "All") return drivers;
    if (activeFilter === "Pending Verification") {
      return drivers.filter((d) => d.backgroundCheckStatus === "Pending");
    }
    return drivers.filter((d) => d.status === activeFilter);
  }, [drivers, activeFilter]);

  const handleToggleActive = (row) => {
    const nextStatus = row.status === "Active" ? "Inactive" : "Active";
    updateDriver(row.id, { status: nextStatus });
    setDrivers(getDrivers());

    Swal.fire({
      toast: true,
      position: "top-end",
      icon: "success",
      title: `${row.name} marked ${nextStatus}`,
      timer: 1600,
      showConfirmButton: false,
    });
  };

  const columns = [
    { key: "licenseNumber", label: "License No." },
    { key: "name", label: "Driver Name" },
    { key: "mobile", label: "Mobile Number", render: (row) => `+91 ${row.mobile}` },
    { key: "licenseClass", label: "License Class" },
    {
      key: "licenseExpiryDate",
      label: "License Expiry",
      render: (row) =>
        row.licenseExpiryDate ? dayjs(row.licenseExpiryDate).format("DD MMM YYYY") : "—",
    },
    {
      key: "yearsOfExperience",
      label: "Experience",
      render: (row) => `${row.yearsOfExperience || 0} yrs`,
    },
    {
      key: "status",
      label: "Status",
      render: (row) => (
        <Badge variant={STATUS_VARIANT[row.status] || "default"}>{row.status}</Badge>
      ),
    },
    {
      key: "backgroundCheckStatus",
      label: "Background Check",
      render: (row) => (
        <Badge variant={BACKGROUND_VARIANT[row.backgroundCheckStatus] || "default"}>
          {row.backgroundCheckStatus}
        </Badge>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      sortable: false,
      render: (row) => {
        const isActive = row.status === "Active";
        return (
          <div className={styles.actionGroup}>
            <button
              type="button"
              className={styles.viewBtn}
              onClick={() => navigate(`/drivers/${row.id}`)}
            >
              <FiEye size={14} /> View
            </button>
            <button
              type="button"
              className={isActive ? styles.deactivateBtn : styles.activateBtn}
              onClick={() => handleToggleActive(row)}
              title={isActive ? "Mark driver inactive" : "Activate driver"}
            >
              <FiPower size={13} />
              {isActive ? "Deactivate" : "Activate"}
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div>
      <PageTitle
        title="Driver Management"
        subtitle={`${stats.total} drivers · Own Fleet`}
        actions={
          <Button
            variant="primary"
            icon={<FiPlus size={16} />}
            onClick={() => setCreatePanelOpen(true)}
          >
            New Driver
          </Button>
        }
      />

      <div className={styles.statsGrid}>
        <StatCard label="Total Drivers" value={stats.total} hint="Own Fleet" icon={<FiUsers size={16} />} tone="info" />

        <StatCard label="Active" value={stats.active} hint="Ready to dispatch" icon={<FiUserCheck size={16} />} tone="success" />

        <StatCard label="Inactive" value={stats.inactive} hint="Not currently rostered" icon={<FiUserX size={16} />} tone="info" />

        <StatCard label="Pending Verification" value={stats.pending} hint={stats.pending > 0 ? `${stats.pending} background check(s) pending` : "All clear"} icon={<FiClock size={16} />} tone="warning" />
      </div>

      <div className={styles.fleetCard}>
        <div className={styles.fleetHeader}>
          <div className={styles.fleetTitleRow}>
            <h4>Driver Roster</h4>
            <Badge variant="info">Own Fleet</Badge>
          </div>

          <div className={styles.segmentedTabs}>
            {FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                className={`${styles.segmentBtn} ${activeFilter === f ? styles.segmentBtnActive : ""}`}
                onClick={() => setActiveFilter(f)}
              >
                {f}
              </button>
            ))}
            <button type="button" className={styles.filterIconBtn} title="More filters">
              <FiFilter size={14} />
            </button>
          </div>
        </div>

        <ReportTable columns={columns} rows={visibleDrivers} title="driver-roster" />
      </div>

      <DriverSlidePanel
        open={createPanelOpen}
        mode="create"
        onClose={() => setCreatePanelOpen(false)}
        onSaved={() => setDrivers(getDrivers())}
      />
    </div>
  );
};

export default Driver;
