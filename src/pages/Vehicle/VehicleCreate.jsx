import React from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import Swal from "sweetalert2";
import { FiTruck } from "react-icons/fi";
import { addVehicle } from "./vehicleStore";
import styles from "./VehicleCreate.module.css";

/**
 * VehicleCreate
 * Full-page "Add Vehicle" form (navigated to from the "Add Vehicle" button
 * on the Vehicle Inventory list page). Captures registration/basic info,
 * RC details, statutory certificates, and GPS device info. On save, the
 * vehicle is persisted via vehicleStore.addVehicle() and the user is sent
 * back to /vehicles, where it shows up as a new row in ReportTable.
 */
const VehicleCreate = () => {
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: {
      regNo: "",
      vehicleName: "",
      capacityTons: "",
      capacityCubicFt: "",
      active: "Active",
      chassisNumber: "",
      engineNumber: "",
      rcIssueDate: "",
      rcExpiryDate: "",
      fitnessCertNo: "",
      fitnessExpiry: "",
      permitNumber: "",
      permitExpiry: "",
      pollutionCertNo: "",
      pollutionExpiry: "",
      insurancePolicyNo: "",
      insuranceExpiry: "",
      hasGps: "Yes",
      gpsDeviceNumber: "",
      gpsProvider: "",
    },
  });

  const hasGps = watch("hasGps");

  const onSubmit = (data) => {
    const capacityTons = Number(data.capacityTons) || 0;

    const newVehicle = {
      id: data.regNo,
      truckNumber: `TRK-${data.regNo.replace(/[^0-9]/g, "").slice(-4) || Date.now().toString().slice(-4)}`,
      regNo: data.regNo,
      name: data.vehicleName,
      capacityLbs: Math.round(capacityTons * 2000),
      capacityTons,
      capacityCubicFt: Number(data.capacityCubicFt) || 0,
      status: data.active === "Active" ? "Available" : "Maintenance",
      location: "Not assigned",
      rc: {
        chassisNumber: data.chassisNumber,
        engineNumber: data.engineNumber,
        issueDate: data.rcIssueDate,
        expiryDate: data.rcExpiryDate,
      },
      certificates: {
        fitnessCertNo: data.fitnessCertNo,
        fitnessExpiry: data.fitnessExpiry,
        permitNumber: data.permitNumber,
        permitExpiry: data.permitExpiry,
        pollutionCertNo: data.pollutionCertNo,
        pollutionExpiry: data.pollutionExpiry,
        insurancePolicyNo: data.insurancePolicyNo,
        insuranceExpiry: data.insuranceExpiry,
      },
      gps: {
        hasGps: data.hasGps === "Yes",
        deviceNumber: data.hasGps === "Yes" ? data.gpsDeviceNumber : "",
        provider: data.hasGps === "Yes" ? data.gpsProvider : "",
      },
      driver: null,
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

    Swal.fire({
      icon: "success",
      title: "Vehicle added",
      text: `${newVehicle.regNo} — ${newVehicle.name} added to the fleet.`,
      confirmButtonColor: "var(--fg-sky-700)",
      timer: 2000,
      showConfirmButton: false,
    });

    navigate("/vehicles");
  };

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <h3>
          <FiTruck size={18} /> Vehicle Management
        </h3>
        <p>Fleet &amp; resources</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        {/* ================= Basic info ================= */}
        <div className={styles.card}>
          <div className={styles.fieldRow3}>
            <div className={styles.field}>
              <label className={styles.label}>
                Registration number <span className={styles.required}>*</span>
              </label>
              <input
                className={styles.input}
                placeholder="TN01AB1234"
                {...register("regNo", { required: true })}
              />
              {errors.regNo && <p className={styles.errorText}>Registration number is required</p>}
            </div>
            <div className={styles.field}>
              <label className={styles.label}>
                Vehicle name <span className={styles.required}>*</span>
              </label>
              <input
                className={styles.input}
                placeholder="Enter vehicle name"
                {...register("vehicleName", { required: true })}
              />
              {errors.vehicleName && <p className={styles.errorText}>Vehicle name is required</p>}
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Capacity (tons)</label>
              <input
                type="number"
                className={styles.input}
                placeholder="e.g. 10"
                {...register("capacityTons", { min: 0 })}
              />
            </div>
          </div>

          <div className={styles.fieldRow}>
            <div className={styles.field}>
              <label className={styles.label}>Capacity (cubic ft)</label>
              <input
                type="number"
                className={styles.input}
                placeholder="e.g. 500"
                {...register("capacityCubicFt", { min: 0 })}
              />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Active</label>
              <select className={styles.input} {...register("active")}>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>
        </div>

        {/* ================= RC + Certificates + GPS ================= */}
        <div className={styles.card}>
          <div className={styles.sectionDivider}>
            <span>RC Details</span>
          </div>

          <div className={styles.fieldRow3}>
            <div className={styles.field}>
              <label className={styles.label}>Chassis number</label>
              <input className={styles.input} {...register("chassisNumber")} />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Engine number</label>
              <input className={styles.input} {...register("engineNumber")} />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>RC issue date</label>
              <input type="date" className={styles.input} {...register("rcIssueDate")} />
            </div>
          </div>

          <div className={styles.fieldRow}>
            <div className={styles.field}>
              <label className={styles.label}>RC expiry date</label>
              <input type="date" className={styles.input} {...register("rcExpiryDate")} />
            </div>
            <div />
          </div>

          <div className={styles.sectionDivider}>
            <span>Certificates</span>
          </div>

          <div className={styles.fieldRow3}>
            <div className={styles.field}>
              <label className={styles.label}>Fitness certificate no</label>
              <input className={styles.input} {...register("fitnessCertNo")} />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Fitness expiry</label>
              <input type="date" className={styles.input} {...register("fitnessExpiry")} />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Permit number</label>
              <input className={styles.input} {...register("permitNumber")} />
            </div>
          </div>

          <div className={styles.fieldRow3}>
            <div className={styles.field}>
              <label className={styles.label}>Permit expiry</label>
              <input type="date" className={styles.input} {...register("permitExpiry")} />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Pollution certificate no</label>
              <input className={styles.input} {...register("pollutionCertNo")} />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Pollution expiry</label>
              <input type="date" className={styles.input} {...register("pollutionExpiry")} />
            </div>
          </div>

          <div className={styles.fieldRow}>
            <div className={styles.field}>
              <label className={styles.label}>Insurance policy no</label>
              <input className={styles.input} {...register("insurancePolicyNo")} />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Insurance expiry</label>
              <input type="date" className={styles.input} {...register("insuranceExpiry")} />
            </div>
          </div>

          <div className={styles.sectionDivider}>
            <span>GPS</span>
          </div>

          <div className={styles.fieldRow3}>
            <div className={styles.field}>
              <label className={styles.label}>Has GPS</label>
              <select className={styles.input} {...register("hasGps")}>
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </select>
            </div>
            {hasGps === "Yes" && (
              <>
                <div className={styles.field}>
                  <label className={styles.label}>GPS device number</label>
                  <input className={styles.input} {...register("gpsDeviceNumber")} />
                </div>
                <div className={styles.field}>
                  <label className={styles.label}>GPS provider</label>
                  <input className={styles.input} {...register("gpsProvider")} />
                </div>
              </>
            )}
          </div>
        </div>

        <div className={styles.formActions}>
          <button type="button" className={styles.cancelBtn} onClick={() => navigate(-1)}>
            Cancel
          </button>
          <button type="submit" className={styles.submitBtn}>
            Save Vehicle
          </button>
        </div>
      </form>
    </div>
  );
};

export default VehicleCreate;
