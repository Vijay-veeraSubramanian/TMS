import { StatCard } from "../../components/Card/Card";
import React, { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import dayjs from "dayjs";
import Swal from "sweetalert2";
import {
  FiArrowLeft,
  FiPrinter,
  FiTruck,
  FiShare2,
  FiMapPin,
  FiFileText,
  FiDollarSign,
  FiCheckCircle,
  FiPlus,
  FiMail,
  FiSmartphone,
  FiCpu,
  FiUpload,
  FiTrash2,
  FiX,
  FiEdit2,
} from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import Badge from "../../components/Badge/Badge";
import EmptyState from "../../components/EmptyState/EmptyState";
import BankSelect from "../../components/Select/BankSelect";
import { isBankPaymentMode } from "../../services/bankStore";
import { getTripById, updateTrip, recalculateTripFromLRs } from "./data/tripStore";
import {
  getLRsByTrip,
  getPendingLRs,
  attachLRsToTrip,
  detachLRFromTrip,
  updateLRsByTrip,
} from "../../services/lrStore";
import {
  getExpensesByTrip,
  addExpense,
  deleteExpense,
} from "../../services/expenseStore";
import {
  getVendorPayments,
  recordVendorPayment,
} from "../../services/accountingStore";
import {
  getVouchers,
  recordPayDriver,
  recordChargeDriver,
  recordDriverClaim,
  recordTripReceipt,
} from "../../services/voucherStore";
import { recordFuelOut } from "../../services/fuelStockStore";
import { shareViaWhatsApp, shareViaEmail } from "./utils/shareUtils";
import BiltyModal from "../LR/components/BiltyModal";
import PodModal from "../LR/components/PodModal";
import TripSheetModal from "./components/TripSheetModal";
import styles from "./TripOverview.module.css";

const STATUS_VARIANT = {
  Loading: "warning",
  "In Transit": "info",
  "At Party Point": "purple",
  Delivered: "success",
  Completed: "success",
  Delayed: "danger",
};

const TRIP_STEPS = ["Loading", "In Transit", "At Party Point", "Delivered", "Completed"];

const TripOverview = () => {
  const { tripId } = useParams();
  const navigate = useNavigate();

  const [trip, setTrip] = useState(() => getTripById(tripId));
  const [attachedLRs, setAttachedLRs] = useState(() => getLRsByTrip(tripId));
  const [pendingLRs, setPendingLRs] = useState(() => getPendingLRs());
  const [expenses, setExpenses] = useState(() => getExpensesByTrip(tripId));
  const [vendorPayments, setVendorPayments] = useState(() =>
    getVendorPayments().filter((p) => p.tripId === tripId)
  );
  const [tripVouchers, setTripVouchers] = useState(() =>
    getVouchers().filter((v) => v.status !== "Reversed" && v.tripId === tripId)
  );

  // Modals
  const [sheetModalOpen, setSheetModalOpen] = useState(false);
  const [biltyLr, setBiltyLr] = useState(null);
  const [podLr, setPodLr] = useState(null);
  const [attachLrSelect, setAttachLrSelect] = useState("");

  // Add Expense Modal (Own Fleet)
  const [expModalOpen, setExpModalOpen] = useState(false);
  const [expCategory, setExpCategory] = useState("Fuel / Diesel");
  const [expAmount, setExpAmount] = useState("");
  const [expPaidTo, setExpPaidTo] = useState("");
  const [expMode, setExpMode] = useState("Fuel Card");
  const [expBankId, setExpBankId] = useState("");
  const [expBankName, setExpBankName] = useState("");
  const [expNotes, setExpNotes] = useState("");

  // Trip Receipt / Fuel Out / Driver Khata Modals
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [rcptCategory, setRcptCategory] = useState("Detention Collected");
  const [rcptAmount, setRcptAmount] = useState("");
  const [rcptMode, setRcptMode] = useState("Cash");
  const [rcptBankId, setRcptBankId] = useState("");
  const [rcptBankName, setRcptBankName] = useState("");
  const [rcptNotes, setRcptNotes] = useState("");

  const [fuelOutModalOpen, setFuelOutModalOpen] = useState(false);
  const [fuelOutLitres, setFuelOutLitres] = useState("");
  const [fuelOutNotes, setFuelOutNotes] = useState("");

  const [drvModalType, setDrvModalType] = useState(null); // "pay" | "charge" | "claim"
  const [drvAmount, setDrvAmount] = useState("");
  const [drvMode, setDrvMode] = useState("Cash");
  const [drvBankId, setDrvBankId] = useState("");
  const [drvBankName, setDrvBankName] = useState("");
  const [drvCategory, setDrvCategory] = useState("Union / Unloading Claim");
  const [drvLrId, setDrvLrId] = useState("");
  const [drvNotes, setDrvNotes] = useState("");

  // Vendor Payment Modal (Brokerage)
  const [vPayModalOpen, setVPayModalOpen] = useState(false);
  const [vPayAmount, setVPayAmount] = useState("");
  const [vPayMode, setVPayMode] = useState("Bank (NEFT/RTGS)");
  const [vPayBankId, setVPayBankId] = useState("");
  const [vPayBankName, setVPayBankName] = useState("");
  const [vPayRef, setVPayRef] = useState("");
  const [vPayNotes, setVPayNotes] = useState("");

  const reloadAll = () => {
    setTrip(getTripById(tripId));
    setAttachedLRs(getLRsByTrip(tripId));
    setPendingLRs(getPendingLRs());
    setExpenses(getExpensesByTrip(tripId));
    setVendorPayments(getVendorPayments().filter((p) => p.tripId === tripId));
    setTripVouchers(getVouchers().filter((v) => v.status !== "Reversed" && v.tripId === tripId));
  };

  const isOwn = trip?.category === "Own Truck";

  const aiInsight = useMemo(() => {
    if (!trip) return null;
    const freight = Number(trip.freight) || 0;
    const exp = Number(trip.totalExpense) || 0;
    const margin = freight > 0 ? ((freight - exp) / freight) * 100 : 0;
    const missingPod = attachedLRs.filter((l) => !l.pod?.received).length;
    const readyToBill = attachedLRs.filter((l) => l.pod?.received && l.status !== "Bill Raised").length;

    if (readyToBill > 0) {
      return `${readyToBill} LR(s) have verified PODs ready for Tax Invoice billing — raise bill in Invoices to unlock collections.`;
    }
    if (trip.status === "Delivered" && missingPod > 0) {
      return `Trip delivered but ${missingPod} LR(s) still missing POD upload. Upload POD to avoid billing delay.`;
    }
    if (margin < 12) {
      return `Low margin alert (${margin.toFixed(1)}%). Review ${isOwn ? "fuel/toll costs" : "vendor hire spread"} for this lane.`;
    }
    return `Healthy trip margin at ${margin.toFixed(1)}% (₹${(freight - exp).toLocaleString("en-IN")} net profit).`;
  }, [trip, attachedLRs, isOwn]);

  if (!trip) {
    return (
      <div className={styles.page}>
        <button type="button" className={styles.backBtn} onClick={() => navigate("/trips/fleet")}>
          <FiArrowLeft size={15} /> Back to Trip Management
        </button>
        <EmptyState
          title="Trip not found"
          message="This trip record does not exist or has been removed."
        />
      </div>
    );
  }

  const freight = Number(trip.freight) || 0;
  const totalExp = Number(trip.totalExpense) || 0;
  const claimsCharged = tripVouchers
    .filter((v) => v.type === "Charge Party (Claim)")
    .reduce((s, v) => s + (Number(v.amount) || 0), 0);
  const claimsPaid = tripVouchers
    .filter((v) => v.type === "Pay Party (Claim)")
    .reduce((s, v) => s + (Number(v.amount) || 0), 0);
  const netClaims = claimsCharged - claimsPaid;
  const tripReceiptsTotal = tripVouchers
    .filter((v) => v.type === "Trip Receipt")
    .reduce((s, v) => s + (Number(v.amount) || 0), 0);
  const driverChargedTotal = tripVouchers
    .filter((v) => v.type === "Charge Driver")
    .reduce((s, v) => s + (Number(v.amount) || 0), 0);
  const otherChargesNet = tripReceiptsTotal + driverChargedTotal;
  const netProfit = freight + netClaims - totalExp + otherChargesNet;
  const marginPct = freight > 0 ? ((netProfit / freight) * 100).toFixed(1) : "0.0";

  // Driver Khata Summary for this trip
  const drvAdvGiven = tripVouchers
    .filter((v) => v.type === "Pay Driver")
    .reduce((s, v) => s + (Number(v.amount) || 0), 0);
  const drvPaidExp = expenses
    .filter((e) => e.paymentMode === "Driver Khata")
    .reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const drvClaimsRec = tripVouchers
    .filter((v) => v.type === "Driver Claim (Recoverable)")
    .reduce((s, v) => s + (Number(v.amount) || 0), 0);
  const companyOwesDriver = drvPaidExp + drvClaimsRec - drvAdvGiven - driverChargedTotal;

  const handleStatusChange = (newStatus) => {
    updateTrip(trip.id, { status: newStatus });
    // Sync linked LRs unless already Delivered/Bill Raised
    const lrStatus = newStatus === "Completed" ? "Delivered" : newStatus;
    updateLRsByTrip(trip.id, { status: lrStatus });
    reloadAll();
    Swal.fire({
      icon: "success",
      title: `Trip Status: ${newStatus}`,
      text: "Persisted to Trip Store & synced with attached LRs.",
      timer: 1300,
      showConfirmButton: false,
    });
  };

  const handleAttachExtraLR = () => {
    if (!attachLrSelect) return;
    const lrObj = pendingLRs.find((l) => l.id === attachLrSelect);
    if (!lrObj) return;

    attachLRsToTrip([lrObj.id], {
      tripId: trip.id,
      vehicleNo: trip.vehicle,
      driverName: trip.driverOrVendor,
      driverPhone: trip.driverPhone,
      vendorId: trip.vendorId,
      vendorName: trip.vendorName,
      category: trip.category,
      status: trip.status === "Completed" ? "Delivered" : trip.status,
    });

    recalculateTripFromLRs(trip.id);

    setAttachLrSelect("");
    reloadAll();
    Swal.fire({
      icon: "success",
      title: `Attached ${lrObj.lrNumber}`,
      text: `Added ₹${(lrObj.freight || 0).toLocaleString("en-IN")} to Trip freight revenue.`,
      timer: 1400,
      showConfirmButton: false,
    });
  };

  const handleDetachLR = async (lrObj) => {
    if (lrObj.status === "Bill Raised") {
      Swal.fire({
        icon: "warning",
        title: "Cannot Detach Billed LR",
        text: `LR ${lrObj.lrNumber} is linked to Invoice ${lrObj.invoiceNo}. Cancel or edit the invoice first.`,
        confirmButtonColor: "var(--fg-sky-700)",
      });
      return;
    }
    const res = await Swal.fire({
      icon: "question",
      title: `Detach ${lrObj.lrNumber}?`,
      text: "The LR will return to Pending status and its freight will be subtracted from this trip.",
      showCancelButton: true,
      confirmButtonText: "Detach LR",
      confirmButtonColor: "var(--fg-red-500)",
    });
    if (!res.isConfirmed) return;

    detachLRFromTrip(lrObj.id);
    recalculateTripFromLRs(trip.id);
    reloadAll();
    Swal.fire({
      icon: "success",
      title: "LR Detached",
      text: `${lrObj.lrNumber} moved back to Pending LRs.`,
      timer: 1300,
      showConfirmButton: false,
    });
  };

  const handleSaveExpense = (e) => {
    e.preventDefault();
    const amt = Number(expAmount);
    if (!amt || amt <= 0) {
      Swal.fire({ icon: "warning", title: "Enter valid amount" });
      return;
    }
    const bankRouted = isBankPaymentMode(expMode);
    addExpense({
      scope: "Trip",
      tripId: trip.id,
      vehicleNo: trip.vehicle,
      category: expCategory,
      date: dayjs().format("YYYY-MM-DD"),
      amount: amt,
      paymentMode: expMode,
      bankAccountId: bankRouted ? expBankId : null,
      bankAccountName: bankRouted ? expBankName : "",
      driverId: expMode === "Driver Khata" ? trip.driverId || null : null,
      driverName: expMode === "Driver Khata" ? trip.driverOrVendor || "" : "",
      paidTo:
        expMode === "Driver Khata"
          ? `Driver: ${trip.driverOrVendor}`
          : expPaidTo.trim() || trip.driverOrVendor,
      notes: expNotes.trim() || `Added in ${trip.id} Overview`,
      source: "Trip Overview",
    });
    setExpModalOpen(false);
    setExpAmount("");
    setExpBankId("");
    setExpBankName("");
    setExpPaidTo("");
    setExpNotes("");
    reloadAll();
    Swal.fire({
      icon: "success",
      title: "Trip Expense Recorded",
      text: "Trip P&L and Expenses Ledger updated automatically.",
      timer: 1400,
      showConfirmButton: false,
    });
  };

  const handleSaveTripReceipt = (e) => {
    e.preventDefault();
    const amt = Number(rcptAmount);
    if (!amt || amt <= 0) return;
    const bankRouted = isBankPaymentMode(rcptMode);
    recordTripReceipt({
      tripId: trip.id,
      tripKind: isOwn ? "OWN" : "MARKET",
      vehicleNo: trip.vehicle,
      category: rcptCategory,
      amount: amt,
      paymentMode: rcptMode,
      bankAccountId: bankRouted ? rcptBankId : null,
      bankAccountName: bankRouted ? rcptBankName : "",
      notes: rcptNotes || `${rcptCategory} on ${trip.id}`,
    });
    setReceiptModalOpen(false);
    setRcptAmount("");
    setRcptNotes("");
    reloadAll();
    Swal.fire({
      icon: "success",
      title: "Trip Receipt Posted",
      text: `₹${amt.toLocaleString("en-IN")} added to Money Ledger & Trip Other Income.`,
      timer: 1400,
      showConfirmButton: false,
    });
  };

  const handleSaveFuelOut = (e) => {
    e.preventDefault();
    const ltrs = Number(fuelOutLitres);
    if (!ltrs || ltrs <= 0) return;
    recordFuelOut({
      vehicleNo: trip.vehicle,
      tripId: trip.id,
      litres: ltrs,
      notes: fuelOutNotes || `Trip end Fuel Out (${trip.id})`,
    });
    setFuelOutModalOpen(false);
    setFuelOutLitres("");
    setFuelOutNotes("");
    reloadAll();
    Swal.fire({
      icon: "success",
      title: "Fuel Out Recorded",
      text: `${ltrs}L consumed at vehicle average rate and added to Trip Cost.`,
      timer: 1400,
      showConfirmButton: false,
    });
  };

  const handleSaveDriverAction = (e) => {
    e.preventDefault();
    const amt = Number(drvAmount);
    if (!amt || amt <= 0 || !drvModalType) return;

    if (drvModalType === "pay") {
      const bankRouted = isBankPaymentMode(drvMode);
      recordPayDriver({
        driverId: trip.driverId || trip.driverOrVendor,
        driverName: trip.driverOrVendor,
        tripId: trip.id,
        vehicleNo: trip.vehicle,
        amount: amt,
        paymentMode: drvMode,
        bankAccountId: bankRouted ? drvBankId : null,
        bankAccountName: bankRouted ? drvBankName : "",
        notes: drvNotes || `Pay Driver for ${trip.id}`,
      });
    } else if (drvModalType === "charge") {
      recordChargeDriver({
        driverId: trip.driverId || trip.driverOrVendor,
        driverName: trip.driverOrVendor,
        tripId: trip.id,
        vehicleNo: trip.vehicle,
        category: drvCategory,
        amount: amt,
        notes: drvNotes || `Charge Driver (${drvCategory}) on ${trip.id}`,
      });
    } else if (drvModalType === "claim") {
      const targetLr = attachedLRs.find((l) => l.id === drvLrId) || attachedLRs[0] || null;
      const targetPartyName = targetLr?.partyName || trip.customer;
      const targetPartyId = targetLr?.partyId || targetPartyName;
      recordDriverClaim({
        driverId: trip.driverId || trip.driverOrVendor,
        driverName: trip.driverOrVendor,
        tripId: trip.id,
        lrId: targetLr?.id || null,
        partyId: targetPartyId,
        partyName: targetPartyName,
        vehicleNo: trip.vehicle,
        category: drvCategory,
        amount: amt,
        notes: drvNotes || `Recoverable driver claim on ${trip.id}`,
      });
    }

    setDrvModalType(null);
    setDrvAmount("");
    setDrvNotes("");
    reloadAll();
    Swal.fire({
      icon: "success",
      title: "Driver Khata Updated",
      text: `₹${amt.toLocaleString("en-IN")} posted to ${trip.driverOrVendor}'s Khata.`,
      timer: 1400,
      showConfirmButton: false,
    });
  };

  const handleDeleteExp = (id) => {
    deleteExpense(id);
    reloadAll();
  };

  const handleSaveVendorPayment = (e) => {
    e.preventDefault();
    const amt = Number(vPayAmount);
    if (!amt || amt <= 0) {
      Swal.fire({ icon: "warning", title: "Enter valid payment amount" });
      return;
    }
    const bankRouted = isBankPaymentMode(vPayMode);
    recordVendorPayment({
      tripId: trip.id,
      vendorId: trip.vendorId || trip.driverOrVendor,
      vendorName: trip.vendorName || trip.driverOrVendor,
      amount: amt,
      paymentMode: vPayMode,
      bankAccountId: bankRouted ? vPayBankId : null,
      bankAccountName: bankRouted ? vPayBankName : "",
      referenceNo: vPayRef.trim(),
      notes: vPayNotes.trim() || `Vendor settlement for ${trip.id}`,
      type: "Settlement",
    });
    setVPayModalOpen(false);
    setVPayAmount("");
    setVPayBankId("");
    setVPayBankName("");
    setVPayRef("");
    setVPayNotes("");
    reloadAll();
    Swal.fire({
      icon: "success",
      title: "Vendor Payment Posted",
      text: "Brokerage balance & Vendor Ledger updated automatically.",
      timer: 1500,
      showConfirmButton: false,
    });
  };

  return (
    <div className={styles.page}>
      <button
        type="button"
        className={styles.backBtn}
        onClick={() => navigate(isOwn ? "/trips/fleet" : "/trips/broker")}
      >
        <FiArrowLeft size={15} /> Back to Trip Management
      </button>

      {/* ================= HEADER ================= */}
      <div className={styles.headerCard}>
        <div className={styles.headerLeft}>
          <div className={`${styles.tripIcon} ${isOwn ? styles.iconOwn : styles.iconBroker}`}>
            {isOwn ? <FiTruck size={24} /> : <FiShare2 size={24} />}
          </div>
          <div>
            <div className={styles.titleRow}>
              <h2>{trip.id}</h2>
              <Badge variant={isOwn ? "info" : "warning"}>{trip.category}</Badge>
              <Badge variant={STATUS_VARIANT[trip.status] || "default"}>{trip.status}</Badge>
            </div>
            <p className={styles.subMeta}>
              <FiMapPin size={13} /> <strong>{trip.route}</strong>
              <span className={styles.dot}>&bull;</span>
              {dayjs(trip.date).format("DD MMM YYYY")}
              <span className={styles.dot}>&bull;</span>
              {trip.totalWeightTon || 0} TON ({trip.totalPackages || 0} Units)
            </p>
          </div>
        </div>

        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.secBtn}
            onClick={() => navigate(`/trips/${trip.id}/edit`)}
          >
            <FiEdit2 size={15} /> Edit Trip
          </button>
          <button
            type="button"
            className={styles.pdfBtn}
            onClick={() => setSheetModalOpen(true)}
          >
            <FiPrinter size={15} /> PDF Trip Sheet
          </button>
          <button
            type="button"
            className={styles.waBtn}
            onClick={() => shareViaWhatsApp(trip, attachedLRs[0], trip.driverPhone)}
          >
            <FaWhatsapp size={15} /> WhatsApp
          </button>
          <button
            type="button"
            className={styles.secBtn}
            onClick={() => shareViaEmail(trip, attachedLRs[0], "")}
          >
            <FiMail size={15} /> Email
          </button>
          {isOwn && (
            <Link to="/driver-app" target="_blank" className={styles.driverLinkBtn}>
              <FiSmartphone size={14} /> Driver App
            </Link>
          )}
        </div>
      </div>

      {/* ================= LIFECYCLE STEPPER ================= */}
      <div className={styles.stepperCard}>
        <div className={styles.stepperTop}>
          <span>Trip Lifecycle Progress (Syncs with Linked LRs &amp; Driver App)</span>
          <div className={styles.stepPills}>
            {TRIP_STEPS.map((st) => (
              <button
                key={st}
                type="button"
                className={`${styles.stepPill} ${trip.status === st ? styles.stepPillActive : ""}`}
                onClick={() => handleStatusChange(st)}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ================= AI INSIGHT BANNER ================= */}
      {aiInsight && (
        <div className={styles.aiBanner}>
          <FiCpu size={16} />
          <span><strong>AI Trip Copilot:</strong> {aiInsight}</span>
        </div>
      )}

      {/* ================= KPI STRIP ================= */}
      <div className={styles.kpiGrid}>
        <StatCard label="Gross Freight Revenue" value={<>₹{freight.toLocaleString("en-IN")}</>} hint={<>{attachedLRs.length} attached LR(s)</>} tone="info" />
        <StatCard label={isOwn ? "Actual Operating Cost" : "Vendor Lorry Hire"} value={<>₹{totalExp.toLocaleString("en-IN")}</>} hint={isOwn ? `${expenses.length} expense entries` : `TDS: ₹${(trip.vendorHire?.tdsAmount || 0).toLocaleString("en-IN")}`} tone="danger" />
        <StatCard label={isOwn ? "Net Trip Profit" : "Brokerage Commission Spread"} value={<>₹{netProfit.toLocaleString("en-IN")}</>} hint={<>{marginPct}% Net Margin</>} tone="danger" />
        <StatCard label={<>POD &amp; Billing Status</>} value={<>{attachedLRs.filter((l) => l.pod?.received).length}/{attachedLRs.length} PODs</>} hint={<>{attachedLRs.filter((l) => l.status === "Bill Raised").length} Invoiced</>} tone="info" />
      </div>

      {/* ================= TWO COLUMN DETAIL ================= */}
      <div className={styles.layout}>
        {/* LEFT COLUMN: ATTACHED LRs + EXPENSES/SETTLEMENT */}
        <div className={styles.leftCol}>
          {/* Attached LRs */}
          <div className={styles.card}>
            <div className={styles.cardHeading}>
              <span><FiFileText size={15} /> Attached Consignments (LRs)</span>
              {pendingLRs.length > 0 && (
                <div className={styles.attachBar}>
                  <select
                    className={styles.miniSelect}
                    value={attachLrSelect}
                    onChange={(e) => setAttachLrSelect(e.target.value)}
                  >
                    <option value="">+ Attach Pending LR...</option>
                    {pendingLRs.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.lrNumber} — {l.partyName} (₹{l.freight})
                      </option>
                    ))}
                  </select>
                  {attachLrSelect && (
                    <button type="button" className={styles.miniAddBtn} onClick={handleAttachExtraLR}>
                      Attach
                    </button>
                  )}
                </div>
              )}
            </div>

            {attachedLRs.length === 0 ? (
              <EmptyState title="No LRs attached" message="Attach a pending LR above or create a new LR." />
            ) : (
              <div className={styles.lrList}>
                {attachedLRs.map((lr) => (
                  <div key={lr.id} className={styles.lrItem}>
                    <div className={styles.lrItemMain}>
                      <div className={styles.lrItemTop}>
                        <button
                          type="button"
                          className={styles.lrLink}
                          onClick={() => navigate(`/lr/${lr.id}`)}
                        >
                          {lr.lrNumber}
                        </button>
                        <Badge variant={lr.status === "Delivered" || lr.status === "Bill Raised" ? "success" : "info"}>
                          {lr.status}
                        </Badge>
                      </div>
                      <p className={styles.lrParty}>{lr.partyName}</p>
                      <p className={styles.lrSub}>
                        {lr.fromStation?.split(",")[0]} &rarr; {lr.toStation?.split(",")[0]} &bull; {lr.totalWeight || 0} TON ({lr.totalQty || 0} {lr.qtyUnit})
                      </p>
                    </div>

                    <div className={styles.lrItemRight}>
                      <strong className={styles.lrAmt}>₹{(lr.freight || 0).toLocaleString("en-IN")}</strong>
                      <div className={styles.lrBtns}>
                        <button
                          type="button"
                          className={lr.pod?.received ? styles.podDoneBtn : styles.podBtn}
                          onClick={() => setPodLr(lr)}
                        >
                          {lr.pod?.received ? <FiCheckCircle size={12} /> : <FiUpload size={12} />}
                          {lr.pod?.received ? "View POD" : "+ POD"}
                        </button>
                        <button
                          type="button"
                          className={styles.iconActionBtn}
                          onClick={() => setBiltyLr(lr)}
                          title="Print Bilty"
                        >
                          <FiPrinter size={13} />
                        </button>
                        <button
                          type="button"
                          className={styles.iconActionBtn}
                          onClick={() => handleDetachLR(lr)}
                          title={lr.status === "Bill Raised" ? "Locked: Already Billed" : "Detach LR from Trip"}
                          style={{ color: lr.status === "Bill Raised" ? "#94a3b8" : "var(--danger-text)" }}
                        >
                          <FiX size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Own Fleet Expenses OR Brokerage Vendor Settlement */}
          {isOwn ? (
            <>
              <div className={styles.card}>
                <div className={styles.cardHeading}>
                  <span><FiDollarSign size={15} /> Actual Trip Expenses (Diesel, Toll, Bata, Union)</span>
                  <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                    <button type="button" className={styles.secBtn} onClick={() => setFuelOutModalOpen(true)}>
                      Fuel Out
                    </button>
                    <button type="button" className={styles.secBtn} onClick={() => setReceiptModalOpen(true)}>
                      + Trip Receipt
                    </button>
                    <button type="button" className={styles.addBtn} onClick={() => setExpModalOpen(true)}>
                      <FiPlus size={14} /> Add Expense
                    </button>
                  </div>
                </div>

              {expenses.length === 0 ? (
                <EmptyState title="No expenses logged yet" message="Add diesel, toll, or bata entries to compute actual P&L." />
              ) : (
                <div className={styles.tableWrap}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Category</th>
                        <th>Paid To / Mode</th>
                        <th style={{ textAlign: "right" }}>Amount</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {expenses.map((exp) => (
                        <tr key={exp.id}>
                          <td>{exp.date}</td>
                          <td>
                            <strong>{exp.category}</strong>
                            <div className={styles.subCell}>{exp.notes}</div>
                          </td>
                          <td>
                            {exp.paidTo}
                            <div className={styles.subCell}>{exp.paymentMode} &bull; {exp.source}</div>
                          </td>
                          <td style={{ textAlign: "right", fontWeight: 700 }}>
                            ₹{(exp.amount || 0).toLocaleString("en-IN")}
                          </td>
                          <td style={{ textAlign: "right" }}>
                            <button
                              type="button"
                              className={styles.delBtn}
                              onClick={() => handleDeleteExp(exp.id)}
                              title="Delete Expense"
                            >
                              <FiTrash2 size={13} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Driver Khata (Own Fleet) */}
            <div className={styles.card}>
              <div className={styles.cardHeading}>
                <span><FiDollarSign size={15} /> Driver Account (Khata) — {trip.driverOrVendor}</span>
                <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                  <button type="button" className={styles.secBtn} onClick={() => setDrvModalType("pay")}>
                    Pay Driver
                  </button>
                  <button type="button" className={styles.secBtn} onClick={() => setDrvModalType("claim")}>
                    Driver Claim (Party)
                  </button>
                  <button type="button" className={styles.secBtn} onClick={() => setDrvModalType("charge")}>
                    Charge Driver
                  </button>
                </div>
              </div>
              <div className={styles.vendorHireGrid}>
                <div className={styles.vStat}>
                  <span>Advance / Pay Driver</span>
                  <strong>₹{drvAdvGiven.toLocaleString("en-IN")}</strong>
                </div>
                <div className={styles.vStat}>
                  <span>Paid by Driver (Khata)</span>
                  <strong>₹{drvPaidExp.toLocaleString("en-IN")}</strong>
                </div>
                <div className={styles.vStat}>
                  <span>Recoverable Claims</span>
                  <strong>₹{drvClaimsRec.toLocaleString("en-IN")}</strong>
                </div>
                <div className={styles.vStat}>
                  <span>{companyOwesDriver >= 0 ? "Company Owes Driver" : "Driver Owes Co."}</span>
                  <strong className={companyOwesDriver >= 0 ? styles.redText : styles.greenText}>
                    ₹{Math.abs(companyOwesDriver).toLocaleString("en-IN")}
                  </strong>
                </div>
              </div>
            </div>
            </>
          ) : (
            <div className={styles.card}>
              <div className={styles.cardHeading}>
                <span><FiDollarSign size={15} /> Vendor Lorry Hire &amp; Payments</span>
                <button type="button" className={styles.addBtn} onClick={() => setVPayModalOpen(true)}>
                  <FiPlus size={14} /> Record Vendor Payment
                </button>
              </div>

              <div className={styles.vendorHireGrid}>
                <div className={styles.vStat}>
                  <span>Agreed Lorry Hire</span>
                  <strong>₹{(trip.vendorHire?.vendorFreight || totalExp).toLocaleString("en-IN")}</strong>
                </div>
                <div className={styles.vStat}>
                  <span>TDS ({trip.vendorHire?.tdsRate || 1}% 194C)</span>
                  <strong>₹{(trip.vendorHire?.tdsAmount || 0).toLocaleString("en-IN")}</strong>
                </div>
                <div className={styles.vStat}>
                  <span>Total Paid</span>
                  <strong className={styles.greenText}>₹{(trip.vendorHire?.vendorPaid || 0).toLocaleString("en-IN")}</strong>
                </div>
                <div className={styles.vStat}>
                  <span>Balance Payable</span>
                  <strong className={styles.redText}>₹{(trip.vendorHire?.vendorBalance || 0).toLocaleString("en-IN")}</strong>
                </div>
              </div>

              {vendorPayments.length > 0 && (
                <div className={styles.tableWrap} style={{ marginTop: "0.75rem" }}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Type / Mode</th>
                        <th>Reference</th>
                        <th style={{ textAlign: "right" }}>Paid (₹)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {vendorPayments.map((vp) => (
                        <tr key={vp.id}>
                          <td>{vp.date}</td>
                          <td><strong>{vp.type}</strong> ({vp.paymentMode})</td>
                          <td>{vp.referenceNo}</td>
                          <td style={{ textAlign: "right", fontWeight: 700 }}>
                            ₹{(vp.amount || 0).toLocaleString("en-IN")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: VEHICLE/VENDOR INFO + P&L SUMMARY */}
        <div className={styles.rightCol}>
          <div className={styles.card}>
            <div className={styles.cardHeading}>
              <span>{isOwn ? <FiTruck size={15} /> : <FiShare2 size={15} />} {isOwn ? "Fleet & Driver Info" : "Brokerage Partner Info"}</span>
            </div>
            <div className={styles.metaList}>
              <div><span>Vehicle Reg No</span><strong>{trip.vehicle}</strong></div>
              <div><span>{isOwn ? "Driver" : "Vendor"}</span><strong>{trip.driverOrVendor}</strong></div>
              <div><span>Contact</span><strong>{trip.driverPhone || trip.vendorPhone || "—"}</strong></div>
              <div><span>Party</span><strong>{trip.customer}</strong></div>
              <div><span>Est. Distance</span><strong>{trip.distanceKm ? `${trip.distanceKm} km` : "—"}</strong></div>
              <div><span>Driver App Sync</span><strong>{trip.pushToDriverApp ? "Active" : "Not Enabled"}</strong></div>
            </div>
          </div>

          <div className={styles.card}>
            <div className={styles.cardHeading}>
              <span><FiDollarSign size={15} /> Trip-Wise P&amp;L Statement</span>
              <Badge variant={netProfit >= 0 ? "success" : "danger"}>{marginPct}% Margin</Badge>
            </div>
            <div className={styles.pnlList}>
              <div className={styles.pnlRow}>
                <span>Gross Freight Revenue</span>
                <strong>₹{freight.toLocaleString("en-IN")}</strong>
              </div>
              {isOwn ? (
                <>
                  <div className={styles.pnlRow}>
                    <span>Fuel / Diesel</span>
                    <span>-₹{(trip.expenses?.fuelCost || 0).toLocaleString("en-IN")}</span>
                  </div>
                  <div className={styles.pnlRow}>
                    <span>Toll / FASTag</span>
                    <span>-₹{(trip.expenses?.tollExpense || 0).toLocaleString("en-IN")}</span>
                  </div>
                  <div className={styles.pnlRow}>
                    <span>Driver Bata</span>
                    <span>-₹{(trip.expenses?.driverBata || 0).toLocaleString("en-IN")}</span>
                  </div>
                  <div className={styles.pnlRow}>
                    <span>Loading / Other</span>
                    <span>-₹{((trip.expenses?.loadingUnloading || 0) + (trip.expenses?.otherExpense || 0)).toLocaleString("en-IN")}</span>
                  </div>
                </>
              ) : (
                <div className={styles.pnlRow}>
                  <span>Vendor Lorry Hire</span>
                  <span>-₹{totalExp.toLocaleString("en-IN")}</span>
                </div>
              )}
              {netClaims !== 0 && (
                <div className={styles.pnlRow}>
                  <span>Net Party Claims (Charged − Paid)</span>
                  <span>{netClaims >= 0 ? "+" : ""}₹{netClaims.toLocaleString("en-IN")}</span>
                </div>
              )}
              {otherChargesNet !== 0 && (
                <div className={styles.pnlRow}>
                  <span>Other Charges (Receipts / Driver Fines)</span>
                  <span className={styles.greenText}>+₹{otherChargesNet.toLocaleString("en-IN")}</span>
                </div>
              )}
              <div className={styles.pnlDivider} />
              <div className={styles.pnlTotal}>
                <span>Net Trip Profit</span>
                <strong className={netProfit >= 0 ? styles.greenText : styles.redText}>
                  ₹{netProfit.toLocaleString("en-IN")}
                </strong>
              </div>
            </div>

            <button
              type="button"
              className={styles.fullOutlineBtn}
              onClick={() => navigate("/invoices")}
            >
              Proceed to Billing / Raise Invoice &rarr;
            </button>
          </div>
        </div>
      </div>

      {/* Add Trip Expense Modal */}
      {expModalOpen && (
        <div className={styles.modalOverlay} onClick={() => setExpModalOpen(false)}>
          <form className={styles.modalCard} onClick={(e) => e.stopPropagation()} onSubmit={handleSaveExpense}>
            <div className={styles.modalHeader}>
              <h4>Add Trip Expense ({trip.id})</h4>
              <button type="button" className={styles.modalCloseBtn} onClick={() => setExpModalOpen(false)}>
                <FiX size={18} />
              </button>
            </div>
            <div className={styles.modalBody}>
              <div className={styles.field}>
                <label>Expense Category</label>
                <select value={expCategory} onChange={(e) => setExpCategory(e.target.value)}>
                  <option value="Fuel / Diesel">Fuel / Diesel</option>
                  <option value="Toll / FASTag">Toll / FASTag</option>
                  <option value="Driver Bata">Driver Bata</option>
                  <option value="Loading / Hamali">Loading / Hamali</option>
                  <option value="Repair / Puncture">Repair / Puncture</option>
                  <option value="Other Trip Expense">Other Trip Expense</option>
                </select>
              </div>
              <div className={styles.field}>
                <label>Amount (₹) *</label>
                <input type="number" min="1" value={expAmount} onChange={(e) => setExpAmount(e.target.value)} required />
              </div>
              <div className={styles.field}>
                <label>Payment Mode</label>
                <select value={expMode} onChange={(e) => setExpMode(e.target.value)}>
                  <option value="Fuel Card">Fuel Card</option>
                  <option value="FASTag Wallet">FASTag Wallet</option>
                  <option value="Cash">Cash</option>
                  <option value="UPI / Bank">UPI / Bank</option>
                  <option value="Cheque">Cheque</option>
                  {isOwn && <option value="Driver Khata">Driver Khata (Paid by Driver)</option>}
                </select>
              </div>
              {isBankPaymentMode(expMode) && (
                <div className={styles.field}>
                  <BankSelect
                    flowType="out"
                    label="Debit From Company Bank"
                    value={expBankId}
                    amount={expAmount}
                    onChange={(id, name) => {
                      setExpBankId(id);
                      setExpBankName(name);
                    }}
                  />
                </div>
              )}
              <div className={styles.field}>
                <label>Paid To / Pump / Plaza</label>
                <input type="text" placeholder="e.g. HPCL Highway Pump" value={expPaidTo} onChange={(e) => setExpPaidTo(e.target.value)} />
              </div>
              <div className={styles.field}>
                <label>Notes</label>
                <input type="text" placeholder="Litres, receipt no, etc." value={expNotes} onChange={(e) => setExpNotes(e.target.value)} />
              </div>
            </div>
            <div className={styles.modalFooter}>
              <button type="button" className={styles.secBtn} onClick={() => setExpModalOpen(false)}>Cancel</button>
              <button type="submit" className={styles.pdfBtn}>Save Expense</button>
            </div>
          </form>
        </div>
      )}

      {/* Record Vendor Payment Modal */}
      {vPayModalOpen && (
        <div className={styles.modalOverlay} onClick={() => setVPayModalOpen(false)}>
          <form className={styles.modalCard} onClick={(e) => e.stopPropagation()} onSubmit={handleSaveVendorPayment}>
            <div className={styles.modalHeader}>
              <h4>Pay Brokerage Vendor ({trip.vendorName || trip.driverOrVendor})</h4>
              <button type="button" className={styles.modalCloseBtn} onClick={() => setVPayModalOpen(false)}>
                <FiX size={18} />
              </button>
            </div>
            <div className={styles.modalBody}>
              <div className={styles.field}>
                <label>Payment Amount (₹) * (Balance Due: ₹{(trip.vendorHire?.vendorBalance || 0).toLocaleString("en-IN")})</label>
                <input type="number" min="1" value={vPayAmount} onChange={(e) => setVPayAmount(e.target.value)} required />
              </div>
              <div className={styles.field}>
                <label>Payment Mode</label>
                <select value={vPayMode} onChange={(e) => setVPayMode(e.target.value)}>
                  <option value="Bank (NEFT/RTGS)">Bank (NEFT/RTGS)</option>
                  <option value="UPI / IMPS">UPI / IMPS</option>
                  <option value="Cash">Cash</option>
                  <option value="Cheque">Cheque</option>
                </select>
              </div>
              {isBankPaymentMode(vPayMode) && (
                <div className={styles.field}>
                  <BankSelect
                    flowType="out"
                    label="Pay / Debit From Bank"
                    value={vPayBankId}
                    amount={vPayAmount}
                    onChange={(id, name) => {
                      setVPayBankId(id);
                      setVPayBankName(name);
                    }}
                  />
                </div>
              )}
              <div className={styles.field}>
                <label>UTR / Reference No.</label>
                <input type="text" placeholder="e.g. UTR98234100" value={vPayRef} onChange={(e) => setVPayRef(e.target.value)} />
              </div>
              <div className={styles.field}>
                <label>Notes</label>
                <input type="text" placeholder="e.g. Balance settled after POD receipt" value={vPayNotes} onChange={(e) => setVPayNotes(e.target.value)} />
              </div>
            </div>
            <div className={styles.modalFooter}>
              <button type="button" className={styles.secBtn} onClick={() => setVPayModalOpen(false)}>Cancel</button>
              <button type="submit" className={styles.pdfBtn}>Post Vendor Payment</button>
            </div>
          </form>
        </div>
      )}

      {/* Trip Receipt Modal */}
      {receiptModalOpen && (
        <div className={styles.modalOverlay} onClick={() => setReceiptModalOpen(false)}>
          <form className={styles.modalCard} onClick={(e) => e.stopPropagation()} onSubmit={handleSaveTripReceipt}>
            <div className={styles.modalHeader}>
              <h4>Record Trip Receipt ({trip.id})</h4>
              <button type="button" className={styles.modalCloseBtn} onClick={() => setReceiptModalOpen(false)}>
                <FiX size={18} />
              </button>
            </div>
            <div className={styles.modalBody}>
              <div className={styles.field}>
                <label>Receipt Category</label>
                <input type="text" value={rcptCategory} onChange={(e) => setRcptCategory(e.target.value)} required />
              </div>
              <div className={styles.field}>
                <label>Amount (₹) *</label>
                <input type="number" min="1" value={rcptAmount} onChange={(e) => setRcptAmount(e.target.value)} required />
              </div>
              <div className={styles.field}>
                <label>Receiving Mode</label>
                <select value={rcptMode} onChange={(e) => setRcptMode(e.target.value)}>
                  <option value="Cash">Cash</option>
                  <option value="Bank (NEFT/RTGS)">Bank (NEFT/RTGS)</option>
                  <option value="UPI / IMPS">UPI / IMPS</option>
                </select>
              </div>
              {isBankPaymentMode(rcptMode) && (
                <div className={styles.field}>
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
                </div>
              )}
              <div className={styles.field}>
                <label>Notes</label>
                <input type="text" value={rcptNotes} onChange={(e) => setRcptNotes(e.target.value)} />
              </div>
            </div>
            <div className={styles.modalFooter}>
              <button type="button" className={styles.secBtn} onClick={() => setReceiptModalOpen(false)}>Cancel</button>
              <button type="submit" className={styles.pdfBtn}>Save Trip Receipt</button>
            </div>
          </form>
        </div>
      )}

      {/* Fuel Out Modal */}
      {fuelOutModalOpen && (
        <div className={styles.modalOverlay} onClick={() => setFuelOutModalOpen(false)}>
          <form className={styles.modalCard} onClick={(e) => e.stopPropagation()} onSubmit={handleSaveFuelOut}>
            <div className={styles.modalHeader}>
              <h4>Fuel Out at Trip Close ({trip.vehicle})</h4>
              <button type="button" className={styles.modalCloseBtn} onClick={() => setFuelOutModalOpen(false)}>
                <FiX size={18} />
              </button>
            </div>
            <div className={styles.modalBody}>
              <div className={styles.field}>
                <label>Litres Consumed *</label>
                <input type="number" step="0.01" min="1" value={fuelOutLitres} onChange={(e) => setFuelOutLitres(e.target.value)} required />
              </div>
              <div className={styles.field}>
                <label>Notes</label>
                <input type="text" placeholder="Odometer / trip end fuel out" value={fuelOutNotes} onChange={(e) => setFuelOutNotes(e.target.value)} />
              </div>
            </div>
            <div className={styles.modalFooter}>
              <button type="button" className={styles.secBtn} onClick={() => setFuelOutModalOpen(false)}>Cancel</button>
              <button type="submit" className={styles.pdfBtn}>Post Fuel Out</button>
            </div>
          </form>
        </div>
      )}

      {/* Driver Khata Action Modal */}
      {drvModalType && (
        <div className={styles.modalOverlay} onClick={() => setDrvModalType(null)}>
          <form className={styles.modalCard} onClick={(e) => e.stopPropagation()} onSubmit={handleSaveDriverAction}>
            <div className={styles.modalHeader}>
              <h4>
                {drvModalType === "pay"
                  ? `Pay Driver (${trip.driverOrVendor})`
                  : drvModalType === "charge"
                  ? `Charge Driver (${trip.driverOrVendor})`
                  : `Driver Claim — Recover from Party`}
              </h4>
              <button type="button" className={styles.modalCloseBtn} onClick={() => setDrvModalType(null)}>
                <FiX size={18} />
              </button>
            </div>
            <div className={styles.modalBody}>
              {drvModalType === "claim" && attachedLRs.length > 0 && (
                <div className={styles.field}>
                  <label>Link to LR / Party</label>
                  <select value={drvLrId} onChange={(e) => setDrvLrId(e.target.value)}>
                    <option value="">Primary LR ({attachedLRs[0]?.lrNumber} — {attachedLRs[0]?.partyName})</option>
                    {attachedLRs.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.lrNumber} — {l.partyName}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              {drvModalType !== "pay" && (
                <div className={styles.field}>
                  <label>Category</label>
                  <input type="text" value={drvCategory} onChange={(e) => setDrvCategory(e.target.value)} required />
                </div>
              )}
              <div className={styles.field}>
                <label>Amount (₹) *</label>
                <input type="number" min="1" value={drvAmount} onChange={(e) => setDrvAmount(e.target.value)} required />
              </div>
              {drvModalType === "pay" && (
                <>
                  <div className={styles.field}>
                    <label>Payment Mode</label>
                    <select value={drvMode} onChange={(e) => setDrvMode(e.target.value)}>
                      <option value="Cash">Cash</option>
                      <option value="Bank (NEFT/RTGS)">Bank (NEFT/RTGS)</option>
                      <option value="UPI / IMPS">UPI / IMPS</option>
                    </select>
                  </div>
                  {isBankPaymentMode(drvMode) && (
                    <div className={styles.field}>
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
                    </div>
                  )}
                </>
              )}
              <div className={styles.field}>
                <label>Notes</label>
                <input type="text" value={drvNotes} onChange={(e) => setDrvNotes(e.target.value)} />
              </div>
            </div>
            <div className={styles.modalFooter}>
              <button type="button" className={styles.secBtn} onClick={() => setDrvModalType(null)}>Cancel</button>
              <button type="submit" className={styles.pdfBtn}>Save Entry</button>
            </div>
          </form>
        </div>
      )}

      {/* Modals */}
      <TripSheetModal
        open={sheetModalOpen}
        trip={trip}
        lrs={attachedLRs}
        expenses={expenses}
        vendorPayments={vendorPayments}
        onClose={() => setSheetModalOpen(false)}
      />
      <BiltyModal open={Boolean(biltyLr)} lr={biltyLr} onClose={() => setBiltyLr(null)} />
      <PodModal
        open={Boolean(podLr)}
        lr={podLr}
        onClose={() => setPodLr(null)}
        onPodUpdated={reloadAll}
      />
    </div>
  );
};

export default TripOverview;
