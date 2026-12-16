import React, { useMemo, useState } from "react";
import Swal from "sweetalert2";
import { FiX, FiRepeat, FiCheckCircle } from "react-icons/fi";
import { addBankTransfer, formatBankLabel } from "../../../services/bankStore";
import { getBankSummaries } from "../../../services/accountingStore";

const TRANSFER_TYPES = [
  "Bank to Bank",
  "Bank to Cash",
  "Cash to Bank",
  "Bank to Wallet",
];

const WALLETS = [
  { id: "FASTAG-WALLET", name: "NHAI FASTag Wallet" },
  { id: "FUEL-CARD-BPCL", name: "BPCL Fuel Card Wallet" },
  { id: "FUEL-CARD-HPCL", name: "HPCL Fuel Card Wallet" },
];

const ContraTransferModal = ({ open, onClose, onTransferred }) => {
  const banks = useMemo(
    () => getBankSummaries().filter((b) => b.status !== "Inactive"),
    [open]
  );

  const [transferType, setTransferType] = useState("Bank to Bank");
  const [fromBankId, setFromBankId] = useState(() => banks[0]?.id || "");
  const [toBankId, setToBankId] = useState(() => banks[1]?.id || banks[0]?.id || "");
  const [walletId, setWalletId] = useState(WALLETS[0].id);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [referenceNo, setReferenceNo] = useState("");
  const [notes, setNotes] = useState("");

  if (!open) return null;

  const activeFromId = fromBankId || banks[0]?.id || "";
  const activeToId = toBankId || banks[1]?.id || banks[0]?.id || "";

  const handleSubmit = (e) => {
    e.preventDefault();
    const numAmt = Number(amount);
    if (!numAmt || numAmt <= 0) {
      Swal.fire({ icon: "warning", title: "Enter valid transfer amount" });
      return;
    }

    if (transferType === "Bank to Bank" && activeFromId === activeToId) {
      Swal.fire({
        icon: "warning",
        title: "Same Bank Selected",
        text: "Please select two different bank accounts for Bank to Bank transfer.",
      });
      return;
    }

    const fromBank = banks.find((b) => b.id === activeFromId);
    const toBank = banks.find((b) => b.id === activeToId);
    const wallet = WALLETS.find((w) => w.id === walletId) || WALLETS[0];

    let payload = {
      date,
      transferType,
      amount: numAmt,
      referenceNo,
      notes,
    };

    if (transferType === "Bank to Bank") {
      payload = {
        ...payload,
        fromType: "Bank",
        fromAccountId: fromBank.id,
        fromAccountName: formatBankLabel(fromBank),
        toType: "Bank",
        toAccountId: toBank.id,
        toAccountName: formatBankLabel(toBank),
      };
    } else if (transferType === "Bank to Cash") {
      payload = {
        ...payload,
        fromType: "Bank",
        fromAccountId: fromBank.id,
        fromAccountName: formatBankLabel(fromBank),
        toType: "Cash",
        toAccountId: "PETTY-CASH",
        toAccountName: "Office Petty Cash",
      };
    } else if (transferType === "Cash to Bank") {
      payload = {
        ...payload,
        fromType: "Cash",
        fromAccountId: "PETTY-CASH",
        fromAccountName: "Office Petty Cash",
        toType: "Bank",
        toAccountId: toBank.id,
        toAccountName: formatBankLabel(toBank),
      };
    } else {
      payload = {
        ...payload,
        fromType: "Bank",
        fromAccountId: fromBank.id,
        fromAccountName: formatBankLabel(fromBank),
        toType: "Wallet",
        toAccountId: wallet.id,
        toAccountName: wallet.name,
      };
    }

    addBankTransfer(payload);

    Swal.fire({
      icon: "success",
      title: "Contra Transfer Posted",
      text: `₹${numAmt.toLocaleString("en-IN")} (${transferType}) reflected in Bank Ledger & Journal.`,
      timer: 1600,
      showConfirmButton: false,
    });

    setAmount("");
    setReferenceNo("");
    setNotes("");
    onTransferred?.();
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
          maxWidth: 480,
          borderRadius: 12,
          padding: "1.25rem",
          display: "flex",
          flexDirection: "column",
          gap: "0.85rem",
        }}
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <FiRepeat size={18} color="var(--fg-sky-700)" />
            <h4 style={{ margin: 0 }}>Contra / Internal Fund Transfer</h4>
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
            Transfer Type
            <select
              value={transferType}
              onChange={(e) => setTransferType(e.target.value)}
              style={inputStyle}
            >
              {TRANSFER_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t === "Bank to Wallet" ? "Bank → FASTag / Fuel Wallet" : t}
                </option>
              ))}
            </select>
          </label>

          <label style={labelStyle}>
            Transfer Date
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              style={inputStyle}
            />
          </label>
        </div>

        {transferType !== "Cash to Bank" ? (
          <label style={labelStyle}>
            Debit From Bank Account *
            <select
              value={activeFromId}
              onChange={(e) => setFromBankId(e.target.value)}
              style={inputStyle}
            >
              {banks.map((b) => (
                <option key={b.id} value={b.id}>
                  {formatBankLabel(b)} — Bal: ₹{Math.round(b.closingBalance).toLocaleString("en-IN")}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <div style={{ fontSize: "0.8rem", background: "var(--bg-slate-50-2)", padding: "8px 10px", borderRadius: 6, border: "1px solid var(--line-slate-100)" }}>
            Debit From: <strong>Office Petty Cash</strong>
          </div>
        )}

        {(transferType === "Bank to Bank" || transferType === "Cash to Bank") && (
          <label style={labelStyle}>
            Credit To Bank Account *
            <select
              value={activeToId}
              onChange={(e) => setToBankId(e.target.value)}
              style={inputStyle}
            >
              {banks.map((b) => (
                <option key={b.id} value={b.id}>
                  {formatBankLabel(b)} — Bal: ₹{Math.round(b.closingBalance).toLocaleString("en-IN")}
                </option>
              ))}
            </select>
          </label>
        )}

        {transferType === "Bank to Cash" && (
          <div style={{ fontSize: "0.8rem", background: "var(--bg-slate-50-2)", padding: "8px 10px", borderRadius: 6, border: "1px solid var(--line-slate-100)" }}>
            Credit To: <strong>Office Petty Cash (Cash in Hand)</strong>
          </div>
        )}

        {transferType === "Bank to Wallet" && (
          <label style={labelStyle}>
            Credit To Fleet Wallet *
            <select
              value={walletId}
              onChange={(e) => setWalletId(e.target.value)}
              style={inputStyle}
            >
              {WALLETS.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </label>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
          <label style={labelStyle}>
            Amount (₹) *
            <input
              type="number"
              min="1"
              placeholder="e.g. 25000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              style={inputStyle}
            />
          </label>

          <label style={labelStyle}>
            UTR / Cheque / Ref No.
            <input
              type="text"
              placeholder="e.g. UTR55210099"
              value={referenceNo}
              onChange={(e) => setReferenceNo(e.target.value)}
              style={inputStyle}
            />
          </label>
        </div>

        <label style={labelStyle}>
          Notes
          <input
            type="text"
            placeholder="Reason for transfer / recharge"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            style={inputStyle}
          />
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
            <FiCheckCircle size={14} /> Post Contra Transfer
          </button>
        </div>
      </form>
    </div>
  );
};

export default ContraTransferModal;
