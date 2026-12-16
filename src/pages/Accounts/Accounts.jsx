import { StatCard } from "../../components/Card/Card";
import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import {
  FiTrendingUp,
  FiTrendingDown,
  FiDollarSign,
  FiEye,
  FiUsers,
  FiTruck as FiVendor,
  FiBookOpen,
  FiPlus,
  FiAlertTriangle,
  FiX,
  FiCreditCard,
  FiRepeat,
  FiEdit2,
  FiStar,
  FiUserCheck,
  FiDroplet,
} from "react-icons/fi";
import PageTitle from "../../components/PageTitle/PageTitle";
import Badge from "../../components/Badge/Badge";
import BankSelect from "../../components/Select/BankSelect";
import ReportTable from "../../reporttable/ReportTable";
import LedgerModal from "./components/LedgerModal";
import BankLedgerModal from "./components/BankLedgerModal";
import BankAccountModal from "./components/BankAccountModal";
import ContraTransferModal from "./components/ContraTransferModal";
import {
  getCustomerReceivables,
  getVendorPayables,
  getGeneralVendorPayables,
  getDriverKhataSummaries,
  getAutomaticJournal,
  recordVendorPayment,
  getBankSummaries,
  getCashWalletSummaries,
} from "../../services/accountingStore";
import {
  recordPayDriver,
  recordChargeDriver,
  recordGeneralReceipt,
  recordVendorBillSettlement,
} from "../../services/voucherStore";
import { getTotalFuelStockValue } from "../../services/fuelStockStore";
import {
  getBankTransfers,
  isBankPaymentMode,
  maskAccountNumber,
  setDefaultBankAccount,
} from "../../services/bankStore";
import { getTrips } from "../Trip/data/tripStore";
import { getExpenses } from "../../services/expenseStore";
import { getFinancialAlerts } from "../../services/aiAssistantService";
import styles from "./Accounts.module.css";

const modalOverlayStyle = {
  position: "fixed",
  inset: 0,
  background: "rgba(15,23,42,0.55)",
  zIndex: 1100,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "1rem",
};

const modalCardStyle = {
  background: "var(--bg-slate-50, #fff)",
  width: "100%",
  maxWidth: 440,
  borderRadius: 12,
  padding: "1.2rem",
  display: "flex",
  flexDirection: "column",
  gap: "0.75rem",
};

const fieldInputStyle = {
  width: "100%",
  padding: "0.5rem",
  marginTop: 4,
  borderRadius: 6,
  border: "1px solid var(--line-slate-200)",
  font: "inherit",
};

const Accounts = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("accounts"); // "accounts" | "drivers" | "banks" | "ledger" | "journal"
  const [ledgerParty, setLedgerParty] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [showReversedJournal, setShowReversedJournal] = useState(false);

  // Bank & Cash/Wallet Ledger Modals
  const [selectedBankForLedger, setSelectedBankForLedger] = useState(null);
  const [bankFormOpen, setBankFormOpen] = useState(false);
  const [editingBank, setEditingBank] = useState(null);
  const [contraOpen, setContraOpen] = useState(false);

  // Pay Broker / Vendor Modal
  const [payVendorModal, setPayVendorModal] = useState(null); // { ...vendorRow, payKind: 'broker' | 'general' }
  const [payTripId, setPayTripId] = useState("");
  const [payAmount, setPayAmount] = useState("");
  const [payMode, setPayMode] = useState("Bank (NEFT/RTGS)");
  const [payBankId, setPayBankId] = useState("");
  const [payBankName, setPayBankName] = useState("");
  const [payRef, setPayRef] = useState("");

  // Driver Khata Action Modal (Pay Driver / Charge Driver)
  const [driverModal, setDriverModal] = useState(null); // { driver, action: "pay" | "charge" }
  const [drvAmount, setDrvAmount] = useState("");
  const [drvMode, setDrvMode] = useState("Cash");
  const [drvBankId, setDrvBankId] = useState("");
  const [drvBankName, setDrvBankName] = useState("");
  const [drvTripId, setDrvTripId] = useState("");
  const [drvCategory, setDrvCategory] = useState("Shortage / Fine Recovery");
  const [drvNotes, setDrvNotes] = useState("");

  // General Receipt Modal
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [rcptCategory, setRcptCategory] = useState("General Receipt / Misc Income");
  const [rcptAmount, setRcptAmount] = useState("");
  const [rcptMode, setRcptMode] = useState("Bank (NEFT/RTGS)");
  const [rcptBankId, setRcptBankId] = useState("");
  const [rcptBankName, setRcptBankName] = useState("");
  const [rcptParty, setRcptParty] = useState("");
  const [rcptNotes, setRcptNotes] = useState("");

  const receivableByCustomer = useMemo(() => getCustomerReceivables(), [refreshTick]);
  const payableByBroker = useMemo(() => getVendorPayables(), [refreshTick]);
  const payableByGeneralVendor = useMemo(() => getGeneralVendorPayables(), [refreshTick]);
  const driverKhatas = useMemo(() => getDriverKhataSummaries(), [refreshTick]);
  const journalEntries = useMemo(
    () => getAutomaticJournal({ includeReversed: showReversedJournal }),
    [refreshTick, showReversedJournal]
  );
  const bankSummaries = useMemo(() => getBankSummaries(), [refreshTick]);
  const cashWalletSummaries = useMemo(() => getCashWalletSummaries(), [refreshTick]);
  const bankTransfers = useMemo(() => getBankTransfers(), [refreshTick]);
  const expenses = useMemo(() => getExpenses(), [refreshTick]);
  const trips = useMemo(() => getTrips(), [refreshTick]);
  const alerts = useMemo(() => getFinancialAlerts(), [refreshTick]);
  const fuelStockValue = useMemo(() => getTotalFuelStockValue(), [refreshTick]);

  const totalReceivable = receivableByCustomer.reduce((sum, c) => sum + c.balanceDue, 0);
  const totalBrokerPayable = payableByBroker.reduce((sum, v) => sum + v.amountPayable, 0);
  const totalGeneralVendorPayable = payableByGeneralVendor.reduce((sum, v) => sum + v.amountPayable, 0);
  const totalDriverOwes = driverKhatas.reduce((sum, d) => sum + d.companyOwes, 0);
  const totalPayable = totalBrokerPayable + totalGeneralVendorPayable;
  const totalExpenses = expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const totalBankBalance = bankSummaries
    .filter((b) => b.status !== "Inactive")
    .reduce((sum, b) => sum + (Number(b.closingBalance) || 0), 0);
  const totalCashWalletBalance = cashWalletSummaries.reduce(
    (sum, w) => sum + (Number(w.closingBalance) || 0),
    0
  );

  const ledgerRows = useMemo(() => {
    const customerRows = receivableByCustomer.map((c) => ({
      id: c.id,
      name: c.name,
      type: "Party",
      ledgerType: "customer",
      transactions: c.invoiceCount + c.unbilledLrCount,
      balance: c.balanceDue,
      balanceLabel: "Receivable (Dr)",
    }));
    const brokerRows = payableByBroker.map((v) => ({
      id: v.id,
      name: v.name,
      type: "Broker",
      ledgerType: "vendor",
      transactions: v.tripCount,
      balance: -v.amountPayable,
      balanceLabel: "Payable (Cr)",
    }));
    const vendorRows = payableByGeneralVendor.map((v) => ({
      id: v.id,
      name: v.name,
      type: v.vendorType || "Vendor",
      ledgerType: "vendor",
      transactions: v.billCount,
      balance: -v.amountPayable,
      balanceLabel: "Payable (Cr)",
    }));
    const driverRows = driverKhatas.map((d) => ({
      id: d.id,
      name: d.name,
      type: "Driver",
      ledgerType: "driver",
      transactions: d.tripCount,
      balance: d.balance,
      balanceLabel:
        d.balance < 0 ? "Company Owes (Cr)" : d.balance > 0 ? "Driver Owes (Dr)" : "Settled",
    }));
    return [...customerRows, ...brokerRows, ...vendorRows, ...driverRows].sort(
      (a, b) => Math.abs(b.balance) - Math.abs(a.balance)
    );
  }, [receivableByCustomer, payableByBroker, payableByGeneralVendor, driverKhatas]);

  const openLedger = (row, type) => {
    setLedgerParty({ id: row.id, name: row.name, type });
  };

  const openPayVendor = (vendorRow, payKind = "broker") => {
    const vendorTrips = trips.filter(
      (t) =>
        t.category === "Brokerage" &&
        (t.vendorId === vendorRow.id || t.driverOrVendor === vendorRow.name)
    );
    setPayVendorModal({ ...vendorRow, payKind });
    setPayTripId(vendorTrips[0]?.id || "");
    setPayAmount(String(vendorRow.amountPayable || ""));
    setPayMode("Bank (NEFT/RTGS)");
    setPayBankId("");
    setPayBankName("");
    setPayRef("");
  };

  const handleVendorPaymentSubmit = (e) => {
    e.preventDefault();
    const amt = Number(payAmount);
    if (!amt || amt <= 0) return;

    const bankRouted = isBankPaymentMode(payMode);
    if (payVendorModal.payKind === "general") {
      recordVendorBillSettlement({
        vendorId: payVendorModal.id,
        vendorName: payVendorModal.name,
        amount: amt,
        paymentMode: payMode,
        bankAccountId: bankRouted ? payBankId : null,
        bankAccountName: bankRouted ? payBankName : "",
        notes: payRef ? `Ref: ${payRef}` : `Vendor settlement to ${payVendorModal.name}`,
      });
    } else {
      recordVendorPayment({
        tripId: payTripId,
        vendorId: payVendorModal.id,
        vendorName: payVendorModal.name,
        amount: amt,
        paymentMode: payMode,
        bankAccountId: bankRouted ? payBankId : null,
        bankAccountName: bankRouted ? payBankName : "",
        referenceNo: payRef,
        type: "Settlement",
      });
    }

    setPayVendorModal(null);
    setRefreshTick((t) => t + 1);
    Swal.fire({
      icon: "success",
      title: "Payment Posted",
      text: `₹${amt.toLocaleString("en-IN")} settled and reflected in Ledger${bankRouted ? ", Bank Ledger" : ""} & Journal.`,
      timer: 1500,
      showConfirmButton: false,
    });
  };

  const openDriverAction = (driver, action) => {
    setDriverModal({ driver, action });
    setDrvAmount(action === "pay" && driver.companyOwes > 0 ? String(driver.companyOwes) : "");
    setDrvMode("Cash");
    setDrvBankId("");
    setDrvBankName("");
    setDrvTripId("");
    setDrvCategory("Shortage / Fine Recovery");
    setDrvNotes("");
  };

  const handleDriverActionSubmit = (e) => {
    e.preventDefault();
    const amt = Number(drvAmount);
    if (!amt || amt <= 0 || !driverModal) return;

    const { driver, action } = driverModal;
    if (action === "pay") {
      const bankRouted = isBankPaymentMode(drvMode);
      recordPayDriver({
        driverId: driver.id,
        driverName: driver.name,
        tripId: drvTripId || null,
        amount: amt,
        paymentMode: drvMode,
        bankAccountId: bankRouted ? drvBankId : null,
        bankAccountName: bankRouted ? drvBankName : "",
        notes: drvNotes || `Pay Driver (${driver.name})`,
      });
    } else {
      recordChargeDriver({
        driverId: driver.id,
        driverName: driver.name,
        tripId: drvTripId || null,
        category: drvCategory,
        amount: amt,
        notes: drvNotes || `${drvCategory} charged to ${driver.name}`,
      });
    }

    setDriverModal(null);
    setRefreshTick((t) => t + 1);
    Swal.fire({
      icon: "success",
      title: action === "pay" ? "Driver Paid" : "Driver Charged",
      text: `₹${amt.toLocaleString("en-IN")} posted to ${driver.name}'s Khata Ledger.`,
      timer: 1500,
      showConfirmButton: false,
    });
  };

  const handleGeneralReceiptSubmit = (e) => {
    e.preventDefault();
    const amt = Number(rcptAmount);
    if (!amt || amt <= 0) return;
    const bankRouted = isBankPaymentMode(rcptMode);
    recordGeneralReceipt({
      category: rcptCategory,
      amount: amt,
      paymentMode: rcptMode,
      bankAccountId: bankRouted ? rcptBankId : null,
      bankAccountName: bankRouted ? rcptBankName : "",
      partyName: rcptParty,
      notes: rcptNotes || rcptCategory,
    });
    setReceiptModalOpen(false);
    setRcptAmount("");
    setRcptParty("");
    setRcptNotes("");
    setRefreshTick((t) => t + 1);
    Swal.fire({
      icon: "success",
      title: "General Receipt Recorded",
      text: `₹${amt.toLocaleString("en-IN")} added to Money Ledger & Other Income.`,
      timer: 1500,
      showConfirmButton: false,
    });
  };

  const receivableColumns = [
    { key: "name", label: "Party" },
    {
      key: "invoiceCount",
      label: "Bills / Unbilled LRs",
      render: (row) => `${row.invoiceCount} Inv / ${row.unbilledLrCount} LR`,
    },
    {
      key: "totalBilled",
      label: "Billed + Unbilled + Claims",
      render: (row) =>
        `₹${(row.totalBilled + row.unbilledFreight + (row.claimsReceivable || 0)).toLocaleString("en-IN")}`,
    },
    {
      key: "totalReceived",
      label: "Collected / TDS / Paid Claims",
      render: (row) =>
        `₹${(row.totalReceived + (row.tdsDeducted || 0) + (row.claimsDeducted || 0)).toLocaleString("en-IN")}`,
    },
    {
      key: "balanceDue",
      label: "Receivable Due",
      render: (row) => (
        <span className={row.balanceDue > 0 ? styles.amountAmber : styles.amountMuted}>
          ₹{row.balanceDue.toLocaleString("en-IN")}
        </span>
      ),
    },
    {
      key: "actions",
      label: "",
      sortable: false,
      render: (row) => (
        <div style={{ display: "flex", gap: "0.4rem" }}>
          <button className={styles.viewBtn} onClick={() => openLedger(row, "customer")}>
            <FiEye size={13} /> Ledger
          </button>
          {row.balanceDue > 0 && (
            <button className={styles.viewBtn} onClick={() => navigate("/invoices")}>
              Collect
            </button>
          )}
        </div>
      ),
    },
  ];

  const payableColumns = [
    { key: "name", label: "Broker / Supplier" },
    { key: "tripCount", label: "Trips" },
    {
      key: "totalHiredFreight",
      label: "Total Hire",
      render: (row) => `₹${row.totalHiredFreight.toLocaleString("en-IN")}`,
    },
    {
      key: "totalPaid",
      label: "Paid + TDS",
      render: (row) => `₹${(row.totalPaid + row.tdsDeducted).toLocaleString("en-IN")}`,
    },
    {
      key: "amountPayable",
      label: "Balance Payable",
      render: (row) => (
        <span className={row.amountPayable > 0 ? styles.amountRed : styles.amountMuted}>
          ₹{row.amountPayable.toLocaleString("en-IN")}
        </span>
      ),
    },
    {
      key: "actions",
      label: "",
      sortable: false,
      render: (row) => (
        <div style={{ display: "flex", gap: "0.4rem" }}>
          <button className={styles.viewBtn} onClick={() => openLedger(row, "vendor")}>
            <FiEye size={13} /> Ledger
          </button>
          {row.amountPayable > 0 && (
            <button className={styles.viewBtn} onClick={() => openPayVendor(row, "broker")}>
              <FiPlus size={13} /> Pay
            </button>
          )}
        </div>
      ),
    },
  ];

  const generalVendorColumns = [
    { key: "name", label: "Vendor (Fuel / Repair / General)" },
    {
      key: "vendorType",
      label: "Type",
      render: (row) => <Badge variant="info">{row.vendorType || "Vendor"}</Badge>,
    },
    { key: "billCount", label: "Bills" },
    {
      key: "totalBilled",
      label: "Total Billed",
      render: (row) => `₹${row.totalBilled.toLocaleString("en-IN")}`,
    },
    {
      key: "totalPaid",
      label: "Paid",
      render: (row) => `₹${row.totalPaid.toLocaleString("en-IN")}`,
    },
    {
      key: "amountPayable",
      label: "Balance Payable",
      render: (row) => (
        <span className={row.amountPayable > 0 ? styles.amountRed : styles.amountMuted}>
          ₹{row.amountPayable.toLocaleString("en-IN")}
        </span>
      ),
    },
    {
      key: "actions",
      label: "",
      sortable: false,
      render: (row) => (
        <div style={{ display: "flex", gap: "0.4rem" }}>
          <button className={styles.viewBtn} onClick={() => openLedger(row, "vendor")}>
            <FiEye size={13} /> Ledger
          </button>
          {row.amountPayable > 0 && (
            <button className={styles.viewBtn} onClick={() => openPayVendor(row, "general")}>
              <FiPlus size={13} /> Pay
            </button>
          )}
        </div>
      ),
    },
  ];

  const driverColumns = [
    { key: "name", label: "Driver Name" },
    { key: "tripCount", label: "Own Trips" },
    {
      key: "advancePaid",
      label: "Paid / Adv (Dr)",
      render: (r) => `₹${r.advancePaid.toLocaleString("en-IN")}`,
    },
    {
      key: "paidByDriver",
      label: "Exp + Claims (Cr)",
      render: (r) => `₹${(r.paidByDriver + r.driverClaims).toLocaleString("en-IN")}`,
    },
    {
      key: "chargedToDriver",
      label: "Charged (Dr)",
      render: (r) => `₹${r.chargedToDriver.toLocaleString("en-IN")}`,
    },
    {
      key: "balance",
      label: "Khata Balance",
      render: (r) => (
        <span className={r.balance < 0 ? styles.amountRed : r.balance > 0 ? styles.amountAmber : styles.amountMuted}>
          ₹{Math.abs(r.balance).toLocaleString("en-IN")}{" "}
          <small>
            {r.balance < 0 ? "(Pay Driver)" : r.balance > 0 ? "(Driver Owes)" : "Settled"}
          </small>
        </span>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      sortable: false,
      render: (r) => (
        <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
          <button className={styles.viewBtn} onClick={() => openLedger(r, "driver")}>
            <FiEye size={13} /> Khata
          </button>
          <button className={styles.viewBtn} onClick={() => openDriverAction(r, "pay")}>
            <FiPlus size={13} /> Pay Driver
          </button>
          <button className={styles.viewBtn} onClick={() => openDriverAction(r, "charge")}>
            Charge
          </button>
        </div>
      ),
    },
  ];

  const ledgerColumns = [
    { key: "name", label: "Entity Name" },
    {
      key: "type",
      label: "Ledger Type",
      render: (row) => (
        <Badge
          variant={
            row.type === "Party"
              ? "info"
              : row.type === "Driver"
              ? "purple"
              : row.type === "Broker"
              ? "warning"
              : "default"
          }
        >
          {row.type}
        </Badge>
      ),
    },
    { key: "transactions", label: "Txns / Trips" },
    {
      key: "balance",
      label: "Net Balance",
      render: (row) => (
        <span className={row.balance >= 0 ? styles.amountAmber : styles.amountRed}>
          ₹{Math.abs(row.balance).toLocaleString("en-IN")} <small>({row.balanceLabel})</small>
        </span>
      ),
    },
    {
      key: "actions",
      label: "",
      sortable: false,
      render: (row) => (
        <button className={styles.viewBtn} onClick={() => openLedger(row, row.ledgerType)}>
          <FiEye size={13} /> View Ledger
        </button>
      ),
    },
  ];

  const journalColumns = [
    { key: "date", label: "Date" },
    {
      key: "level",
      label: "Level",
      render: (r) => (
        <Badge variant={r.level === "LR" ? "info" : r.level === "COMPANY" ? "default" : "purple"}>
          {r.level || "TRIP"}
        </Badge>
      ),
    },
    {
      key: "voucherType",
      label: "Voucher Type",
      render: (r) => (
        <Badge variant={r.status === "Reversed" ? "danger" : "info"}>
          {r.voucherType}
          {r.status === "Reversed" ? " (Reversed)" : ""}
        </Badge>
      ),
    },
    { key: "ref", label: "Ref No." },
    { key: "debitAccount", label: "Debit Account (Dr)" },
    { key: "creditAccount", label: "Credit Account (Cr)" },
    {
      key: "plTag",
      label: "P&L Effect",
      render: (r) => <small style={{ fontWeight: 600 }}>{r.plTag || "No P&L"}</small>,
    },
    {
      key: "amount",
      label: "Amount (₹)",
      render: (r) => <strong>₹{(r.amount || 0).toLocaleString("en-IN")}</strong>,
    },
  ];

  const contraColumns = [
    { key: "date", label: "Date" },
    {
      key: "transferType",
      label: "Type",
      render: (r) => <Badge variant="purple">{r.transferType}</Badge>,
    },
    { key: "fromAccountName", label: "From Account (Cr)" },
    { key: "toAccountName", label: "To Account (Dr)" },
    { key: "referenceNo", label: "UTR / Ref" },
    {
      key: "amount",
      label: "Amount (₹)",
      align: "right",
      render: (r) => <strong>₹{(r.amount || 0).toLocaleString("en-IN")}</strong>,
      exportValue: (r) => r.amount || 0,
    },
    { key: "notes", label: "Notes" },
  ];

  return (
    <div>
      <PageTitle
        title="Accounts &amp; Automatic General Ledger"
        subtitle="Cash/Bank/Wallet Money Ledgers, Party/Broker/Vendor/Driver Ledgers &amp; Double-Entry Journal"
        actions={
          <button
            type="button"
            className={styles.primaryBtn}
            onClick={() => setReceiptModalOpen(true)}
          >
            <FiPlus size={14} /> General Receipt
          </button>
        }
      />

      {/* AI Payment & Financial Alerts Strip */}
      {alerts.filter((a) => a.id.includes("receivable") || a.id.includes("vendor") || a.id.includes("bill")).length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem", marginBottom: "1rem" }}>
          {alerts
            .filter((a) => a.id.includes("receivable") || a.id.includes("vendor") || a.id.includes("bill"))
            .map((al) => (
              <div
                key={al.id}
                style={{
                  flex: "1 1 280px",
                  background: "var(--bg-yellow-50)",
                  border: "1px solid var(--line-yellow-200)",
                  borderRadius: "8px",
                  padding: "0.65rem 0.85rem",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "0.65rem",
                  fontSize: "0.8rem",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <FiAlertTriangle color="var(--fg-amber-600)" />
                  <div>
                    <strong style={{ display: "block", color: "var(--fg-orange-700)" }}>{al.title}</strong>
                    <span style={{ color: "var(--fg-orange-700-3)", fontSize: "0.74rem" }}>{al.detail}</span>
                  </div>
                </div>
                <button
                  type="button"
                  className={styles.viewBtn}
                  onClick={() => navigate(al.actionPath)}
                >
                  {al.actionLabel}
                </button>
              </div>
            ))}
        </div>
      )}

      {/* Tabs */}
      <div className={styles.tabBar}>
        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === "accounts" ? styles.tabBtnActive : ""}`}
          onClick={() => setActiveTab("accounts")}
        >
          <FiDollarSign size={15} /> Receivables &amp; Payables
        </button>
        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === "drivers" ? styles.tabBtnActive : ""}`}
          onClick={() => setActiveTab("drivers")}
        >
          <FiUserCheck size={15} /> Driver Khata ({driverKhatas.length})
        </button>
        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === "banks" ? styles.tabBtnActive : ""}`}
          onClick={() => setActiveTab("banks")}
        >
          <FiCreditCard size={15} /> Cash, Banks &amp; Wallets ({bankSummaries.length + cashWalletSummaries.length})
        </button>
        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === "ledger" ? styles.tabBtnActive : ""}`}
          onClick={() => setActiveTab("ledger")}
        >
          <FiUsers size={15} /> Entity Ledgers
        </button>
        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === "journal" ? styles.tabBtnActive : ""}`}
          onClick={() => setActiveTab("journal")}
        >
          <FiBookOpen size={15} /> Auto Journal ({journalEntries.length})
        </button>
      </div>

      {activeTab === "accounts" && (
        <>
          <div className={styles.statsGrid}>
            <StatCard
              label="Total Receivable (Parties)"
              value={<>₹{totalReceivable.toLocaleString("en-IN")}</>}
              hint={<>Across {receivableByCustomer.length} parties (Billed + Unbilled + Claims)</>}
              icon={<FiTrendingUp size={20} />}
              tone="warning"
            />
            <StatCard
              label="Total Payable (Brokers &amp; Vendors)"
              value={<>₹{totalPayable.toLocaleString("en-IN")}</>}
              hint={<>Broker: ₹{totalBrokerPayable.toLocaleString("en-IN")} · Vendor: ₹{totalGeneralVendorPayable.toLocaleString("en-IN")}</>}
              icon={<FiTrendingDown size={20} />}
              tone="danger"
            />
            <StatCard
              label="Driver Khata Payable"
              value={<>₹{totalDriverOwes.toLocaleString("en-IN")}</>}
              hint={<>Expenses Logged: ₹{totalExpenses.toLocaleString("en-IN")} · Fuel Stock: ₹{fuelStockValue.toLocaleString("en-IN")}</>}
              icon={<FiUserCheck size={20} />}
              tone="info"
            />
            <StatCard
              label="Total Cash + Bank + Wallets"
              value={<>₹{Math.round(totalBankBalance + totalCashWalletBalance).toLocaleString("en-IN")}</>}
              hint={<>Bank: ₹{Math.round(totalBankBalance).toLocaleString("en-IN")} · Cash/Wallets: ₹{Math.round(totalCashWalletBalance).toLocaleString("en-IN")}</>}
              icon={<FiCreditCard size={20} />}
              tone="success"
            />
          </div>

          <div className={styles.sectionHeading}>
            <FiUsers size={15} /> Receivable — Parties
          </div>
          <div className={styles.tableWrap}>
            <ReportTable columns={receivableColumns} rows={receivableByCustomer} title="receivable-parties" pageSize={8} />
          </div>

          <div className={styles.sectionHeading}>
            <FiVendor size={15} /> Payable — Brokerage Suppliers (Market Lorry)
          </div>
          <div className={styles.tableWrap}>
            <ReportTable columns={payableColumns} rows={payableByBroker} title="payable-brokers" pageSize={8} />
          </div>

          <div className={styles.sectionHeading}>
            <FiDroplet size={15} /> Payable — Fuel Stations &amp; General Vendors
          </div>
          <div className={styles.tableWrap}>
            <ReportTable
              columns={generalVendorColumns}
              rows={payableByGeneralVendor}
              title="payable-general-vendors"
              pageSize={8}
            />
          </div>
        </>
      )}

      {activeTab === "drivers" && (
        <>
          <div className={styles.sectionHeading}>
            <FiUserCheck size={15} /> Driver Khata Balances (Balance = Dr − Cr; −ve means Company owes Driver)
          </div>
          <div className={styles.tableWrap}>
            <ReportTable columns={driverColumns} rows={driverKhatas} title="driver-khata-ledgers" pageSize={10} />
          </div>
        </>
      )}

      {activeTab === "banks" && (
        <>
          <div className={styles.bankToolbar}>
            <div className={styles.sectionHeading} style={{ margin: 0 }}>
              <FiCreditCard size={16} /> Registered Company Bank Accounts (Dr = Money In, Cr = Money Out)
            </div>
            <div className={styles.bankToolbarActions}>
              <button
                type="button"
                className={styles.viewBtn}
                onClick={() => setContraOpen(true)}
              >
                <FiRepeat size={14} /> Contra / Wallet Transfer
              </button>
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
          </div>

          <div className={styles.bankGrid}>
            {bankSummaries.map((bank) => (
              <div
                key={bank.id}
                className={`${styles.bankCard} ${bank.isDefault ? styles.bankCardDefault : ""}`}
              >
                <div className={styles.bankCardHead}>
                  <div className={styles.bankCardTitle}>
                    <span className={styles.bankIconBox}>
                      <FiCreditCard size={18} />
                    </span>
                    <div>
                      <h4 className={styles.bankName}>{bank.bankName}</h4>
                      <div className={styles.bankSub}>
                        A/c {maskAccountNumber(bank.accountNumber)} &bull; {bank.ifsc} &bull; {bank.accountType}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 4 }}>
                    {bank.isDefault && <Badge variant="info">Default</Badge>}
                    <Badge variant={bank.status === "Inactive" ? "default" : "success"}>
                      {bank.status}
                    </Badge>
                  </div>
                </div>

                <div className={styles.bankBalanceBox}>
                  <span className={styles.bankBalanceLabel}>Current Book Balance</span>
                  <span className={styles.bankBalanceValue}>
                    ₹{Math.round(bank.closingBalance).toLocaleString("en-IN")}
                  </span>
                </div>

                <div className={styles.bankMiniStats}>
                  <div className={styles.bankMiniStat}>
                    <span>Opening</span>
                    <strong>₹{bank.openingBalance.toLocaleString("en-IN")}</strong>
                  </div>
                  <div className={styles.bankMiniStat}>
                    <span>Money In (Dr)</span>
                    <strong style={{ color: "var(--success-text)" }}>
                      +₹{bank.totalPayIn.toLocaleString("en-IN")}
                    </strong>
                  </div>
                  <div className={styles.bankMiniStat}>
                    <span>Money Out (Cr)</span>
                    <strong style={{ color: "var(--danger-text)" }}>
                      -₹{bank.totalPayOut.toLocaleString("en-IN")}
                    </strong>
                  </div>
                </div>

                <div className={styles.bankCardActions}>
                  <button
                    type="button"
                    className={styles.primaryBtn}
                    onClick={() => setSelectedBankForLedger(bank)}
                  >
                    <FiEye size={13} /> View Ledger ({bank.transactionCount})
                  </button>
                  <button
                    type="button"
                    className={styles.viewBtn}
                    onClick={() => {
                      setEditingBank(bank);
                      setBankFormOpen(true);
                    }}
                  >
                    <FiEdit2 size={13} /> Edit
                  </button>
                  {!bank.isDefault && (
                    <button
                      type="button"
                      className={styles.viewBtn}
                      onClick={() => {
                        setDefaultBankAccount(bank.id);
                        setRefreshTick((t) => t + 1);
                      }}
                    >
                      <FiStar size={13} /> Set Default
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className={styles.sectionHeading}>
            <FiDollarSign size={15} /> Cash Accounts &amp; Fleet Wallets (Petty Cash / FASTag / Fuel Cards)
          </div>
          <div className={styles.bankGrid}>
            {cashWalletSummaries.map((acct) => (
              <div key={acct.id} className={styles.bankCard}>
                <div className={styles.bankCardHead}>
                  <div className={styles.bankCardTitle}>
                    <span className={styles.bankIconBox}>
                      <FiDollarSign size={18} />
                    </span>
                    <div>
                      <h4 className={styles.bankName}>{acct.bankName}</h4>
                      <div className={styles.bankSub}>{acct.kind} Ledger &bull; {acct.id}</div>
                    </div>
                  </div>
                  <Badge variant={acct.kind === "Cash" ? "success" : "purple"}>{acct.kind}</Badge>
                </div>

                <div className={styles.bankBalanceBox}>
                  <span className={styles.bankBalanceLabel}>Current Balance</span>
                  <span className={styles.bankBalanceValue}>
                    ₹{Math.round(acct.closingBalance).toLocaleString("en-IN")}
                  </span>
                </div>

                <div className={styles.bankMiniStats}>
                  <div className={styles.bankMiniStat}>
                    <span>Opening</span>
                    <strong>₹{acct.openingBalance.toLocaleString("en-IN")}</strong>
                  </div>
                  <div className={styles.bankMiniStat}>
                    <span>In (Dr)</span>
                    <strong style={{ color: "var(--success-text)" }}>
                      +₹{acct.totalPayIn.toLocaleString("en-IN")}
                    </strong>
                  </div>
                  <div className={styles.bankMiniStat}>
                    <span>Out (Cr)</span>
                    <strong style={{ color: "var(--danger-text)" }}>
                      -₹{acct.totalPayOut.toLocaleString("en-IN")}
                    </strong>
                  </div>
                </div>

                <div className={styles.bankCardActions}>
                  <button
                    type="button"
                    className={styles.primaryBtn}
                    onClick={() => setSelectedBankForLedger(acct)}
                  >
                    <FiEye size={13} /> View Ledger ({acct.transactionCount})
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className={styles.sectionHeading}>
            <FiRepeat size={15} /> Contra &amp; Fleet Wallet Transfers
          </div>
          <div className={styles.tableWrap}>
            <ReportTable
              columns={contraColumns}
              rows={bankTransfers}
              title="contra-bank-transfers"
              pageSize={6}
            />
          </div>
        </>
      )}

      {activeTab === "ledger" && (
        <div className={styles.tableWrap}>
          <ReportTable columns={ledgerColumns} rows={ledgerRows} title="entity-ledgers" pageSize={12} />
        </div>
      )}

      {activeTab === "journal" && (
        <>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
            <small style={{ color: "var(--text-secondary)" }}>
              Double-entry journal across LR, Trip &amp; Company levels (Settlements carry No P&amp;L tag)
            </small>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.82rem", cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={showReversedJournal}
                onChange={(e) => setShowReversedJournal(e.target.checked)}
              />
              Show Reversed / Audit Trail
            </label>
          </div>
          <div className={styles.tableWrap}>
            <ReportTable columns={journalColumns} rows={journalEntries} title="automatic-journal-daybook" pageSize={12} />
          </div>
        </>
      )}

      <LedgerModal
        open={Boolean(ledgerParty)}
        party={ledgerParty}
        onClose={() => setLedgerParty(null)}
      />

      <BankLedgerModal
        open={Boolean(selectedBankForLedger)}
        bank={selectedBankForLedger}
        onClose={() => setSelectedBankForLedger(null)}
      />

      <BankAccountModal
        open={bankFormOpen}
        editingBank={editingBank}
        onClose={() => {
          setBankFormOpen(false);
          setEditingBank(null);
        }}
        onSaved={() => setRefreshTick((t) => t + 1)}
      />

      <ContraTransferModal
        open={contraOpen}
        onClose={() => setContraOpen(false)}
        onTransferred={() => setRefreshTick((t) => t + 1)}
      />

      {/* Pay Broker / Vendor Modal */}
      {payVendorModal && (
        <div style={modalOverlayStyle} onClick={() => setPayVendorModal(null)}>
          <form style={modalCardStyle} onClick={(e) => e.stopPropagation()} onSubmit={handleVendorPaymentSubmit}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h4 style={{ margin: 0 }}>
                {payVendorModal.payKind === "general" ? "Pay Vendor / Fuel Station" : "Pay Broker"}: {payVendorModal.name}
              </h4>
              <button type="button" onClick={() => setPayVendorModal(null)} style={{ background: "none", border: "none", cursor: "pointer" }}>
                <FiX size={18} />
              </button>
            </div>
            {payVendorModal.payKind !== "general" && (
              <label style={{ fontSize: "0.8rem", fontWeight: 600 }}>
                Select Trip
                <select
                  value={payTripId}
                  onChange={(e) => setPayTripId(e.target.value)}
                  style={fieldInputStyle}
                >
                  {trips
                    .filter((t) => t.category === "Brokerage" && (t.vendorId === payVendorModal.id || t.driverOrVendor === payVendorModal.name))
                    .map((t) => (
                      <option key={t.id} value={t.id}>{t.id} — {t.route}</option>
                    ))}
                </select>
              </label>
            )}
            <label style={{ fontSize: "0.8rem", fontWeight: 600 }}>
              Payment Amount (₹)
              <input
                type="number"
                min="1"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                required
                style={fieldInputStyle}
              />
            </label>
            <label style={{ fontSize: "0.8rem", fontWeight: 600 }}>
              Payment Mode
              <select
                value={payMode}
                onChange={(e) => setPayMode(e.target.value)}
                style={fieldInputStyle}
              >
                <option value="Bank (NEFT/RTGS)">Bank (NEFT/RTGS)</option>
                <option value="UPI / IMPS">UPI / IMPS</option>
                <option value="Cash">Cash</option>
              </select>
            </label>
            {isBankPaymentMode(payMode) && (
              <BankSelect
                flowType="out"
                label="Credit / Pay From Company Bank"
                value={payBankId}
                amount={payAmount}
                onChange={(id, name) => {
                  setPayBankId(id);
                  setPayBankName(name);
                }}
              />
            )}
            <label style={{ fontSize: "0.8rem", fontWeight: 600 }}>
              UTR / Reference
              <input
                type="text"
                placeholder="UTR123456"
                value={payRef}
                onChange={(e) => setPayRef(e.target.value)}
                style={fieldInputStyle}
              />
            </label>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem", marginTop: "0.5rem" }}>
              <button type="button" className={styles.viewBtn} onClick={() => setPayVendorModal(null)}>Cancel</button>
              <button type="submit" className={styles.primaryBtn}>Post Payment</button>
            </div>
          </form>
        </div>
      )}

      {/* Pay Driver / Charge Driver Modal */}
      {driverModal && (
        <div style={modalOverlayStyle} onClick={() => setDriverModal(null)}>
          <form style={modalCardStyle} onClick={(e) => e.stopPropagation()} onSubmit={handleDriverActionSubmit}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h4 style={{ margin: 0 }}>
                {driverModal.action === "pay" ? "Pay Driver (Khata / Advance)" : "Charge Driver (Fine / Damage)"}: {driverModal.driver.name}
              </h4>
              <button type="button" onClick={() => setDriverModal(null)} style={{ background: "none", border: "none", cursor: "pointer" }}>
                <FiX size={18} />
              </button>
            </div>
            <label style={{ fontSize: "0.8rem", fontWeight: 600 }}>
              Link to Trip (Optional)
              <select value={drvTripId} onChange={(e) => setDrvTripId(e.target.value)} style={fieldInputStyle}>
                <option value="">General / No specific trip</option>
                {trips
                  .filter((t) => t.category === "Own Truck")
                  .map((t) => (
                    <option key={t.id} value={t.id}>{t.id} — {t.vehicle} ({t.route})</option>
                  ))}
              </select>
            </label>
            {driverModal.action === "charge" && (
              <label style={{ fontSize: "0.8rem", fontWeight: 600 }}>
                Charge Category
                <select value={drvCategory} onChange={(e) => setDrvCategory(e.target.value)} style={fieldInputStyle}>
                  <option value="Shortage / Fine Recovery">Shortage / Fine Recovery</option>
                  <option value="Damage / Accident Recovery">Damage / Accident Recovery</option>
                  <option value="Traffic Challan Recovery">Traffic Challan Recovery</option>
                  <option value="Other Driver Deduction">Other Driver Deduction</option>
                </select>
              </label>
            )}
            <label style={{ fontSize: "0.8rem", fontWeight: 600 }}>
              Amount (₹)
              <input
                type="number"
                min="1"
                value={drvAmount}
                onChange={(e) => setDrvAmount(e.target.value)}
                required
                style={fieldInputStyle}
              />
            </label>
            {driverModal.action === "pay" && (
              <>
                <label style={{ fontSize: "0.8rem", fontWeight: 600 }}>
                  Payment Mode
                  <select value={drvMode} onChange={(e) => setDrvMode(e.target.value)} style={fieldInputStyle}>
                    <option value="Cash">Cash</option>
                    <option value="Bank (NEFT/RTGS)">Bank (NEFT/RTGS)</option>
                    <option value="UPI / IMPS">UPI / IMPS</option>
                  </select>
                </label>
                {isBankPaymentMode(drvMode) && (
                  <BankSelect
                    flowType="out"
                    label="Pay From Company Bank"
                    value={drvBankId}
                    amount={drvAmount}
                    onChange={(id, name) => {
                      setDrvBankId(id);
                      setDrvBankName(name);
                    }}
                  />
                )}
              </>
            )}
            <label style={{ fontSize: "0.8rem", fontWeight: 600 }}>
              Notes
              <input
                type="text"
                placeholder="Remarks / voucher reference"
                value={drvNotes}
                onChange={(e) => setDrvNotes(e.target.value)}
                style={fieldInputStyle}
              />
            </label>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem", marginTop: "0.5rem" }}>
              <button type="button" className={styles.viewBtn} onClick={() => setDriverModal(null)}>Cancel</button>
              <button type="submit" className={styles.primaryBtn}>
                {driverModal.action === "pay" ? "Post Pay Driver" : "Post Charge Driver"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* General Receipt Modal */}
      {receiptModalOpen && (
        <div style={modalOverlayStyle} onClick={() => setReceiptModalOpen(false)}>
          <form style={modalCardStyle} onClick={(e) => e.stopPropagation()} onSubmit={handleGeneralReceiptSubmit}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h4 style={{ margin: 0 }}>Record General Receipt (Company Income)</h4>
              <button type="button" onClick={() => setReceiptModalOpen(false)} style={{ background: "none", border: "none", cursor: "pointer" }}>
                <FiX size={18} />
              </button>
            </div>
            <label style={{ fontSize: "0.8rem", fontWeight: 600 }}>
              Receipt Category
              <input
                type="text"
                value={rcptCategory}
                onChange={(e) => setRcptCategory(e.target.value)}
                required
                style={fieldInputStyle}
              />
            </label>
            <label style={{ fontSize: "0.8rem", fontWeight: 600 }}>
              Amount (₹)
              <input
                type="number"
                min="1"
                value={rcptAmount}
                onChange={(e) => setRcptAmount(e.target.value)}
                required
                style={fieldInputStyle}
              />
            </label>
            <label style={{ fontSize: "0.8rem", fontWeight: 600 }}>
              Receiving Mode
              <select value={rcptMode} onChange={(e) => setRcptMode(e.target.value)} style={fieldInputStyle}>
                <option value="Bank (NEFT/RTGS)">Bank (NEFT/RTGS)</option>
                <option value="UPI / IMPS">UPI / IMPS</option>
                <option value="Cash">Cash</option>
              </select>
            </label>
            {isBankPaymentMode(rcptMode) && (
              <BankSelect
                flowType="in"
                label="Deposit To Company Bank"
                value={rcptBankId}
                amount={rcptAmount}
                onChange={(id, name) => {
                  setRcptBankId(id);
                  setRcptBankName(name);
                }}
              />
            )}
            <label style={{ fontSize: "0.8rem", fontWeight: 600 }}>
              Received From
              <input
                type="text"
                placeholder="Optional party / scrap buyer / insurer"
                value={rcptParty}
                onChange={(e) => setRcptParty(e.target.value)}
                style={fieldInputStyle}
              />
            </label>
            <label style={{ fontSize: "0.8rem", fontWeight: 600 }}>
              Notes
              <input
                type="text"
                placeholder="Receipt details"
                value={rcptNotes}
                onChange={(e) => setRcptNotes(e.target.value)}
                style={fieldInputStyle}
              />
            </label>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem", marginTop: "0.5rem" }}>
              <button type="button" className={styles.viewBtn} onClick={() => setReceiptModalOpen(false)}>Cancel</button>
              <button type="submit" className={styles.primaryBtn}>Post Receipt</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default Accounts;
