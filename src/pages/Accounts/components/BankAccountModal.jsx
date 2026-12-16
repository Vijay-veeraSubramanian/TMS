import React, { useEffect, useState } from "react";
import Swal from "sweetalert2";
import { FiX, FiCheckCircle, FiCreditCard } from "react-icons/fi";
import { addBankAccount, updateBankAccount } from "../../../services/bankStore";

const BankAccountModal = ({ open, editingBank = null, onClose, onSaved }) => {
  const [bankName, setBankName] = useState("");
  const [accountHolder, setAccountHolder] = useState("Wheel Truckerz Logistics");
  const [accountNumber, setAccountNumber] = useState("");
  const [ifsc, setIfsc] = useState("");
  const [branch, setBranch] = useState("");
  const [accountType, setAccountType] = useState("Current");
  const [upiId, setUpiId] = useState("");
  const [openingBalance, setOpeningBalance] = useState("0");
  const [openingDate, setOpeningDate] = useState(new Date().toISOString().split("T")[0]);
  const [isDefault, setIsDefault] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingBank) {
      setBankName(editingBank.bankName || "");
      setAccountHolder(editingBank.accountHolder || "Wheel Truckerz Logistics");
      setAccountNumber(editingBank.accountNumber || "");
      setIfsc(editingBank.ifsc || "");
      setBranch(editingBank.branch || "");
      setAccountType(editingBank.accountType || "Current");
      setUpiId(editingBank.upiId || "");
      setOpeningBalance(String(editingBank.openingBalance ?? 0));
      setOpeningDate(editingBank.openingDate || new Date().toISOString().split("T")[0]);
      setIsDefault(Boolean(editingBank.isDefault));
    } else {
      setBankName("");
      setAccountHolder("Wheel Truckerz Logistics");
      setAccountNumber("");
      setIfsc("");
      setBranch("");
      setAccountType("Current");
      setUpiId("");
      setOpeningBalance("0");
      setOpeningDate(new Date().toISOString().split("T")[0]);
      setIsDefault(false);
    }
  }, [open, editingBank]);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!bankName.trim() || !accountNumber.trim() || !ifsc.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Missing Bank Details",
        text: "Please enter Bank Name, Account Number, and IFSC Code.",
      });
      return;
    }

    const payload = {
      bankName,
      accountHolder,
      accountNumber,
      ifsc,
      branch,
      accountType,
      upiId,
      openingBalance: Number(openingBalance) || 0,
      openingDate,
      isDefault,
    };

    if (editingBank) {
      updateBankAccount(editingBank.id, payload);
    } else {
      addBankAccount(payload);
    }

    Swal.fire({
      icon: "success",
      title: editingBank ? "Bank Account Updated" : "Bank Account Registered",
      text: `${bankName} is now available across all Pay-In & Pay-Out forms.`,
      timer: 1500,
      showConfirmButton: false,
    });

    onSaved?.();
    onClose();
  };

  const inputStyle = {
    width: "100%",
    padding: "8px 10px",
    marginTop: 4,
    borderRadius: 6,
    border: "1px solid var(--line-slate-200)",
    fontSize: "0.875rem",
    fontFamily: "inherit",
  };

  const labelStyle = {
    fontSize: "0.78rem",
    fontWeight: 600,
    color: "var(--fg-slate-700)",
    display: "block",
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15,23,42,0.5)",
        zIndex: 1100,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem",
      }}
      onClick={onClose}
    >
      <form
        style={{
          background: "var(--bg-slate-50)",
          width: "100%",
          maxWidth: 520,
          borderRadius: 12,
          padding: "1.25rem",
          display: "flex",
          flexDirection: "column",
          gap: "0.85rem",
          maxHeight: "92vh",
          overflowY: "auto",
        }}
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <FiCreditCard size={18} color="var(--fg-sky-700)" />
            <h4 style={{ margin: 0 }}>
              {editingBank ? "Edit Bank Account" : "Register Company Bank Account"}
            </h4>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: "none", border: "none", cursor: "pointer", color: "var(--fg-slate-500)" }}
          >
            <FiX size={18} />
          </button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
          <label style={labelStyle}>
            Bank Name *
            <input
              type="text"
              placeholder="e.g. Axis Bank Ltd"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              required
              style={inputStyle}
            />
          </label>
          <label style={labelStyle}>
            Account Type
            <select
              value={accountType}
              onChange={(e) => setAccountType(e.target.value)}
              style={inputStyle}
            >
              <option value="Current">Current Account</option>
              <option value="OD/CC">Overdraft / Cash Credit (OD/CC)</option>
              <option value="Savings">Savings Account</option>
            </select>
          </label>
        </div>

        <label style={labelStyle}>
          Account Holder / Company Name *
          <input
            type="text"
            value={accountHolder}
            onChange={(e) => setAccountHolder(e.target.value)}
            required
            style={inputStyle}
          />
        </label>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
          <label style={labelStyle}>
            Account Number *
            <input
              type="text"
              placeholder="e.g. 92102004567890"
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              required
              style={inputStyle}
            />
          </label>
          <label style={labelStyle}>
            IFSC Code *
            <input
              type="text"
              placeholder="e.g. UTIB0000123"
              value={ifsc}
              onChange={(e) => setIfsc(e.target.value.toUpperCase())}
              required
              style={inputStyle}
            />
          </label>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
          <label style={labelStyle}>
            Branch Name
            <input
              type="text"
              placeholder="e.g. Guindy, Chennai"
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              style={inputStyle}
            />
          </label>
          <label style={labelStyle}>
            UPI ID (Optional)
            <input
              type="text"
              placeholder="e.g. fleet@axisbank"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              style={inputStyle}
            />
          </label>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
          <label style={labelStyle}>
            Opening Balance (₹)
            <input
              type="number"
              value={openingBalance}
              onChange={(e) => setOpeningBalance(e.target.value)}
              style={inputStyle}
            />
          </label>
          <label style={labelStyle}>
            Opening Balance Date
            <input
              type="date"
              value={openingDate}
              onChange={(e) => setOpeningDate(e.target.value)}
              style={inputStyle}
            />
          </label>
        </div>

        <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.82rem", cursor: "pointer" }}>
          <input
            type="checkbox"
            checked={isDefault}
            onChange={(e) => setIsDefault(e.target.checked)}
          />
          <span>Set as Default Bank Account (auto-selected on Pay-In / Pay-Out &amp; Tax Invoices)</span>
        </label>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem", marginTop: "0.25rem" }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: "8px 14px",
              borderRadius: 6,
              border: "1px solid var(--line-slate-200)",
              background: "var(--bg-slate-50)",
              cursor: "pointer",
              fontWeight: 500,
            }}
          >
            Cancel
          </button>
          <button
            type="submit"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "8px 16px",
              borderRadius: 6,
              border: "none",
              background: "var(--primary-color)",
              color: "#fff",
              cursor: "pointer",
              fontWeight: 600,
            }}
          >
            <FiCheckCircle size={14} /> {editingBank ? "Save Changes" : "Register Bank"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default BankAccountModal;
