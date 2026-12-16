import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Swal from "sweetalert2";
import dayjs from "dayjs";
import {
  FiArrowLeft,
  FiPlus,
  FiTrash2,
  FiSearch,
  FiCheckCircle,
  FiFileText,
  FiMapPin,
  FiUserPlus,
  FiDollarSign,
  FiTruck,
  FiLoader,
  FiLock,
  FiChevronDown,
  FiNavigation,
  FiLink2,
} from "react-icons/fi";
import { getCustomers } from "../CustomerVendor/customerStore";
import { getConsignees, upsertConsignee } from "../../services/consigneeStore";
import { addLR, getLRById, updateLR, generateNextLrNumber } from "../../services/lrStore";
import { recalculateTripFromLRs } from "../Trip/data/tripStore";
import { getRouteInsight } from "../Trip/utils/routeCalculator";
import {
  buildGoogleMapsUrl,
  extractPincode,
  findStationMeta,
  normalizeStationKey,
  parseGoogleMapsLink,
} from "../../utils/locationUtils";
import { parseDocumentWithAI } from "../../services/aiAssistantService";
import BankSelect from "../../components/Select/BankSelect";
import { isBankPaymentMode } from "../../services/bankStore";
import AddPartyModal from "./components/AddPartyModal";
import StationCombobox from "./components/StationCombobox";
import styles from "./LRCreate.module.css";

const QTY_UNITS = ["Box", "Unit", "Piece", "Bags", "Drum", "Ltr", "Buckets", "CBM"];
const WEIGHT_UNITS = ["TON", "KG", "LTR", "Pallets"];
const RATE_TYPES = ["Flat Rate", "Per Ton", "Per KG", "Per Quintal", "Per Box", "% Per Invoice"];

const LRCreate = () => {
  const navigate = useNavigate();
  const { lrId } = useParams();
  const existingLr = useMemo(() => (lrId ? getLRById(lrId) : null), [lrId]);
  const isEditMode = Boolean(lrId && existingLr);
  const isBilledLocked = Boolean(isEditMode && existingLr?.status === "Bill Raised");
  const skipFirstRateCalcRef = useRef(isEditMode);

  // Parties & Master Data
  const [customers, setCustomers] = useState(getCustomers());
  const [addPartyModalOpen, setAddPartyModalOpen] = useState(false);
  const [consignees, setConsignees] = useState(() => getConsignees());
  const [consigneeDropdownOpen, setConsigneeDropdownOpen] = useState(false);
  const consigneeWrapRef = useRef(null);

  // Document Details
  const [lrNumber, setLrNumber] = useState(() => existingLr?.lrNumber || generateNextLrNumber());
  const [lrDate, setLrDate] = useState(() => existingLr?.lrDate || dayjs().format("YYYY-MM-DD"));
  const [dueDate, setDueDate] = useState(() => existingLr?.dueDate || dayjs().add(3, "day").format("YYYY-MM-DD"));
  const [branch, setBranch] = useState(() => existingLr?.branch || "Wheel Truckerz — Chennai");

  // Party & Route
  const [partyId, setPartyId] = useState(() => existingLr?.partyId || "");
  const initialFromMeta = useMemo(
    () =>
      findStationMeta({
        station: existingLr?.fromStation || "Chennai, Tamil Nadu",
        pincode: existingLr?.fromLocation?.pincode,
        address: existingLr?.fromAddress,
      }),
    [existingLr]
  );
  const initialToMeta = useMemo(
    () =>
      findStationMeta({
        station: existingLr?.toStation || "Coimbatore, Tamil Nadu",
        pincode: existingLr?.toLocation?.pincode,
        address: existingLr?.toAddress || existingLr?.consigneeAddress,
      }),
    [existingLr]
  );

  const [fromStation, setFromStation] = useState(() => existingLr?.fromStation || "Chennai, Tamil Nadu");
  const [fromPincode, setFromPincode] = useState(
    () => existingLr?.fromLocation?.pincode || extractPincode(existingLr?.fromAddress) || initialFromMeta?.pincode || "600001"
  );
  const [fromAddress, setFromAddress] = useState(() => existingLr?.fromAddress || "");
  const [fromLat, setFromLat] = useState(() => existingLr?.fromLocation?.lat ?? initialFromMeta?.lat ?? 13.0827);
  const [fromLng, setFromLng] = useState(() => existingLr?.fromLocation?.lng ?? initialFromMeta?.lng ?? 80.2707);
  const [fromSource, setFromSource] = useState(() => existingLr?.fromLocation?.source || "hub_catalog");
  const [fromPasteOpen, setFromPasteOpen] = useState(false);
  const [fromPasteText, setFromPasteText] = useState("");

  const [toStation, setToStation] = useState(() => existingLr?.toStation || "Coimbatore, Tamil Nadu");
  const [toPincode, setToPincode] = useState(
    () =>
      existingLr?.toLocation?.pincode ||
      extractPincode(existingLr?.toAddress || existingLr?.consigneeAddress) ||
      initialToMeta?.pincode ||
      "641002"
  );
  const [toAddress, setToAddress] = useState(() => existingLr?.toAddress || "");
  const [toLat, setToLat] = useState(() => existingLr?.toLocation?.lat ?? initialToMeta?.lat ?? 11.0168);
  const [toLng, setToLng] = useState(() => existingLr?.toLocation?.lng ?? initialToMeta?.lng ?? 76.9558);
  const [toSource, setToSource] = useState(() => existingLr?.toLocation?.source || "hub_catalog");
  const [toPasteOpen, setToPasteOpen] = useState(false);
  const [toPasteText, setToPasteText] = useState("");
  const [unloadingSameAsConsignee, setUnloadingSameAsConsignee] = useState(() => {
    if (!existingLr) return true;
    if (typeof existingLr.toLocation?.sameAsConsignee === "boolean") {
      return existingLr.toLocation.sameAsConsignee;
    }
    return !existingLr.toAddress || existingLr.toAddress === existingLr.consigneeAddress;
  });

  const [consigneeName, setConsigneeName] = useState(() => existingLr?.consigneeName || "");
  const [consigneePhone, setConsigneePhone] = useState(() => existingLr?.consigneePhone || "");
  const [consigneeGst, setConsigneeGst] = useState(() => existingLr?.consigneeGst || "");
  const [consigneeAddress, setConsigneeAddress] = useState(() => existingLr?.consigneeAddress || "");
  const [routePreview, setRoutePreview] = useState(null);
  const [routePreviewLoading, setRoutePreviewLoading] = useState(false);

  // Items / Consignment
  const [items, setItems] = useState(
    () =>
      existingLr?.items || [
        {
          id: 1,
          description: "Textile Machinery Spares",
          qty: 150,
          unit: "Box",
          weight: 4.5,
          weightUnit: "TON",
          amount: 9000,
        },
      ]
  );

  // Rate & Freight Calculation
  const [billingType, setBillingType] = useState(() => existingLr?.billingType || "To Be Billed");
  const [rateType, setRateType] = useState(() => existingLr?.rateType || "Per Ton");
  const [rate, setRate] = useState(() => existingLr?.rate ?? 2000);
  const [freightAmount, setFreightAmount] = useState(() => existingLr?.freight ?? 9000);
  const [advanceAmount, setAdvanceAmount] = useState(() => existingLr?.advanceAmount ?? 0);
  const [advancePaymentMode, setAdvancePaymentMode] = useState(
    () => existingLr?.advancePaymentMode || "Cash"
  );
  const [advanceBankId, setAdvanceBankId] = useState(() => existingLr?.advanceBankId || "");
  const [advanceBankName, setAdvanceBankName] = useState(() => existingLr?.advanceBankName || "");

  // GST
  const [chargeGst, setChargeGst] = useState(() => existingLr?.chargeGst ?? true);
  const [gstRate, setGstRate] = useState(() => existingLr?.gstRate ?? 5);
  const [gstMechanism, setGstMechanism] = useState(() => existingLr?.gstMechanism || "RCM");

  // E-Way Bill & Remarks
  const [ewayBillNumber, setEwayBillNumber] = useState(() => existingLr?.ewayBillNumber || "");
  const [ewayExpiry, setEwayExpiry] = useState(() => existingLr?.ewayExpiry || "");
  const [fetchingEway, setFetchingEway] = useState(false);
  const [remarks, setRemarks] = useState(() => existingLr?.remarks || "");

  const selectedParty = customers.find((c) => c.id === partyId);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (consigneeWrapRef.current && !consigneeWrapRef.current.contains(e.target)) {
        setConsigneeDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredConsignees = useMemo(() => {
    const q = consigneeName.trim().toLowerCase();
    if (!q) return consignees;
    return consignees.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.phone || "").includes(q) ||
        (c.gst || "").toLowerCase().includes(q)
    );
  }, [consignees, consigneeName]);

  const handleSelectConsignee = (c) => {
    setConsigneeName(c.name);
    setConsigneePhone(c.phone || "");
    setConsigneeGst(c.gst || "");
    const addr = c.address || "";
    setConsigneeAddress(addr);
    if (unloadingSameAsConsignee && addr) {
      setToAddress(addr);
    }

    const pin = c.pincode || extractPincode(addr);
    const meta = findStationMeta({ station: c.station, pincode: pin, address: addr });
    if (c.station || meta) {
      setToStation(c.station || meta.station);
    }
    if (pin || meta?.pincode) {
      setToPincode(pin || meta.pincode);
    }
    if (Number.isFinite(Number(c.lat)) && Number.isFinite(Number(c.lng)) && Number(c.lat) !== 0) {
      setToLat(Number(c.lat));
      setToLng(Number(c.lng));
      setToSource(c.locationSource || "consignee_master");
    } else if (meta) {
      setToLat(meta.lat);
      setToLng(meta.lng);
      setToSource("hub_catalog");
    }
    setConsigneeDropdownOpen(false);
  };

  const applyPartyDetails = (party) => {
    if (!party) return;
    const addr = party.address || "";
    if (addr) setFromAddress(addr);
    const pin = party.pincode || extractPincode(addr);
    const meta = findStationMeta({ station: party.city, pincode: pin, address: addr });
    if (meta) {
      setFromStation(meta.station);
      setFromPincode(pin || meta.pincode || "");
    } else if (pin) {
      setFromPincode(pin);
    }

    if (Number.isFinite(Number(party.latitude)) && Number.isFinite(Number(party.longitude))) {
      setFromLat(Number(party.latitude));
      setFromLng(Number(party.longitude));
      setFromSource(party.locationSource || "party_master");
    } else if (meta) {
      setFromLat(meta.lat);
      setFromLng(meta.lng);
      setFromSource("hub_catalog");
    }
  };

  const handlePartyChange = (newPartyId) => {
    setPartyId(newPartyId);
    const party = customers.find((c) => c.id === newPartyId);
    applyPartyDetails(party);
  };

  const handleFromPincodeChange = (val) => {
    const clean = val.replace(/\D/g, "").slice(0, 6);
    setFromPincode(clean);
    if (clean.length === 6) {
      const meta = findStationMeta({ pincode: clean });
      if (meta) {
        setFromStation(meta.station);
        if (fromSource === "hub_catalog" || !fromLat) {
          setFromLat(meta.lat);
          setFromLng(meta.lng);
          setFromSource("hub_catalog");
        }
      }
    }
  };

  const handleToPincodeChange = (val) => {
    const clean = val.replace(/\D/g, "").slice(0, 6);
    setToPincode(clean);
    if (clean.length === 6) {
      const meta = findStationMeta({ pincode: clean });
      if (meta) {
        setToStation(meta.station);
        if (toSource === "hub_catalog" || !toLat) {
          setToLat(meta.lat);
          setToLng(meta.lng);
          setToSource("hub_catalog");
        }
      }
    }
  };

  const applyMapPin = (side) => {
    const raw = side === "from" ? fromPasteText : toPasteText;
    const coords = parseGoogleMapsLink(raw);
    if (!coords) {
      Swal.fire({
        icon: "warning",
        title: "Invalid Map Link or Coordinates",
        text: 'Paste a Google Maps share link (e.g. maps.google.com/?q=13.01,80.21) or "lat, lng".',
        confirmButtonColor: "var(--fg-sky-700)",
      });
      return;
    }
    if (side === "from") {
      setFromLat(coords.lat);
      setFromLng(coords.lng);
      setFromSource("map_link");
      setFromPasteOpen(false);
      setFromPasteText("");
    } else {
      setToLat(coords.lat);
      setToLng(coords.lng);
      setToSource("map_link");
      setToPasteOpen(false);
      setToPasteText("");
    }
  };

  useEffect(() => {
    if (!fromStation || !toStation) {
      setRoutePreview(null);
      return;
    }
    let cancelled = false;
    setRoutePreviewLoading(true);
    getRouteInsight(
      { station: fromStation, address: fromAddress, pincode: fromPincode, lat: fromLat, lng: fromLng },
      {
        station: toStation,
        address: unloadingSameAsConsignee ? consigneeAddress || toAddress : toAddress,
        pincode: toPincode,
        lat: toLat,
        lng: toLng,
      }
    )
      .then((res) => {
        if (!cancelled) setRoutePreview(res);
      })
      .finally(() => {
        if (!cancelled) setRoutePreviewLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    fromStation,
    fromAddress,
    fromPincode,
    fromLat,
    fromLng,
    toStation,
    toAddress,
    consigneeAddress,
    unloadingSameAsConsignee,
    toPincode,
    toLat,
    toLng,
  ]);

  // Totals Calculation
  const totalQty = items.reduce((sum, item) => sum + (Number(item.qty) || 0), 0);
  const totalWeightTon = items.reduce((sum, item) => {
    const w = Number(item.weight) || 0;
    return sum + (item.weightUnit === "KG" ? w / 1000 : w);
  }, 0);

  // Auto-calculate freight based on rate type
  useEffect(() => {
    if (skipFirstRateCalcRef.current) {
      skipFirstRateCalcRef.current = false;
      return;
    }
    if (isBilledLocked) return;
    const r = Number(rate) || 0;
    if (rateType === "Flat Rate") {
      setFreightAmount(r);
    } else if (rateType === "Per Ton") {
      setFreightAmount(Math.round(totalWeightTon * r));
    } else if (rateType === "Per KG") {
      setFreightAmount(Math.round(totalWeightTon * 1000 * r));
    } else if (rateType === "Per Quintal") {
      setFreightAmount(Math.round(totalWeightTon * 10 * r));
    } else if (rateType === "Per Box") {
      setFreightAmount(Math.round(totalQty * r));
    }
  }, [rateType, rate, totalWeightTon, totalQty, isBilledLocked]);

  const balanceAmount = Math.max(freightAmount - Number(advanceAmount || 0), 0);

  // Item row operations
  const addItemRow = () => {
    setItems((prev) => [
      ...prev,
      {
        id: Date.now(),
        description: "",
        qty: 10,
        unit: "Box",
        weight: 1.0,
        weightUnit: "TON",
        amount: 0,
      },
    ]);
  };

  const updateItemRow = (id, field, value) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, [field]: value } : item)));
  };

  const removeItemRow = (id) => {
    if (items.length <= 1) {
      Swal.fire({
        icon: "warning",
        title: "At Least 1 Item Required",
        text: "An LR must contain at least one consignment item description.",
      });
      return;
    }
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  // E-Way Bill Simulation
  const handleFetchEway = () => {
    if (!ewayBillNumber.trim() || ewayBillNumber.trim().length !== 12) {
      Swal.fire({
        icon: "warning",
        title: "Invalid E-Way Bill",
        text: "Please enter a valid 12-digit Indian E-Way Bill number.",
        confirmButtonColor: "var(--fg-sky-700)",
      });
      return;
    }

    setFetchingEway(true);
    setTimeout(() => {
      setFetchingEway(false);
      setEwayExpiry(dayjs().add(2, "day").format("YYYY-MM-DD 23:59"));
      Swal.fire({
        icon: "success",
        title: "E-Way Bill Verified",
        text: `E-Way Bill ${ewayBillNumber} is ACTIVE. Valid for 48 hours.`,
        confirmButtonColor: "var(--fg-sky-700)",
        timer: 1600,
        showConfirmButton: false,
      });
    }, 500);
  };

  const handlePartyCreated = (newParty) => {
    const updated = getCustomers();
    setCustomers(updated);
    setPartyId(newParty.id);
    applyPartyDetails(newParty);
  };

  const handleSubmit = (createTripAfter = false) => {
    if (!partyId) {
      Swal.fire({
        icon: "warning",
        title: "Party (Consignor) Required",
        text: "Please select the billed party / consignor for this LR.",
        confirmButtonColor: "var(--fg-sky-700)",
      });
      return;
    }

    if (!fromStation || !toStation) {
      Swal.fire({
        icon: "warning",
        title: "Route Required",
        text: "Please provide both origin and destination stations.",
        confirmButtonColor: "var(--fg-sky-700)",
      });
      return;
    }

    if (freightAmount <= 0) {
      Swal.fire({
        icon: "warning",
        title: "Freight Amount Required",
        text: "Please set a valid freight rate or amount for this LR.",
        confirmButtonColor: "var(--fg-sky-700)",
      });
      return;
    }

    const resolvedToAddress = unloadingSameAsConsignee
      ? (consigneeAddress || toAddress || toStation)
      : (toAddress || consigneeAddress || toStation);

    const basePayload = {
      lrNumber,
      lrDate,
      dueDate,
      branch,
      partyId,
      partyName: selectedParty?.companyName || existingLr?.partyName || "Consignor",
      partyPhone: selectedParty?.phone || existingLr?.partyPhone || "—",
      partyGst: selectedParty?.gst || existingLr?.partyGst || "Unregistered",
      fromStation,
      fromAddress: fromAddress || fromStation,
      fromLocation: {
        station: fromStation,
        stationKey: normalizeStationKey(fromStation),
        pincode: fromPincode || extractPincode(fromAddress),
        placeName: selectedParty?.companyName || fromStation,
        address: fromAddress || fromStation,
        lat: fromLat ?? null,
        lng: fromLng ?? null,
        source: fromSource,
      },
      toStation,
      toAddress: resolvedToAddress,
      toLocation: {
        station: toStation,
        stationKey: normalizeStationKey(toStation),
        pincode: toPincode || extractPincode(resolvedToAddress),
        placeName: consigneeName || toStation,
        address: resolvedToAddress,
        lat: toLat ?? null,
        lng: toLng ?? null,
        sameAsConsignee: unloadingSameAsConsignee,
        source: toSource,
      },
      consigneeName: consigneeName || selectedParty?.companyName || "Consignee",
      consigneePhone: consigneePhone || "—",
      consigneeGst: consigneeGst || "—",
      consigneeAddress: consigneeAddress || resolvedToAddress,
      items,
      totalQty,
      qtyUnit: items[0]?.unit || "Units",
      totalWeight: Number(totalWeightTon.toFixed(2)),
      weightUnit: "TON",
      rateType,
      rate: Number(rate) || freightAmount,
      freight: freightAmount,
      billingType,
      chargeGst,
      gstRate,
      gstMechanism,
      advanceAmount: Number(advanceAmount) || 0,
      advancePaymentMode: Number(advanceAmount) > 0 ? advancePaymentMode : null,
      advanceBankId:
        Number(advanceAmount) > 0 && isBankPaymentMode(advancePaymentMode) ? advanceBankId : null,
      advanceBankName:
        Number(advanceAmount) > 0 && isBankPaymentMode(advancePaymentMode) ? advanceBankName : "",
      balanceAmount,
      ewayBillNumber: ewayBillNumber.trim() || null,
      ewayExpiry,
      remarks,
    };

    if (consigneeName.trim()) {
      upsertConsignee({
        name: consigneeName.trim(),
        phone: consigneePhone,
        gst: consigneeGst,
        address: consigneeAddress || resolvedToAddress,
        station: toStation,
        pincode: toPincode,
        lat: toLat,
        lng: toLng,
        placeName: consigneeName.trim(),
        locationSource: toSource,
      });
      setConsignees(getConsignees());
    }

    if (isEditMode) {
      updateLR(existingLr.id, basePayload);
      if (existingLr.tripId) {
        recalculateTripFromLRs(existingLr.tripId);
      }
      Swal.fire({
        icon: "success",
        title: "LR Updated",
        text: existingLr.tripId
          ? `LR ${lrNumber} updated and synced with Trip ${existingLr.tripId}.`
          : `LR ${lrNumber} updated successfully.`,
        confirmButtonColor: "var(--fg-sky-700)",
        timer: 1600,
        showConfirmButton: false,
      });
      navigate(`/lr/${existingLr.id}`);
      return;
    }

    const newLR = {
      id: `LR-${Date.now().toString().slice(-4)}`,
      ...basePayload,
      status: "Pending",
      tripId: null,
      vehicleNo: null,
      driverName: null,
      driverPhone: null,
      claimReceivable: 0,
      claimPayable: 0,
      invoiceNo: null,
      pod: {
        received: false,
        podNumber: "",
        receivedAt: "",
        notes: "",
        fileUrl: "",
      },
    };

    addLR(newLR);

    Swal.fire({
      icon: "success",
      title: "LR / Bilty Created",
      text: `LR ${lrNumber} generated successfully and queued for dispatch.`,
      confirmButtonColor: "var(--fg-sky-700)",
      timer: 1600,
      showConfirmButton: false,
    });

    if (createTripAfter) {
      navigate(`/trips/new?attachLr=${newLR.lrNumber}`);
    } else {
      navigate(`/lr/${newLR.id}`);
    }
  };

  return (
    <div className={styles.page}>
      {/* Page Header */}
      <div className={styles.pageHeader}>
        <button
          type="button"
          className={styles.backBtn}
          onClick={() => navigate(isEditMode ? `/lr/${existingLr.id}` : "/lr")}
        >
          <FiArrowLeft size={16} /> {isEditMode ? "Back to LR Overview" : "Back to LRs"}
        </button>
        <div className={styles.headerInfo}>
          <h2>{isEditMode ? `Edit Lorry Receipt (${existingLr.lrNumber})` : "Create Lorry Receipt (LR / Bilty)"}</h2>
          <p>
            {isEditMode
              ? "Update consignment details — automatically syncs linked Trip freight & weight"
              : "Book consignment, calculate freight & generate transport note"}
          </p>
        </div>
      </div>

      {isBilledLocked && (
        <div
          style={{
            background: "var(--bg-yellow-50)",
            border: "1px solid #f59e0b",
            color: "var(--fg-orange-700)",
            borderRadius: "10px",
            padding: "0.75rem 1rem",
            marginBottom: "1rem",
            display: "flex",
            alignItems: "center",
            gap: "0.6rem",
            fontSize: "0.84rem",
          }}
        >
          <FiLock size={16} />
          <span>
            <strong>Financial Lock Active:</strong> Invoice <strong>{existingLr.invoiceNo}</strong> has been raised against this LR. Party, Freight, Advance, and GST fields are locked. Cancel or edit the invoice first to modify billing amounts.
          </span>
        </div>
      )}

      <div className={styles.layout}>
        {/* Left Main Form Column */}
        <div className={styles.mainCol}>
          {/* 1. Document & Branch Strip */}
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <FiFileText size={16} />
              <span>Document Details</span>
            </div>
            <div className={styles.cardBody}>
              <div className={styles.fieldGrid4}>
                <div className={styles.field}>
                  <label className={styles.label}>
                    LR / Bilty Number <span className={styles.req}>*</span>
                  </label>
                  <input
                    type="text"
                    className={styles.inputBold}
                    value={lrNumber}
                    onChange={(e) => setLrNumber(e.target.value)}
                  />
                </div>
                <div className={styles.field}>
                  <label className={styles.label}>LR Date</label>
                  <input
                    type="date"
                    className={styles.input}
                    value={lrDate}
                    onChange={(e) => setLrDate(e.target.value)}
                  />
                </div>
                <div className={styles.field}>
                  <label className={styles.label}>Expected Delivery Due</label>
                  <input
                    type="date"
                    className={styles.input}
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                  />
                </div>
                <div className={styles.field}>
                  <label className={styles.label}>Booking Branch</label>
                  <input
                    type="text"
                    className={styles.input}
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 2. Party & Route Card */}
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <FiMapPin size={16} />
              <span>Party &amp; Route Information</span>
            </div>
            <div className={styles.cardBody}>
              {/* Party Selector */}
              <div className={styles.field}>
                <label className={styles.label}>
                  Billed Party / Consignor (Sender) <span className={styles.req}>*</span>
                </label>
                <div className={styles.selectWithAction}>
                  <select
                    className={styles.select}
                    value={partyId}
                    disabled={isBilledLocked}
                    onChange={(e) => handlePartyChange(e.target.value)}
                  >
                    <option value="">Select Consignor / Party</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.companyName} {c.gst ? `(${c.gst})` : ""}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className={styles.addPartyBtn}
                    onClick={() => setAddPartyModalOpen(true)}
                  >
                    <FiUserPlus size={14} /> + New Party (GSTIN Fetch)
                  </button>
                </div>
                {selectedParty && (
                  <div className={styles.partyInfoStrip}>
                    <span>GSTIN: <strong>{selectedParty.gst || "Unregistered"}</strong></span>
                    <span>Phone: {selectedParty.phone}</span>
                    <span>City: {selectedParty.city || "—"}</span>
                  </div>
                )}
              </div>

              {/* Stations & Loading / Unloading Places */}
              <div className={styles.fieldRow}>
                {/* FROM STATION + LOADING POINT */}
                <div className={styles.field}>
                  <label className={styles.label}>
                    From Station &amp; Pincode <span className={styles.req}>*</span>
                  </label>
                  <div className={styles.stationTopRow}>
                    <StationCombobox
                      value={fromStation}
                      onChange={setFromStation}
                      placeholder="Search origin city, hub or PIN..."
                      onSelectMeta={(meta) => {
                        if (meta.pincode) setFromPincode(meta.pincode);
                        if (meta.lat && meta.lng) {
                          setFromLat(meta.lat);
                          setFromLng(meta.lng);
                          setFromSource("hub_catalog");
                        }
                      }}
                    />
                    <input
                      type="text"
                      className={styles.pincodeInput}
                      placeholder="PIN Code"
                      maxLength={6}
                      value={fromPincode}
                      onChange={(e) => handleFromPincodeChange(e.target.value)}
                      title="6-digit origin pincode (auto-matches station)"
                    />
                  </div>
                  <input
                    type="text"
                    className={styles.inputSub}
                    placeholder="Loading point / factory gate address"
                    value={fromAddress}
                    onChange={(e) => setFromAddress(e.target.value)}
                  />
                  <div className={styles.gpsActionBar}>
                    {fromLat && fromLng ? (
                      <span className={fromSource === "hub_catalog" ? styles.gpsChipHub : styles.gpsChipExact}>
                        <FiMapPin size={11} />
                        {fromSource === "hub_catalog" ? "Hub Pin" : "Gate GPS"}: {Number(fromLat).toFixed(4)}, {Number(fromLng).toFixed(4)}
                      </span>
                    ) : (
                      <span className={styles.gpsChipMuted}>No GPS Pin</span>
                    )}
                    <div className={styles.gpsInlineBtns}>
                      <button
                        type="button"
                        className={styles.miniLinkBtn}
                        onClick={() => setFromPasteOpen((p) => !p)}
                      >
                        <FiLink2 size={11} /> Paste Map Link
                      </button>
                      <a
                        href={buildGoogleMapsUrl({ lat: fromLat, lng: fromLng, address: fromAddress, station: fromStation })}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.miniLinkBtn}
                      >
                        <FiNavigation size={11} /> Map
                      </a>
                    </div>
                  </div>
                  {fromPasteOpen && (
                    <div className={styles.mapPasteBox}>
                      <input
                        type="text"
                        className={styles.mapPasteInput}
                        placeholder="Paste Google Maps link or lat, lng..."
                        value={fromPasteText}
                        onChange={(e) => setFromPasteText(e.target.value)}
                      />
                      <button
                        type="button"
                        className={styles.mapPasteApplyBtn}
                        onClick={() => applyMapPin("from")}
                      >
                        Apply Pin
                      </button>
                    </div>
                  )}
                </div>

                {/* TO STATION + UNLOADING POINT */}
                <div className={styles.field}>
                  <label className={styles.label}>
                    To Station &amp; Pincode <span className={styles.req}>*</span>
                  </label>
                  <div className={styles.stationTopRow}>
                    <StationCombobox
                      value={toStation}
                      onChange={setToStation}
                      placeholder="Search destination city, hub or PIN..."
                      onSelectMeta={(meta) => {
                        if (meta.pincode) setToPincode(meta.pincode);
                        if (meta.lat && meta.lng) {
                          setToLat(meta.lat);
                          setToLng(meta.lng);
                          setToSource("hub_catalog");
                        }
                      }}
                    />
                    <input
                      type="text"
                      className={styles.pincodeInput}
                      placeholder="PIN Code"
                      maxLength={6}
                      value={toPincode}
                      onChange={(e) => handleToPincodeChange(e.target.value)}
                      title="6-digit destination pincode (auto-matches station)"
                    />
                  </div>
                  <label className={styles.sameAddressCheck}>
                    <input
                      type="checkbox"
                      checked={unloadingSameAsConsignee}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setUnloadingSameAsConsignee(checked);
                        if (checked && consigneeAddress) setToAddress(consigneeAddress);
                      }}
                    />
                    <span>Unloading point same as Consignee address</span>
                  </label>
                  {!unloadingSameAsConsignee ? (
                    <input
                      type="text"
                      className={styles.inputSub}
                      placeholder="Destination hub / separate unloading warehouse"
                      value={toAddress}
                      onChange={(e) => setToAddress(e.target.value)}
                    />
                  ) : (
                    <input
                      type="text"
                      className={styles.inputSub}
                      placeholder="Synced with Consignee Delivery Address below"
                      value={consigneeAddress || toAddress}
                      readOnly
                    />
                  )}
                  <div className={styles.gpsActionBar}>
                    {toLat && toLng ? (
                      <span className={toSource === "hub_catalog" ? styles.gpsChipHub : styles.gpsChipExact}>
                        <FiMapPin size={11} />
                        {toSource === "hub_catalog" ? "Hub Pin" : "Gate GPS"}: {Number(toLat).toFixed(4)}, {Number(toLng).toFixed(4)}
                      </span>
                    ) : (
                      <span className={styles.gpsChipMuted}>No GPS Pin</span>
                    )}
                    <div className={styles.gpsInlineBtns}>
                      <button
                        type="button"
                        className={styles.miniLinkBtn}
                        onClick={() => setToPasteOpen((p) => !p)}
                      >
                        <FiLink2 size={11} /> Paste Map Link
                      </button>
                      <a
                        href={buildGoogleMapsUrl({
                          lat: toLat,
                          lng: toLng,
                          address: unloadingSameAsConsignee ? consigneeAddress || toAddress : toAddress,
                          station: toStation,
                        })}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.miniLinkBtn}
                      >
                        <FiNavigation size={11} /> Map
                      </a>
                    </div>
                  </div>
                  {toPasteOpen && (
                    <div className={styles.mapPasteBox}>
                      <input
                        type="text"
                        className={styles.mapPasteInput}
                        placeholder="Paste Google Maps link or lat, lng..."
                        value={toPasteText}
                        onChange={(e) => setToPasteText(e.target.value)}
                      />
                      <button
                        type="button"
                        className={styles.mapPasteApplyBtn}
                        onClick={() => applyMapPin("to")}
                      >
                        Apply Pin
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Live Estimated Route Preview */}
              {/* {(routePreviewLoading || routePreview) && (
                <div className={styles.routePreviewStrip}>
                  {routePreviewLoading ? (
                    <span>Calculating distance &amp; tolls for {fromStation.split(",")[0]} &rarr; {toStation.split(",")[0]}...</span>
                  ) : (
                    <>
                      <div className={styles.routePreviewStats}>
                        <span>
                          Est. Distance: <strong>{routePreview.distanceKm} km</strong>
                        </span>
                        <span>
                          Tolls: <strong>{routePreview.tollPlazaCount} plazas (~₹{routePreview.tollCost.toLocaleString("en-IN")})</strong>
                        </span>
                        <span>
                          Transit: <strong>~{routePreview.estimatedDurationHrs} hrs</strong>
                        </span>
                      </div>
                      <span className={styles.routeMethodPill}>
                        {routePreview.calculationMethod === "gps"
                          ? "Exact Gate GPS"
                          : routePreview.calculationMethod === "lane_table"
                          ? "Highway Lane"
                          : routePreview.calculationMethod === "hub_coords"
                          ? "Hub Coordinates"
                          : "Estimated"}
                      </span>
                    </>
                  )}
                </div>
              )} */}

              {/* Consignee (Receiver) Details */}
              <div className={styles.consigneeBox}>
                <span className={styles.consigneeTitle}>Consignee (Delivery Recipient) Details</span>
                <div className={styles.fieldGrid3}>
                  <div className={styles.field} ref={consigneeWrapRef}>
                    <label className={styles.labelSmall}>Consignee / Receiver Name</label>
                    <div className={styles.comboWrap}>
                      <input
                        type="text"
                        className={styles.comboInput}
                        placeholder="Search or enter consignee name..."
                        value={consigneeName}
                        onFocus={() => setConsigneeDropdownOpen(true)}
                        onChange={(e) => {
                          setConsigneeName(e.target.value);
                          setConsigneeDropdownOpen(true);
                        }}
                      />
                      <button
                        type="button"
                        className={styles.comboToggleBtn}
                        onClick={() => setConsigneeDropdownOpen((p) => !p)}
                        aria-label="Toggle saved consignees"
                      >
                        <FiChevronDown size={15} />
                      </button>

                      {consigneeDropdownOpen && (
                        <div className={styles.comboMenu}>
                          {filteredConsignees.length === 0 ? (
                            <div className={styles.comboEmpty}>
                              No matching consignee — typing will create &amp; save &ldquo;{consigneeName}&rdquo;
                            </div>
                          ) : (
                            filteredConsignees.map((c) => (
                              <button
                                key={c.id}
                                type="button"
                                className={styles.comboItem}
                                onClick={() => handleSelectConsignee(c)}
                              >
                                <div className={styles.comboItemTop}>
                                  <strong>{c.name}</strong>
                                  {c.phone && <span>+91 {c.phone}</span>}
                                </div>
                                {(c.address || c.gst) && (
                                  <div className={styles.comboItemSub}>
                                    {[c.address, c.gst].filter(Boolean).join(" · ")}
                                  </div>
                                )}
                              </button>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className={styles.field}>
                    <label className={styles.labelSmall}>Receiver Phone</label>
                    <input
                      type="tel"
                      className={styles.input}
                      placeholder="10-digit mobile number"
                      value={consigneePhone}
                      onChange={(e) => setConsigneePhone(e.target.value)}
                    />
                  </div>
                  <div className={styles.field}>
                    <label className={styles.labelSmall}>Consignee GSTIN (Optional)</label>
                    <input
                      type="text"
                      className={styles.input}
                      placeholder="e.g. 33AAFCC5678K1Z2"
                      value={consigneeGst}
                      onChange={(e) => setConsigneeGst(e.target.value.toUpperCase())}
                    />
                  </div>
                </div>
                <div className={styles.field}>
                  <label className={styles.labelSmall}>Delivery Address Line</label>
                  <input
                    type="text"
                    className={styles.input}
                    placeholder="Plot / Mill Gate / Warehouse address"
                    value={consigneeAddress}
                    onChange={(e) => {
                      const val = e.target.value;
                      setConsigneeAddress(val);
                      if (unloadingSameAsConsignee) setToAddress(val);
                      const pin = extractPincode(val);
                      if (pin && pin.length === 6) handleToPincodeChange(pin);
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 3. Items & Material Card */}
          <div className={styles.card}>
            <div className={styles.cardHeaderBetween}>
              <div className={styles.cardHeader}>
                <FiTruck size={16} />
                <span>Consignment Items &amp; Weight</span>
              </div>
              <button type="button" className={styles.addItemBtn} onClick={addItemRow}>
                <FiPlus size={14} /> Add Item Row
              </button>
            </div>
            <div className={styles.cardBody}>
              <div className={styles.itemsTableWrap}>
                <table className={styles.itemsTable}>
                  <thead>
                    <tr>
                      <th style={{ width: "38%" }}>Item / Material Description</th>
                      <th style={{ width: "16%" }}>Quantity</th>
                      <th style={{ width: "16%" }}>Unit</th>
                      <th style={{ width: "16%" }}>Weight</th>
                      <th style={{ width: "14%" }}>Weight Unit</th>
                      <th style={{ width: "5%" }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item, idx) => (
                      <tr key={item.id}>
                        <td>
                          <input
                            type="text"
                            className={styles.tableInput}
                            placeholder="e.g. Cotton Yarn Cones"
                            value={item.description}
                            onChange={(e) => updateItemRow(item.id, "description", e.target.value)}
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            min="1"
                            className={styles.tableInput}
                            value={item.qty}
                            onChange={(e) => updateItemRow(item.id, "qty", Number(e.target.value))}
                          />
                        </td>
                        <td>
                          <select
                            className={styles.tableSelect}
                            value={item.unit}
                            onChange={(e) => updateItemRow(item.id, "unit", e.target.value)}
                          >
                            {QTY_UNITS.map((u) => (
                              <option key={u} value={u}>{u}</option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            className={styles.tableInput}
                            value={item.weight}
                            onChange={(e) => updateItemRow(item.id, "weight", Number(e.target.value))}
                          />
                        </td>
                        <td>
                          <select
                            className={styles.tableSelect}
                            value={item.weightUnit}
                            onChange={(e) => updateItemRow(item.id, "weightUnit", e.target.value)}
                          >
                            {WEIGHT_UNITS.map((wu) => (
                              <option key={wu} value={wu}>{wu}</option>
                            ))}
                          </select>
                        </td>
                        <td style={{ textAlign: "center" }}>
                          <button
                            type="button"
                            className={styles.removeRowBtn}
                            onClick={() => removeItemRow(item.id)}
                            title="Remove Row"
                          >
                            <FiTrash2 size={13} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Total Qty & Weight Summary Strip */}
              <div className={styles.itemsSummary}>
                <span>
                  Total Packages: <strong>{totalQty} Packages</strong>
                </span>
                <span>
                  Total Weight: <strong>{totalWeightTon.toFixed(2)} Tons</strong> ({Math.round(totalWeightTon * 1000)} KG)
                </span>
              </div>
            </div>
          </div>

          {/* 4. Freight Calculation & Rates */}
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <FiDollarSign size={16} />
              <span>Freight Receivable From Party</span>
            </div>
            <div className={styles.cardBody}>
              {/* Billing Mode Radio */}
              <div className={styles.billingTypeRow}>
                <label className={styles.radioLabel}>
                  <input
                    type="radio"
                    name="billingType"
                    checked={billingType === "To Be Billed"}
                    onChange={() => setBillingType("To Be Billed")}
                  />
                  <span>To Be Billed (Credit / Invoice on Delivery)</span>
                </label>
                <label className={styles.radioLabel}>
                  <input
                    type="radio"
                    name="billingType"
                    checked={billingType === "Paid"}
                    onChange={() => setBillingType("Paid")}
                  />
                  <span>Paid (Advance Full)</span>
                </label>
              </div>

              {/* Rate Type Selector Pills */}
              <div className={styles.rateTypeContainer}>
                <span className={styles.rateTypeLabel}>Pricing Rate Basis:</span>
                <div className={styles.rateTypePills}>
                  {RATE_TYPES.map((rt) => (
                    <button
                      key={rt}
                      type="button"
                      className={`${styles.ratePill} ${rateType === rt ? styles.ratePillActive : ""}`}
                      onClick={() => setRateType(rt)}
                    >
                      {rt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Rate & Freight Inputs */}
              <div className={styles.fieldGrid3}>
                <div className={styles.field}>
                  <label className={styles.label}>
                    Rate (₹ {rateType}) <span className={styles.req}>*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    className={styles.input}
                    value={rate}
                    disabled={isBilledLocked}
                    onChange={(e) => setRate(Number(e.target.value))}
                  />
                  <span className={styles.hintText}>
                    {rateType === "Per Ton" && `${totalWeightTon.toFixed(2)} Tons × ₹${rate}`}
                    {rateType === "Per KG" && `${Math.round(totalWeightTon * 1000)} KG × ₹${rate}`}
                  </span>
                </div>

                <div className={styles.field}>
                  <label className={styles.label}>
                    Calculated Total Freight (₹) <span className={styles.req}>*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    className={styles.inputBoldFreight}
                    value={freightAmount}
                    disabled={isBilledLocked}
                    onChange={(e) => setFreightAmount(Number(e.target.value))}
                  />
                </div>

                <div className={styles.field}>
                  <label className={styles.label}>Advance Received (₹)</label>
                  <input
                    type="number"
                    min="0"
                    className={styles.input}
                    value={advanceAmount}
                    disabled={isBilledLocked}
                    onChange={(e) => setAdvanceAmount(Number(e.target.value))}
                  />
                </div>
              </div>

              {Number(advanceAmount) > 0 && !isBilledLocked && (
                <div className={styles.fieldRow} style={{ marginTop: "0.75rem" }}>
                  <div className={styles.field}>
                    <label className={styles.label}>Advance Receipt Mode</label>
                    <select
                      className={styles.input}
                      value={advancePaymentMode}
                      onChange={(e) => setAdvancePaymentMode(e.target.value)}
                    >
                      <option value="Cash">Cash</option>
                      <option value="Bank (NEFT/RTGS)">Bank (NEFT/RTGS)</option>
                      <option value="UPI / QR">UPI / QR</option>
                      <option value="Cheque">Cheque</option>
                    </select>
                  </div>
                  {isBankPaymentMode(advancePaymentMode) && (
                    <div className={styles.field}>
                      <BankSelect
                        flowType="in"
                        label="Deposit Advance To Bank"
                        value={advanceBankId}
                        onChange={(id, name) => {
                          setAdvanceBankId(id);
                          setAdvanceBankName(name);
                        }}
                      />
                    </div>
                  )}
                </div>
              )}

              {/* GST Strip */}
              <div className={styles.gstBox}>
                <label className={styles.gstToggleRow}>
                  <input
                    type="checkbox"
                    checked={chargeGst}
                    onChange={(e) => setChargeGst(e.target.checked)}
                  />
                  <span>Charge GST on this Consignment Note</span>
                </label>

                {chargeGst && (
                  <div className={styles.gstDetailsRow}>
                    <div className={styles.gstOption}>
                      <label className={styles.labelSmall}>GST Rate</label>
                      <select
                        className={styles.selectSmall}
                        value={gstRate}
                        onChange={(e) => setGstRate(Number(e.target.value))}
                      >
                        <option value={5}>5% (Transport Standard)</option>
                        <option value={12}>12% (With Input Credit)</option>
                        <option value={18}>18%</option>
                      </select>
                    </div>

                    <div className={styles.gstOption}>
                      <label className={styles.labelSmall}>GST Payment Mechanism</label>
                      <select
                        className={styles.selectSmall}
                        value={gstMechanism}
                        onChange={(e) => setGstMechanism(e.target.value)}
                      >
                        <option value="RCM">Reverse Charge (RCM) &bull; Paid by Consignor/Consignee</option>
                        <option value="FCM">Forward Charge (FCM) &bull; Paid by Transporter</option>
                      </select>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 5. E-Way Bill & Compliance */}
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <FiCheckCircle size={16} />
              <span>E-Way Bill &amp; Delivery Instructions</span>
            </div>
            <div className={styles.cardBody}>
              <div className={styles.fieldRow}>
                <div className={styles.field}>
                  <label className={styles.label}>E-Way Bill Number (12 Digits)</label>
                  <div className={styles.inputWithAction}>
                    <input
                      type="text"
                      className={styles.input}
                      placeholder="e.g. 241289456712"
                      value={ewayBillNumber}
                      maxLength={12}
                      onChange={(e) => setEwayBillNumber(e.target.value.replace(/[^0-9]/g, ""))}
                    />
                    <button
                      type="button"
                      className={styles.fetchEwayBtn}
                      onClick={handleFetchEway}
                      disabled={fetchingEway}
                    >
                      {fetchingEway ? <FiLoader className={styles.spin} size={14} /> : <FiSearch size={14} />}
                      Fetch E-Way
                    </button>
                  </div>
                  {ewayExpiry && (
                    <span className={styles.ewayActiveTag}>
                      <FiCheckCircle size={12} /> Active &bull; Valid Upto: {ewayExpiry}
                    </span>
                  )}
                  <button
                    type="button"
                    className={styles.fetchEwayBtn}
                    style={{ marginTop: "0.45rem", background: "var(--bg-slate-50-6)", color: "var(--fg-indigo-500)", borderColor: "var(--line-blue-100)" }}
                    onClick={async () => {
                      setFetchingEway(true);
                      const res = await parseDocumentWithAI("eway", ewayBillNumber || "EWAY_DOC");
                      setFetchingEway(false);
                      setEwayBillNumber(res.extracted.ewayBillNumber);
                      setEwayExpiry(res.extracted.ewayExpiry);
                      if (!remarks) setRemarks(res.extracted.remarks);
                      Swal.fire({
                        icon: "success",
                        title: `AI Scan Complete (${res.confidence}% confidence)`,
                        text: `Extracted E-Way #${res.extracted.ewayBillNumber} & validity.`,
                        timer: 1500,
                        showConfirmButton: false,
                      });
                    }}
                  >
                    AI Auto-Read E-Way Slip
                  </button>
                </div>

                <div className={styles.field}>
                  <label className={styles.label}>Delivery Remarks / Gate Instructions</label>
                  <input
                    type="text"
                    className={styles.input}
                    placeholder="e.g. Unload at Bay 2, Contact Mr. Sharma"
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Sticky Summary Sidebar */}
        <aside className={styles.sideCol}>
          <div className={styles.summaryCard}>
            <h4 className={styles.summaryHeading}>LR Booking Summary</h4>

            <div className={styles.summaryItem}>
              <span>LR Number</span>
              <strong>{lrNumber}</strong>
            </div>

            <div className={styles.summaryItem}>
              <span>Consignor Party</span>
              <strong>{selectedParty?.companyName || "Not Selected"}</strong>
            </div>

            <div className={styles.summaryItem}>
              <span>Route</span>
              <p>{fromStation.split(",")[0]} &rarr; {toStation.split(",")[0]}</p>
            </div>

            <div className={styles.summaryItem}>
              <span>Total Packages</span>
              <strong>{totalQty} Units</strong>
            </div>

            <div className={styles.summaryItem}>
              <span>Charged Weight</span>
              <strong>{totalWeightTon.toFixed(2)} Tons</strong>
            </div>

            <div className={styles.summaryDivider} />

            <div className={styles.summaryItem}>
              <span>Basic Freight</span>
              <strong>₹{freightAmount.toLocaleString("en-IN")}</strong>
            </div>

            <div className={styles.summaryItem}>
              <span>Advance Received</span>
              <span>₹{advanceAmount.toLocaleString("en-IN")}</span>
            </div>

            <div className={styles.summaryTotal}>
              <span>Balance to Collect:</span>
              <strong>₹{balanceAmount.toLocaleString("en-IN")}</strong>
            </div>

            <div className={styles.actionBtnGroup}>
              <button
                type="button"
                className={styles.saveBtn}
                onClick={() => handleSubmit(false)}
              >
                {isEditMode ? "Update LR / Bilty" : "Save LR / Bilty"}
              </button>

              {!isEditMode && (
                <button
                  type="button"
                  className={styles.saveAndDispatchBtn}
                  onClick={() => handleSubmit(true)}
                >
                  Save &amp; Assign to Trip &rarr;
                </button>
              )}

              <button
                type="button"
                className={styles.cancelBtn}
                onClick={() => navigate(isEditMode ? `/lr/${existingLr.id}` : "/lr")}
              >
                Cancel
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* Quick Add Party Modal with GSTIN Fetch */}
      <AddPartyModal
        open={addPartyModalOpen}
        onClose={() => setAddPartyModalOpen(false)}
        onPartyAdded={handlePartyCreated}
      />
    </div>
  );
};

export default LRCreate;
