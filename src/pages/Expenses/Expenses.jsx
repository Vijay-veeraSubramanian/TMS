import { StatCard } from "../../components/Card/Card";
import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import {
  FiPlus,
  FiDollarSign,
  FiTrash2,
  FiCheckCircle,
  FiCpu,
  FiSmartphone,
  FiChevronDown,
  FiChevronUp,
  FiDroplet,
  FiClock,
  FiX,
} from "react-icons/fi";
import PageTitle from "../../components/PageTitle/PageTitle";
import Button from "../../components/Buttons/Button";
import Badge from "../../components/Badge/Badge";
import BankSelect from "../../components/Select/BankSelect";
import SlidePanel from "../../components/SlidePanel/SlidePanel";
import ReportTable from "../../reporttable/ReportTable";
import formStyles from "../../components/SlidePanel/SlidePanelForm.module.css";
import { isBankPaymentMode } from "../../services/bankStore";
import {
  getExpenses,
  addExpense,
  deleteExpense,
  getPendingDriverSubmissions,
  approveDriverFuelLog,
  approveDriverClaim,
} from "../../services/expenseStore";
import {
  getVouchers,
  recordDriverClaim,
  recordTripReceipt,
  recordVendorBill,
  recordVendorBillSettlement,
} from "../../services/voucherStore";
import {
  getFuelStockEntries,
  getTotalFuelStockValue,
  getVehicleFuelStockSummary,
  recordFuelIn,
  recordFuelOut,
} from "../../services/fuelStockStore";
import { getTrips } from "../Trip/data/tripStore";
import { getVehicles } from "../Vehicle/vehicleStore";
import { getVendors } from "../CustomerVendor/vendorStore";
import { getDrivers } from "../Trip/data/driverStore";
import { getLRs } from "../../services/lrStore";
import { parseDocumentWithAI } from "../../services/aiAssistantService";
import styles from "./Expenses.module.css";

const SCOPE_FROM_PATH = (pathname) => {
  if (pathname.includes("truckexpenses")) return "Truck";
  if (pathname.includes("tripexpenses")) return "Trip";
  if (pathname.includes("otherexpenses")) return "Other";
  return "All";
};

const Expenses = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const [expenses, setExpenses] = useState(() => getExpenses());
  const [driverInbox, setDriverInbox] = useState(() => getPendingDriverSubmissions());
  const [vouchers, setVouchers] = useState(() => getVouchers());
  const [fuelStockList, setFuelStockList] = useState(() => getFuelStockEntries());
  const [fuelSummaries, setFuelSummaries] = useState(() => getVehicleFuelStockSummary());
  const [activeTab, setActiveTab] = useState(() => SCOPE_FROM_PATH(location.pathname));

  useEffect(() => {
    setActiveTab(SCOPE_FROM_PATH(location.pathname));
  }, [location.pathname]);

  const trips = useMemo(() => getTrips(), []);
  const vehicles = useMemo(() => getVehicles(), []);
  const vendors = useMemo(() => getVendors(), []);
  const drivers = useMemo(() => getDrivers(), []);
  const lrs = useMemo(() => getLRs(), []);

  // Add Expense / Fuel / General Bill SlidePanel
  const [modalOpen, setModalOpen] = useState(false);
  const [scope, setScope] = useState("Trip");
  const [entryDirection, setEntryDirection] = useState("EXPENSE"); // "EXPENSE" | "RECEIPT"
  const [tripId, setTripId] = useState("");
  const [vehicleNo, setVehicleNo] = useState("");
  const [category, setCategory] = useState("Fuel / Diesel");
  const [amount, setAmount] = useState("");
  const [paymentMode, setPaymentMode] = useState("Fuel Card (BPCL)");
  const [bankAccountId, setBankAccountId] = useState("");
  const [bankAccountName, setBankAccountName] = useState("");
  const [driverName, setDriverName] = useState("");
  const [paidTo, setPaidTo] = useState("");
  const [notes, setNotes] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [aiReading, setAiReading] = useState(false);
  const [showOptional, setShowOptional] = useState(false);

  // Hybrid Fuel Stock fields
  const [fuelSourceMode, setFuelSourceMode] = useState("Fuel Station"); // "Fuel Station" | "Fuel Card" | "Paid"
  const [fuelTankType, setFuelTankType] = useState("Full");
  const [fuelKms, setFuelKms] = useState("");
  const [fuelLitres, setFuelLitres] = useState("");
  const [fuelRate, setFuelRate] = useState("94.5");
  const [fuelSlipNo, setFuelSlipNo] = useState("");
  const [fuelDirectToTrip, setFuelDirectToTrip] = useState(false);

  // Credit / Pending General Vendor Bill fields
  const [billStatus, setBillStatus] = useState("Completed"); // "Completed" | "Pending"
  const [vendorId, setVendorId] = useState("");
  const [gstEnabled, setGstEnabled] = useState(false);
  const [gstRate, setGstRate] = useState(18);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [tdsRate, setTdsRate] = useState(0);

  // Settle Pending Bill Modal
  const [settleBill, setSettleBill] = useState(null);
  const [settleAmount, setSettleAmount] = useState("");
  const [settleMode, setSettleMode] = useState("Bank (NEFT/RTGS)");
  const [settleBankId, setSettleBankId] = useState("");
  const [settleBankName, setSettleBankName] = useState("");
  const [settleNotes, setSettleNotes] = useState("");

  // Fuel Out Modal
  const [fuelOutOpen, setFuelOutOpen] = useState(false);
  const [outTripId, setOutTripId] = useState("");
  const [outLitres, setOutLitres] = useState("");
  const [outNotes, setOutNotes] = useState("");

  const reloadAll = () => {
    setExpenses(getExpenses());
    setDriverInbox(getPendingDriverSubmissions());
    setVouchers(getVouchers());
    setFuelStockList(getFuelStockEntries());
    setFuelSummaries(getVehicleFuelStockSummary());
  };

  const pendingVendorBills = useMemo(
    () =>
      vouchers.filter(
        (v) =>
          v.status === "Pending" &&
          (v.type === "General Expense Bill (Pending)" || v.type === "Fuel In (Fuel Station Credit)")
      ),
    [vouchers]
  );

  const totals = useMemo(() => {
    const tripTotal = expenses
      .filter((e) => e.scope === "Trip")
      .reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const truckTotal = expenses
      .filter((e) => e.scope === "Truck")
      .reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const otherTotal = expenses
      .filter((e) => e.scope === "Other")
      .reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const pendingDriverCount = driverInbox.fuelLogs.length + driverInbox.claims.length;
    const fuelStockVal = getTotalFuelStockValue();
    return {
      all: tripTotal + truckTotal + otherTotal,
      tripTotal,
      truckTotal,
      otherTotal,
      pendingDriverCount,
      pendingBillsCount: pendingVendorBills.length,
      fuelStockVal,
    };
  }, [expenses, driverInbox, pendingVendorBills]);

  const visibleExpenses = useMemo(() => {
    if (activeTab === "All") return expenses;
    return expenses.filter((e) => e.scope === activeTab);
  }, [expenses, activeTab]);

  const isFuelMode = scope === "Trip" && entryDirection === "EXPENSE" && category === "Fuel / Diesel";
  const selectedTripObj = trips.find((t) => t.id === tripId);

  const billComputed = useMemo(() => {
    const base = Number(amount) || 0;
    const disc = Number(discountAmount) || 0;
    const gst = gstEnabled ? Math.round(((base - disc) * (Number(gstRate) || 0)) / 100) : 0;
    const tds = Math.round(((base - disc) * (Number(tdsRate) || 0)) / 100);
    return {
      gst,
      tds,
      netPayable: Math.max(base - disc + gst - tds, 0),
    };
  }, [amount, discountAmount, gstEnabled, gstRate, tdsRate]);

  const handleSaveExpense = (e) => {
    e.preventDefault();

    // 1. Trip Receipt flow (Detention / Return income)
    if (scope === "Trip" && entryDirection === "RECEIPT") {
      const amt = Number(amount);
      if (!amt || amt <= 0) {
        Swal.fire({ icon: "warning", title: "Amount Required" });
        return;
      }
      const bankRouted = isBankPaymentMode(paymentMode);
      recordTripReceipt({
        tripId: tripId || null,
        tripKind: selectedTripObj?.category === "Brokerage" ? "MARKET" : "OWN",
        vehicleNo: vehicleNo || selectedTripObj?.vehicle || "",
        category,
        amount: amt,
        paymentMode,
        bankAccountId: bankRouted ? bankAccountId : null,
        bankAccountName: bankRouted ? bankAccountName : "",
        date,
        notes: notes.trim() || `Trip receipt (${category})`,
      });
      setModalOpen(false);
      setAmount("");
      setNotes("");
      reloadAll();
      Swal.fire({
        icon: "success",
        title: "Trip Receipt Posted",
        text: `Dr Money / Other Charges Income +₹${amt.toLocaleString("en-IN")}`,
        timer: 1500,
        showConfirmButton: false,
      });
      return;
    }

    // 2. Hybrid Fuel Stock (Fuel In + optional Direct Fuel Out)
    if (isFuelMode) {
      const ltrs = Number(fuelLitres);
      const rt = Number(fuelRate);
      const targetVeh = vehicleNo || selectedTripObj?.vehicle;
      if (!targetVeh) {
        Swal.fire({ icon: "warning", title: "Vehicle Required", text: "Select a Trip or Vehicle for Fuel In." });
        return;
      }
      if (!ltrs || ltrs <= 0 || !rt || rt <= 0) {
        Swal.fire({ icon: "warning", title: "Litres & Rate Required", text: "Enter valid fuel litres and rate." });
        return;
      }

      const selectedVendor = vendors.find((v) => v.id === vendorId);
      const bankRouted = fuelSourceMode === "Paid" && isBankPaymentMode(paymentMode);

      recordFuelIn({
        vehicleNo: targetVeh,
        tripId: tripId || null,
        date,
        sourceMode: fuelSourceMode,
        paymentMode:
          fuelSourceMode === "Fuel Card"
            ? paymentMode.includes("Fuel")
              ? paymentMode
              : "Fuel Card (BPCL)"
            : paymentMode,
        bankAccountId: bankRouted ? bankAccountId : null,
        bankAccountName: bankRouted ? bankAccountName : "",
        vendorId: selectedVendor?.id || null,
        vendorName: selectedVendor?.companyName || paidTo.trim() || "Fuel Station",
        tankType: fuelTankType,
        kms: Number(fuelKms) || 0,
        litres: ltrs,
        rate: rt,
        slipNo: fuelSlipNo,
        notes,
        directToTrip: fuelDirectToTrip && Boolean(tripId),
      });

      setModalOpen(false);
      setFuelLitres("");
      setFuelSlipNo("");
      setNotes("");
      reloadAll();
      Swal.fire({
        icon: "success",
        title: fuelDirectToTrip && tripId ? "Fuel In + Fuel Out Posted" : "Fuel Stock Added (Fuel In)",
        text: `${ltrs}L @ ₹${rt}/L (${fuelSourceMode}) recorded.`,
        timer: 1600,
        showConfirmButton: false,
      });
      return;
    }

    // 3. Pending Credit Vendor Bill OR General/Truck Bill with GST/Discount/TDS
    const amt = Number(amount);
    if (!amt || amt <= 0) {
      Swal.fire({ icon: "warning", title: "Amount Required", text: "Please enter a valid amount." });
      return;
    }

    const selectedVendor = vendors.find((v) => v.id === vendorId);
    const resolvedVendorName = selectedVendor?.companyName || paidTo.trim() || "Cash Counter";

    if (billStatus === "Pending" || gstEnabled || Number(discountAmount) > 0 || Number(tdsRate) > 0) {
      const bankRouted = billStatus === "Completed" && isBankPaymentMode(paymentMode);
      const resolvedDriver = driverName || selectedTripObj?.driverOrVendor || "";
      recordVendorBill({
        vendorId: selectedVendor?.id || null,
        vendorName: resolvedVendorName,
        scope,
        tripId: scope === "Trip" ? tripId || null : null,
        tripKind: selectedTripObj?.category === "Brokerage" ? "MARKET" : "OWN",
        vehicleNo: vehicleNo || selectedTripObj?.vehicle || null,
        category,
        baseAmount: amt,
        gstEnabled,
        gstRate,
        discountAmount,
        tdsRate,
        status: billStatus,
        paymentMode: billStatus === "Pending" ? "Credit (Pending)" : paymentMode,
        bankAccountId: bankRouted ? bankAccountId : null,
        bankAccountName: bankRouted ? bankAccountName : "",
        driverName: paymentMode === "Driver Khata" ? resolvedDriver : "",
        date,
        notes: notes.trim(),
      });

      setModalOpen(false);
      setAmount("");
      setDiscountAmount(0);
      setTdsRate(0);
      setGstEnabled(false);
      setNotes("");
      reloadAll();
      Swal.fire({
        icon: "success",
        title: billStatus === "Pending" ? "Pending Vendor Bill Logged" : "Expense Bill Posted",
        text: `Net ₹${billComputed.netPayable.toLocaleString("en-IN")} synced to Accounting.`,
        timer: 1600,
        showConfirmButton: false,
      });
      return;
    }

    // 4. Standard Immediate Expense (Cash / Bank / Wallet / Driver Khata)
    const bankRouted = isBankPaymentMode(paymentMode);
    const resolvedDriver = driverName || selectedTripObj?.driverOrVendor || "";
    addExpense({
      scope,
      tripId: scope === "Trip" ? tripId || null : null,
      vehicleNo: vehicleNo || selectedTripObj?.vehicle || null,
      category,
      date,
      amount: amt,
      paymentMode,
      bankAccountId: bankRouted ? bankAccountId : null,
      bankAccountName: bankRouted ? bankAccountName : "",
      driverName: paymentMode === "Driver Khata" ? resolvedDriver : "",
      paidTo:
        paymentMode === "Driver Khata"
          ? `Driver: ${resolvedDriver || "Driver"}`
          : resolvedVendorName,
      notes: notes.trim(),
      source: "Office Entry",
    });

    setModalOpen(false);
    setShowOptional(false);
    setAmount("");
    setBankAccountId("");
    setBankAccountName("");
    setPaidTo("");
    setNotes("");
    reloadAll();

    Swal.fire({
      icon: "success",
      title: "Expense Recorded",
      text:
        scope === "Trip" && tripId
          ? `Synced ₹${amt.toLocaleString("en-IN")} to Trip ${tripId} P&L & Accounting.`
          : `Saved ₹${amt.toLocaleString("en-IN")} to Accounting Ledger.`,
      timer: 1600,
      showConfirmButton: false,
    });
  };

  const handleSettleBillSubmit = (e) => {
    e.preventDefault();
    const amt = Number(settleAmount);
    if (!amt || amt <= 0 || !settleBill) return;
    const bankRouted = isBankPaymentMode(settleMode);
    recordVendorBillSettlement({
      billVoucherId: settleBill.id,
      vendorId: settleBill.vendorId,
      vendorName: settleBill.vendorName,
      amount: amt,
      paymentMode: settleMode,
      bankAccountId: bankRouted ? settleBankId : null,
      bankAccountName: bankRouted ? settleBankName : "",
      notes: settleNotes || `Payment against ${settleBill.voucherNo}`,
    });
    setSettleBill(null);
    setSettleAmount("");
    setSettleNotes("");
    reloadAll();
    Swal.fire({
      icon: "success",
      title: "Vendor Payment Recorded",
      text: `₹${amt.toLocaleString("en-IN")} settled (Dr Vendor, Cr Money).`,
      timer: 1500,
      showConfirmButton: false,
    });
  };

  const handleFuelOutSubmit = (e) => {
    e.preventDefault();
    const ltrs = Number(outLitres);
    const tObj = trips.find((t) => t.id === outTripId);
    if (!tObj || !ltrs || ltrs <= 0) return;
    recordFuelOut({
      vehicleNo: tObj.vehicle,
      tripId: tObj.id,
      litres: ltrs,
      notes: outNotes,
    });
    setFuelOutOpen(false);
    setOutLitres("");
    setOutNotes("");
    reloadAll();
    Swal.fire({
      icon: "success",
      title: "Fuel Out Posted",
      text: `Consumed ${ltrs}L at vehicle average rate for ${tObj.id}.`,
      timer: 1500,
      showConfirmButton: false,
    });
  };

  const handleAiReadSlip = async (fileName = "FUEL_RECEIPT") => {
    setAiReading(true);
    const res = await parseDocumentWithAI("expense", fileName);
    setAiReading(false);
    setCategory(res.extracted.category);
    setAmount(String(res.extracted.amount));
    setPaidTo(res.extracted.paidTo);
    setNotes(res.extracted.notes);
    Swal.fire({
      icon: "success",
      title: `AI Receipt Scanner (${res.confidence}% match)`,
      text: `Extracted ₹${res.extracted.amount} (${res.extracted.category}).`,
      timer: 1400,
      showConfirmButton: false,
    });
  };

  const handleRecoverDriverClaim = (claim) => {
    const activeTrip = trips.find((t) => t.id === claim.tripId) || trips.find((t) => t.vehicle === claim.vehicleNo);
    const tripLrs = activeTrip ? lrs.filter((l) => l.tripId === activeTrip.id) : [];
    const targetLr = tripLrs[0] || lrs.find((l) => l.vehicleNo === claim.vehicleNo);
    const targetPartyName = targetLr?.partyName || activeTrip?.customer || "Party";
    const targetPartyId = targetLr?.partyId || targetPartyName;

    approveDriverClaim(claim.id, activeTrip?.id, { skipExpense: true });
    recordDriverClaim({
      driverName: claim.driverName,
      tripId: activeTrip?.id || claim.tripId,
      lrId: targetLr?.id || null,
      partyId: targetPartyId,
      partyName: targetPartyName,
      vehicleNo: claim.vehicleNo,
      category: claim.category || "Union / Unloading Claim",
      amount: claim.amount,
      notes: claim.notes || `Driver claim recovered from ${targetPartyName}`,
    });
    reloadAll();
    Swal.fire({
      icon: "success",
      title: "Recoverable Driver Claim Posted",
      text: `Dr ${targetPartyName}, Cr ${claim.driverName} (₹${Number(claim.amount).toLocaleString("en-IN")}, P&L neutral).`,
      timer: 1800,
      showConfirmButton: false,
    });
  };

  const columns = [
    { key: "date", label: "Date" },
    {
      key: "scope",
      label: "Level / Type",
      render: (r) => (
        <Badge variant={r.scope === "Trip" ? "info" : r.scope === "Truck" ? "warning" : "default"}>
          {r.scope}
        </Badge>
      ),
    },
    {
      key: "category",
      label: "Category",
      render: (r) => (
        <div>
          <strong>{r.category}</strong>
          <div className={styles.subText}>{r.notes}</div>
        </div>
      ),
    },
    {
      key: "tripId",
      label: "Trip / Vehicle",
      render: (r) =>
        r.tripId ? (
          <button
            type="button"
            className={styles.linkBtn}
            onClick={() => navigate(`/trips/${r.tripId}`)}
          >
            {r.tripId} ({r.vehicleNo || "—"})
          </button>
        ) : (
          <span>{r.vehicleNo || "Office / General"}</span>
        ),
    },
    {
      key: "paidTo",
      label: "Paid To / Mode",
      render: (r) => (
        <div>
          <span>{r.paidTo || "—"}</span>
          <div className={styles.subText}>{r.paymentMode} &bull; {r.source}</div>
        </div>
      ),
    },
    {
      key: "amount",
      label: "Amount (₹)",
      render: (r) => <strong className={styles.amtText}>₹{(r.amount || 0).toLocaleString("en-IN")}</strong>,
    },
    {
      key: "actions",
      label: "",
      sortable: false,
      render: (r) => (
        <button
          type="button"
          className={styles.delBtn}
          onClick={() => {
            deleteExpense(r.id, "Reversed from Expenses register");
            reloadAll();
          }}
          title="Reverse / Delete Expense"
        >
          <FiTrash2 size={14} />
        </button>
      ),
    },
  ];

  return (
    <div className={styles.page}>
      <PageTitle
        title="Expenses, Fuel Stock &amp; Vendor Bills"
        subtitle="Trip charges, Fuel In/Out stock, Driver Khata payouts, Pending Vendor Bills &amp; Driver App claims"
        actions={
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <Button variant="outline" icon={<FiDroplet size={15} />} onClick={() => setFuelOutOpen(true)}>
              Fuel Out (Consume)
            </Button>
            <Button
              variant="primary"
              icon={<FiPlus size={16} />}
              onClick={() => setModalOpen(true)}
            >
              Add Expense / Fuel / Bill
            </Button>
          </div>
        }
      />

      {/* KPI Strip */}
      <div className={styles.kpiGrid}>
        <StatCard label="Total Expenses Recorded" value={<>₹{totals.all.toLocaleString("en-IN")}</>} tone="info" />
        <StatCard label="Trip Running Costs" value={<>₹{totals.tripTotal.toLocaleString("en-IN")}</>} tone="info" />
        <StatCard label="Truck Servicing &amp; Permits" value={<>₹{totals.truckTotal.toLocaleString("en-IN")}</>} tone="warning" />
        <StatCard label="Fuel Stock Value (On Hand)" value={<>₹{totals.fuelStockVal.toLocaleString("en-IN")}</>} tone="success" />
      </div>

      {/* Tabs */}
      <div className={styles.tabBar}>
        {[
          { key: "All", label: "All Expenses" },
          { key: "Trip", label: "Trip Expenses" },
          { key: "Truck", label: "Truck Expenses" },
          { key: "Other", label: "General Overheads" },
          { key: "PendingBills", label: `Pending Bills (${totals.pendingBillsCount})` },
          { key: "FuelStock", label: `Fuel Stock (${fuelSummaries.length})` },
          { key: "DriverInbox", label: `Driver App Inbox (${totals.pendingDriverCount})` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            className={`${styles.tabBtn} ${activeTab === t.key ? styles.tabBtnActive : ""}`}
            onClick={() => setActiveTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === "PendingBills" ? (
        <div className={styles.tableWrap}>
          <ReportTable
            columns={[
              { key: "date", label: "Date" },
              { key: "vendorName", label: "Vendor / Fuel Station" },
              { key: "category", label: "Category" },
              { key: "notes", label: "Notes" },
              {
                key: "netPayable",
                label: "Net Payable (₹)",
                render: (r) => <strong>₹{(r.netPayable ?? r.amount ?? 0).toLocaleString("en-IN")}</strong>,
              },
              {
                key: "paidAmount",
                label: "Paid (₹)",
                render: (r) => `₹${(r.paidAmount || 0).toLocaleString("en-IN")}`,
              },
              {
                key: "balance",
                label: "Due (₹)",
                render: (r) => {
                  const due = Math.max((r.netPayable ?? r.amount ?? 0) - (r.paidAmount || 0), 0);
                  return <strong style={{ color: "var(--danger-text)" }}>₹{due.toLocaleString("en-IN")}</strong>;
                },
              },
              {
                key: "actions",
                label: "",
                sortable: false,
                render: (r) => {
                  const due = Math.max((r.netPayable ?? r.amount ?? 0) - (r.paidAmount || 0), 0);
                  return (
                    <button
                      type="button"
                      className={styles.approveBtn}
                      onClick={() => {
                        setSettleBill(r);
                        setSettleAmount(String(due));
                      }}
                    >
                      <FiClock size={13} /> Record Payment
                    </button>
                  );
                },
              },
            ]}
            rows={pendingVendorBills}
            title="pending-vendor-bills"
          />
        </div>
      ) : activeTab === "FuelStock" ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div className={styles.tableWrap}>
            <ReportTable
              columns={[
                { key: "vehicleNo", label: "Vehicle Reg No" },
                { key: "litresIn", label: "Fuel In (L)" },
                { key: "litresOut", label: "Fuel Out (L)" },
                { key: "litresBalance", label: "Stock Balance (L)" },
                { key: "avgRate", label: "Avg Rate (₹/L)", render: (r) => `₹${r.avgRate}` },
                {
                  key: "stockValue",
                  label: "Stock Value (₹)",
                  render: (r) => <strong>₹{r.stockValue.toLocaleString("en-IN")}</strong>,
                },
              ]}
              rows={fuelSummaries}
              title="vehicle-fuel-stock"
            />
          </div>
          <div className={styles.tableWrap}>
            <ReportTable
              columns={[
                { key: "date", label: "Date" },
                { key: "vehicleNo", label: "Vehicle" },
                {
                  key: "inOut",
                  label: "In / Out",
                  render: (r) => (
                    <Badge variant={r.inOut === "IN" ? "success" : "warning"}>
                      Fuel {r.inOut}
                    </Badge>
                  ),
                },
                { key: "sourceMode", label: "Source / Mode" },
                { key: "litres", label: "Litres" },
                { key: "rate", label: "Rate (₹/L)", render: (r) => `₹${r.rate}` },
                { key: "value", label: "Value (₹)", render: (r) => <strong>₹{(r.value || 0).toLocaleString("en-IN")}</strong> },
                { key: "notes", label: "Notes" },
              ]}
              rows={fuelStockList}
              title="fuel-stock-ledger"
            />
          </div>
        </div>
      ) : activeTab === "DriverInbox" ? (
        <div className={styles.inboxGrid}>
          <div className={styles.inboxCard}>
            <h4><FiSmartphone size={15} /> Pending Fuel Entries from Driver App ({driverInbox.fuelLogs.length})</h4>
            {driverInbox.fuelLogs.length === 0 ? (
              <p className={styles.emptyText}>No pending fuel slips from drivers.</p>
            ) : (
              driverInbox.fuelLogs.map((f) => (
                <div key={f.id} className={styles.inboxItem}>
                  <div>
                    <strong>{f.vehicleNo} — ₹{(f.totalAmount || 0).toLocaleString("en-IN")}</strong>
                    <p>{f.litres}L @ ₹{f.rate}/L &bull; {f.mode} &bull; {f.driverName}</p>
                  </div>
                  <button
                    type="button"
                    className={styles.approveBtn}
                    onClick={() => {
                      const activeTrip = trips.find((t) => t.vehicle === f.vehicleNo && t.status !== "Completed");
                      approveDriverFuelLog(f.id, activeTrip?.id);
                      reloadAll();
                    }}
                  >
                    <FiCheckCircle size={13} /> Approve &amp; Sync
                  </button>
                </div>
              ))
            )}
          </div>

          <div className={styles.inboxCard}>
            <h4><FiDollarSign size={15} /> Pending Driver Claims ({driverInbox.claims.length})</h4>
            {driverInbox.claims.length === 0 ? (
              <p className={styles.emptyText}>No pending driver reimbursement claims.</p>
            ) : (
              driverInbox.claims.map((c) => (
                <div key={c.id} className={styles.inboxItem}>
                  <div>
                    <strong>{c.category} — ₹{(c.amount || 0).toLocaleString("en-IN")}</strong>
                    <p>{c.vehicleNo} &bull; {c.driverName} &bull; {c.notes}</p>
                  </div>
                  <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      className={styles.approveBtn}
                      onClick={() => {
                        approveDriverClaim(c.id, c.tripId, { paymentMode: "Driver Khata" });
                        reloadAll();
                      }}
                      title="Posts as Trip Expense paid by Driver (Cr Driver, Trip Cost ↑)"
                    >
                      <FiCheckCircle size={13} /> Trip Exp (Khata)
                    </button>
                    <button
                      type="button"
                      className={styles.approveBtn}
                      onClick={() => handleRecoverDriverClaim(c)}
                      title="Posts Dr Party, Cr Driver (P&L Neutral)"
                    >
                      Recover from Party
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <div className={styles.tableWrap}>
          <ReportTable columns={columns} rows={visibleExpenses} title="tms-expenses" />
        </div>
      )}

      {/* Add Expense / Fuel / Vendor Bill Slide Panel */}
      <SlidePanel
        open={modalOpen}
        title="Add Expense / Fuel / Vendor Bill"
        subtitle="Supports Trip Charges, Trip Receipts, Fuel In Stock & General Credit Bills"
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveExpense}
        footer={
          <>
            <button
              type="button"
              className={formStyles.cancelBtn}
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className={formStyles.submitBtn}>
              <FiCheckCircle size={14} /> Save Entry
            </button>
          </>
        }
      >
        <div className={formStyles.fieldRow}>
          <div className={formStyles.field}>
            <label className={formStyles.label}>
              Expense Level <span className={formStyles.required}>*</span>
            </label>
            <select
              className={formStyles.select}
              value={scope}
              onChange={(e) => {
                setScope(e.target.value);
                if (e.target.value !== "Trip") setEntryDirection("EXPENSE");
              }}
            >
              <option value="Trip">Trip Level (Fuel / Toll / Bata / Receipt)</option>
              <option value="Truck">Truck Level (Servicing / Documents)</option>
              <option value="Other">Company Level (General Overhead / Rent / Salary)</option>
            </select>
          </div>
          <div className={formStyles.field}>
            <label className={formStyles.label}>
              Date <span className={formStyles.required}>*</span>
            </label>
            <input
              type="date"
              className={formStyles.input}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>
        </div>

        {scope === "Trip" && (
          <div className={formStyles.fieldRow}>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Entry Type</label>
              <select
                className={formStyles.select}
                value={entryDirection}
                onChange={(e) => setEntryDirection(e.target.value)}
              >
                <option value="EXPENSE">Paid Expense / Fuel</option>
                <option value="RECEIPT">Trip Receipt (Detention / Income)</option>
              </select>
            </div>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Link to Trip</label>
              <select
                className={formStyles.select}
                value={tripId}
                onChange={(e) => setTripId(e.target.value)}
              >
                <option value="">Select Trip (optional)</option>
                {trips.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.id} — {t.vehicle} ({t.route})
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {(scope === "Truck" || isFuelMode) && (
          <div className={formStyles.field}>
            <label className={formStyles.label}>
              Vehicle Reg No. {scope === "Truck" && <span className={formStyles.required}>*</span>}
            </label>
            <select
              className={formStyles.select}
              value={vehicleNo || selectedTripObj?.vehicle || ""}
              onChange={(e) => setVehicleNo(e.target.value)}
              required={scope === "Truck"}
            >
              <option value="">Select Vehicle</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.regNo || v.truckNumber}>
                  {v.regNo || v.truckNumber} — {v.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className={formStyles.fieldRow}>
          <div className={formStyles.field}>
            <label className={formStyles.label}>
              Category <span className={formStyles.required}>*</span>
            </label>
            <select
              className={formStyles.select}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {entryDirection === "RECEIPT" ? (
                <>
                  <option value="Detention Collected">Detention Collected</option>
                  <option value="Return / Extra Trip Receipt">Return / Extra Trip Receipt</option>
                  <option value="Other Trip Receipt">Other Trip Receipt</option>
                </>
              ) : (
                <>
                  <option value="Fuel / Diesel">Fuel / Diesel</option>
                  <option value="Toll / FASTag">Toll / FASTag</option>
                  <option value="Driver Bata">Driver Bata</option>
                  <option value="Loading / Hamali">Loading / Hamali</option>
                  <option value="Union Charges">Union Charges</option>
                  <option value="Maintenance & Service">Maintenance &amp; Service</option>
                  <option value="Tyre / Spare Parts">Tyre / Spare Parts</option>
                  <option value="Insurance / Permit / Tax">Insurance / Permit / Tax</option>
                  <option value="Office & Yard Rent">Office &amp; Yard Rent</option>
                  <option value="Staff Salaries">Staff Salaries</option>
                  <option value="Other Expense">Other Expense</option>
                </>
              )}
            </select>
          </div>
          {!isFuelMode && (
            <div className={formStyles.field}>
              <label className={formStyles.label}>
                Amount (₹) <span className={formStyles.required}>*</span>
              </label>
              <input
                type="number"
                min="1"
                className={formStyles.input}
                placeholder="e.g. 2500"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>
          )}
        </div>

        {/* Hybrid Fuel Stock Controls */}
        {isFuelMode ? (
          <div className={formStyles.optionalSection}>
            <div className={formStyles.fieldRow}>
              <div className={formStyles.field}>
                <label className={formStyles.label}>Fuel Source</label>
                <select
                  className={formStyles.select}
                  value={fuelSourceMode}
                  onChange={(e) => setFuelSourceMode(e.target.value)}
                >
                  <option value="Fuel Station">Fuel Station (Credit Bill)</option>
                  <option value="Fuel Card">Fuel Card (Prepaid Wallet)</option>
                  <option value="Paid">Paid (Cash / Bank)</option>
                </select>
              </div>
              <div className={formStyles.field}>
                <label className={formStyles.label}>Tank Type</label>
                <select
                  className={formStyles.select}
                  value={fuelTankType}
                  onChange={(e) => setFuelTankType(e.target.value)}
                >
                  <option value="Full">Full Tank</option>
                  <option value="Part">Part Tank</option>
                </select>
              </div>
            </div>

            {fuelSourceMode === "Fuel Station" && (
              <div className={formStyles.field}>
                <label className={formStyles.label}>Fuel Station Vendor</label>
                <select
                  className={formStyles.select}
                  value={vendorId}
                  onChange={(e) => setVendorId(e.target.value)}
                >
                  <option value="">Select or type in Paid To below</option>
                  {vendors.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.companyName} ({v.vendorType || "Vendor"})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {fuelSourceMode === "Fuel Card" && (
              <div className={formStyles.field}>
                <label className={formStyles.label}>Fuel Card Wallet</label>
                <select
                  className={formStyles.select}
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value)}
                >
                  <option value="Fuel Card (BPCL)">BPCL Fuel Card Wallet</option>
                  <option value="Fuel Card (HPCL)">HPCL Fuel Card Wallet</option>
                </select>
              </div>
            )}

            {fuelSourceMode === "Paid" && (
              <>
                <div className={formStyles.field}>
                  <label className={formStyles.label}>Payment Mode</label>
                  <select
                    className={formStyles.select}
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value)}
                  >
                    <option value="Cash">Cash</option>
                    <option value="Bank (NEFT/UPI)">Bank (NEFT/UPI)</option>
                    <option value="UPI / QR">UPI / QR</option>
                  </select>
                </div>
                {isBankPaymentMode(paymentMode) && (
                  <BankSelect
                    flowType="out"
                    label="Pay From Company Bank"
                    value={bankAccountId}
                    amount={Math.round((Number(fuelLitres) || 0) * (Number(fuelRate) || 0))}
                    onChange={(id, name) => {
                      setBankAccountId(id);
                      setBankAccountName(name);
                    }}
                  />
                )}
              </>
            )}

            <div className={formStyles.fieldRow}>
              <div className={formStyles.field}>
                <label className={formStyles.label}>Litres *</label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  className={formStyles.input}
                  value={fuelLitres}
                  onChange={(e) => setFuelLitres(e.target.value)}
                  required
                />
              </div>
              <div className={formStyles.field}>
                <label className={formStyles.label}>Rate (₹/L) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  className={formStyles.input}
                  value={fuelRate}
                  onChange={(e) => setFuelRate(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className={formStyles.fieldRow}>
              <div className={formStyles.field}>
                <label className={formStyles.label}>Odometer KMS</label>
                <input
                  type="number"
                  className={formStyles.input}
                  value={fuelKms}
                  onChange={(e) => setFuelKms(e.target.value)}
                />
              </div>
              <div className={formStyles.field}>
                <label className={formStyles.label}>Slip / Receipt No.</label>
                <input
                  type="text"
                  className={formStyles.input}
                  value={fuelSlipNo}
                  onChange={(e) => setFuelSlipNo(e.target.value)}
                />
              </div>
            </div>

            {tripId && (
              <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.8rem", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={fuelDirectToTrip}
                  onChange={(e) => setFuelDirectToTrip(e.target.checked)}
                />
                Consume immediately as Trip Fuel Out (otherwise stays in Fuel Stock until trip close)
              </label>
            )}
          </div>
        ) : (
          <>
            {scope !== "Trip" && (
              <div className={formStyles.fieldRow}>
                <div className={formStyles.field}>
                  <label className={formStyles.label}>Bill Payment Status</label>
                  <select
                    className={formStyles.select}
                    value={billStatus}
                    onChange={(e) => setBillStatus(e.target.value)}
                  >
                    <option value="Completed">Paid Immediately</option>
                    <option value="Pending">Credit Bill (Pending Vendor Payment)</option>
                  </select>
                </div>
                <div className={formStyles.field}>
                  <label className={formStyles.label}>Select Vendor (Optional)</label>
                  <select
                    className={formStyles.select}
                    value={vendorId}
                    onChange={(e) => setVendorId(e.target.value)}
                  >
                    <option value="">Manual / Cash Counter</option>
                    {vendors.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.companyName} ({v.vendorType || "Vendor"})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {billStatus === "Completed" && (
              <div className={formStyles.field}>
                <label className={formStyles.label}>Payment Mode</label>
                <select
                  className={formStyles.select}
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value)}
                >
                  <option value="Cash">Cash (Office Petty Cash)</option>
                  <option value="Bank (NEFT/UPI)">Bank (NEFT/UPI)</option>
                  <option value="UPI / QR">UPI / QR</option>
                  <option value="Cheque">Cheque</option>
                  <option value="FASTag Wallet">FASTag Wallet</option>
                  <option value="Fuel Card (BPCL)">Fuel Card (BPCL)</option>
                  {entryDirection === "EXPENSE" && (
                    <option value="Driver Khata">Driver Khata (Paid by Driver)</option>
                  )}
                </select>
              </div>
            )}

            {billStatus === "Completed" && paymentMode === "Driver Khata" && (
              <div className={formStyles.field}>
                <label className={formStyles.label}>Driver (Khata Account)</label>
                <select
                  className={formStyles.select}
                  value={driverName || selectedTripObj?.driverOrVendor || ""}
                  onChange={(e) => setDriverName(e.target.value)}
                >
                  <option value="">Select Driver</option>
                  {drivers.map((d) => (
                    <option key={d.id} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {billStatus === "Completed" && isBankPaymentMode(paymentMode) && (
              <div className={formStyles.field}>
                <BankSelect
                  flowType={entryDirection === "RECEIPT" ? "in" : "out"}
                  label={entryDirection === "RECEIPT" ? "Deposit To Company Bank" : "Debit From Company Bank"}
                  value={bankAccountId}
                  amount={amount}
                  onChange={(id, name) => {
                    setBankAccountId(id);
                    setBankAccountName(name);
                  }}
                />
              </div>
            )}
          </>
        )}

        <button
          type="button"
          className={formStyles.optionalToggleBtn}
          onClick={() => setShowOptional((p) => !p)}
        >
          <span>
            {showOptional
              ? "Hide Optional Details"
              : "+ Add Optional Details (GST, Discount, TDS, Paid To, Notes, AI Scan)"}
          </span>
          {showOptional ? <FiChevronUp size={15} /> : <FiChevronDown size={15} />}
        </button>

        {showOptional && (
          <div className={formStyles.optionalSection}>
            <button
              type="button"
              className={formStyles.aiScanBtn}
              disabled={aiReading}
              onClick={() => handleAiReadSlip("FUEL_SLIP")}
            >
              <FiCpu size={14} />{" "}
              {aiReading ? "AI Reading Slip..." : "AI Auto-Read Fuel / Toll Receipt"}
            </button>

            {scope !== "Trip" && (
              <>
                <div className={formStyles.fieldRow}>
                  <div className={formStyles.field}>
                    <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.8rem", fontWeight: 600 }}>
                      <input
                        type="checkbox"
                        checked={gstEnabled}
                        onChange={(e) => setGstEnabled(e.target.checked)}
                      />
                      Apply GST ({gstRate}%)
                    </label>
                    {gstEnabled && (
                      <select
                        className={formStyles.select}
                        value={gstRate}
                        onChange={(e) => setGstRate(Number(e.target.value))}
                        style={{ marginTop: 4 }}
                      >
                        <option value={5}>5% GST</option>
                        <option value={12}>12% GST</option>
                        <option value={18}>18% GST</option>
                        <option value={28}>28% GST</option>
                      </select>
                    )}
                  </div>
                  <div className={formStyles.field}>
                    <label className={formStyles.label}>Discount (₹)</label>
                    <input
                      type="number"
                      min="0"
                      className={formStyles.input}
                      value={discountAmount}
                      onChange={(e) => setDiscountAmount(e.target.value)}
                    />
                  </div>
                </div>
                <div className={formStyles.fieldRow}>
                  <div className={formStyles.field}>
                    <label className={formStyles.label}>TDS %</label>
                    <select
                      className={formStyles.select}
                      value={tdsRate}
                      onChange={(e) => setTdsRate(Number(e.target.value))}
                    >
                      <option value={0}>0% (Nil)</option>
                      <option value={1}>1% u/s 194C</option>
                      <option value={2}>2% u/s 194C</option>
                      <option value={10}>10% u/s 194J</option>
                    </select>
                  </div>
                  <div className={formStyles.field}>
                    <label className={formStyles.label}>Net Payable</label>
                    <input
                      type="text"
                      className={formStyles.input}
                      value={`₹${billComputed.netPayable.toLocaleString("en-IN")}`}
                      readOnly
                    />
                  </div>
                </div>
              </>
            )}

            <div className={formStyles.field}>
              <label className={formStyles.label}>Paid To / Station / Workshop</label>
              <input
                type="text"
                className={formStyles.input}
                placeholder="Pump / Workshop / Vendor"
                value={paidTo}
                onChange={(e) => setPaidTo(e.target.value)}
              />
            </div>

            <div className={formStyles.field}>
              <label className={formStyles.label}>Notes / Receipt No.</label>
              <input
                type="text"
                className={formStyles.input}
                placeholder="Optional receipt number or remarks..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>
        )}
      </SlidePanel>

      {/* Settle Pending Vendor Bill Modal */}
      {settleBill && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15,23,42,0.55)",
            zIndex: 1100,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "1rem",
          }}
          onClick={() => setSettleBill(null)}
        >
          <form
            style={{
              background: "var(--bg-slate-50, #fff)",
              width: "100%",
              maxWidth: 420,
              borderRadius: 12,
              padding: "1.2rem",
              display: "flex",
              flexDirection: "column",
              gap: "0.75rem",
            }}
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSettleBillSubmit}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h4 style={{ margin: 0 }}>Record Payment: {settleBill.vendorName}</h4>
              <button type="button" onClick={() => setSettleBill(null)} style={{ background: "none", border: "none", cursor: "pointer" }}>
                <FiX size={18} />
              </button>
            </div>
            <label style={{ fontSize: "0.8rem", fontWeight: 600 }}>
              Payment Amount (₹)
              <input
                type="number"
                min="1"
                value={settleAmount}
                onChange={(e) => setSettleAmount(e.target.value)}
                required
                style={{ width: "100%", padding: "0.5rem", marginTop: 4, borderRadius: 6, border: "1px solid var(--line-slate-200)" }}
              />
            </label>
            <label style={{ fontSize: "0.8rem", fontWeight: 600 }}>
              Payment Mode
              <select
                value={settleMode}
                onChange={(e) => setSettleMode(e.target.value)}
                style={{ width: "100%", padding: "0.5rem", marginTop: 4, borderRadius: 6, border: "1px solid var(--line-slate-200)" }}
              >
                <option value="Bank (NEFT/RTGS)">Bank (NEFT/RTGS)</option>
                <option value="UPI / IMPS">UPI / IMPS</option>
                <option value="Cash">Cash</option>
                <option value="Driver Khata">Driver Khata</option>
              </select>
            </label>
            {isBankPaymentMode(settleMode) && (
              <BankSelect
                flowType="out"
                label="Debit From Company Bank"
                value={settleBankId}
                amount={settleAmount}
                onChange={(id, name) => {
                  setSettleBankId(id);
                  setSettleBankName(name);
                }}
              />
            )}
            <label style={{ fontSize: "0.8rem", fontWeight: 600 }}>
              Notes
              <input
                type="text"
                placeholder="Payment reference"
                value={settleNotes}
                onChange={(e) => setSettleNotes(e.target.value)}
                style={{ width: "100%", padding: "0.5rem", marginTop: 4, borderRadius: 6, border: "1px solid var(--line-slate-200)" }}
              />
            </label>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem" }}>
              <button type="button" className={formStyles.cancelBtn} onClick={() => setSettleBill(null)}>Cancel</button>
              <button type="submit" className={formStyles.submitBtn}>Post Payment</button>
            </div>
          </form>
        </div>
      )}

      {/* Fuel Out (Consume at Trip Close) Modal */}
      {fuelOutOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15,23,42,0.55)",
            zIndex: 1100,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "1rem",
          }}
          onClick={() => setFuelOutOpen(false)}
        >
          <form
            style={{
              background: "var(--bg-slate-50, #fff)",
              width: "100%",
              maxWidth: 420,
              borderRadius: 12,
              padding: "1.2rem",
              display: "flex",
              flexDirection: "column",
              gap: "0.75rem",
            }}
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleFuelOutSubmit}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h4 style={{ margin: 0 }}>Fuel Out (Trip Consumption at Avg Rate)</h4>
              <button type="button" onClick={() => setFuelOutOpen(false)} style={{ background: "none", border: "none", cursor: "pointer" }}>
                <FiX size={18} />
              </button>
            </div>
            <label style={{ fontSize: "0.8rem", fontWeight: 600 }}>
              Select Own Fleet Trip
              <select
                value={outTripId}
                onChange={(e) => setOutTripId(e.target.value)}
                required
                style={{ width: "100%", padding: "0.5rem", marginTop: 4, borderRadius: 6, border: "1px solid var(--line-slate-200)" }}
              >
                <option value="">Select Trip</option>
                {trips
                  .filter((t) => t.category === "Own Truck")
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.id} — {t.vehicle} ({t.route})
                    </option>
                  ))}
              </select>
            </label>
            <label style={{ fontSize: "0.8rem", fontWeight: 600 }}>
              Litres Consumed
              <input
                type="number"
                step="0.01"
                min="1"
                value={outLitres}
                onChange={(e) => setOutLitres(e.target.value)}
                required
                style={{ width: "100%", padding: "0.5rem", marginTop: 4, borderRadius: 6, border: "1px solid var(--line-slate-200)" }}
              />
            </label>
            <label style={{ fontSize: "0.8rem", fontWeight: 600 }}>
              Notes
              <input
                type="text"
                placeholder="Trip end Fuel Out"
                value={outNotes}
                onChange={(e) => setOutNotes(e.target.value)}
                style={{ width: "100%", padding: "0.5rem", marginTop: 4, borderRadius: 6, border: "1px solid var(--line-slate-200)" }}
              />
            </label>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem" }}>
              <button type="button" className={formStyles.cancelBtn} onClick={() => setFuelOutOpen(false)}>Cancel</button>
              <button type="submit" className={formStyles.submitBtn}>Post Fuel Out</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default Expenses;
