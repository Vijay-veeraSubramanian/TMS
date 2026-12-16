import React, { useEffect, useState } from "react";
import Swal from "sweetalert2";
import { FiX } from "react-icons/fi";
import dayjs from "dayjs";
import { getTrips } from "../../Trip/data/tripStore";
import { getInvoicesByTrip, addInvoice, generateInvoiceId, generateLrNumber } from "../../Trip/data/invoiceStore";
import { CUSTOMERS, VENDORS } from "../../Trip/data/tripMasterData";
import { getDrivers } from "../../Trip/data/driverStore";
import styles from "./InvoiceFormModal.module.css";

/**
 * InvoiceFormModal
 * Creates a new invoice against a trip — same field set as the "Add
 * Invoice" popup on the New Trip page (Customer, From Customer, To
 * Customer, Invoice Amount, Advance Amount, auto Balance, Payment Type,
 * Notes), so an invoice looks and behaves the same however it's created.
 *
 * Rules enforced here, matching TripCreate.jsx:
 *  - One trip can have multiple invoices (one per customer sharing the trip).
 *  - Each invoice always gets exactly one auto-generated LR number — there
 *    is no LR input; you never pick or reuse one.
 *  - The same customer can't be billed twice on the same trip.
 *
 * Used two ways:
 *  - From the Invoice module's "Create Invoice" button — the user picks
 *    any trip from the Trip ID dropdown.
 *  - From the Trip Overview panel's "+ New Invoice" button — the trip is
 *    preset and locked, since we're already inside that trip's context.
 *
 * Props:
 * - open: boolean
 * - onClose: fn
 * - onCreated: fn(invoice) — called after the invoice is saved
 * - presetTripId: optional string — locks the Trip ID field to this trip
 */
const InvoiceFormModal = ({ open, onClose, onCreated, presetTripId = null }) => {
  const trips = getTrips();
  const drivers = getDrivers();

  const [tripId, setTripId] = useState(presetTripId || "");
  const [customerId, setCustomerId] = useState("");
  const [fromCustomerId, setFromCustomerId] = useState("");
  const [toCustomerId, setToCustomerId] = useState("");
  const [amount, setAmount] = useState("");
  const [advanceAmount, setAdvanceAmount] = useState("");
  const [paymentType, setPaymentType] = useState("Credit");
  const [notes, setNotes] = useState("");

  const selectedTrip = trips.find((t) => t.id === tripId);
  const balanceAmount = Math.max(Number(amount || 0) - Number(advanceAmount || 0), 0);

  // Reset the form every time the modal opens, pre-filling Trip ID + a
  // suggested amount when opened from Trip Overview (presetTripId).
  useEffect(() => {
    if (!open) return;
    const trip = trips.find((t) => t.id === presetTripId);
    setTripId(presetTripId || "");
    setCustomerId("");
    setFromCustomerId("");
    setToCustomerId("");
    setAmount(trip?.freight ? String(trip.freight) : "");
    setAdvanceAmount("");
    setPaymentType("Credit");
    setNotes("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, presetTripId]);

  if (!open) return null;

  const save = () => {
    const amt = Number(amount) || 0;
    const advance = Number(advanceAmount) || 0;

    if (!tripId) {
      Swal.fire({ icon: "warning", title: "Trip required", text: "Please select a trip.", confirmButtonColor: "var(--fg-sky-700)" });
      return;
    }
    if (!customerId) {
      Swal.fire({ icon: "warning", title: "Party required", text: "Please select the invoice party.", confirmButtonColor: "var(--fg-sky-700)" });
      return;
    }
    if (!fromCustomerId) {
      Swal.fire({ icon: "warning", title: "From Party required", text: "Please select the invoice pickup party.", confirmButtonColor: "var(--fg-sky-700)" });
      return;
    }
    if (!toCustomerId) {
      Swal.fire({ icon: "warning", title: "To Party required", text: "Please select the invoice delivery party.", confirmButtonColor: "var(--fg-sky-700)" });
      return;
    }
    if (amt <= 0) {
      Swal.fire({ icon: "warning", title: "Invalid invoice amount", text: "Please enter a valid invoice amount.", confirmButtonColor: "var(--fg-sky-700)" });
      return;
    }
    if (advance < 0) {
      Swal.fire({ icon: "warning", title: "Invalid advance", text: "Advance amount cannot be negative.", confirmButtonColor: "var(--fg-sky-700)" });
      return;
    }
    if (advance > amt) {
      Swal.fire({ icon: "warning", title: "Invalid advance", text: "Advance amount cannot be greater than invoice amount.", confirmButtonColor: "var(--fg-sky-700)" });
      return;
    }

    // One invoice per customer per trip — same rule as the New Trip page.
    const duplicate = getInvoicesByTrip(tripId).some((inv) => inv.customerId === customerId);
    if (duplicate) {
      Swal.fire({
        icon: "warning",
        title: "Party already invoiced",
        text: "This party already has an invoice against this trip.",
        confirmButtonColor: "var(--fg-sky-700)",
      });
      return;
    }

    const trip = selectedTrip;
    const customer = CUSTOMERS.find((c) => c.id === customerId);
    const fromCustomer = CUSTOMERS.find((c) => c.id === fromCustomerId);
    const toCustomer = CUSTOMERS.find((c) => c.id === toCustomerId);

    const contactPhone = trip?.vehicleId
      ? drivers.find((d) => d.id === trip.driverId)?.phone || ""
      : VENDORS.find((v) => v.id === trip?.vendorId)?.phone || "";

    const newInvoice = {
      id: generateInvoiceId(),
      lrNumber: generateLrNumber(), // exactly one LR per invoice, always fresh
      tripId,
      customerId,
      customer: customer?.name || "—",
      fromCustomerId,
      fromCustomer: fromCustomer?.name || "—",
      toCustomerId,
      toCustomer: toCustomer?.name || "—",
      route: trip?.route || "—", // kept for the Invoice list's Route column
      tripRoute: trip?.route || "—",
      tripRouteFrom: trip?.routeFrom || "",
      tripRouteTo: trip?.routeTo || "",
      driverOrVendor: trip?.driverOrVendor || "—",
      contactPhone,
      amount: amt,
      advanceAmount: advance,
      balanceAmount: Math.max(amt - advance, 0),
      date: dayjs().format("YYYY-MM-DD"),
      status: amt - advance > 0 ? "Unpaid" : "Paid",
      paymentType,
      tripType: trip?.tripType || (trip?.category === "Own Truck" ? "own" : "brokerage"),
      notes: notes.trim(),
    };

    addInvoice(newInvoice);
    onCreated && onCreated(newInvoice);
    onClose();
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <div>
            <h4>Create Invoice</h4>
            <p className={styles.hint}>Every invoice gets its own LR number automatically.</p>
          </div>
          <button className={styles.closeBtn} onClick={onClose} aria-label="Close">
            <FiX size={18} />
          </button>
        </div>

        <div className={styles.form}>
          <div className={styles.field}>
            <label className={styles.label}>
              Trip ID <span className={styles.required}>*</span>
            </label>
            <select
              className={styles.input}
              disabled={Boolean(presetTripId)}
              value={tripId}
              onChange={(e) => setTripId(e.target.value)}
            >
              <option value="">Select trip</option>
              {trips.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.id} — {t.route}
                </option>
              ))}
            </select>
          </div>

          {selectedTrip && (
            <div className={styles.tripPreview}>
              <span>{selectedTrip.route}</span>
              <span>{selectedTrip.driverOrVendor}</span>
            </div>
          )}

          <div className={styles.field}>
            <label className={styles.label}>
              Party <span className={styles.required}>*</span>
            </label>
            <select className={styles.input} value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
              <option value="">Select invoice party</option>
              {CUSTOMERS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.fieldRow}>
            <div className={styles.field}>
              <label className={styles.label}>
                From Party <span className={styles.required}>*</span>
              </label>
              <select
                className={styles.input}
                value={fromCustomerId}
                onChange={(e) => setFromCustomerId(e.target.value)}
              >
                <option value="">Select pickup party</option>
                {CUSTOMERS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              {fromCustomerId && (
                <p className={styles.addressPreview}>{CUSTOMERS.find((c) => c.id === fromCustomerId)?.city}</p>
              )}
            </div>
            <div className={styles.field}>
              <label className={styles.label}>
                To Party <span className={styles.required}>*</span>
              </label>
              <select className={styles.input} value={toCustomerId} onChange={(e) => setToCustomerId(e.target.value)}>
                <option value="">Select delivery party</option>
                {CUSTOMERS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              {toCustomerId && (
                <p className={styles.addressPreview}>{CUSTOMERS.find((c) => c.id === toCustomerId)?.city}</p>
              )}
            </div>
          </div>

          <div className={styles.fieldRow}>
            <div className={styles.field}>
              <label className={styles.label}>
                Invoice Amount <span className={styles.required}>*</span>
              </label>
              <div className={styles.currencyInput}>
                <span>₹</span>
                <input
                  type="number"
                  min="0"
                  className={styles.input}
                  placeholder="50000"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Advance Amount</label>
              <div className={styles.currencyInput}>
                <span>₹</span>
                <input
                  type="number"
                  min="0"
                  className={styles.input}
                  placeholder="10000"
                  value={advanceAmount}
                  onChange={(e) => setAdvanceAmount(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Balance Amount</label>
            <div className={styles.currencyInput}>
              <span>₹</span>
              <input type="number" className={styles.input} value={balanceAmount} readOnly />
            </div>
            <p className={styles.hint}>Invoice Amount − Advance Amount</p>
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Payment Type</label>
            <select className={styles.input} value={paymentType} onChange={(e) => setPaymentType(e.target.value)}>
              <option value="Credit">Credit</option>
              <option value="Cash">Cash</option>
              <option value="UPI">UPI</option>
              <option value="Bank Transfer">Bank Transfer</option>
            </select>
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Invoice Notes</label>
            <textarea
              className={styles.textarea}
              rows={3}
              placeholder="Invoice-specific notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className={styles.footer}>
            <button type="button" className={styles.cancelBtn} onClick={onClose}>
              Cancel
            </button>
            <button type="button" className={styles.submitBtn} onClick={save}>
              Create Invoice
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InvoiceFormModal;
