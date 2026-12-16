import React, { useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";
import {
  FiCheckCircle,
  FiChevronDown,
  FiChevronUp,
  FiPlus,
  FiTruck,
  FiUserPlus,
  FiX,
} from "react-icons/fi";
import { FaTruck, FaTruckMoving, FaShuttleVan, FaTrailer } from "react-icons/fa";
import SlidePanel from "../../../components/SlidePanel/SlidePanel";
import formStyles from "../../../components/SlidePanel/SlidePanelForm.module.css";
import DriverSlidePanel from "../../Driver/components/DriverSlidePanel";
import { getDrivers } from "../../Driver/driverStore";
import { addVehicle, updateVehicle } from "../vehicleStore";

const FLEET_TYPES = [
  { value: "Truck", label: "Truck", icon: FaTruck },
  { value: "LCV", label: "LCV", icon: FaShuttleVan },
  { value: "Container", label: "Container", icon: FaTruckMoving },
  { value: "Hyva", label: "Hyva", icon: FiTruck },
  { value: "Trailer", label: "Trailer", icon: FaTrailer },
  { value: "Tanker", label: "Tanker", icon: FaTruckMoving },
  { value: "Pickup", label: "Pickup", icon: FaShuttleVan },
];

const VEHICLE_GROUPS = [
  "Default",
  "Heavy Haul",
  "Container Fleet",
  "Tanker Fleet",
  "Local Distribution",
];

const TYRE_TYPES = [
  "6 Tyres",
  "10 Tyres",
  "12 Tyres",
  "14 Tyres",
  "16 Tyres",
  "18 Tyres",
  "22 Tyres",
  "Single Axle",
  "Multi Axle",
];

const buildInitialState = (vehicle) => ({
  regNo: vehicle?.regNo || "",
  name: vehicle?.name || "",
  fleetType: vehicle?.fleetType || "Truck",
  vehicleGroup: vehicle?.vehicleGroup || "Default",
  tyreType: vehicle?.tyreType || "12 Tyres",
  capacityTons: vehicle?.capacityTons ?? "",
  location: vehicle?.location || "",
  manageTripKms: vehicle?.tripSettings?.manageTripKms ?? false,
  tripKmsMode: vehicle?.tripSettings?.tripKmsMode || "Mandatory",
  manageAverage: vehicle?.tripSettings?.manageAverage ?? false,
  fleetAverage: vehicle?.tripSettings?.fleetAverage ?? vehicle?.avgMileageKmL ?? "",
  manageFuelOut: vehicle?.tripSettings?.manageFuelOut ?? false,
  fuelOutMode: vehicle?.tripSettings?.fuelOutMode || "Non Editable",
  assignedDriverId: vehicle?.driver?.id || "",
  assignedDriverName: vehicle?.driver?.name || "",
  // Optional fields (hidden behind collapsible toggle during create)
  ownerName: vehicle?.ownerName || "",
  chassisNumber: vehicle?.rc?.chassisNumber || "",
  engineNumber: vehicle?.rc?.engineNumber || "",
  gpsDeviceNumber: vehicle?.gps?.deviceNumber || "",
  loanFinancier: vehicle?.loan?.financierName || "",
  loanEmi: vehicle?.loan?.emiAmount ?? "",
});

/**
 * VehicleSlidePanel
 * Reusable right-side drawer for creating (essential fields matching reference
 * screenshots + hidden collapsible optional details) or editing an Own Fleet vehicle.
 */
const VehicleSlidePanel = ({
  open,
  mode = "create",
  initialVehicle = null,
  onClose,
  onSaved,
}) => {
  const isEdit = mode === "edit" && Boolean(initialVehicle);
  const [form, setForm] = useState(() => buildInitialState(initialVehicle));
  const [errors, setErrors] = useState({});
  const [showOptional, setShowOptional] = useState(false);

  const [drivers, setDrivers] = useState(() => getDrivers());
  const [driverMenuOpen, setDriverMenuOpen] = useState(false);
  const [driverSearch, setDriverSearch] = useState("");
  const [driverCreateOpen, setDriverCreateOpen] = useState(false);

  useEffect(() => {
    if (open) {
      const freshDrivers = getDrivers();
      setDrivers(freshDrivers);
      const next = buildInitialState(isEdit ? initialVehicle : null);
      if (isEdit && initialVehicle?.driver?.name && !next.assignedDriverId) {
        const matched = freshDrivers.find(
          (d) => d.name.toLowerCase() === initialVehicle.driver.name.toLowerCase()
        );
        if (matched) {
          next.assignedDriverId = matched.id;
          next.assignedDriverName = matched.name;
        }
      }
      setForm(next);
      setErrors({});
      setShowOptional(false);
      setDriverMenuOpen(false);
      setDriverSearch("");
    }
  }, [open, isEdit, initialVehicle]);

  const activeDrivers = useMemo(() => {
    const q = driverSearch.trim().toLowerCase();
    return drivers
      .filter((d) => d.status !== "Inactive")
      .filter(
        (d) =>
          !q ||
          d.name.toLowerCase().includes(q) ||
          (d.mobile || "").includes(q) ||
          (d.licenseNumber || "").toLowerCase().includes(q)
      );
  }, [drivers, driverSearch]);

  const selectedDriverObj = useMemo(() => {
    if (!form.assignedDriverId && !form.assignedDriverName) return null;
    return (
      drivers.find(
        (d) =>
          d.id === form.assignedDriverId ||
          (form.assignedDriverName &&
            d.name.toLowerCase() === form.assignedDriverName.toLowerCase())
      ) || null
    );
  }, [drivers, form.assignedDriverId, form.assignedDriverName]);

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: "" }));
  };

  const validate = () => {
    const nextErrors = {};
    if (!form.regNo.trim()) nextErrors.regNo = "Vehicle number is required";
    if (!form.tyreType) nextErrors.tyreType = "Vehicle type is required";
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const buildDriverSnapshot = () => {
    if (!selectedDriverObj && !form.assignedDriverName) return null;
    if (selectedDriverObj) {
      return {
        id: selectedDriverObj.id,
        name: selectedDriverObj.name,
        cdlNumber: selectedDriverObj.licenseNumber,
        phone: selectedDriverObj.mobile,
        experienceYears: selectedDriverObj.yearsOfExperience || 0,
      };
    }
    return initialVehicle?.driver || null;
  };

  const persistVehicle = (addAnother = false) => {
    if (!validate()) return;

    const cleanReg = form.regNo.trim().toUpperCase();
    const capacityTons = Number(form.capacityTons) || 0;
    const fleetAvg = form.manageAverage ? Number(form.fleetAverage) || undefined : undefined;
    const derivedName = form.name.trim() || `${form.fleetType} · ${form.tyreType}`;

    const tripSettings = {
      manageTripKms: form.manageTripKms,
      tripKmsMode: form.manageTripKms ? form.tripKmsMode : "Non Mandatory",
      manageAverage: form.manageAverage,
      fleetAverage: fleetAvg || "",
      manageFuelOut: form.manageFuelOut,
      fuelOutMode: form.manageFuelOut ? form.fuelOutMode : "Non Editable",
    };

    if (isEdit) {
      const updated = updateVehicle(initialVehicle.id, {
        regNo: cleanReg,
        name: derivedName,
        ownership: "Own",
        fleetType: form.fleetType,
        vehicleGroup: form.vehicleGroup,
        tyreType: form.tyreType,
        bodyType: `${form.fleetType} (${form.tyreType})`,
        capacityTons,
        capacityLbs: capacityTons ? Math.round(capacityTons * 2000) : initialVehicle.capacityLbs || 0,
        location: form.location.trim() || initialVehicle.location || "Main Dispatch Hub",
        avgMileageKmL: fleetAvg || initialVehicle.avgMileageKmL,
        tripSettings,
        driver: buildDriverSnapshot(),
      });

      Swal.fire({
        icon: "success",
        title: "Vehicle updated",
        text: `${updated.regNo} details saved.`,
        timer: 1500,
        showConfirmButton: false,
      });

      if (onSaved) onSaved(updated, { addAnother: false });
      onClose();
      return;
    }

    const digits = cleanReg.replace(/[^0-9]/g, "").slice(-4) || Date.now().toString().slice(-4);
    const hasLoanInput = Boolean(form.loanFinancier.trim() || Number(form.loanEmi) > 0);
    const newVehicle = {
      id: cleanReg,
      truckNumber: `TRK-${digits}`,
      regNo: cleanReg,
      name: derivedName,
      ownership: "Own",
      fleetType: form.fleetType,
      vehicleGroup: form.vehicleGroup,
      tyreType: form.tyreType,
      bodyType: `${form.fleetType} (${form.tyreType})`,
      capacityLbs: Math.round(capacityTons * 2000),
      capacityTons,
      capacityCubicFt: Math.round(capacityTons * 52),
      avgMileageKmL: fleetAvg || undefined,
      status: "Available",
      location: "Main Dispatch Hub",
      ownerName: form.ownerName.trim(),
      tripSettings,
      rc: {
        chassisNumber: form.chassisNumber.trim().toUpperCase(),
        engineNumber: form.engineNumber.trim().toUpperCase(),
      },
      certificates: {},
      documents: {},
      loan: hasLoanInput
        ? {
            status: "Active Loan",
            financierName: form.loanFinancier.trim(),
            emiAmount: Number(form.loanEmi) || 0,
          }
        : {},
      gps: {
        hasGps: true,
        deviceNumber: form.gpsDeviceNumber.trim(),
        provider: "",
      },
      driver: buildDriverSnapshot(),
      telemetry: {
        speedMph: 0,
        heading: "Parked",
        estRangePercent: 100,
        tyrePressurePercent: 100,
        systemsStatus: "All Normal",
        nextPmMiles: 8000,
      },
      monthlyPnl: 0,
      pnlChartData: [
        { month: "W1", revenue: 0 },
        { month: "W2", revenue: 0 },
        { month: "W3", revenue: 0 },
        { month: "W4", revenue: 0 },
      ],
      lastTrips: [],
    };

    addVehicle(newVehicle);

    if (addAnother) {
      Swal.fire({
        icon: "success",
        title: `${newVehicle.regNo} Added`,
        text: "Ready to add the next vehicle.",
        timer: 1400,
        showConfirmButton: false,
      });
      if (onSaved) onSaved(newVehicle, { addAnother: true });
      setForm(buildInitialState(null));
      setErrors({});
      setShowOptional(false);
      setDriverMenuOpen(false);
    } else {
      if (onSaved) onSaved(newVehicle, { addAnother: false });
      onClose();
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    persistVehicle(false);
  };

  return (
    <>
      <SlidePanel
        open={open}
        title={isEdit ? "Edit Vehicle" : "Add Vehicle"}
        subtitle={isEdit ? `${initialVehicle.truckNumber} · ${initialVehicle.regNo}` : "Own Fleet"}
        onClose={onClose}
        onSubmit={handleSubmit}
        width="480px"
        footer={
          <>
            <button type="button" className={formStyles.cancelBtn} onClick={onClose}>
              Cancel
            </button>
            {!isEdit && (
              <button
                type="button"
                className={formStyles.secondarySubmitBtn}
                onClick={() => persistVehicle(true)}
              >
                <FiPlus size={14} /> Add &amp; New
              </button>
            )}
            <button type="submit" className={formStyles.submitBtn}>
              <FiCheckCircle size={14} /> {isEdit ? "Save Changes" : "Add Vehicle"}
            </button>
          </>
        }
      >
        <div className={formStyles.field}>
          <label className={formStyles.label}>
            Vehicle No <span className={formStyles.required}>*</span>
          </label>
          <input
            type="text"
            className={`${formStyles.input} ${formStyles.inputUpper}`}
            placeholder="e.g. TN55J5542"
            value={form.regNo}
            disabled={isEdit}
            onChange={(e) => setField("regNo", e.target.value.toUpperCase())}
          />
          {errors.regNo && <p className={formStyles.errorText}>{errors.regNo}</p>}
        </div>

        <div className={formStyles.pillRow}>
          <span className={`${formStyles.pillOption} ${formStyles.pillOptionActive}`}>
            Own Vehicle
          </span>
        </div>

        <div className={formStyles.field}>
          <label className={formStyles.label}>Select Fleet Type</label>
          <div className={formStyles.typeGrid}>
            {FLEET_TYPES.map((ft) => {
              const Icon = ft.icon;
              const isActive = form.fleetType === ft.value;
              return (
                <button
                  key={ft.value}
                  type="button"
                  className={`${formStyles.typeCard} ${
                    isActive ? formStyles.typeCardActive : ""
                  }`}
                  onClick={() => setField("fleetType", ft.value)}
                >
                  <Icon size={20} />
                  <span>{ft.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className={formStyles.field}>
          <label className={formStyles.label}>Vehicle Group</label>
          <select
            className={formStyles.select}
            value={form.vehicleGroup}
            onChange={(e) => setField("vehicleGroup", e.target.value)}
          >
            {VEHICLE_GROUPS.map((grp) => (
              <option key={grp} value={grp}>
                {grp}
              </option>
            ))}
          </select>
        </div>

        <div className={formStyles.fieldRow}>
          <div className={formStyles.field}>
            <label className={formStyles.label}>
              Type <span className={formStyles.required}>*</span>
            </label>
            <select
              className={formStyles.select}
              value={form.tyreType}
              onChange={(e) => setField("tyreType", e.target.value)}
            >
              {TYRE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            {errors.tyreType && <p className={formStyles.errorText}>{errors.tyreType}</p>}
          </div>

          <div className={formStyles.field}>
            <label className={formStyles.label}>Weight Passing</label>
            <div className={formStyles.unitInput}>
              <input
                type="number"
                min="0"
                step="0.5"
                className={formStyles.input}
                placeholder="e.g. 12"
                value={form.capacityTons}
                onChange={(e) => setField("capacityTons", e.target.value)}
              />
              <span className={formStyles.unitBadge}>Tons</span>
            </div>
          </div>
        </div>

        {isEdit && (
          <div className={formStyles.fieldRow}>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Vehicle Model / Name</label>
              <input
                type="text"
                className={formStyles.input}
                placeholder="e.g. Ashok Leyland 2820"
                value={form.name}
                onChange={(e) => setField("name", e.target.value)}
              />
            </div>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Current Location / Hub</label>
              <input
                type="text"
                className={formStyles.input}
                placeholder="e.g. Chennai Hub"
                value={form.location}
                onChange={(e) => setField("location", e.target.value)}
              />
            </div>
          </div>
        )}

        <div className={formStyles.checkBlock}>
          <label className={formStyles.checkboxLabel}>
            <input
              type="checkbox"
              checked={form.manageTripKms}
              onChange={(e) => setField("manageTripKms", e.target.checked)}
            />
            Manage Trip Kms
          </label>
          {form.manageTripKms && (
            <div className={formStyles.radioRow}>
              <label className={formStyles.radioLabel}>
                <input
                  type="radio"
                  name="tripKmsMode"
                  value="Mandatory"
                  checked={form.tripKmsMode === "Mandatory"}
                  onChange={(e) => setField("tripKmsMode", e.target.value)}
                />
                Mandatory
              </label>
              <label className={formStyles.radioLabel}>
                <input
                  type="radio"
                  name="tripKmsMode"
                  value="Non Mandatory"
                  checked={form.tripKmsMode === "Non Mandatory"}
                  onChange={(e) => setField("tripKmsMode", e.target.value)}
                />
                Non Mandatory
              </label>
            </div>
          )}
        </div>

        <div className={formStyles.checkBlock}>
          <label className={formStyles.checkboxLabel}>
            <input
              type="checkbox"
              checked={form.manageAverage}
              onChange={(e) => setField("manageAverage", e.target.checked)}
            />
            Manage Average
          </label>
          {form.manageAverage && (
            <div className={formStyles.field} style={{ paddingLeft: "1.5rem", maxWidth: "220px" }}>
              <label className={formStyles.label}>Fleet Average (km/L)</label>
              <input
                type="number"
                min="0"
                step="0.1"
                className={formStyles.input}
                placeholder="e.g. 50"
                value={form.fleetAverage}
                onChange={(e) => setField("fleetAverage", e.target.value)}
              />
            </div>
          )}
        </div>

        <div className={formStyles.checkBlock}>
          <label className={formStyles.checkboxLabel}>
            <input
              type="checkbox"
              checked={form.manageFuelOut}
              onChange={(e) => setField("manageFuelOut", e.target.checked)}
            />
            Fuel Out &amp; Average Amount at Trip End
          </label>
          {form.manageFuelOut && (
            <div className={formStyles.radioRow}>
              <label className={formStyles.radioLabel}>
                <input
                  type="radio"
                  name="fuelOutMode"
                  value="Editable"
                  checked={form.fuelOutMode === "Editable"}
                  onChange={(e) => setField("fuelOutMode", e.target.value)}
                />
                Editable
              </label>
              <label className={formStyles.radioLabel}>
                <input
                  type="radio"
                  name="fuelOutMode"
                  value="Non Editable"
                  checked={form.fuelOutMode === "Non Editable"}
                  onChange={(e) => setField("fuelOutMode", e.target.value)}
                />
                Non Editable
              </label>
            </div>
          )}
        </div>

        {/* Assign Driver Searchable Dropdown */}
        <div className={formStyles.field}>
          <label className={formStyles.label}>Assign Driver</label>
          <div className={formStyles.searchableWrap}>
            <div
              className={formStyles.selectTrigger}
              role="button"
              tabIndex={0}
              onClick={() => setDriverMenuOpen((p) => !p)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setDriverMenuOpen((p) => !p);
                }
              }}
            >
              <span
                className={
                  selectedDriverObj || form.assignedDriverName
                    ? ""
                    : formStyles.selectTriggerPlaceholder
                }
              >
                {selectedDriverObj?.name || form.assignedDriverName || "Assign Driver"}
              </span>
              <span className={formStyles.selectTriggerActions}>
                {(selectedDriverObj || form.assignedDriverName) && (
                  <button
                    type="button"
                    className={formStyles.clearSelectBtn}
                    title="Unassign driver"
                    onClick={(e) => {
                      e.stopPropagation();
                      setField("assignedDriverId", "");
                      setField("assignedDriverName", "");
                    }}
                  >
                    <FiX size={11} />
                  </button>
                )}
                {driverMenuOpen ? <FiChevronUp size={15} /> : <FiChevronDown size={15} />}
              </span>
            </div>

            {driverMenuOpen && (
              <div className={formStyles.dropdownMenu}>
                <div className={formStyles.dropdownSearchWrap}>
                  <input
                    type="text"
                    className={formStyles.input}
                    placeholder="Search..."
                    value={driverSearch}
                    onChange={(e) => setDriverSearch(e.target.value)}
                  />
                </div>
                <div className={formStyles.dropdownList}>
                  {activeDrivers.length === 0 ? (
                    <div className={formStyles.dropdownEmpty}>No Data</div>
                  ) : (
                    activeDrivers.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        className={formStyles.dropdownItem}
                        onClick={() => {
                          setField("assignedDriverId", d.id);
                          setField("assignedDriverName", d.name);
                          setDriverMenuOpen(false);
                        }}
                      >
                        <span>{d.name}</span>
                        <span className={formStyles.dropdownItemMeta}>+91 {d.mobile}</span>
                      </button>
                    ))
                  )}
                </div>
                <button
                  type="button"
                  className={formStyles.dropdownAddNew}
                  onClick={() => setDriverCreateOpen(true)}
                >
                  <FiUserPlus size={14} /> Add New
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Collapsible Optional Details (hidden by default in Create) */}
        {!isEdit && (
          <>
            <button
              type="button"
              className={formStyles.optionalToggleBtn}
              onClick={() => setShowOptional((p) => !p)}
            >
              <span>
                {showOptional
                  ? "Hide Optional Details"
                  : "+ Add Optional Details (Owner, Chassis, GPS, Loan)"}
              </span>
              {showOptional ? <FiChevronUp size={15} /> : <FiChevronDown size={15} />}
            </button>

            {showOptional && (
              <div className={formStyles.optionalSection}>
                <div className={formStyles.fieldRow}>
                  <div className={formStyles.field}>
                    <label className={formStyles.label}>Owner Name</label>
                    <input
                      type="text"
                      className={formStyles.input}
                      placeholder="Registered owner"
                      value={form.ownerName}
                      onChange={(e) => setField("ownerName", e.target.value)}
                    />
                  </div>
                  <div className={formStyles.field}>
                    <label className={formStyles.label}>Vehicle Model / Name</label>
                    <input
                      type="text"
                      className={formStyles.input}
                      placeholder="e.g. Ashok Leyland 2820"
                      value={form.name}
                      onChange={(e) => setField("name", e.target.value)}
                    />
                  </div>
                </div>
                <div className={formStyles.fieldRow}>
                  <div className={formStyles.field}>
                    <label className={formStyles.label}>Chassis Number</label>
                    <input
                      type="text"
                      className={`${formStyles.input} ${formStyles.inputUpper}`}
                      value={form.chassisNumber}
                      onChange={(e) => setField("chassisNumber", e.target.value)}
                    />
                  </div>
                  <div className={formStyles.field}>
                    <label className={formStyles.label}>Engine Number</label>
                    <input
                      type="text"
                      className={`${formStyles.input} ${formStyles.inputUpper}`}
                      value={form.engineNumber}
                      onChange={(e) => setField("engineNumber", e.target.value)}
                    />
                  </div>
                </div>
                <div className={formStyles.fieldRow}>
                  <div className={formStyles.field}>
                    <label className={formStyles.label}>Loan Financier</label>
                    <input
                      type="text"
                      className={formStyles.input}
                      placeholder="e.g. Sundaram Finance"
                      value={form.loanFinancier}
                      onChange={(e) => setField("loanFinancier", e.target.value)}
                    />
                  </div>
                  <div className={formStyles.field}>
                    <label className={formStyles.label}>Monthly EMI (₹)</label>
                    <input
                      type="number"
                      min="0"
                      className={formStyles.input}
                      placeholder="e.g. 52000"
                      value={form.loanEmi}
                      onChange={(e) => setField("loanEmi", e.target.value)}
                    />
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </SlidePanel>

      <DriverSlidePanel
        open={driverCreateOpen}
        mode="create"
        allowAddNew={false}
        zIndex={1080}
        onClose={() => setDriverCreateOpen(false)}
        onSaved={(createdDriver) => {
          setDrivers(getDrivers());
          setField("assignedDriverId", createdDriver.id);
          setField("assignedDriverName", createdDriver.name);
          setDriverMenuOpen(false);
        }}
      />
    </>
  );
};

export default VehicleSlidePanel;
