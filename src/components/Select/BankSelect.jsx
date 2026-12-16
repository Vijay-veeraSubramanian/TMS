import React, { useEffect, useMemo } from "react";
import { FiCreditCard, FiAlertCircle } from "react-icons/fi";
import { formatBankLabel, getDefaultBankAccount } from "../../services/bankStore";
import { getBankSummaries } from "../../services/accountingStore";
import styles from "./BankSelect.module.css";

/**
 * BankSelect
 * Reusable selector for Company Bank Accounts on Pay-In & Pay-Out forms.
 * Shows live closing balances and auto-selects the default active bank.
 */
const BankSelect = ({
  label,
  flowType = "out", // "in" | "out"
  value = "",
  onChange,
  amount = 0,
  required = true,
  className = "",
}) => {
  const banks = useMemo(
    () => getBankSummaries().filter((b) => b.status !== "Inactive"),
    []
  );

  const defaultBank = useMemo(() => getDefaultBankAccount(), []);

  useEffect(() => {
    if (!value && defaultBank && onChange) {
      const matched = banks.find((b) => b.id === defaultBank.id) || banks[0];
      if (matched) {
        onChange(matched.id, formatBankLabel(matched), matched);
      }
    }
  }, [value, defaultBank, banks, onChange]);

  const selectedBank = useMemo(
    () => banks.find((b) => b.id === value) || banks[0] || null,
    [banks, value]
  );

  const numAmt = Number(amount) || 0;
  const isLowBalance =
    flowType === "out" &&
    selectedBank &&
    selectedBank.accountType !== "OD/CC" &&
    numAmt > 0 &&
    numAmt > selectedBank.closingBalance;

  const defaultLabel =
    flowType === "in"
      ? "Deposit / Credit To Bank Account"
      : "Pay / Debit From Bank Account";

  const handleSelectChange = (e) => {
    const nextId = e.target.value;
    const bank = banks.find((b) => b.id === nextId) || null;
    onChange?.(nextId, bank ? formatBankLabel(bank) : "", bank);
  };

  return (
    <div className={`${styles.wrap} ${className}`}>
      <div className={styles.labelRow}>
        <label className={styles.label}>
          <FiCreditCard size={13} />
          <span>{label || defaultLabel}</span>
          {required && <span className={styles.req}>*</span>}
        </label>
        {selectedBank && (
          <span
            className={`${styles.balancePill} ${
              selectedBank.closingBalance < 0 ? styles.balanceNeg : ""
            }`}
          >
            Bal: ₹{Math.round(selectedBank.closingBalance).toLocaleString("en-IN")}
          </span>
        )}
      </div>

      <select
        className={styles.select}
        value={selectedBank?.id || ""}
        onChange={handleSelectChange}
        required={required && banks.length > 0}
      >
        {banks.length === 0 ? (
          <option value="">No active bank accounts — Add in Accounts / Settings</option>
        ) : (
          banks.map((b) => (
            <option key={b.id} value={b.id}>
              {formatBankLabel(b)} — {b.accountType} · Avail: ₹
              {Math.round(b.closingBalance).toLocaleString("en-IN")}
              {b.isDefault ? " ★ Default" : ""}
            </option>
          ))
        )}
      </select>

      {isLowBalance && (
        <div className={styles.warning}>
          <FiAlertCircle size={13} />
          <span>
            Debit (₹{numAmt.toLocaleString("en-IN")}) exceeds current balance (₹
            {Math.round(selectedBank.closingBalance).toLocaleString("en-IN")}) in{" "}
            {selectedBank.bankName}.
          </span>
        </div>
      )}
    </div>
  );
};

export default BankSelect;
