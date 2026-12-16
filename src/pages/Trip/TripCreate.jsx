import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import Swal from "sweetalert2";
import dayjs from "dayjs";

import {
  FiTruck,
  FiShare2,
  FiMapPin,
  FiLoader,
  FiAlertCircle,
  FiInfo,
  FiCheckCircle,
  FiPlus,
  FiTrash2,
  FiX,
  FiCreditCard,
  FiDroplet,
  FiUserPlus,
  FiFlag,
  FiFileText,
  FiCpu,
  FiArrowLeft,
} from "react-icons/fi";

import { VEHICLES as MASTER_VEHICLES, CITIES as MASTER_CITIES } from "./data/tripMasterData";
import { STATION_NAMES } from "../../utils/locationUtils";
import { getVehicles } from "../Vehicle/vehicleStore";
import { getVendors } from "../CustomerVendor/vendorStore";
import { getCustomers } from "../CustomerVendor/customerStore";
import { getDrivers, addDriver } from "./data/driverStore";
import { getMultiStopRouteInsight } from "./utils/routeCalculator";
import { addTrip, getTripById, updateTrip, generateNextTripId } from "./data/tripStore";
import { getPendingLRs, getLRsByTrip, attachLRsToTrip, detachLRFromTrip } from "../../services/lrStore";
import { seedInitialTripExpenses } from "../../services/expenseStore";
import { recordVendorPayment } from "../../services/accountingStore";
import { getSmartTripRecommendation } from "../../services/aiAssistantService";
import BankSelect from "../../components/Select/BankSelect";
import { isBankPaymentMode } from "../../services/bankStore";
import styles from "./TripCreate.module.css";

let stopIdCounter = 0;
const nextStopId = () => {
  stopIdCounter += 1;
  return `stop-${Date.now()}-${stopIdCounter}`;
};

const EXTRA_CITIES = [
  "Chennai, Tamil Nadu",
  "Coimbatore, Tamil Nadu",
  "Madurai, Tamil Nadu",
  "Salem, Tamil Nadu",
  "Tiruchirappalli, Tamil Nadu",
  "Hosur, Tamil Nadu",
  "Bengaluru, Karnataka",
  "Hyderabad, Telangana",
  "Pune, Maharashtra",
  "Mumbai, Maharashtra",
  "Ahmedabad, Gujarat",
  "Delhi, NCR",
  "Kochi, Kerala",
];

const TripCreate = () => {
  const navigate = useNavigate();
  const { tripId: editTripId } = useParams();
  const [searchParams] = useSearchParams();
  const attachLrParam = searchParams.get("attachLr");

  const existingTrip = useMemo(
    () => (editTripId ? getTripById(editTripId) : null),
    [editTripId]
  );
  const isEditMode = Boolean(editTripId && existingTrip);

  // Available LRs: in Edit mode include LRs already attached to this trip + pending LRs
  const [availableLRs] = useState(() => {
    const pending = getPendingLRs();
    if (!editTripId) return pending;
    const attached = getLRsByTrip(editTripId);
    const map = new Map();
    attached.forEach((l) => map.set(l.id, l));
    pending.forEach((l) => {
      if (!map.has(l.id)) map.set(l.id, l);
    });
    return Array.from(map.values());
  });

  const [selectedLrIds, setSelectedLrIds] = useState(() => {
    if (isEditMode) {
      return getLRsByTrip(editTripId).map((l) => l.id);
    }
    if (!attachLrParam) return [];
    const match = getPendingLRs().find(
      (l) => l.id === attachLrParam || l.lrNumber === attachLrParam
    );
    return match ? [match.id] : [];
  });

  const customers = useMemo(() => getCustomers(), []);
  const vendors = useMemo(() => getVendors(), []);

  // Merge Vehicle store with tripMasterData vehicles so mileage & all regNos are available
  const vehiclesList = useMemo(() => {
    const storeVehs = getVehicles();
    const map = new Map();
    MASTER_VEHICLES.forEach((v) =>
      map.set(v.regNo.replace(/\s+/g, "").toUpperCase(), {
        id: v.id,
        regNo: v.regNo,
        type: v.type,
        mileage: v.mileage || 4.0,
        driverId: v.driverId || "",
      })
    );
    storeVehs.forEach((v) => {
      const reg = v.regNo || v.truckNumber;
      const key = (reg || "").replace(/\s+/g, "").toUpperCase();
      if (!map.has(key)) {
        map.set(key, {
          id: v.id,
          regNo: reg,
          type: v.name || "Heavy Goods Vehicle",
          mileage: 4.0,
          driverId: "",
        });
      }
    });
    return Array.from(map.values());
  }, []);

  const allCities = useMemo(() => {
    const set = new Set([...STATION_NAMES, ...EXTRA_CITIES, ...MASTER_CITIES]);
    availableLRs.forEach((l) => {
      if (l.fromStation) set.add(l.fromStation);
      if (l.toStation) set.add(l.toStation);
    });
    if (existingTrip?.routeFrom) set.add(existingTrip.routeFrom);
    if (existingTrip?.routeTo) set.add(existingTrip.routeTo);
    return Array.from(set);
  }, [availableLRs, existingTrip]);

  const [tripType, setTripType] = useState(() => existingTrip?.tripType || (existingTrip?.category === "Brokerage" ? "brokerage" : "own"));
  const [insight, setInsight] = useState(null);
  const [insightLoading, setInsightLoading] = useState(false);
  const [insightError, setInsightError] = useState(false);
  const [stops, setStops] = useState(() =>
    (existingTrip?.stops || []).map((s) => ({
      id: nextStopId(),
      location: s.location || "",
      type: s.type || "Pickup",
    }))
  );

  // Skip initial auto-overwrites in Edit mode
  const skipFirstLrSyncRef = useRef(isEditMode);
  const skipFirstDriverSyncRef = useRef(isEditMode);
  const skipFirstVendorSyncRef = useRef(isEditMode);

  // Quick Add Driver Modal
  const [drivers, setDrivers] = useState(getDrivers());
  const [driverModalOpen, setDriverModalOpen] = useState(false);
  const [newDriverName, setNewDriverName] = useState("");
  const [newDriverPhone, setNewDriverPhone] = useState("");
  const [vendorAdvMode, setVendorAdvMode] = useState("Bank (NEFT/RTGS)");
  const [vendorAdvBankId, setVendorAdvBankId] = useState("");
  const [vendorAdvBankName, setVendorAdvBankName] = useState("");

  const matchedVehicleId = useMemo(() => {
    if (!existingTrip) return "";
    if (existingTrip.vehicleId && vehiclesList.some((v) => v.id === existingTrip.vehicleId)) {
      return existingTrip.vehicleId;
    }
    const norm = (existingTrip.vehicle || "").replace(/\s+/g, "").toUpperCase();
    return vehiclesList.find((v) => v.regNo.replace(/\s+/g, "").toUpperCase() === norm)?.id || "";
  }, [existingTrip, vehiclesList]);

  const { register, handleSubmit, watch, setValue } = useForm({
    defaultValues: {
      tripDate: existingTrip?.date || dayjs().format("YYYY-MM-DD"),
      vehicleId: matchedVehicleId,
      driverId: existingTrip?.driverId || "",
      vendorId: existingTrip?.vendorId || "",
      vendorVehicleNo: existingTrip?.category === "Brokerage" ? existingTrip?.vehicle || "" : "",
      vendorPhone: existingTrip?.vendorPhone || existingTrip?.driverPhone || "",
      routeFrom: existingTrip?.routeFrom || "",
      routeTo: existingTrip?.routeTo || "",
      route: existingTrip?.route || "",
      customerName: existingTrip?.customer || "",
      freightAmount: existingTrip?.freight ?? "",
      advanceReceived: existingTrip?.advanceReceived ?? "0",
      fuelCost: existingTrip?.expenses?.fuelCost ?? "",
      driverBata: existingTrip?.expenses?.driverBata ?? "1200",
      tollExpense: existingTrip?.expenses?.tollExpense ?? "",
      loadingUnloading: existingTrip?.expenses?.loadingUnloading ?? "0",
      otherExpense: existingTrip?.expenses?.otherExpense ?? "0",
      vendorFreightAmount: existingTrip?.vendorHire?.vendorFreight ?? "",
      vendorAdvance: existingTrip?.vendorHire?.vendorAdvance ?? "0",
      vendorTdsRate: String(existingTrip?.vendorHire?.tdsRate ?? "1"),
      pushToDriverApp: existingTrip?.pushToDriverApp ?? true,
      notes: existingTrip?.notes || "",
    },
  });

  const routeFrom = watch("routeFrom");
  const routeTo = watch("routeTo");
  const vehicleId = watch("vehicleId");
  const vendorId = watch("vendorId");
  const freightAmount = Number(watch("freightAmount")) || 0;
  const advanceReceived = Number(watch("advanceReceived")) || 0;
  const fuelCost = Number(watch("fuelCost")) || 0;
  const driverBata = Number(watch("driverBata")) || 0;
  const tollExpense = Number(watch("tollExpense")) || 0;
  const loadingUnloading = Number(watch("loadingUnloading")) || 0;
  const otherExpense = Number(watch("otherExpense")) || 0;
  const vendorFreightAmount = Number(watch("vendorFreightAmount")) || 0;
  const vendorAdvance = Number(watch("vendorAdvance")) || 0;
  const vendorTdsRate = Number(watch("vendorTdsRate")) || 0;

  const selectedLRs = useMemo(
    () => availableLRs.filter((lr) => selectedLrIds.includes(lr.id)),
    [availableLRs, selectedLrIds]
  );

  // Sync LR aggregate values when selected LRs change
  useEffect(() => {
    if (skipFirstLrSyncRef.current) {
      skipFirstLrSyncRef.current = false;
      return;
    }
    if (selectedLRs.length === 0) return;

    const first = selectedLRs[0];
    const last = selectedLRs[selectedLRs.length - 1];
    setValue("routeFrom", first.fromStation);
    setValue("routeTo", last.toStation);

    const totalFreight = selectedLRs.reduce((s, l) => s + (Number(l.freight) || 0), 0);
    const totalAdv = selectedLRs.reduce((s, l) => s + (Number(l.advanceAmount) || 0), 0);
    setValue("freightAmount", totalFreight);
    setValue("advanceReceived", totalAdv);

    const uniqueParties = Array.from(new Set(selectedLRs.map((l) => l.partyName)));
    setValue(
      "customerName",
      uniqueParties.length === 1 ? uniqueParties[0] : `${uniqueParties[0]} (+${uniqueParties.length - 1} more)`
    );

    // If multi-LR with intermediate stops, build stops automatically
    if (selectedLRs.length > 1) {
      const midStations = [];
      selectedLRs.forEach((l, idx) => {
        if (idx > 0 && l.fromStation !== first.fromStation) {
          midStations.push({ id: nextStopId(), location: l.fromStation, type: "Pickup" });
        }
        if (idx < selectedLRs.length - 1 && l.toStation !== last.toStation) {
          midStations.push({ id: nextStopId(), location: l.toStation, type: "Drop" });
        }
      });
      if (midStations.length > 0) setStops(midStations);
    }
  }, [selectedLRs, setValue]);

  // Truck -> auto-fill regular driver
  useEffect(() => {
    if (skipFirstDriverSyncRef.current) {
      skipFirstDriverSyncRef.current = false;
      return;
    }
    if (tripType !== "own" || !vehicleId) return;
    const veh = vehiclesList.find((v) => v.id === vehicleId);
    if (veh?.driverId) {
      setValue("driverId", veh.driverId, { shouldDirty: true });
    }
  }, [vehicleId, tripType, vehiclesList, setValue]);

  // Vendor -> auto-fill vendor vehicle & phone
  useEffect(() => {
    if (skipFirstVendorSyncRef.current) {
      skipFirstVendorSyncRef.current = false;
      return;
    }
    if (tripType !== "brokerage" || !vendorId) return;
    const ven = vendors.find((v) => v.id === vendorId);
    if (ven) {
      setValue("vendorVehicleNo", ven.vehicles?.[0]?.vehicleNo || ven.vehicleNo || "");
      setValue("vendorPhone", ven.phone || "");
    }
  }, [vendorId, tripType, vendors, setValue]);

  const routeWaypoints = useMemo(
    () => [routeFrom, ...stops.map((s) => s.location), routeTo].filter(Boolean),
    [routeFrom, routeTo, stops]
  );

  // Enrich waypoints with exact LR loading/unloading coordinates when available
  const richRouteWaypoints = useMemo(() => {
    const resolveForStation = (station, idx, total) => {
      if (!station) return null;
      if (selectedLRs.length > 0) {
        if (idx === 0) {
          const first = selectedLRs[0];
          if (first.fromStation === station && first.fromLocation) return first.fromLocation;
        }
        if (idx === total - 1) {
          const last = selectedLRs[selectedLRs.length - 1];
          if (last.toStation === station && last.toLocation) return last.toLocation;
        }
        const matchFrom = selectedLRs.find((l) => l.fromStation === station && l.fromLocation);
        if (matchFrom) return matchFrom.fromLocation;
        const matchTo = selectedLRs.find((l) => l.toStation === station && l.toLocation);
        if (matchTo) return matchTo.toLocation;
      }
      return station;
    };
    return routeWaypoints.map((pt, idx) => resolveForStation(pt, idx, routeWaypoints.length)).filter(Boolean);
  }, [routeWaypoints, selectedLRs]);

  const routeAutoFilled = useRef(true);
  useEffect(() => {
    if (routeWaypoints.length >= 2 && routeAutoFilled.current) {
      setValue("route", routeWaypoints.join(" → "));
    }
  }, [routeWaypoints, setValue]);

  // Route calculator
  useEffect(() => {
    const readyForOwn = tripType === "own" && routeFrom && routeTo && vehicleId;
    const readyForBrokerage = tripType === "brokerage" && routeFrom && routeTo;
    if (!readyForOwn && !readyForBrokerage) {
      setInsight(null);
      return;
    }

    let cancelled = false;
    const vehicle = tripType === "own" ? vehiclesList.find((v) => v.id === vehicleId) : null;
    setInsightLoading(true);
    setInsightError(false);

    getMultiStopRouteInsight(richRouteWaypoints, vehicle)
      .then((data) => {
        if (!cancelled) setInsight(data);
      })
      .catch(() => {
        if (!cancelled) setInsightError(true);
      })
      .finally(() => {
        if (!cancelled) setInsightLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [tripType, routeFrom, routeTo, vehicleId, richRouteWaypoints, vehiclesList]);

  const applyInsightToForm = () => {
    if (!insight || tripType !== "own") return;
    setValue("fuelCost", insight.estimatedFuelCost, { shouldDirty: true });
    setValue("tollExpense", insight.tollCost, { shouldDirty: true });
  };

  const toggleSelectLr = (id) => {
    const target = availableLRs.find((l) => l.id === id);
    if (selectedLrIds.includes(id) && target?.status === "Bill Raised") {
      Swal.fire({
        icon: "warning",
        title: "Cannot Detach Billed LR",
        text: `LR ${target.lrNumber} is already billed (${target.invoiceNo}). Cancel/edit the invoice first.`,
        confirmButtonColor: "var(--fg-sky-700)",
      });
      return;
    }
    setSelectedLrIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const addStop = () =>
    setStops((prev) => [...prev, { id: nextStopId(), location: "", type: "Pickup" }]);
  const updateStop = (id, field, value) =>
    setStops((prev) => prev.map((s) => (s.id === id ? { ...s, [field]: value } : s)));
  const removeStop = (id) => setStops((prev) => prev.filter((s) => s.id !== id));

  const saveNewDriver = () => {
    if (!newDriverName.trim() || !newDriverPhone.trim()) {
      Swal.fire({ icon: "warning", title: "Name & phone required", confirmButtonColor: "var(--fg-sky-700)" });
      return;
    }
    const created = addDriver({ name: newDriverName.trim(), phone: newDriverPhone.trim() });
    setDrivers(getDrivers());
    setValue("driverId", created.id, { shouldDirty: true });
    setDriverModalOpen(false);
    setNewDriverName("");
    setNewDriverPhone("");
  };

  // Totals & AI Recommendation
  const totalWeightTon = selectedLRs.reduce((s, l) => s + (Number(l.totalWeight) || 0), 0);
  const totalPackages = selectedLRs.reduce((s, l) => s + (Number(l.totalQty) || 0), 0);

  const vendorTdsAmount = Math.round((vendorFreightAmount * vendorTdsRate) / 100);
  const vendorBalancePayable = Math.max(vendorFreightAmount - vendorTdsAmount - vendorAdvance, 0);

  const totalTripExpense =
    tripType === "own"
      ? fuelCost + driverBata + tollExpense + loadingUnloading + otherExpense
      : vendorFreightAmount;
  const tripProfit = freightAmount - totalTripExpense;
  const profitMargin = freightAmount > 0 ? ((tripProfit / freightAmount) * 100).toFixed(1) : "0.0";

  const aiRecommendation = useMemo(
    () =>
      getSmartTripRecommendation({
        totalWeightTon,
        fromStation: routeFrom,
        toStation: routeTo,
      }),
    [totalWeightTon, routeFrom, routeTo]
  );

  const onSubmit = (data) => {
    const isOwn = tripType === "own";
    const selectedVehicle = vehiclesList.find((v) => v.id === data.vehicleId);
    const selectedDriver = drivers.find((d) => d.id === data.driverId);
    const selectedVendor = vendors.find((v) => v.id === data.vendorId);

    if (selectedLrIds.length === 0) {
      Swal.fire({
        icon: "warning",
        title: "Attach at least 1 LR",
        text: "Please select one or more pending LRs (Bilty) to dispatch this trip.",
        confirmButtonColor: "var(--fg-sky-700)",
      });
      return;
    }
    if (isOwn && (!data.vehicleId || !data.driverId)) {
      Swal.fire({
        icon: "warning",
        title: "Truck & Driver Required",
        text: "Please select both an Own Fleet truck and driver.",
        confirmButtonColor: "var(--fg-sky-700)",
      });
      return;
    }
    if (!isOwn && (!data.vendorId || vendorFreightAmount <= 0)) {
      Swal.fire({
        icon: "warning",
        title: "Vendor & Hire Freight Required",
        text: "Please select a transport vendor and enter the agreed lorry hire amount.",
        confirmButtonColor: "var(--fg-sky-700)",
      });
      return;
    }

    const tripId = isEditMode ? existingTrip.id : generateNextTripId();
    const finalRoute =
      data.route || routeWaypoints.join(" → ") || `${data.routeFrom} → ${data.routeTo}`;
    const vehicleRegNo = isOwn
      ? selectedVehicle?.regNo || existingTrip?.vehicle || "—"
      : data.vendorVehicleNo?.trim().toUpperCase() || "Market Vehicle";

    const existingVendorPaid = isEditMode
      ? Number(existingTrip?.vendorHire?.vendorPaid ?? vendorAdvance)
      : vendorAdvance;
    const nextVendorBalance = Math.max(vendorFreightAmount - vendorTdsAmount - existingVendorPaid, 0);

    const tripPayload = {
      id: tripId,
      date: data.tripDate || dayjs().format("YYYY-MM-DD"),
      category: isOwn ? "Own Truck" : "Brokerage",
      tripType,
      lrIds: selectedLrIds,
      route: finalRoute,
      routeFrom: data.routeFrom,
      routeTo: data.routeTo,
      stops: stops.filter((s) => s.location).map((s) => ({ location: s.location, type: s.type })),
      vehicle: vehicleRegNo,
      vehicleId: isOwn ? data.vehicleId : null,
      driverId: isOwn ? data.driverId : null,
      driverOrVendor: isOwn ? selectedDriver?.name || "—" : selectedVendor?.companyName || "—",
      driverPhone: isOwn ? selectedDriver?.phone || "—" : data.vendorPhone || selectedVendor?.phone || "—",
      vendorId: isOwn ? null : data.vendorId,
      vendorName: isOwn ? null : selectedVendor?.companyName || "—",
      vendorPhone: isOwn ? null : data.vendorPhone || selectedVendor?.phone || "—",
      customer: data.customerName || selectedLRs[0]?.partyName || "Party",
      totalWeightTon: Number(totalWeightTon.toFixed(2)),
      totalPackages,
      distanceKm: insight?.distanceKm || existingTrip?.distanceKm || 0,
      freight: freightAmount,
      advanceReceived,
      expenses: isOwn
        ? {
            fuelCost,
            tollExpense,
            driverBata,
            loadingUnloading,
            otherExpense,
          }
        : null,
      vendorHire: !isOwn
        ? {
            vendorFreight: vendorFreightAmount,
            vendorAdvance,
            tdsRate: vendorTdsRate,
            tdsAmount: vendorTdsAmount,
            vendorPaid: existingVendorPaid,
            vendorBalance: nextVendorBalance,
          }
        : null,
      totalExpense: totalTripExpense,
      profit: tripProfit,
      status: isEditMode ? existingTrip.status : "In Transit",
      pushToDriverApp: Boolean(isOwn && data.pushToDriverApp),
      notes: data.notes || "",
    };

    if (isEditMode) {
      const prevLrIds = existingTrip.lrIds || [];
      prevLrIds
        .filter((id) => !selectedLrIds.includes(id))
        .forEach((removedId) => detachLRFromTrip(removedId));

      updateTrip(tripId, tripPayload);

      attachLRsToTrip(selectedLrIds, {
        tripId,
        vehicleNo: vehicleRegNo,
        driverName: tripPayload.driverOrVendor,
        driverPhone: tripPayload.driverPhone,
        vendorId: tripPayload.vendorId,
        vendorName: tripPayload.vendorName,
        category: tripPayload.category,
      });

      Swal.fire({
        icon: "success",
        title: `Trip ${tripId} Updated`,
        text: "Trip details, vehicle/vendor assignment & linked LRs synced.",
        confirmButtonColor: "var(--fg-sky-700)",
        timer: 1600,
        showConfirmButton: false,
      });
      navigate(`/trips/${tripId}`);
      return;
    }

    addTrip(tripPayload);

    // Link all selected LRs to this Trip & update their status/vehicle
    attachLRsToTrip(selectedLrIds, {
      tripId,
      vehicleNo: vehicleRegNo,
      driverName: tripPayload.driverOrVendor,
      driverPhone: tripPayload.driverPhone,
      vendorId: tripPayload.vendorId,
      vendorName: tripPayload.vendorName,
      category: tripPayload.category,
      status: "In Transit",
    });

    // Seed Expenses / Vendor Advance into unified financial stores
    if (isOwn) {
      seedInitialTripExpenses(tripPayload);
    } else if (vendorAdvance > 0) {
      const bankRouted = isBankPaymentMode(vendorAdvMode);
      recordVendorPayment({
        tripId,
        vendorId: tripPayload.vendorId,
        vendorName: tripPayload.vendorName,
        amount: vendorAdvance,
        paymentMode: vendorAdvMode,
        bankAccountId: bankRouted ? vendorAdvBankId : null,
        bankAccountName: bankRouted ? vendorAdvBankName : "",
        notes: `Dispatch advance for ${tripId} (${vehicleRegNo})`,
        date: tripPayload.date,
        type: "Advance",
      });
    }

    Swal.fire({
      icon: "success",
      title: `Trip ${tripId} Dispatched`,
      text: `${selectedLrIds.length} LR(s) assigned and synced across Driver App & Accounts.`,
      confirmButtonColor: "var(--fg-sky-700)",
      timer: 1800,
      showConfirmButton: false,
    });

    navigate(`/trips/${tripId}`);
  };

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
        <div>
          <h3>{isEditMode ? `Edit Trip (${existingTrip.id})` : "Create Verified Trip (Against LR)"}</h3>
          <p>
            {isEditMode
              ? "Update truck, driver/vendor, route, attached LRs, or brokerage hire terms"
              : "Select booked LRs, choose Own Fleet or Brokerage truck, and lock trip P&L"}
          </p>
        </div>
        <button
          type="button"
          className={styles.cancelBtn}
          onClick={() => navigate(isEditMode ? `/trips/${existingTrip.id}` : "/trips/fleet")}
          style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
        >
          <FiArrowLeft size={14} /> {isEditMode ? "Back to Trip Overview" : "Back to Trips"}
        </button>
      </div>

      <form className={styles.layout} onSubmit={handleSubmit(onSubmit)}>
        {/* ================= LEFT — Form ================= */}
        <div className={styles.formCol}>
          {/* ---------- STEP 1: SELECT PENDING LRs ---------- */}
          <div className={styles.lrAttachSection}>
            <div className={styles.lrAttachHeader}>
              <h4 className={styles.lrAttachTitle}>
                <FiFileText size={16} /> 1. {isEditMode ? "Attached & Pending LRs" : "Select Pending LRs (Bilty) to Dispatch"} ({selectedLrIds.length} selected)
              </h4>
              <button
                type="button"
                className={styles.addInvoiceRowBtn}
                onClick={() => navigate("/lr/new")}
              >
                <FiPlus size={14} /> + Book New LR
              </button>
            </div>

            {availableLRs.length === 0 ? (
              <div className={styles.emptyPendingBox}>
                <span>No unassigned pending LRs available. Book an LR first to create a trip against it.</span>
                <button
                  type="button"
                  className={styles.submitBtn}
                  onClick={() => navigate("/lr/new")}
                >
                  Create LR / Bilty &rarr;
                </button>
              </div>
            ) : (
              <div className={styles.lrGrid}>
                {availableLRs.map((lr) => {
                  const isSelected = selectedLrIds.includes(lr.id);
                  return (
                    <div
                      key={lr.id}
                      className={`${styles.lrSelectCard} ${isSelected ? styles.lrSelectCardActive : ""}`}
                      onClick={() => toggleSelectLr(lr.id)}
                    >
                      <div className={styles.lrCardTop}>
                        <strong>{lr.lrNumber} {lr.status === "Bill Raised" ? "(Billed)" : ""}</strong>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {}}
                        />
                      </div>
                      <div className={styles.lrCardParty}>{lr.partyName}</div>
                      <div className={styles.lrCardRoute}>
                        {lr.fromStation.split(",")[0]} &rarr; {lr.toStation.split(",")[0]}
                      </div>
                      <div className={styles.lrCardMeta}>
                        <span>{lr.totalWeight || 0} TON ({lr.totalQty || 0} {lr.qtyUnit})</span>
                        <strong>₹{(lr.freight || 0).toLocaleString("en-IN")}</strong>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* ---------- AI DISPATCH RECOMMENDATION ---------- */}
          {selectedLrIds.length > 0 && (
            <div className={styles.aiRecommendBanner}>
              <div className={styles.aiRecommendText}>
                <strong>
                  <FiCpu size={13} style={{ marginRight: 5, verticalAlign: "middle" }} />
                  {aiRecommendation.title} (Est. Margin: {aiRecommendation.expectedMarginPct})
                </strong>
                <p>{aiRecommendation.reason}</p>
              </div>
              <button
                type="button"
                className={styles.aiApplyBtn}
                onClick={() => setTripType(aiRecommendation.mode)}
              >
                Use {aiRecommendation.mode === "own" ? "Own Fleet" : "Brokerage"}
              </button>
            </div>
          )}

          {/* ---------- STEP 2: TRIP TYPE ---------- */}
          <div className={styles.typeRow}>
            <button
              type="button"
              className={`${styles.typeCard} ${tripType === "own" ? styles.typeCardActive : ""}`}
              onClick={() => setTripType("own")}
            >
              <span className={styles.typeIcon}>
                <FiTruck size={18} />
              </span>
              <span>
                <span className={styles.typeTitle}>Own Fleet Trip</span>
                <span className={styles.typeHint}>My truck &amp; driver — track fuel, toll &amp; bata</span>
              </span>
            </button>

            <button
              type="button"
              className={`${styles.typeCard} ${tripType === "brokerage" ? styles.typeCardActive : ""}`}
              onClick={() => setTripType("brokerage")}
            >
              <span className={styles.typeIcon}>
                <FiShare2 size={18} />
              </span>
              <span>
                <span className={styles.typeTitle}>Brokerage / Market Lorry</span>
                <span className={styles.typeHint}>Hired vendor truck — earn commission spread</span>
              </span>
            </button>
          </div>

          {/* ---------- DATE + VEHICLE / VENDOR ---------- */}
          <div className={styles.fieldRow}>
            <div className={styles.field}>
              <label className={styles.label}>
                Dispatch Date <span className={styles.required}>*</span>
              </label>
              <input type="date" className={styles.input} {...register("tripDate", { required: true })} />
            </div>

            {tripType === "own" ? (
              <div className={styles.field}>
                <label className={styles.label}>
                  Own Fleet Truck <span className={styles.required}>*</span>
                </label>
                <select className={styles.input} {...register("vehicleId")}>
                  <option value="">Select own truck</option>
                  {vehiclesList.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.regNo} — {v.type}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className={styles.field}>
                <label className={styles.label}>
                  Transport Vendor / Broker <span className={styles.required}>*</span>
                </label>
                <select className={styles.input} {...register("vendorId")}>
                  <option value="">Select vendor</option>
                  {vendors.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.companyName} ({v.phone})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {tripType === "own" ? (
            <div className={styles.fieldRow}>
              <div className={styles.field}>
                <label className={styles.label}>
                  Assigned Driver <span className={styles.required}>*</span>
                </label>
                <div className={styles.selectWithAdd}>
                  <select className={styles.input} {...register("driverId")}>
                    <option value="">Select driver</option>
                    {drivers.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} — {d.phone}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className={styles.inlineAddBtn}
                    onClick={() => setDriverModalOpen(true)}
                    title="Add new driver"
                  >
                    <FiUserPlus size={15} />
                  </button>
                </div>
              </div>
              <div className={styles.field}>
                <label className={styles.label}>Billed Party Summary</label>
                <input
                  type="text"
                  className={styles.input}
                  placeholder="Auto-filled from LRs"
                  {...register("customerName")}
                />
              </div>
            </div>
          ) : (
            <div className={styles.fieldRow}>
              <div className={styles.field}>
                <label className={styles.label}>Hired Lorry Reg No.</label>
                <input
                  type="text"
                  className={styles.input}
                  placeholder="e.g. TN28AB4455"
                  {...register("vendorVehicleNo")}
                />
              </div>
              <div className={styles.field}>
                <label className={styles.label}>Vendor / Driver Phone</label>
                <input
                  type="text"
                  className={styles.input}
                  placeholder="10-digit mobile"
                  {...register("vendorPhone")}
                />
              </div>
            </div>
          )}

          {tripType === "own" && (
            <label className={styles.toggleRow}>
              <div>
                <p className={styles.toggleLabel}>Push Trip &amp; LRs to Driver Mobile App</p>
                <p className={styles.hint}>Driver receives pickup/delivery addresses, E-Way Bill &amp; POD upload button</p>
              </div>
              <input type="checkbox" {...register("pushToDriverApp")} />
            </label>
          )}

          {/* ---------- TRIP ROUTE ---------- */}
          <div className={styles.sectionDivider}>
            <span>Route &amp; Intermediate Stops</span>
          </div>

          <div className={styles.fieldRow}>
            <div className={styles.field}>
              <label className={styles.label}>
                Origin Station <span className={styles.required}>*</span>
              </label>
              <select className={styles.input} {...register("routeFrom", { required: true })}>
                <option value="">Select origin</option>
                {allCities.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className={styles.field}>
              <label className={styles.label}>
                Destination Station <span className={styles.required}>*</span>
              </label>
              <select className={styles.input} {...register("routeTo", { required: true })}>
                <option value="">Select destination</option>
                {allCities.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div className={styles.stopsSection}>
            <div className={styles.invoiceMultiHeader}>
              <div>
                <p className={styles.invoiceMultiTitle}>Intermediate Stops (Optional)</p>
                <p className={styles.hint}>Auto-populated for multi-LR trips; distance &amp; tolls recalculate automatically</p>
              </div>
              <button type="button" className={styles.addInvoiceRowBtn} onClick={addStop}>
                <FiPlus size={14} /> Add Stop
              </button>
            </div>

            {stops.length > 0 && (
              <div className={styles.stopsList}>
                {stops.map((stop, index) => (
                  <div key={stop.id} className={styles.stopRow}>
                    <span className={styles.stopIndex}>{index + 1}</span>
                    <select
                      className={styles.input}
                      value={stop.location}
                      onChange={(e) => updateStop(stop.id, "location", e.target.value)}
                    >
                      <option value="">Select stop location</option>
                      {allCities.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                    <select
                      className={styles.input}
                      value={stop.type}
                      onChange={(e) => updateStop(stop.id, "type", e.target.value)}
                    >
                      <option value="Pickup">Pickup</option>
                      <option value="Drop">Drop</option>
                      <option value="Transit">Transit</option>
                    </select>
                    <button
                      type="button"
                      className={styles.stopRemoveBtn}
                      onClick={() => removeStop(stop.id)}
                    >
                      <FiTrash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ---------- REVENUE & ACTUAL COST BREAKDOWN ---------- */}
          <div className={styles.sectionDivider}>
            <span>Freight Revenue &amp; {tripType === "own" ? "Own Fleet Cost" : "Brokerage Hire"}</span>
          </div>

          <div className={styles.fieldRow}>
            <div className={styles.field}>
              <label className={styles.label}>Total LR Freight Revenue (₹)</label>
              <div className={styles.currencyInput}>
                <span>₹</span>
                <input type="number" className={styles.input} {...register("freightAmount")} />
              </div>
              <p className={styles.hint}>Sum of {selectedLrIds.length} attached LR(s) ({totalWeightTon.toFixed(2)} TON)</p>
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Party Advance Already Received (₹)</label>
              <div className={styles.currencyInput}>
                <span>₹</span>
                <input type="number" className={styles.input} {...register("advanceReceived")} />
              </div>
            </div>
          </div>

          {tripType === "own" ? (
            <>
              <div className={styles.fieldRow}>
                <div className={styles.field}>
                  <label className={styles.label}>Diesel / Fuel Cost (₹)</label>
                  <div className={styles.currencyInput}>
                    <span>₹</span>
                    <input type="number" min="0" className={styles.input} {...register("fuelCost")} />
                  </div>
                </div>
                <div className={styles.field}>
                  <label className={styles.label}>Toll / FASTag Cost (₹)</label>
                  <div className={styles.currencyInput}>
                    <span>₹</span>
                    <input type="number" min="0" className={styles.input} {...register("tollExpense")} />
                  </div>
                </div>
              </div>

              <div className={styles.fieldRow}>
                <div className={styles.field}>
                  <label className={styles.label}>Driver Bata / Allowance (₹)</label>
                  <div className={styles.currencyInput}>
                    <span>₹</span>
                    <input type="number" min="0" className={styles.input} {...register("driverBata")} />
                  </div>
                </div>
                <div className={styles.field}>
                  <label className={styles.label}>Loading / Unloading / Other (₹)</label>
                  <div className={styles.currencyInput}>
                    <span>₹</span>
                    <input type="number" min="0" className={styles.input} {...register("loadingUnloading")} />
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className={styles.fieldRow}>
                <div className={styles.field}>
                  <label className={styles.label}>
                    Vendor Lorry Hire Freight (₹) <span className={styles.required}>*</span>
                  </label>
                  <div className={styles.currencyInput}>
                    <span>₹</span>
                    <input type="number" min="0" className={styles.input} placeholder="e.g. 52000" {...register("vendorFreightAmount")} />
                  </div>
                </div>
                <div className={styles.field}>
                  <label className={styles.label}>Advance Paid to Vendor (₹)</label>
                  <div className={styles.currencyInput}>
                    <span>₹</span>
                    <input type="number" min="0" className={styles.input} {...register("vendorAdvance")} />
                  </div>
                </div>
              </div>

              <div className={styles.fieldRow}>
                <div className={styles.field}>
                  <label className={styles.label}>Vendor TDS Rate (u/s 194C)</label>
                  <select className={styles.input} {...register("vendorTdsRate")}>
                    <option value="1">1% — Individual / Transporter</option>
                    <option value="2">2% — Company / Firm</option>
                    <option value="0">0% — Declaration Submitted</option>
                  </select>
                </div>
                <div className={styles.field}>
                  <label className={styles.label}>Net Balance Payable to Vendor (₹)</label>
                  <div className={styles.currencyInput}>
                    <span>₹</span>
                    <input type="number" className={styles.input} value={vendorBalancePayable} readOnly />
                  </div>
                  <p className={styles.hint}>Hire − {vendorTdsRate}% TDS (₹{vendorTdsAmount}) − Advance</p>
                </div>
              </div>

              {!isEditMode && vendorAdvance > 0 && (
                <div className={styles.fieldRow}>
                  <div className={styles.field}>
                    <label className={styles.label}>Vendor Advance Payment Mode</label>
                    <select
                      className={styles.input}
                      value={vendorAdvMode}
                      onChange={(e) => setVendorAdvMode(e.target.value)}
                    >
                      <option value="Bank (NEFT/RTGS)">Bank (NEFT/RTGS)</option>
                      <option value="UPI / IMPS">UPI / IMPS</option>
                      <option value="Cash">Cash</option>
                      <option value="Cheque">Cheque</option>
                    </select>
                  </div>
                  {isBankPaymentMode(vendorAdvMode) && (
                    <div className={styles.field}>
                      <BankSelect
                        flowType="out"
                        label="Debit Advance From Bank"
                        value={vendorAdvBankId}
                        amount={vendorAdvance}
                        onChange={(id, name) => {
                          setVendorAdvBankId(id);
                          setVendorAdvBankName(name);
                        }}
                      />
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* ---------- PROFITABILITY PREVIEW ---------- */}
          <div className={styles.summaryBox}>
            <div className={styles.summaryRow}>
              <span>Total LR Freight Revenue</span>
              <span>₹{freightAmount.toLocaleString("en-IN")}</span>
            </div>
            <div className={styles.summaryRow}>
              <span>{tripType === "own" ? "Total Running Expense (Fuel + Toll + Bata + Hamali)" : "Vendor Lorry Hire Payable"}</span>
              <span>₹{totalTripExpense.toLocaleString("en-IN")}</span>
            </div>
            <div className={styles.summaryDivider} />
            <div className={styles.summaryTotalRow}>
              <span>
                {tripType === "own" ? "Net Trip Profit" : "Brokerage Spread Profit"}
                <em> {profitMargin}% Margin</em>
              </span>
              <span className={tripProfit < 0 ? styles.profitNegative : ""}>
                ₹{tripProfit.toLocaleString("en-IN")}
              </span>
            </div>
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Dispatch Notes</label>
            <textarea
              className={styles.textarea}
              rows={2}
              placeholder="Special highway instructions, weighbridge notes, seal no..."
              {...register("notes")}
            />
          </div>

          <div className={styles.formActions}>
            <button
              type="button"
              className={styles.cancelBtn}
              onClick={() => navigate(isEditMode ? `/trips/${existingTrip.id}` : "/trips/fleet")}
            >
              Cancel
            </button>
            <button type="submit" className={styles.submitBtn}>
              {isEditMode ? "Save Trip Changes" : "Verify & Dispatch Trip →"}
            </button>
          </div>
        </div>

        {/* ================= RIGHT — Route Calculator ================= */}
        <aside className={styles.calcCol}>
          <div className={styles.calcCard}>
            <div className={styles.calcHeading}>
              <FiMapPin size={15} />
              Route &amp; Toll Estimator
            </div>

            {!routeFrom || !routeTo ? (
              <div className={styles.calcEmpty}>
                <FiInfo size={16} />
                <p>Select pending LR(s) or choose Origin &amp; Destination to compute distance, tolls &amp; diesel cost.</p>
              </div>
            ) : insightLoading ? (
              <div className={styles.calcLoading}>
                <FiLoader className={styles.spinIcon} size={16} />
                Calculating route, toll plazas and diesel cost...
              </div>
            ) : insightError ? (
              <div className={styles.calcError}>
                <FiAlertCircle size={16} />
                Couldn't calculate this route.
              </div>
            ) : insight ? (
              <>
                <div className={styles.routeMapWrap}>
                  <div className={styles.routeMapDistanceTotal}>
                    {insight.distanceKm} km total
                    {insight.estimatedDurationHrs ? ` · ~${insight.estimatedDurationHrs}h` : ""}
                  </div>
                  <div className={styles.routeMap}>
                    {routeWaypoints.map((point, idx) => (
                      <React.Fragment key={`${point}-${idx}`}>
                        <div className={styles.routeMapPoint}>
                          <span
                            className={
                              idx === 0
                                ? styles.routeDotFrom
                                : idx === routeWaypoints.length - 1
                                ? styles.routeDotTo
                                : styles.routeDotStop
                            }
                          />
                          <span className={styles.routeMapLabel}>{point.split(",")[0]}</span>
                        </div>
                        {idx < routeWaypoints.length - 1 && (
                          <div className={styles.routeMapLine}>
                            {idx === 0 && <FiTruck size={12} className={styles.routeMapTruck} />}
                          </div>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                  {stops.filter((s) => s.location).length > 0 && (
                    <p className={styles.routeMapStopsNote}>
                      <FiFlag size={11} /> Includes {stops.filter((s) => s.location).length} stop(s)
                    </p>
                  )}
                  <p className={styles.routeMapStopsNote} style={{ color: "var(--fg-blue-500)", fontWeight: 600 }}>
                    {insight.calculationMethod === "gps"
                      ? "Calculated via Exact Gate GPS"
                      : insight.calculationMethod === "gps_partial"
                      ? "Calculated via Mixed Gate GPS + Hub"
                      : insight.calculationMethod === "lane_table"
                      ? "Calculated via Highway Lane Table"
                      : insight.calculationMethod === "hub_coords"
                      ? "Calculated via Hub Coordinates"
                      : "Estimated Highway Distance"}
                  </p>
                </div>

                <div className={styles.calcStatGrid}>
                  <div className={styles.calcStatChip}>
                    <FiMapPin size={15} />
                    <div>
                      <span>Distance</span>
                      <strong>{insight.distanceKm} km</strong>
                    </div>
                  </div>
                  <div className={styles.calcStatChip}>
                    <FiCreditCard size={15} />
                    <div>
                      <span>Toll plazas</span>
                      <strong>{insight.tollPlazaCount}</strong>
                    </div>
                  </div>
                  <div className={styles.calcStatChip}>
                    <FiCreditCard size={15} />
                    <div>
                      <span>Toll cost</span>
                      <strong>₹{insight.tollCost.toLocaleString("en-IN")}</strong>
                    </div>
                  </div>
                  <div className={styles.calcStatChip}>
                    <FiDroplet size={15} />
                    <div>
                      <span>Diesel / L</span>
                      <strong>₹{insight.dieselPricePerLitre.toFixed(2)}</strong>
                    </div>
                  </div>
                  <div className={`${styles.calcStatChip} ${styles.calcStatChipWide}`}>
                    <FiDroplet size={15} />
                    <div>
                      <span>Estimated fuel cost</span>
                      <strong>₹{insight.estimatedFuelCost.toLocaleString("en-IN")}</strong>
                    </div>
                  </div>
                </div>

                <div className={styles.calcTotalBanner}>
                  <span>Estimated Direct Cost</span>
                  <strong>₹{insight.estimatedTotalExpense.toLocaleString("en-IN")}</strong>
                </div>

                {tripType === "own" && (
                  <button type="button" className={styles.applyBtn} onClick={applyInsightToForm}>
                    <FiCheckCircle size={14} />
                    Apply to Fuel &amp; Toll Fields
                  </button>
                )}
              </>
            ) : (
              <div className={styles.calcEmpty}>
                <FiInfo size={16} />
                <p>Select a truck to compute vehicle-specific fuel cost.</p>
              </div>
            )}
          </div>
        </aside>
      </form>

      {/* Add Driver Modal */}
      {driverModalOpen && (
        <div className={styles.modalOverlay} onClick={() => setDriverModalOpen(false)}>
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <div>
                <h4>Add Driver</h4>
                <p className={styles.hint}>Instantly available for dispatch</p>
              </div>
              <button type="button" className={styles.modalCloseBtn} onClick={() => setDriverModalOpen(false)}>
                <FiX size={18} />
              </button>
            </div>
            <div className={styles.modalBody}>
              <div className={styles.field}>
                <label className={styles.label}>Driver Name *</label>
                <input className={styles.input} value={newDriverName} onChange={(e) => setNewDriverName(e.target.value)} />
              </div>
              <div className={styles.field}>
                <label className={styles.label}>Phone Number *</label>
                <input className={styles.input} value={newDriverPhone} onChange={(e) => setNewDriverPhone(e.target.value)} />
              </div>
            </div>
            <div className={styles.modalFooter}>
              <button type="button" className={styles.cancelBtn} onClick={() => setDriverModalOpen(false)}>Cancel</button>
              <button type="button" className={styles.submitBtn} onClick={saveNewDriver}>Save Driver</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TripCreate;
