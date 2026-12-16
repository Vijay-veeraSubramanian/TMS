import React, { useState } from "react";
import Swal from "sweetalert2";
import { FiX, FiCheckCircle, FiDollarSign } from "react-icons/fi";
import BankSelect from "../../../components/Select/BankSelect";
import { isBankPaymentMode } from "../../../services/bankStore";
import { addVoucherToInvoice } from "../../../services/invoiceService";
import { recordPartyClaim } from "../../../services/voucherStore";
import styles from "./AddPaymentVoucherModal.module.css";

const CLAIM_CATEGORIES = [
  "Shortage Value",
  "Damage / Dented Value",
  "Material Lost",
  "Late Delivery Penalty",
  "Cut Open Value",
  "Detention / Waiting Charge",
  "Loading / Union Recovery",
  "Other Charges",
];

const AddPaymentVoucherModal = ({ open, invoice, type = "payment", onClose, onVoucherAdded }) => {
  const isClaim = type === "claim";

  const [claimDirection, setClaimDirection] = useState("PAY"); // "PAY" (Credit Party) | "CHARGE" (Debit Party)
  const [amount, setAmount] = useState("");
  const [paymentMode, setPaymentMode] = useState("Bank (NEFT/RTGS)");
  const [bankAccountId, setBankAccountId] = useState("");
  const [bankAccountName, setBankAccountName] = useState("");
  const [claimCategory, setClaimCategory] = useState("Shortage Value");
  const [transactionNo, setTransactionNo] = useState("");
  const [notes, setNotes] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 16));

  if (!open || !invoice) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const numAmount = Number(amount);
    if (!numAmount || numAmount <= 0) {
      Swal.fire({
        icon: "warning",
        title: "Amount Required",
        text: "Please enter a valid amount.",
      });
      return;
    }

    if (isClaim) {
      recordPartyClaim({
        invoiceId: invoice.id,
        lrId: invoice.lrIds?.[0] || null,
        tripKind: invoice.category === "Brokerage" ? "MARKET" : "OWN",
        partyId: invoice.partyId,
        partyName: invoice.partyName,
        direction: claimDirection,
        category: claimCategory,
        amount: numAmount,
        date: date.slice(0, 10),
        notes:
          notes ||
          (claimDirection === "CHARGE"
            ? `Charged to party (${claimCategory})`
            : `Claim deduction (${claimCategory})`),
      });

      Swal.fire({
        icon: "success",
        title: claimDirection === "CHARGE" ? "Party Charged" : "Claim Deduction Recorded",
        text: `₹${numAmount.toLocaleString("en-IN")} applied to Invoice ${invoice.invoiceNumber}.`,
        timer: 1600,
        showConfirmButton: false,
      });

      if (onVoucherAdded) onVoucherAdded();
      onClose();
      return;
    }

    const bankRouted = isBankPaymentMode(paymentMode);

    const voucherRecord = {
      type: "Freight Received",
      category: "Balance Freight Received",
      amount: numAmount,
      date: date.replace("T", " "),
      paymentMode,
      bankAccountId: bankRouted ? bankAccountId : null,
      bankAccountName: bankRouted ? bankAccountName : "",
      fromAccount: invoice.partyName,
      toAccount: bankRouted ? bankAccountName || "Company Bank" : "Office Petty Cash",
      description: notes || `Payment received for ${invoice.invoiceNumber}`,
      transactionNo: transactionNo || `TXN${Date.now()}`,
      debitAccount: bankRouted ? bankAccountName || "Company Bank" : "Office Petty Cash",
      creditAccount: "Accounts Receivable",
    };

    addVoucherToInvoice(invoice.id, voucherRecord);

    Swal.fire({
      icon: "success",
      title: "Payment Recorded",
      text: `₹${numAmount.toLocaleString("en-IN")} applied to Invoice ${invoice.invoiceNumber}.`,
      timer: 1600,
      showConfirmButton: false,
    });

    if (onVoucherAdded) onVoucherAdded();
    onClose();
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.drawer} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <div>
            <h3>{isClaim ? "Record Consignment Claim" : "Record Payment Received"}</h3>
            <span className={styles.sub}>
              Invoice: <strong>{invoice.invoiceNumber}</strong> &bull; Balance Due: ₹
              {(invoice.balanceDue || 0).toLocaleString("en-IN")}
            </span>
          </div>
          <button className={styles.closeBtn} onClick={onClose} aria-label="Close">
            <FiX size={18} />
          </button>
        </div>

        <form className={styles.body} onSubmit={handleSubmit}>
          <div className={styles.field}>
            <label className={styles.label}>Date &amp; Time</label>
            <input
              type="datetime-local"
              className={styles.input}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>

          {isClaim ? (
            <>
              <div className={styles.field}>
                <label className={styles.label}>Claim Direction</label>
                <div className={styles.modeTabs}>
                  <button
                    type="button"
                    className={`${styles.modeBtn} ${claimDirection === "PAY" ? styles.modeBtnActive : ""}`}
                    onClick={() => setClaimDirection("PAY")}
                  >
                    Pay Party (Deduction / Cr Party)
                  </button>
                  <button
                    type="button"
                    className={`${styles.modeBtn} ${claimDirection === "CHARGE" ? styles.modeBtnActive : ""}`}
                    onClick={() => setClaimDirection("CHARGE")}
                  >
                    Charge Party (Detention / Dr Party)
                  </button>
                </div>
              </div>
              <div className={styles.field}>
                <label className={styles.label}>Claim Category</label>
                <select
                  className={styles.select}
                  value={claimCategory}
                  onChange={(e) => setClaimCategory(e.target.value)}
                >
                  {CLAIM_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </>
          ) : (
            <div className={styles.field}>
              <label className={styles.label}>Payment Receiving Mode</label>
              <div className={styles.modeTabs}>
                {["Cash", "Bank (NEFT/RTGS)", "UPI / QR", "Cheque"].map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    className={`${styles.modeBtn} ${paymentMode === mode ? styles.modeBtnActive : ""}`}
                    onClick={() => setPaymentMode(mode)}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>
          )}

          {!isClaim && isBankPaymentMode(paymentMode) && (
            <div className={styles.field}>
              <BankSelect
                flowType="in"
                label="Credit / Deposit To Bank"
                value={bankAccountId}
                onChange={(id, name) => {
                  setBankAccountId(id);
                  setBankAccountName(name);
                }}
              />
            </div>
          )}

          <div className={styles.field}>
            <label className={styles.label}>
              {isClaim ? "Claim Deduction Amount (₹)" : "Payment Amount (₹)"}
            </label>
            <input
              type="number"
              min="1"
              max={!isClaim || claimDirection === "PAY" ? invoice.balanceDue || undefined : undefined}
              className={styles.inputBold}
              placeholder="e.g. 5000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>

          {!isClaim && (
            <div className={styles.field}>
              <label className={styles.label}>Bank UTR / Cheque / Transaction Number</label>
              <input
                type="text"
                className={styles.input}
                placeholder="e.g. UTR17823901923"
                value={transactionNo}
                onChange={(e) => setTransactionNo(e.target.value)}
              />
            </div>
          )}

          <div className={styles.field}>
            <label className={styles.label}>Voucher Notes / Description</label>
            <textarea
              className={styles.textarea}
              rows={2}
              placeholder="e.g. Final balance received via RTGS"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className={styles.journalPreviewBox}>
            <span className={styles.journalHeading}>Automatic Journal Entry:</span>
            <div className={styles.journalRow}>
              <span>
                Debit:{" "}
                <strong>
                  {isClaim
                    ? claimDirection === "CHARGE"
                      ? `Accounts Receivable (${invoice.partyName})`
                      : "Claims & Damages (P&L ↓)"
                    : isBankPaymentMode(paymentMode)
                    ? bankAccountName || paymentMode
                    : "Office Petty Cash"}
                </strong>
              </span>
              <span>₹{Number(amount || 0).toLocaleString("en-IN")}</span>
            </div>
            <div className={styles.journalRow}>
              <span>
                Credit:{" "}
                <strong>
                  {isClaim && claimDirection === "CHARGE"
                    ? "Party Claims Income (P&L ↑)"
                    : `Accounts Receivable (${invoice.partyName})`}
                </strong>
              </span>
              <span>₹{Number(amount || 0).toLocaleString("en-IN")}</span>
            </div>
          </div>

          <div className={styles.footer}>
            <button type="button" className={styles.cancelBtn} onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className={styles.submitBtn}>
              <FiCheckCircle size={14} /> {isClaim ? "Post Claim Voucher" : "Save Payment Voucher"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddPaymentVoucherModal;
