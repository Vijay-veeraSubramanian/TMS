import React, { useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";
import { FiX, FiCheckCircle, FiSlash, FiLock } from "react-icons/fi";
import { getLRs } from "../../../services/lrStore";
import { updateInvoice, cancelInvoice } from "../../../services/invoiceService";
import styles from "./EditInvoiceModal.module.css";

const EditInvoiceModal = ({ open, invoice, onClose, onUpdated }) => {
  const [invoiceDate, setInvoiceDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [branch, setBranch] = useState("");
  const [transportType, setTransportType] = useState("Regular Transport");
  const [tdsRate, setTdsRate] = useState(1);
  const [claimsPayable, setClaimsPayable] = useState(0);
  const [selectedLrIds, setSelectedLrIds] = useState([]);

  const allLRs = useMemo(() => (open ? getLRs() : []), [open]);

  useEffect(() => {
    if (open && invoice) {
      setInvoiceDate(invoice.invoiceDate || "");
      setDueDate(invoice.dueDate || "");
      setBranch(invoice.branch || "Wheel Truckerz — Chennai");
      setTransportType(invoice.transportType || "Regular Transport");
      setTdsRate(invoice.tdsRate ?? 1);
      setClaimsPayable(invoice.claimsPayable ?? 0);
      setSelectedLrIds(invoice.lrIds || []);
    }
  }, [open, invoice]);

  const partyLRs = useMemo(() => {
    if (!invoice) return [];
    return allLRs.filter(
      (lr) =>
        (lr.partyId === invoice.partyId || lr.partyName === invoice.partyName) &&
        ((invoice.lrIds || []).includes(lr.id) ||
          (lr.status !== "Bill Raised" && lr.status !== "Cancelled"))
    );
  }, [allLRs, invoice]);

  const selectedLRsList = useMemo(
    () => partyLRs.filter((lr) => selectedLrIds.includes(lr.id)),
    [partyLRs, selectedLrIds]
  );

  if (!open || !invoice) return null;

  const isPaidLocked = invoice.status === "Paid";
  const grossFreight =
    selectedLRsList.length > 0
      ? selectedLRsList.reduce((s, l) => s + (Number(l.freight) || 0), 0)
      : Number(invoice.totalFreight) || 0;
  const tdsAmount = Math.round((grossFreight * Number(tdsRate || 0)) / 100);
  const advanceReceived = Number(invoice.freightReceivedAdvance) || 0;
  const nextBalanceDue = Math.max(
    grossFreight - advanceReceived - Number(claimsPayable || 0) - tdsAmount,
    0
  );

  const toggleLr = (id) => {
    if (isPaidLocked) return;
    setSelectedLrIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (partyLRs.length > 0 && selectedLrIds.length === 0) {
      Swal.fire({
        icon: "warning",
        title: "At least 1 LR required",
        text: "Keep at least one LR attached or use Cancel Invoice to void this bill.",
        confirmButtonColor: "var(--fg-sky-700)",
      });
      return;
    }

    const mappedLrs =
      selectedLRsList.length > 0
        ? selectedLRsList.map((lr) => ({
            lrNumber: lr.lrNumber,
            lrDate: lr.lrDate,
            route: `${lr.fromStation} → ${lr.toStation}`,
            podNumber: lr.pod?.podNumber || "Verified",
            items: `${lr.totalQty || 1} ${lr.qtyUnit || "Units"} (${lr.totalWeight || 0} TON)`,
            freight: lr.freight,
            advance: lr.advanceAmount || 0,
          }))
        : invoice.lrs;

    updateInvoice(invoice.id, {
      invoiceDate,
      dueDate,
      branch,
      transportType,
      tdsRate: Number(tdsRate),
      claimsPayable: Number(claimsPayable || 0),
      lrIds: selectedLrIds,
      lrs: mappedLrs,
      totalFreight: grossFreight,
    });

    Swal.fire({
      icon: "success",
      title: `Invoice ${invoice.invoiceNumber} Updated`,
      text: "Balances, linked LRs & Party Ledger recalculated automatically.",
      timer: 1600,
      showConfirmButton: false,
    });

    if (onUpdated) onUpdated();
    onClose();
  };

  const handleCancelInvoice = async () => {
    const result = await Swal.fire({
      icon: "warning",
      title: `Cancel Invoice ${invoice.invoiceNumber}?`,
      text: "This will void the invoice in Accounts and release its LRs back to Delivered status so they can be re-billed.",
      input: "text",
      inputPlaceholder: "Reason for cancellation (e.g. Wrong rate / party correction)",
      showCancelButton: true,
      confirmButtonText: "Yes, Cancel Invoice",
      confirmButtonColor: "var(--fg-red-500)",
    });

    if (!result.isConfirmed) return;

    cancelInvoice(invoice.id, result.value || "Cancelled by Accounts");
    Swal.fire({
      icon: "success",
      title: "Invoice Cancelled",
      text: `${invoice.invoiceNumber} voided and linked LRs released for re-billing.`,
      timer: 1600,
      showConfirmButton: false,
    });
    if (onUpdated) onUpdated();
    onClose();
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <form className={styles.modal} onClick={(e) => e.stopPropagation()} onSubmit={handleSave}>
        <div className={styles.header}>
          <div>
            <h3>Edit Invoice &bull; {invoice.invoiceNumber}</h3>
            <span className={styles.sub}>
              {invoice.partyName} ({invoice.partyGst || "Unregistered"})
            </span>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close">
            <FiX size={18} />
          </button>
        </div>

        <div className={styles.body}>
          {isPaidLocked && (
            <div className={styles.lockBanner}>
              <FiLock size={15} />
              <span>
                Invoice is marked <strong>Paid</strong>. Freight, LRs, TDS &amp; Claims are locked. You can still update metadata or Cancel/Void to re-bill.
              </span>
            </div>
          )}

          <div className={styles.fieldRow}>
            <div className={styles.field}>
              <label>Invoice Date</label>
              <input
                type="date"
                value={invoiceDate}
                onChange={(e) => setInvoiceDate(e.target.value)}
                required
              />
            </div>
            <div className={styles.field}>
              <label>Payment Due Date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className={styles.fieldRow}>
            <div className={styles.field}>
              <label>Billing Branch</label>
              <input
                type="text"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
              />
            </div>
            <div className={styles.field}>
              <label>Transport Type</label>
              <select value={transportType} onChange={(e) => setTransportType(e.target.value)}>
                <option value="Regular Transport">Regular Transport (Goods Carriage)</option>
                <option value="Container Trailer">Container Trailer (32ft / 40ft)</option>
                <option value="Full Truck Load (FTL)">Full Truck Load (FTL)</option>
              </select>
            </div>
          </div>

          <div className={styles.fieldRow}>
            <div className={styles.field}>
              <label>TDS Rate (u/s 194C)</label>
              <select
                value={tdsRate}
                disabled={isPaidLocked}
                onChange={(e) => setTdsRate(Number(e.target.value))}
              >
                <option value={1}>1% — Individual / Sole Proprietor</option>
                <option value={2}>2% — Company / Firm</option>
                <option value={0}>0% — Nil TDS Declaration</option>
              </select>
            </div>
            <div className={styles.field}>
              <label>Claims / Shortage Deduction (₹)</label>
              <input
                type="number"
                min="0"
                disabled={isPaidLocked}
                value={claimsPayable}
                onChange={(e) => setClaimsPayable(Number(e.target.value))}
              />
            </div>
          </div>

          {partyLRs.length > 0 && (
            <div className={styles.lrBox}>
              <span className={styles.lrBoxTitle}>Bundled LRs for {invoice.partyName}</span>
              <div className={styles.lrList}>
                {partyLRs.map((lr) => {
                  const checked = selectedLrIds.includes(lr.id);
                  return (
                    <label
                      key={lr.id}
                      className={`${styles.lrItem} ${checked ? styles.lrItemActive : ""}`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={isPaidLocked}
                        onChange={() => toggleLr(lr.id)}
                      />
                      <span className={styles.lrMain}>
                        <strong>{lr.lrNumber}</strong> ({lr.fromStation?.split(",")[0]} &rarr;{" "}
                        {lr.toStation?.split(",")[0]})
                      </span>
                      <strong>₹{(lr.freight || 0).toLocaleString("en-IN")}</strong>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div className={styles.summaryBox}>
            <div>
              <span>Gross Freight</span>
              <strong>₹{grossFreight.toLocaleString("en-IN")}</strong>
            </div>
            <div>
              <span>Received / Advance</span>
              <span>-₹{advanceReceived.toLocaleString("en-IN")}</span>
            </div>
            <div>
              <span>TDS ({tdsRate}%) + Claims</span>
              <span>-₹{(tdsAmount + Number(claimsPayable || 0)).toLocaleString("en-IN")}</span>
            </div>
            <div className={styles.summaryTotal}>
              <span>Updated Balance Due</span>
              <strong>₹{nextBalanceDue.toLocaleString("en-IN")}</strong>
            </div>
          </div>
        </div>

        <div className={styles.footer}>
          <button
            type="button"
            className={styles.voidBtn}
            onClick={handleCancelInvoice}
          >
            <FiSlash size={14} /> Cancel / Void Invoice
          </button>
          <div className={styles.rightActions}>
            <button type="button" className={styles.cancelBtn} onClick={onClose}>
              Close
            </button>
            <button type="submit" className={styles.saveBtn}>
              <FiCheckCircle size={14} /> Save Invoice Changes
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default EditInvoiceModal;
