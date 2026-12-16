import React, { useMemo } from "react";
import { FiX, FiUser, FiTruck } from "react-icons/fi";
import { getPartyLedgerEntries } from "../../../services/accountingStore";
import styles from "./LedgerModal.module.css";

const LedgerModal = ({ open, party, onClose }) => {
  const entries = useMemo(() => getPartyLedgerEntries(party), [party]);

  if (!open || !party) return null;

  const finalBalance = entries.length ? entries[entries.length - 1].balance : 0;
  const isCustomer = party.type === "customer";
  const isDriver = party.type === "driver";

  const typeLabel = isCustomer ? "Party" : isDriver ? "Driver (Khata)" : "Vendor / Broker";
  const subtitle = isCustomer
    ? "Party Receivable Ledger (Balance = Dr − Cr)"
    : isDriver
    ? "Driver Khata Ledger (Balance = Dr − Cr; −ve means Company owes Driver)"
    : "Vendor / Broker Payable Ledger (Balance = Dr − Cr; −ve means Payable)";

  const balanceStatusLabel =
    finalBalance === 0
      ? "Settled"
      : finalBalance > 0
      ? isCustomer
        ? "Receivable (Dr)"
        : isDriver
        ? "Driver Owes Us (Dr)"
        : "Advance with Vendor (Dr)"
      : isCustomer
      ? "We Owe Party (Cr)"
      : isDriver
      ? "Company Owes Driver (Cr)"
      : "Payable (Cr)";

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <div className={styles.headerTitle}>
            <span className={styles.headerIcon}>
              {isCustomer || isDriver ? <FiUser size={16} /> : <FiTruck size={16} />}
            </span>
            <div>
              <h4>{party.name}</h4>
              <p className={styles.hint}>{subtitle}</p>
            </div>
          </div>
          <button className={styles.closeBtn} onClick={onClose} aria-label="Close">
            <FiX size={18} />
          </button>
        </div>

        <div className={styles.summaryRow}>
          <div className={styles.summaryChip}>
            <span>Entity Type</span>
            <strong>{typeLabel}</strong>
          </div>
          <div className={`${styles.summaryChip} ${finalBalance >= 0 ? styles.chipAmber : styles.chipRed}`}>
            <span>{balanceStatusLabel}</span>
            <strong>₹{Math.abs(finalBalance).toLocaleString("en-IN")}</strong>
          </div>
        </div>

        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Date</th>
                <th>Particulars</th>
                <th className={styles.right}>
                  {isCustomer ? "Billed / Charge (Dr)" : isDriver ? "Paid / Charged (Dr)" : "Paid / TDS (Dr)"}
                </th>
                <th className={styles.right}>
                  {isCustomer ? "Received / TDS (Cr)" : isDriver ? "Exp / Claim (Cr)" : "Hire / Bill (Cr)"}
                </th>
                <th className={styles.right}>Balance (₹)</th>
              </tr>
            </thead>
            <tbody>
              {entries.length === 0 ? (
                <tr>
                  <td colSpan={5} className={styles.empty}>
                    No transactions recorded yet
                  </td>
                </tr>
              ) : (
                entries.map((e, i) => (
                  <tr key={i}>
                    <td>{e.date}</td>
                    <td>{e.description}</td>
                    <td className={styles.right}>
                      {e.debit > 0 ? `₹${e.debit.toLocaleString("en-IN")}` : "—"}
                    </td>
                    <td className={styles.right}>
                      {e.credit > 0 ? `₹${e.credit.toLocaleString("en-IN")}` : "—"}
                    </td>
                    <td className={styles.right}>
                      ₹{Math.abs(e.balance).toLocaleString("en-IN")}{" "}
                      <small>{e.balance > 0 ? "Dr" : e.balance < 0 ? "Cr" : ""}</small>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <p className={styles.footnote}>
          Balance = SUM(Dr) − SUM(Cr). Auto-synced with LR bookings, Invoices, Claims, Driver Khata, Brokerage &amp; Vendor Bills.
        </p>
      </div>
    </div>
  );
};

export default LedgerModal;
