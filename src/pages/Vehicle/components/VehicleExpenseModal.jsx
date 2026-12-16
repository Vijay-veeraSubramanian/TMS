import React, { useState } from "react";
import { FiX } from "react-icons/fi";
import { addExpense } from "../../../services/expenseStore";
import styles from "./VehicleExpenseModal.module.css";

const CATEGORIES = [
  "Fuel / Diesel",
  "Toll / FASTag",
  "Maintenance & Service",
  "Tyres & Alignment",
  "Insurance / Permit Renewal",
  "Driver Bata",
];

/**
 * VehicleExpenseModal
 * Lightweight modal for logging a vehicle-level expense (fuel, toll, or
 * workshop maintenance) directly from the Vehicle Overview page.
 */
const VehicleExpenseModal = ({ vehicle, onClose, onSaved }) => {
  const [category, setCategory] = useState("Maintenance & Service");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [paidTo, setPaidTo] = useState("");
  const [paymentMode, setPaymentMode] = useState("Bank (NEFT/UPI)");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!numericAmount || numericAmount <= 0) {
      setError("Please enter a valid amount greater than 0.");
      return;
    }

    const isTripLike = category === "Fuel / Diesel" || category === "Toll / FASTag" || category === "Driver Bata";
    addExpense(
      {
        scope: isTripLike ? "Trip" : "Truck",
        tripId: null,
        vehicleNo: vehicle.regNo || vehicle.id,
        category,
        date,
        amount: numericAmount,
        paymentMode,
        paidTo: paidTo.trim() || "Highway Vendor / Workshop",
        notes: notes.trim() || `${category} logged from Vehicle Overview`,
        source: "Vehicle Overview",
        status: "Approved",
      },
      true
    );

    onSaved();
  };

  return (
    <div className={styles.backdrop} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <div>
            <h4>Log Vehicle Expense</h4>
            <p>
              {vehicle.truckNumber} · {vehicle.regNo}
            </p>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close">
            <FiX size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.row2}>
            <div className={styles.field}>
              <label>Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className={styles.field}>
              <label>Date</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
          </div>

          <div className={styles.row2}>
            <div className={styles.field}>
              <label>Amount (₹) *</label>
              <input
                type="number"
                min="1"
                placeholder="e.g. 4500"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  setError("");
                }}
              />
            </div>
            <div className={styles.field}>
              <label>Payment Mode</label>
              <select value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)}>
                <option value="Bank (NEFT/UPI)">Bank (NEFT/UPI)</option>
                <option value="Fuel Card">Fuel Card</option>
                <option value="FASTag Wallet">FASTag Wallet</option>
                <option value="Cash">Cash</option>
              </select>
            </div>
          </div>

          <div className={styles.field}>
            <label>Paid To / Workshop / Station</label>
            <input
              type="text"
              placeholder="e.g. Sri Murugan Heavy Motors"
              value={paidTo}
              onChange={(e) => setPaidTo(e.target.value)}
            />
          </div>

          <div className={styles.field}>
            <label>Notes</label>
            <input
              type="text"
              placeholder="e.g. Oil filter change & brake inspection"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          {error && <p className={styles.error}>{error}</p>}

          <div className={styles.actions}>
            <button type="button" className={styles.cancelBtn} onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className={styles.saveBtn}>
              Save Expense
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default VehicleExpenseModal;
