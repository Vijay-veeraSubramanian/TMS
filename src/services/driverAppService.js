/**
 * Driver Mobile App Service & Store
 * Handles Driver App authentication by Vehicle Reg No + PIN/Password,
 * Admin credential provisioning & reset requests, active job card retrieval,
 * status progression, gate GPS verification, fuel logging, and reimbursement claims.
 */

import { getLRById, getLRs, updateLR } from "./lrStore";
import { updateConsigneeGateCoords } from "./consigneeStore";
import { updateCustomerGateCoords } from "../pages/CustomerVendor/customerStore";
import { getVehicles } from "../pages/Vehicle/vehicleStore";
import { extractPincode, findStationMeta, formatMapQuery } from "../utils/locationUtils";

const DRIVER_APP_STORAGE_KEY = "tms_driver_app_state";
const DRIVER_CREDENTIALS_KEY = "tms_driver_credentials";
const DRIVER_RESET_REQUESTS_KEY = "tms_driver_reset_requests";

// Default admin-configured credentials for Own Fleet Trucks
export const VEHICLE_CREDENTIALS = [
  { vehicleNo: "TN55J5542", pin: "1234", driverName: "Swami Murugan", driverPhone: "8760073577" },
  { vehicleNo: "TN 38 AB 1234", pin: "1234", driverName: "S. Murugan", driverPhone: "9840011223" },
  { vehicleNo: "TN 29 CJ 8871", pin: "1234", driverName: "K. Prabhu", driverPhone: "9841022334" },
  { vehicleNo: "TN 38 A8 9812", pin: "1234", driverName: "R. Selvam", driverPhone: "9842033445" },
  { vehicleNo: "KA 05 MF 4420", pin: "1234", driverName: "M. Anand", driverPhone: "9843044556" },
  { vehicleNo: "MH 12 QR 5501", pin: "1234", driverName: "T. Karthik", driverPhone: "9844055667" },
];

export const normalizeVehNo = (v = "") => String(v).replace(/[^a-zA-Z0-9]/g, "").toUpperCase();

export const generateRandomPin = (length = 4) => {
  const min = 10 ** (length - 1);
  const max = 10 ** length - 1;
  return String(Math.floor(min + Math.random() * (max - min + 1)));
};

const seedCredentialsIfEmpty = () => {
  const existing = localStorage.getItem(DRIVER_CREDENTIALS_KEY);
  if (existing) return;

  const map = new Map();
  VEHICLE_CREDENTIALS.forEach((v, idx) => {
    const norm = normalizeVehNo(v.vehicleNo);
    map.set(norm, {
      id: `DCRED-${101 + idx}`,
      vehicleNo: v.vehicleNo,
      driverName: v.driverName,
      driverPhone: v.driverPhone,
      loginMode: "PIN",
      pin: v.pin,
      mustChangeOnLogin: false,
      status: "Active", // Active | Locked | Revoked
      failedAttempts: 0,
      lastLoginAt: null,
      updatedAt: new Date().toISOString(),
      resetHistory: [],
    });
  });

  // Ensure any registered own vehicles from vehicleStore also appear ready to provision
  getVehicles().forEach((veh, idx) => {
    const reg = veh.regNo || veh.truckNumber;
    const norm = normalizeVehNo(reg);
    if (reg && !map.has(norm)) {
      map.set(norm, {
        id: `DCRED-${201 + idx}`,
        vehicleNo: reg,
        driverName: veh.driverName || "Assigned Driver",
        driverPhone: veh.driverPhone || "",
        loginMode: "PIN",
        pin: "1234",
        mustChangeOnLogin: true,
        status: "Active",
        failedAttempts: 0,
        lastLoginAt: null,
        updatedAt: new Date().toISOString(),
        resetHistory: [{ at: new Date().toISOString(), action: "Auto-seeded default PIN" }],
      });
    }
  });

  localStorage.setItem(DRIVER_CREDENTIALS_KEY, JSON.stringify(Array.from(map.values())));
};

export const getDriverCredentials = () => {
  seedCredentialsIfEmpty();
  try {
    const parsed = JSON.parse(localStorage.getItem(DRIVER_CREDENTIALS_KEY));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const saveDriverCredentials = (list) => {
  localStorage.setItem(DRIVER_CREDENTIALS_KEY, JSON.stringify(list));
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("tms-driver-creds-updated"));
  }
};

export const createOrUpdateDriverCredential = ({
  vehicleNo,
  driverName,
  driverPhone = "",
  loginMode = "PIN",
  pin,
  mustChangeOnLogin = true,
}) => {
  const cleanVeh = String(vehicleNo || "").trim().toUpperCase();
  if (!cleanVeh || !pin) return null;

  const list = getDriverCredentials();
  const norm = normalizeVehNo(cleanVeh);
  const now = new Date().toISOString();
  const idx = list.findIndex((c) => normalizeVehNo(c.vehicleNo) === norm);

  if (idx >= 0) {
    const existing = list[idx];
    const updatedItem = {
      ...existing,
      vehicleNo: cleanVeh,
      driverName: driverName || existing.driverName,
      driverPhone: driverPhone || existing.driverPhone,
      loginMode,
      pin: String(pin).trim(),
      mustChangeOnLogin: Boolean(mustChangeOnLogin),
      status: "Active",
      failedAttempts: 0,
      updatedAt: now,
      resetHistory: [
        { at: now, action: `Credential updated (${loginMode})` },
        ...(existing.resetHistory || []).slice(0, 9),
      ],
    };
    const next = list.map((c, i) => (i === idx ? updatedItem : c));
    saveDriverCredentials(next);
    return updatedItem;
  }

  const created = {
    id: `DCRED-${Date.now().toString().slice(-5)}`,
    vehicleNo: cleanVeh,
    driverName: driverName || "Fleet Driver",
    driverPhone,
    loginMode,
    pin: String(pin).trim(),
    mustChangeOnLogin: Boolean(mustChangeOnLogin),
    status: "Active",
    failedAttempts: 0,
    lastLoginAt: null,
    updatedAt: now,
    resetHistory: [{ at: now, action: `Created ${loginMode} login` }],
  };
  saveDriverCredentials([created, ...list]);
  return created;
};

export const resetDriverCredential = ({
  vehicleNo,
  newPin,
  mustChangeOnLogin = true,
  reason = "Admin PIN Reset",
}) => {
  const list = getDriverCredentials();
  const norm = normalizeVehNo(vehicleNo);
  const now = new Date().toISOString();
  const next = list.map((c) => {
    if (normalizeVehNo(c.vehicleNo) !== norm) return c;
    return {
      ...c,
      pin: String(newPin).trim(),
      mustChangeOnLogin: Boolean(mustChangeOnLogin),
      status: "Active",
      failedAttempts: 0,
      updatedAt: now,
      resetHistory: [
        { at: now, action: reason },
        ...(c.resetHistory || []).slice(0, 9),
      ],
    };
  });
  saveDriverCredentials(next);

  // Resolve any pending reset requests for this vehicle
  const reqs = getDriverResetRequests().map((r) =>
    normalizeVehNo(r.vehicleNo) === norm && r.status === "Pending"
      ? { ...r, status: "Resolved", resolvedAt: now }
      : r
  );
  localStorage.setItem(DRIVER_RESET_REQUESTS_KEY, JSON.stringify(reqs));

  return next.find((c) => normalizeVehNo(c.vehicleNo) === norm) || null;
};

export const setDriverCredentialStatus = (vehicleNo, nextStatus) => {
  const list = getDriverCredentials();
  const norm = normalizeVehNo(vehicleNo);
  const now = new Date().toISOString();
  const next = list.map((c) => {
    if (normalizeVehNo(c.vehicleNo) !== norm) return c;
    return {
      ...c,
      status: nextStatus,
      failedAttempts: nextStatus === "Active" ? 0 : c.failedAttempts,
      updatedAt: now,
      resetHistory: [
        { at: now, action: `Status changed to ${nextStatus}` },
        ...(c.resetHistory || []).slice(0, 9),
      ],
    };
  });
  saveDriverCredentials(next);

  const logged = getLoggedInDriver();
  if (logged && normalizeVehNo(logged.vehicleNo) === norm && nextStatus !== "Active") {
    driverLogout();
  }
  return next.find((c) => normalizeVehNo(c.vehicleNo) === norm) || null;
};

export const getDriverResetRequests = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(DRIVER_RESET_REQUESTS_KEY) || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
};

export const submitDriverResetRequest = ({ vehicleNo, driverPhone = "", reason = "Forgot PIN" }) => {
  const cleanVeh = String(vehicleNo || "").trim().toUpperCase();
  if (!cleanVeh) return { success: false, message: "Enter Vehicle Registration Number first." };
  const list = getDriverCredentials();
  const matched = list.find((c) => normalizeVehNo(c.vehicleNo) === normalizeVehNo(cleanVeh));
  if (!matched) {
    return { success: false, message: `Vehicle ${cleanVeh} is not registered for Driver App access.` };
  }

  const reqs = getDriverResetRequests();
  const newReq = {
    id: `RST-${Date.now().toString().slice(-5)}`,
    vehicleNo: matched.vehicleNo,
    driverName: matched.driverName,
    driverPhone: driverPhone || matched.driverPhone,
    reason,
    status: "Pending",
    requestedAt: new Date().toLocaleString(),
  };
  localStorage.setItem(DRIVER_RESET_REQUESTS_KEY, JSON.stringify([newReq, ...reqs]));
  return { success: true, request: newReq };
};

export const dismissDriverResetRequest = (id) => {
  const reqs = getDriverResetRequests().map((r) =>
    r.id === id ? { ...r, status: "Dismissed", resolvedAt: new Date().toISOString() } : r
  );
  localStorage.setItem(DRIVER_RESET_REQUESTS_KEY, JSON.stringify(reqs));
};

export const driverLogin = (vehicleNo, pin) => {
  const cleanVeh = normalizeVehNo(vehicleNo);
  const creds = getDriverCredentials();
  const idx = creds.findIndex((v) => normalizeVehNo(v.vehicleNo) === cleanVeh);

  if (idx < 0) {
    return {
      success: false,
      message: "Vehicle not registered for Driver App. Ask Admin to provision login in Settings.",
    };
  }

  const record = creds[idx];
  if (record.status === "Revoked") {
    return {
      success: false,
      message: "Access revoked by Admin. Contact Transport Office to re-enable.",
    };
  }
  if (record.status === "Locked") {
    return {
      success: false,
      message: "Account locked after repeated wrong attempts. Use 'Forgot PIN' to request an Admin reset.",
    };
  }

  if (String(record.pin) === String(pin).trim()) {
    const now = new Date().toISOString();
    const updatedRecord = {
      ...record,
      failedAttempts: 0,
      lastLoginAt: now,
    };
    const nextCreds = creds.map((c, i) => (i === idx ? updatedRecord : c));
    saveDriverCredentials(nextCreds);
    localStorage.setItem(DRIVER_APP_STORAGE_KEY, JSON.stringify(updatedRecord));
    return {
      success: true,
      user: updatedRecord,
      mustChangeOnLogin: Boolean(updatedRecord.mustChangeOnLogin),
    };
  }

  const nextAttempts = (record.failedAttempts || 0) + 1;
  const locked = nextAttempts >= 5;
  const nextCreds = creds.map((c, i) =>
    i === idx
      ? {
          ...c,
          failedAttempts: nextAttempts,
          status: locked ? "Locked" : c.status,
        }
      : c
  );
  saveDriverCredentials(nextCreds);

  return {
    success: false,
    message: locked
      ? "Account locked after 5 failed attempts. Request a reset from Admin."
      : `Invalid PIN / Password (${5 - nextAttempts} attempt(s) left)`,
  };
};

export const updateDriverOwnSecret = (vehicleNo, newSecret) => {
  const trimmed = String(newSecret || "").trim();
  if (trimmed.length < 4) {
    return { success: false, message: "PIN / Password must be at least 4 characters." };
  }
  const norm = normalizeVehNo(vehicleNo);
  const now = new Date().toISOString();
  const creds = getDriverCredentials();
  const next = creds.map((c) => {
    if (normalizeVehNo(c.vehicleNo) !== norm) return c;
    return {
      ...c,
      pin: trimmed,
      mustChangeOnLogin: false,
      updatedAt: now,
      resetHistory: [
        { at: now, action: "Changed by Driver on device" },
        ...(c.resetHistory || []).slice(0, 9),
      ],
    };
  });
  saveDriverCredentials(next);

  const updatedUser = next.find((c) => normalizeVehNo(c.vehicleNo) === norm);
  if (updatedUser) {
    localStorage.setItem(DRIVER_APP_STORAGE_KEY, JSON.stringify(updatedUser));
  }
  return { success: true, user: updatedUser };
};

export const getLoggedInDriver = () => {
  try {
    const raw = localStorage.getItem(DRIVER_APP_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const driverLogout = () => {
  localStorage.removeItem(DRIVER_APP_STORAGE_KEY);
};

const resolveEndpointLocation = (lrLoc, address, station) => {
  const pin = lrLoc?.pincode || extractPincode(address);
  const meta = findStationMeta({ station, pincode: pin, address });
  const lat = Number.isFinite(Number(lrLoc?.lat)) && Number(lrLoc.lat) !== 0 ? Number(lrLoc.lat) : meta?.lat ?? null;
  const lng = Number.isFinite(Number(lrLoc?.lng)) && Number(lrLoc.lng) !== 0 ? Number(lrLoc.lng) : meta?.lng ?? null;
  const source = lrLoc?.source || (meta ? "hub_catalog" : "manual");
  return {
    address: address || station,
    station,
    pincode: pin || meta?.pincode || "",
    lat,
    lng,
    source,
    hasExactGps: Boolean(lat && lng && source !== "hub_catalog"),
    mapQuery: formatMapQuery({ lat, lng, address, station }),
  };
};

/**
 * Returns the currently active job card for the logged-in vehicle
 */
export const getActiveJobForVehicle = (vehicleNo) => {
  if (!vehicleNo) return null;
  const cleanVeh = normalizeVehNo(vehicleNo);

  const allLRs = getLRs();
  const activeLR = allLRs.find(
    (lr) =>
      lr.vehicleNo &&
      normalizeVehNo(lr.vehicleNo) === cleanVeh &&
      lr.status !== "Delivered" &&
      lr.status !== "Bill Raised"
  );

  if (activeLR) {
    const fromMeta = resolveEndpointLocation(
      activeLR.fromLocation,
      activeLR.fromAddress || activeLR.fromStation,
      activeLR.fromStation
    );
    const destAddr = activeLR.toAddress || activeLR.consigneeAddress || activeLR.toStation;
    const toMeta = resolveEndpointLocation(activeLR.toLocation, destAddr, activeLR.toStation);

    return {
      tripId: activeLR.tripId || "TRP-CURRENT",
      vehicleNo: activeLR.vehicleNo,
      driverName: activeLR.driverName || "Driver",
      driverPhone: activeLR.driverPhone || "—",
      status: activeLR.status || "In Transit",
      lrNumber: activeLR.lrNumber,
      lrId: activeLR.id,
      consignor: {
        partyId: activeLR.partyId || null,
        name: activeLR.partyName,
        phone: activeLR.partyPhone,
        ...fromMeta,
      },
      consignee: {
        name: activeLR.consigneeName || activeLR.partyName,
        phone: activeLR.consigneePhone || "—",
        deliveryAddress: activeLR.consigneeAddress || destAddr,
        unloadingPointDifferent: Boolean(
          activeLR.toAddress &&
            activeLR.consigneeAddress &&
            activeLR.toAddress.trim() !== activeLR.consigneeAddress.trim()
        ),
        ...toMeta,
      },
      material: `${activeLR.totalQty || 1} ${activeLR.qtyUnit || "Units"} ${activeLR.items?.[0]?.description || "Goods"} (${activeLR.totalWeight || "—"} ${activeLR.weightUnit || "TON"})`,
      freight: activeLR.freight,
      advanceReceived: activeLR.advanceAmount,
      balanceToCollect: activeLR.balanceAmount,
      ewayBillNumber: activeLR.ewayBillNumber,
    };
  }

  return {
    tripId: "T1-2026-1",
    vehicleNo: vehicleNo,
    driverName: "Swami Murugan",
    driverPhone: "8760073577",
    status: "In Transit",
    lrNumber: "B1-2026-1",
    lrId: "LR-1001",
    consignor: {
      partyId: "CUST-100001",
      name: "Everest Textiles Pvt Ltd",
      phone: "9876543210",
      address: "Plot 14, Guindy Industrial Estate, Chennai, TN 600032",
      station: "Chennai, Tamil Nadu",
      pincode: "600032",
      lat: 13.0107,
      lng: 80.2129,
      source: "party_master",
      hasExactGps: true,
      mapQuery: "13.0107,80.2129",
    },
    consignee: {
      name: "Coimbatore Mill Stores",
      phone: "9443218765",
      address: "No. 22, RS Puram, Coimbatore, Tamil Nadu 641002",
      deliveryAddress: "No. 22, RS Puram, Coimbatore, Tamil Nadu 641002",
      station: "Coimbatore, Tamil Nadu",
      pincode: "641002",
      lat: 11.0018,
      lng: 76.9628,
      source: "consignee_master",
      hasExactGps: true,
      unloadingPointDifferent: false,
      mapQuery: "11.0018,76.9628",
    },
    material: "2000 Box Cotton Yarn Cones (12 TON)",
    freight: 14400,
    advanceReceived: 2000,
    balanceToCollect: 12400,
    ewayBillNumber: "241289456712",
  };
};

export const updateDriverJobStatus = (lrId, newStatus) => {
  if (lrId) {
    updateLR(lrId, { status: newStatus });
  }
  return true;
};

export const saveVerifiedGateLocation = ({
  lrId,
  side,
  partyId,
  partyName,
  lat,
  lng,
  address,
  station,
  pincode,
}) => {
  const cleanLat = Number(Number(lat).toFixed(6));
  const cleanLng = Number(Number(lng).toFixed(6));
  if (!Number.isFinite(cleanLat) || !Number.isFinite(cleanLng)) return false;

  if (lrId) {
    const lr = getLRById(lrId);
    if (lr) {
      if (side === "from") {
        updateLR(lrId, {
          fromLocation: {
            ...(lr.fromLocation || {}),
            station: lr.fromStation || station,
            address: lr.fromAddress || address,
            pincode: lr.fromLocation?.pincode || pincode || "",
            lat: cleanLat,
            lng: cleanLng,
            source: "driver_gps",
          },
        });
      } else {
        updateLR(lrId, {
          toLocation: {
            ...(lr.toLocation || {}),
            station: lr.toStation || station,
            address: lr.toAddress || address,
            pincode: lr.toLocation?.pincode || pincode || "",
            lat: cleanLat,
            lng: cleanLng,
            source: "driver_gps",
          },
        });
      }
    }
  }

  if (side === "from" && (partyId || partyName)) {
    updateCustomerGateCoords(partyId || partyName, { lat: cleanLat, lng: cleanLng, source: "driver_gps" });
  } else if (side === "to" && partyName) {
    updateConsigneeGateCoords(partyName, {
      lat: cleanLat,
      lng: cleanLng,
      pincode,
      address,
      station,
      source: "driver_gps",
    });
  }

  return true;
};

export const addDriverFuelEntry = (entry) => {
  const FUEL_KEY = "tms_driver_fuel_logs";
  const existing = JSON.parse(localStorage.getItem(FUEL_KEY) || "[]");
  const newRecord = {
    id: `FUEL-${Date.now()}`,
    ...entry,
    recordedAt: new Date().toLocaleString(),
  };
  localStorage.setItem(FUEL_KEY, JSON.stringify([newRecord, ...existing]));
  return newRecord;
};

export const addDriverClaim = (claim) => {
  const CLAIMS_KEY = "tms_driver_claims";
  const existing = JSON.parse(localStorage.getItem(CLAIMS_KEY) || "[]");
  const newRecord = {
    id: `CLAIM-${Date.now()}`,
    ...claim,
    status: "Pending Approval",
    recordedAt: new Date().toLocaleString(),
  };
  localStorage.setItem(CLAIMS_KEY, JSON.stringify([newRecord, ...existing]));
  return newRecord;
};

export const getDriverClaims = () => {
  const CLAIMS_KEY = "tms_driver_claims";
  return JSON.parse(localStorage.getItem(CLAIMS_KEY) || "[]");
};
