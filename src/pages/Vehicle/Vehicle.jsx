import { StatCard } from "../../components/Card/Card";
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import {
  FiPlus,
  FiTruck,
  FiCheckCircle,
  FiNavigation,
  FiTool,
  FiEye,
  FiFilter,
  FiPower,
} from "react-icons/fi";
import PageTitle from "../../components/PageTitle/PageTitle";
import Button from "../../components/Buttons/Button";
import Badge from "../../components/Badge/Badge";
import ReportTable from "../../reporttable/ReportTable";
import VehicleSlidePanel from "./components/VehicleSlidePanel";
import VehicleCreatedModal from "./components/VehicleCreatedModal";
import { getVehicles, getVehicleStats, updateVehicle } from "./vehicleStore";
import styles from "./Vehicle.module.css";

const STATUS_VARIANT = {
  Available: "success",
  "In Transit": "warning",
  Maintenance: "danger",
  Inactive: "default",
};

const FILTERS = ["All", "Available", "In Transit", "Maintenance", "Inactive"];

/**
 * Vehicle
 * Vehicle Inventory (Own Fleet) list page — KPI stat cards + a filterable
 * ReportTable. Clicking "Add Vehicle" opens VehicleSlidePanel, and each row
 * provides View + Active/Inactive toggle actions.
 */
const Vehicle = ({ initialOpenCreate = false }) => {
  const [vehicles, setVehicles] = useState(() => getVehicles());
  const [activeFilter, setActiveFilter] = useState("All");
  const [createPanelOpen, setCreatePanelOpen] = useState(initialOpenCreate);
  const [createdVehicle, setCreatedVehicle] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (initialOpenCreate) {
      setCreatePanelOpen(true);
    }
  }, [initialOpenCreate]);

  const stats = useMemo(() => getVehicleStats(vehicles), [vehicles]);

  const visibleVehicles = useMemo(() => {
    if (activeFilter === "All") return vehicles;
    return vehicles.filter((v) => v.status === activeFilter);
  }, [vehicles, activeFilter]);

  const handleToggleActive = async (row) => {
    const isInactive = row.status === "Inactive";

    if (!isInactive && row.status === "In Transit") {
      const result = await Swal.fire({
        icon: "warning",
        title: `Deactivate ${row.regNo}?`,
        text: "This vehicle is currently marked In Transit. Are you sure you want to make it Inactive?",
        showCancelButton: true,
        confirmButtonText: "Yes, Mark Inactive",
        confirmButtonColor: "var(--fg-red-500)",
      });
      if (!result.isConfirmed) return;
    }

    const nextStatus = isInactive
      ? row.previousStatus && row.previousStatus !== "Inactive"
        ? row.previousStatus
        : "Available"
      : "Inactive";

    updateVehicle(row.id, {
      status: nextStatus,
      previousStatus: isInactive ? undefined : row.status,
    });
    setVehicles(getVehicles());

    Swal.fire({
      toast: true,
      position: "top-end",
      icon: "success",
      title: `${row.regNo} marked ${nextStatus}`,
      timer: 1600,
      showConfirmButton: false,
    });
  };

  const columns = [
    { key: "regNo", label: "Registration No." },
    { key: "name", label: "Vehicle Name" },
    {
      key: "capacityLbs",
      label: "Capacity",
      render: (row) =>
        row.capacityTons
          ? `${row.capacityTons} Tons`
          : `${(row.capacityLbs || 0).toLocaleString("en-US")} lbs`,
    },
    {
      key: "status",
      label: "Status",
      render: (row) => (
        <Badge variant={STATUS_VARIANT[row.status] || "default"}>{row.status}</Badge>
      ),
    },
    { key: "location", label: "Current Location" },
    {
      key: "actions",
      label: "Actions",
      sortable: false,
      render: (row) => {
        const isInactive = row.status === "Inactive";
        return (
          <div className={styles.actionGroup}>
            <button
              type="button"
              className={styles.viewBtn}
              onClick={() => navigate(`/vehicles/${row.id}`)}
            >
              <FiEye size={14} /> View
            </button>
            <button
              type="button"
              className={isInactive ? styles.activateBtn : styles.deactivateBtn}
              onClick={() => handleToggleActive(row)}
              title={isInactive ? "Activate vehicle" : "Mark vehicle inactive"}
            >
              <FiPower size={13} />
              {isInactive ? "Activate" : "Deactivate"}
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div>
      <PageTitle
        title="Vehicle Inventory"
        subtitle={`${stats.total} vehicles · Own Fleet${
          stats.inactive > 0 ? ` · ${stats.inactive} inactive` : ""
        }`}
        actions={
          <div className={styles.headerActions}>
            <Button
              variant="outline"
              icon={<FiPlus size={16} />}
              onClick={() => setCreatePanelOpen(true)}
            >
              Add Vehicle
            </Button>
            <Button
              variant="primary"
              icon={<FiPlus size={16} />}
              onClick={() => navigate("/trips/new")}
            >
              New Trip
            </Button>
          </div>
        }
      />

      <div className={styles.statsGrid}>
        <StatCard label="Total Vehicles" value={stats.total} hint="Own Fleet" icon={<FiTruck size={16} />} tone="info" />

        <StatCard label="Available" value={stats.available} hint="Ready to dispatch" icon={<FiCheckCircle size={16} />} tone="success" />

        <StatCard label="On-Trip" value={stats.onTrip} hint="Currently in transit" icon={<FiNavigation size={16} />} tone="info" />

        <StatCard label="Maintenance" value={stats.maintenance} hint={stats.maintenance > 0 ? `${stats.maintenance} requiring attention` : "All clear"} icon={<FiTool size={16} />} tone="danger" />
      </div>

      <div className={styles.fleetCard}>
        <div className={styles.fleetHeader}>
          <div className={styles.fleetTitleRow}>
            <h4>Fleet Status</h4>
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

        <ReportTable columns={columns} rows={visibleVehicles} title="vehicle-inventory" />
      </div>

      <VehicleSlidePanel
        open={createPanelOpen}
        mode="create"
        onClose={() => setCreatePanelOpen(false)}
        onSaved={(vehicle, { addAnother }) => {
          setVehicles(getVehicles());
          if (!addAnother) {
            setCreatedVehicle(vehicle);
          }
        }}
      />

      <VehicleCreatedModal
        open={Boolean(createdVehicle)}
        vehicle={createdVehicle}
        onUpdate={(veh) => {
          setCreatedVehicle(null);
          navigate(`/vehicles/${veh.id}?action=documents`);
        }}
        onContinue={() => setCreatedVehicle(null)}
      />
    </div>
  );
};

export default Vehicle;
