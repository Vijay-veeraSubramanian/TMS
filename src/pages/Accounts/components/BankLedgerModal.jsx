import React, { useMemo, useState } from "react";
import { FiX, FiCreditCard, FiArrowDownLeft, FiArrowUpRight, FiRepeat } from "react-icons/fi";
import Badge from "../../../components/Badge/Badge";
import ReportTable from "../../../reporttable/ReportTable";
import { getMoneyLedgerEntries } from "../../../services/accountingStore";
import { maskAccountNumber } from "../../../services/bankStore";
import styles from "./BankLedgerModal.module.css";

const BankLedgerModal = ({ open, bank, onClose }) => {
  const [flowFilter, setFlowFilter] = useState("ALL"); // ALL | IN | OUT | CONTRA

  const entries = useMemo(() => {
    if (!bank?.id) return [];
    return getMoneyLedgerEntries(bank.id);
  }, [bank]);

  const stats = useMemo(() => {
    const txns = entries.filter((e) => !e.isOpening);
    const totalIn = txns.reduce((s, e) => s + (Number(e.debit) || 0), 0);
    const totalOut = txns.reduce((s, e) => s + (Number(e.credit) || 0), 0);
    const closing = entries.length ? entries[entries.length - 1].balance : Number(bank?.openingBalance) || 0;
    return {
      opening: Number(bank?.openingBalance) || 0,
      totalIn,
      totalOut,
      closing,
    };
  }, [entries, bank]);

  const filteredEntries = useMemo(() => {
    if (flowFilter === "ALL") return entries;
    if (flowFilter === "IN") return entries.filter((e) => !e.isOpening && e.debit > 0);
    if (flowFilter === "OUT") return entries.filter((e) => !e.isOpening && e.credit > 0);
    if (flowFilter === "CONTRA") {
      return entries.filter((e) => (e.voucherType || "").startsWith("Contra"));
    }
    return entries;
  }, [entries, flowFilter]);

  if (!open || !bank) return null;

  const isBank = Boolean(bank.ifsc && bank.accountType !== "Cash" && bank.accountType !== "Wallet");

  const columns = [
    { key: "date", label: "Date" },
    {
      key: "voucherType",
      label: "Type",
      render: (r) => {
        const variant = r.isOpening
          ? "default"
          : (r.voucherType || "").startsWith("Contra")
          ? "purple"
          : r.debit > 0
          ? "success"
          : "danger";
        return <Badge variant={variant}>{r.voucherType}</Badge>;
      },
      exportValue: (r) => r.voucherType,
    },
    { key: "ref", label: "Ref / UTR" },
    { key: "party", label: "Party / Counterparty" },
    { key: "mode", label: "Mode" },
    { key: "description", label: "Particulars" },
    {
      key: "debit",
      label: "Money In (Dr)",
      align: "right",
      render: (r) =>
        r.debit > 0 && !r.isOpening ? (
          <span className={styles.creditAmt}>+₹{r.debit.toLocaleString("en-IN")}</span>
        ) : (
          "—"
        ),
      exportValue: (r) => (!r.isOpening ? r.debit || 0 : 0),
    },
    {
      key: "credit",
      label: "Money Out (Cr)",
      align: "right",
      render: (r) =>
        r.credit > 0 && !r.isOpening ? (
          <span className={styles.debitAmt}>-₹{r.credit.toLocaleString("en-IN")}</span>
        ) : (
          "—"
        ),
      exportValue: (r) => (!r.isOpening ? r.credit || 0 : 0),
    },
    {
      key: "balance",
      label: "Balance (₹)",
      align: "right",
      render: (r) => (
        <strong className={r.balance < 0 ? styles.debitAmt : ""}>
          ₹{Math.round(r.balance).toLocaleString("en-IN")} {r.balance > 0 ? "Dr" : r.balance < 0 ? "Cr" : ""}
        </strong>
      ),
      exportValue: (r) => Math.round(r.balance),
    },
  ];

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <div className={styles.headerTitle}>
            <span className={styles.headerIcon}>
              <FiCreditCard size={18} />
            </span>
            <div>
              <h4>
                {bank.bankName} {isBank ? `(${maskAccountNumber(bank.accountNumber)})` : ""}
              </h4>
              <p className={styles.hint}>
                {isBank
                  ? `${bank.accountType} A/c · IFSC: ${bank.ifsc} · ${bank.branch}`
                  : `${bank.accountType || "Money"} Ledger · Dr = Money In, Cr = Money Out`}
              </p>
            </div>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close">
            <FiX size={18} />
          </button>
        </div>

        <div className={styles.summaryRow}>
          <div className={styles.summaryChip}>
            <span>Opening Balance</span>
            <strong>₹{stats.opening.toLocaleString("en-IN")}</strong>
          </div>
          <div className={`${styles.summaryChip} ${styles.chipGreen}`}>
            <span><FiArrowDownLeft size={11} /> Total Money In (Dr)</span>
            <strong>+₹{stats.totalIn.toLocaleString("en-IN")}</strong>
          </div>
          <div className={`${styles.summaryChip} ${styles.chipRed}`}>
            <span><FiArrowUpRight size={11} /> Total Money Out (Cr)</span>
            <strong>-₹{stats.totalOut.toLocaleString("en-IN")}</strong>
          </div>
          <div className={`${styles.summaryChip} ${styles.chipBlue}`}>
            <span>Closing Balance</span>
            <strong>₹{Math.round(stats.closing).toLocaleString("en-IN")}</strong>
          </div>
        </div>

        <div className={styles.filterRow}>
          {[
            { key: "ALL", label: `All Entries (${entries.length})` },
            { key: "IN", label: "Money In (Dr)" },
            { key: "OUT", label: "Money Out (Cr)" },
            { key: "CONTRA", label: "Contra Transfers", icon: FiRepeat },
          ].map((f) => (
            <button
              key={f.key}
              type="button"
              className={`${styles.filterPill} ${flowFilter === f.key ? styles.filterPillActive : ""}`}
              onClick={() => setFlowFilter(f.key)}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className={styles.tableWrap}>
          <ReportTable
            columns={columns}
            rows={filteredEntries}
            title={`money-ledger-${(bank.bankName || "account").replace(/\s+/g, "-").toLowerCase()}`}
            pageSize={10}
            sortable={false}
          />
        </div>

        <p className={styles.footnote}>
          Standard Book Accounting: Dr = Money In (+), Cr = Money Out (−). Auto-synced with Party receipts, LR advances, Broker/Vendor payouts, Driver settlements, Expenses &amp; Contra transfers.
        </p>
      </div>
    </div>
  );
};

export default BankLedgerModal;
