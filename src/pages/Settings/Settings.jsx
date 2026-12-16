import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import {
  FiCreditCard,
  FiPlus,
  FiEdit2,
  FiStar,
  FiShield,
  FiExternalLink,
  FiToggleLeft,
  FiToggleRight,
} from "react-icons/fi";
import PageTitle from "../../components/PageTitle/PageTitle";
import Badge from "../../components/Badge/Badge";
import BankAccountModal from "../Accounts/components/BankAccountModal";
import BankLedgerModal from "../Accounts/components/BankLedgerModal";
import { getBankSummaries } from "../../services/accountingStore";
import {
  maskAccountNumber,
  setDefaultBankAccount,
  toggleBankStatus,
} from "../../services/bankStore";
import {
  getModulePermissions,
  getUserRole,
  setModulePermission,
  setUserRole,
} from "../CustomerVendor/permissions";
import styles from "./Settings.module.css";

const Settings = () => {
  const navigate = useNavigate();
  const [refreshTick, setRefreshTick] = useState(0);
  const [bankFormOpen, setBankFormOpen] = useState(false);
  const [editingBank, setEditingBank] = useState(null);
  const [ledgerBank, setLedgerBank] = useState(null);

  const [role, setRole] = useState(() => getUserRole());
  const [perms, setPerms] = useState(() => getModulePermissions());

  const banks = useMemo(() => getBankSummaries(), [refreshTick]);

  const handleRoleChange = (nextRole) => {
    setUserRole(nextRole);
    setRole(nextRole);
    Swal.fire({
      icon: "success",
      title: `Active Role: ${nextRole}`,
      timer: 1200,
      showConfirmButton: false,
    });
  };

  const handlePermChange = (level) => {
    const updated = setModulePermission("customerVendor", level);
    setPerms(updated);
  };

  return (
    <div className={styles.page}>
      <PageTitle
        title="Settings &amp; Bank Master"
        subtitle="Configure company bank accounts for Pay-In / Pay-Out, Tax Invoices, and Office role permissions"
        actions={
          <button
            type="button"
            className={styles.outlineBtn}
            onClick={() => navigate("/accounting")}
          >
            <FiExternalLink size={14} /> Open Accounts &amp; Bank Ledgers
          </button>
        }
      />

      {/* Company Bank Accounts Master */}
      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <div>
            <h3>
              <FiCreditCard size={17} /> Registered Company Bank Accounts
            </h3>
            <p>
              Selected automatically whenever Bank, UPI, or Cheque mode is chosen on Invoices,
              Expenses, Vendor Payouts, and Payroll.
            </p>
          </div>
          <button
            type="button"
            className={styles.primaryBtn}
            onClick={() => {
              setEditingBank(null);
              setBankFormOpen(true);
            }}
          >
            <FiPlus size={14} /> Add Bank Account
          </button>
        </div>

        <div className={styles.bankList}>
          {banks.map((b) => (
            <div
              key={b.id}
              className={`${styles.bankRow} ${b.isDefault ? styles.bankRowDefault : ""}`}
            >
              <div className={styles.bankMeta}>
                <div className={styles.bankTitleLine}>
                  <strong>{b.bankName}</strong>
                  <Badge variant="info">{b.accountType}</Badge>
                  {b.isDefault && <Badge variant="success">Default</Badge>}
                  {b.status === "Inactive" && <Badge variant="danger">Inactive</Badge>}
                </div>
                <div className={styles.bankDetails}>
                  <span>A/c: {b.accountNumber} ({maskAccountNumber(b.accountNumber)})</span>
                  <span>IFSC: {b.ifsc}</span>
                  <span>Branch: {b.branch}</span>
                  {b.upiId && <span>UPI: {b.upiId}</span>}
                </div>
              </div>

              <div className={styles.bankRight}>
                <div className={styles.balanceBlock}>
                  <small>Closing Balance</small>
                  <strong>₹{Math.round(b.closingBalance).toLocaleString("en-IN")}</strong>
                </div>

                <div className={styles.rowActions}>
                  <button
                    type="button"
                    className={styles.outlineBtn}
                    onClick={() => setLedgerBank(b)}
                  >
                    Ledger
                  </button>
                  <button
                    type="button"
                    className={styles.outlineBtn}
                    onClick={() => {
                      setEditingBank(b);
                      setBankFormOpen(true);
                    }}
                  >
                    <FiEdit2 size={13} /> Edit
                  </button>
                  {!b.isDefault && (
                    <button
                      type="button"
                      className={styles.outlineBtn}
                      onClick={() => {
                        setDefaultBankAccount(b.id);
                        setRefreshTick((t) => t + 1);
                      }}
                    >
                      <FiStar size={13} /> Default
                    </button>
                  )}
                  <button
                    type="button"
                    className={styles.outlineBtn}
                    onClick={() => {
                      toggleBankStatus(b.id);
                      setRefreshTick((t) => t + 1);
                    }}
                    title="Toggle Active / Inactive"
                  >
                    {b.status === "Inactive" ? <FiToggleLeft size={15} /> : <FiToggleRight size={15} />}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Role & Module Access Control */}
      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <div>
            <h3>
              <FiShield size={17} /> User Role &amp; Office Access Control
            </h3>
            <p>Switch active session role or control Party &amp; Vendor edit permissions for Office staff.</p>
          </div>
        </div>

        <div className={styles.settingsGrid}>
          <div className={styles.settingBox}>
            <label>Active Session Role</label>
            <select value={role} onChange={(e) => handleRoleChange(e.target.value)}>
              <option value="Admin">Admin (Full Access)</option>
              <option value="Office">Office Staff</option>
            </select>
          </div>

          <div className={styles.settingBox}>
            <label>Parties &amp; Vendors — Office Staff Permission</label>
            <select
              value={perms.customerVendor || "ReadWrite"}
              onChange={(e) => handlePermChange(e.target.value)}
            >
              <option value="ReadWrite">Read &amp; Write (Can Add / Edit Parties)</option>
              <option value="ReadOnly">Read Only (View Only)</option>
            </select>
          </div>
        </div>
      </section>

      <BankAccountModal
        open={bankFormOpen}
        editingBank={editingBank}
        onClose={() => {
          setBankFormOpen(false);
          setEditingBank(null);
        }}
        onSaved={() => setRefreshTick((t) => t + 1)}
      />

      <BankLedgerModal
        open={Boolean(ledgerBank)}
        bank={ledgerBank}
        onClose={() => setLedgerBank(null)}
      />
    </div>
  );
};

export default Settings;
