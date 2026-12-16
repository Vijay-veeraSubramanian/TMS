import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import {
  FiX,
  FiTruck,
  FiInfo,
  FiMapPin,
  FiLoader,
  FiAlertCircle,
} from "react-icons/fi";
import Button from "../../../components/Buttons/Button";
import { CUSTOMERS, VEHICLES, DRIVERS, VENDORS, CITIES } from "../data/tripMasterData";
import { getRouteInsight } from "../utils/routeCalculator";
import styles from "./TripFormPanel.module.css";

/**
 * TripFormPanel
 * Slide-over "New Trip" form. Supports two trip categories — Own Truck
 * and Brokerage / Hired — which swap the vehicle/driver fields for
 * vendor fields. As soon as From, To and a vehicle are selected, it
 * requests a route insight (distance, toll plazas, toll cost, today's
 * diesel price, estimated fuel + total expense) and renders it inline —
 * this is a UI placeholder for that backend endpoint, see
 * utils/routeCalculator.js for the exact response shape expected.
 *
 * Props:
 * - open: boolean — controls the slide-in/out animation
 * - onClose: fn — called on backdrop click / close button / cancel
 * - onSave: fn(tripData, mode) — called with form data; mode is
 *   "draft" or "continue"
 */
const TripFormPanel = ({ open, onClose, onSave }) => {
  const [category, setCategory] = useState("own"); // "own" | "brokerage"
  const [insight, setInsight] = useState(null);
  const [insightLoading, setInsightLoading] = useState(false);
  const [insightError, setInsightError] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      customer: "",
      from: "",
      to: "",
      vehicleId: "",
      driverId: "",
      vendorId: "",
      pickupAt: "",
      dropAt: "",
      freight: "",
      advance: "",
      pushToDriverApp: true,
    },
  });

  const from = watch("from");
  const to = watch("to");
  const vehicleId = watch("vehicleId");

  // Reset the form whenever the panel is (re)opened for a fresh trip.
  useEffect(() => {
    if (open) {
      reset();
      setInsight(null);
      setInsightError(false);
      setCategory("own");
    }
  }, [open, reset]);

  // ---------- Auto-fetch route insight ----------
  // Fires once From + To are picked (and, for Own Truck, a vehicle is
  // selected so fuel cost can be estimated against its mileage).
  useEffect(() => {
    const readyForOwn = category === "own" && from && to && vehicleId;
    const readyForBrokerage = category === "brokerage" && from && to;

    if (!readyForOwn && !readyForBrokerage) {
      setInsight(null);
      return;
    }

    let cancelled = false;
    const vehicle = VEHICLES.find((v) => v.id === vehicleId);

    setInsightLoading(true);
    setInsightError(false);

    getRouteInsight(from, to, vehicle)
      .then((data) => {
        if (!cancelled) setInsight(data);
      })
      .catch(() => {
        if (!cancelled) setInsightError(true);
      })
      .finally(() => {
        if (!cancelled) setInsightLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [category, from, to, vehicleId]);

  const submit = (mode) =>
    handleSubmit((data) => {
      onSave && onSave({ ...data, category, routeInsight: insight }, mode);
    })();

  if (!open) return null;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.panel} onClick={(e) => e.stopPropagation()}>
        {/* ---------- Header ---------- */}
        <div className={styles.header}>
          <div>
            <h4 className={styles.title}>New trip</h4>
            <p className={styles.subtitle}>Draft saves automatically · Step 1 of 3</p>
          </div>
          <button className={styles.closeBtn} onClick={onClose} aria-label="Close">
            <FiX size={18} />
          </button>
        </div>
        <div className={styles.progressBar}>
          <span className={styles.progressSegment} data-active="true" />
          <span className={styles.progressSegment} />
          <span className={styles.progressSegment} />
        </div>

        <div className={styles.body}>
          {/* ---------- Category Tabs ---------- */}
          <div className={styles.tabGroup} role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={category === "own"}
              className={`${styles.tabBtn} ${category === "own" ? styles.tabActive : ""}`}
              onClick={() => setCategory("own")}
            >
              Own truck
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={category === "brokerage"}
              className={`${styles.tabBtn} ${category === "brokerage" ? styles.tabActive : ""}`}
              onClick={() => setCategory("brokerage")}
            >
              Brokerage / hired
            </button>
          </div>

          <form className={styles.form}>
            {/* ---------- Customer ---------- */}
            <div className={styles.field}>
              <label className={styles.label}>Party</label>
              <select className={styles.input} {...register("customer", { required: true })}>
                <option value="">Select party</option>
                {CUSTOMERS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              {errors.customer && <span className={styles.errorText}>Party is required</span>}
            </div>

            {/* ---------- From / To ---------- */}
            <div className={styles.fieldRow}>
              <div className={styles.field}>
                <label className={styles.label}>From</label>
                <select className={styles.input} {...register("from", { required: true })}>
                  <option value="">Select origin</option>
                  {CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className={styles.field}>
                <label className={styles.label}>To</label>
                <select className={styles.input} {...register("to", { required: true })}>
                  <option value="">Select destination</option>
                  {CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* ---------- Own Truck fields ---------- */}
            {category === "own" ? (
              <div className={styles.fieldRow}>
                <div className={styles.field}>
                  <label className={styles.label}>Vehicle</label>
                  <select className={styles.input} {...register("vehicleId", { required: true })}>
                    <option value="">Select vehicle</option>
                    {VEHICLES.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.regNo} — {v.type}
                      </option>
                    ))}
                  </select>
                </div>
                <div className={styles.field}>
                  <label className={styles.label}>Driver</label>
                  <select className={styles.input} {...register("driverId", { required: true })}>
                    <option value="">Select driver</option>
                    {DRIVERS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ) : (
              <div className={styles.fieldRow}>
                <div className={styles.field}>
                  <label className={styles.label}>Vendor</label>
                  <select className={styles.input} {...register("vendorId", { required: true })}>
                    <option value="">Select vendor</option>
                    {VENDORS.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className={styles.field}>
                  <label className={styles.label}>Vendor vehicle no.</label>
                  <input
                    className={styles.input}
                    placeholder="e.g. MH 12 QR 5501"
                    {...register("vendorVehicleNo")}
                  />
                </div>
              </div>
            )}

            {/* ---------- Pickup / Drop ---------- */}
            <div className={styles.fieldRow}>
              <div className={styles.field}>
                <label className={styles.label}>Pickup</label>
                <input type="datetime-local" className={styles.input} {...register("pickupAt", { required: true })} />
              </div>
              <div className={styles.field}>
                <label className={styles.label}>Expected drop</label>
                <input type="datetime-local" className={styles.input} {...register("dropAt")} />
              </div>
            </div>

            {/* ---------- Freight / Advance ---------- */}
            <div className={styles.fieldRow}>
              <div className={styles.field}>
                <label className={styles.label}>Freight</label>
                <input
                  type="number"
                  className={styles.input}
                  placeholder="₹0"
                  {...register("freight", { required: true, min: 0 })}
                />
              </div>
              <div className={styles.field}>
                <label className={styles.label}>Advance</label>
                <input type="number" className={styles.input} placeholder="₹0" {...register("advance", { min: 0 })} />
              </div>
            </div>

            {/* ---------- Driver app toggle (own truck only) ---------- */}
            {category === "own" && (
              <label className={styles.toggleRow}>
                <div>
                  <p className={styles.toggleLabel}>Push trip sheet to driver app</p>
                  <p className={styles.toggleHint}>Driver gets the LR, route and checklist on save</p>
                </div>
                <input type="checkbox" className={styles.switch} {...register("pushToDriverApp")} />
              </label>
            )}

            {/* ---------- Route Insight (auto-calculated) ---------- */}
            {(from && to) && (
              <div className={styles.insightBox}>
                {insightLoading ? (
                  <div className={styles.insightLoading}>
                    <FiLoader className={styles.spinIcon} size={15} />
                    Fetching route distance, toll &amp; diesel price for this lane...
                  </div>
                ) : insightError ? (
                  <div className={styles.insightError}>
                    <FiAlertCircle size={15} />
                    Couldn't fetch route insight. Try re-selecting From / To.
                  </div>
                ) : insight ? (
                  <>
                    <div className={styles.insightHeading}>
                      <FiMapPin size={14} />
                      Route &amp; expense estimate
                    </div>
                    <div className={styles.insightGrid}>
                      <div className={styles.insightItem}>
                        <span className={styles.insightItemLabel}>Distance</span>
                        <span className={styles.insightItemValue}>{insight.distanceKm} km</span>
                      </div>
                      <div className={styles.insightItem}>
                        <span className={styles.insightItemLabel}>Toll plazas</span>
                        <span className={styles.insightItemValue}>{insight.tollPlazaCount}</span>
                      </div>
                      <div className={styles.insightItem}>
                        <span className={styles.insightItemLabel}>Toll cost</span>
                        <span className={styles.insightItemValue}>
                          ₹{insight.tollCost.toLocaleString("en-IN")}
                        </span>
                      </div>
                      <div className={styles.insightItem}>
                        <span className={styles.insightItemLabel}>Diesel price / L</span>
                        <span className={styles.insightItemValue}>
                          ₹{insight.dieselPricePerLitre.toFixed(2)}
                        </span>
                      </div>
                      <div className={styles.insightItem}>
                        <span className={styles.insightItemLabel}>Est. fuel cost</span>
                        <span className={styles.insightItemValue}>
                          ₹{insight.estimatedFuelCost.toLocaleString("en-IN")}
                        </span>
                      </div>
                      <div className={`${styles.insightItem} ${styles.insightTotal}`}>
                        <span className={styles.insightItemLabel}>Total est. expense</span>
                        <span className={styles.insightItemValue}>
                          ₹{insight.estimatedTotalExpense.toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className={styles.insightHint}>
                    <FiInfo size={14} />
                    {category === "own"
                      ? "Select a vehicle to estimate toll and fuel cost for this lane."
                      : "Route distance and toll cost will appear here."}
                  </div>
                )}
              </div>
            )}
          </form>
        </div>

        {/* ---------- Footer ---------- */}
        <div className={styles.footer}>
          <button className={styles.cancelBtn} onClick={onClose} type="button">
            Cancel
          </button>
          <div className={styles.footerActions}>
            <Button variant="outline" onClick={() => submit("draft")}>
              Save draft
            </Button>
            <Button
              variant="primary"
              icon={<FiTruck size={15} />}
              onClick={() => submit("continue")}
              style={{ backgroundColor: "var(--success)" }}
            >
              Continue → LR details
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TripFormPanel;
