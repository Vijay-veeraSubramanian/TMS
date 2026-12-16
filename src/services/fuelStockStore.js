/**
 * Fuel Stock & Consumption Service (Hybrid Stock + Direct Trip Mode)
 * Tracks Fuel In (Fuel Station credit / Fuel Card / Cash or Bank Paid -> Stock ↑, No P&L)
 * and Fuel Out (Trip end at weighted average rate -> Stock ↓, Trip Expense ↑, No Ledger line).
 */

import { getTripById, updateTrip } from "../pages/Trip/data/tripStore";
import { addExpense } from "./expenseStore";
import { resolveMoneyLedger, addVoucher } from "./voucherStore";
import { isBankPaymentMode } from "./bankStore";

const FUEL_STOCK_KEY = "tms_fuel_stock";

const seedIfEmpty = () => {
  if (!localStorage.getItem(FUEL_STOCK_KEY)) {
    localStorage.setItem(FUEL_STOCK_KEY, JSON.stringify([]));
  }
};

export const getFuelStockEntries = () => {
  seedIfEmpty();
  try {
    const raw = JSON.parse(localStorage.getItem(FUEL_STOCK_KEY));
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
};

const saveFuelStockEntries = (list) => {
  localStorage.setItem(FUEL_STOCK_KEY, JSON.stringify(list));
};

const normVeh = (v = "") => String(v).replace(/\s+/g, "").toUpperCase();

/**
 * Returns per-vehicle stock summary: litres on hand, avg rate, total stock value.
 */
export const getVehicleFuelStockSummary = (vehicleNo = null) => {
  const entries = getFuelStockEntries().filter((e) => e.status !== "Reversed");
  const map = new Map();

  entries.forEach((e) => {
    const key = normVeh(e.vehicleNo);
    if (!key) return;
    if (!map.has(key)) {
      map.set(key, {
        vehicleKey: key,
        vehicleNo: e.vehicleNo,
        litresIn: 0,
        litresOut: 0,
        valueIn: 0,
        valueOut: 0,
        litresBalance: 0,
        stockValue: 0,
        avgRate: 95,
      });
    }
    const row = map.get(key);
    const ltrs = Number(e.litres) || 0;
    const val = Number(e.value) || 0;
    if (e.inOut === "IN") {
      row.litresIn += ltrs;
      row.valueIn += val;
    } else {
      row.litresOut += ltrs;
      row.valueOut += val;
    }
  });

  const summaries = Array.from(map.values()).map((r) => {
    const litresBalance = Math.max(Number((r.litresIn - r.litresOut).toFixed(2)), 0);
    const stockValue = Math.max(Math.round(r.valueIn - r.valueOut), 0);
    const avgRate =
      litresBalance > 0
        ? Number((stockValue / litresBalance).toFixed(2))
        : r.litresIn > 0
        ? Number((r.valueIn / r.litresIn).toFixed(2))
        : 95;
    return { ...r, litresBalance, stockValue, avgRate };
  });

  if (vehicleNo) {
    return (
      summaries.find((s) => s.vehicleKey === normVeh(vehicleNo)) || {
        vehicleKey: normVeh(vehicleNo),
        vehicleNo,
        litresIn: 0,
        litresOut: 0,
        valueIn: 0,
        valueOut: 0,
        litresBalance: 0,
        stockValue: 0,
        avgRate: 95,
      }
    );
  }
  return summaries;
};

export const getTotalFuelStockValue = () =>
  getVehicleFuelStockSummary().reduce((sum, s) => sum + (Number(s.stockValue) || 0), 0);

/**
 * Records Fuel In (Tank fill):
 *  - Fuel Station (Credit): Cr Vendor, Stock ↑, No P&L
 *  - Fuel Card: Cr Fuel Card Wallet, Stock ↑, No P&L
 *  - Paid (Cash/Bank): Cr Cash/Bank, Stock ↑, No P&L
 * If `directToTrip` is true and `tripId` is supplied, also consumes as Fuel Out right away.
 */
export const recordFuelIn = ({
  vehicleNo,
  tripId = null,
  date,
  sourceMode = "Fuel Station", // "Fuel Station" | "Fuel Card" | "Paid"
  paymentMode = "Cash", // used when sourceMode === "Paid" or Fuel Card brand
  bankAccountId = null,
  bankAccountName = "",
  vendorId = null,
  vendorName = "Fuel Station",
  tankType = "Full", // "Full" | "Part"
  kms = 0,
  litres,
  rate,
  slipNo = "",
  notes = "",
  directToTrip = false,
}) => {
  const numLitres = Number(litres) || 0;
  const numRate = Number(rate) || 0;
  const value = Math.round(numLitres * numRate);
  if (!vehicleNo || numLitres <= 0 || value <= 0) return null;

  const entryDate = date || new Date().toISOString().split("T")[0];
  const isCredit = sourceMode === "Fuel Station";
  const isCard = sourceMode === "Fuel Card";

  let creditLine;
  let resolvedMode = paymentMode;
  if (isCredit) {
    const vKey = vendorId || vendorName;
    resolvedMode = "Fuel Station (Credit)";
    creditLine = { ledgerType: "VENDOR", entityId: vKey, entityName: vendorName, dr: 0, cr: value };
  } else if (isCard) {
    const cardMode = paymentMode.toLowerCase().includes("fuel") ? paymentMode : "Fuel Card (BPCL)";
    resolvedMode = cardMode;
    const money = resolveMoneyLedger(cardMode, null, "");
    creditLine = { ledgerType: money.ledgerType, entityId: money.entityId, entityName: money.entityName, dr: 0, cr: value };
  } else {
    const money = resolveMoneyLedger(paymentMode, bankAccountId, bankAccountName);
    creditLine = { ledgerType: money.ledgerType, entityId: money.entityId, entityName: money.entityName, dr: 0, cr: value };
  }

  const stockRow = {
    id: `FUEL-IN-${Date.now().toString().slice(-6)}`,
    vehicleNo,
    tripId: tripId || null,
    date: entryDate,
    inOut: "IN",
    sourceMode,
    paymentMode: resolvedMode,
    vendorId: isCredit ? vendorId || vendorName : null,
    vendorName: isCredit ? vendorName : "",
    tankType,
    kms: Number(kms) || 0,
    litres: numLitres,
    rate: numRate,
    value,
    slipNo: slipNo.trim(),
    notes: notes.trim() || `${tankType} Tank (${numLitres}L @ ₹${numRate}/L)`,
    status: "Active",
  };

  saveFuelStockEntries([stockRow, ...getFuelStockEntries()]);

  addVoucher({
    type: isCredit ? "Fuel In (Fuel Station Credit)" : isCard ? "Fuel In (Fuel Card)" : "Fuel In (Paid)",
    date: entryDate,
    level: tripId ? "TRIP" : "COMPANY",
    tripKind: "OWN",
    tripId: tripId || null,
    vehicleNo,
    vendorId: isCredit ? vendorId || vendorName : null,
    vendorName: isCredit ? vendorName : "",
    category: "Fuel Stock In",
    plLine: "NONE",
    plSign: 0,
    paymentMode: resolvedMode,
    bankAccountId: !isCredit && !isCard && isBankPaymentMode(paymentMode) ? bankAccountId : null,
    bankAccountName: !isCredit && !isCard && isBankPaymentMode(paymentMode) ? bankAccountName : "",
    amount: value,
    paidAmount: isCredit ? 0 : value,
    status: isCredit ? "Pending" : "Completed",
    notes: `${vehicleNo} · ${numLitres}L @ ₹${numRate}/L${slipNo ? ` · Slip ${slipNo}` : ""}`,
    journalLines: [creditLine],
  });

  if (directToTrip && tripId) {
    recordFuelOut({
      vehicleNo,
      tripId,
      litres: numLitres,
      rate: numRate,
      date: entryDate,
      notes: `Direct trip fuel (${numLitres}L @ ₹${numRate}/L)`,
    });
  }

  return stockRow;
};

/**
 * Records Fuel Out (consumed on a trip at average rate):
 *  - Stock ↓ (litres, value)
 *  - Trip Expense ↑ (Fuel Out, synced to tripStore), No Ledger cash/vendor line
 */
export const recordFuelOut = ({
  vehicleNo,
  tripId,
  litres,
  rate = null,
  date,
  notes = "",
}) => {
  const trip = tripId ? getTripById(tripId) : null;
  const targetVehicle = vehicleNo || trip?.vehicle;
  const numLitres = Number(litres) || 0;
  if (!targetVehicle || !tripId || numLitres <= 0) return null;

  const summary = getVehicleFuelStockSummary(targetVehicle);
  const usedRate = Number(rate) > 0 ? Number(rate) : summary.avgRate || 95;
  const value = Math.round(numLitres * usedRate);
  const entryDate = date || new Date().toISOString().split("T")[0];

  const stockRow = {
    id: `FUEL-OUT-${Date.now().toString().slice(-6)}`,
    vehicleNo: targetVehicle,
    tripId,
    date: entryDate,
    inOut: "OUT",
    sourceMode: "Fuel Out (Avg Rate)",
    paymentMode: "Fuel Stock Consumption",
    vendorId: null,
    vendorName: "",
    tankType: "Consumed",
    kms: trip?.endKms || 0,
    litres: numLitres,
    rate: usedRate,
    value,
    slipNo: "",
    notes: notes || `Fuel Out for ${tripId}: ${numLitres}L @ ₹${usedRate}/L avg`,
    status: "Active",
  };

  saveFuelStockEntries([stockRow, ...getFuelStockEntries()]);

  // Sync to expenseStore as "Fuel Out" (paymentMode: "Fuel Stock" -> does not hit Cash/Bank ledger!)
  addExpense({
    scope: "Trip",
    tripId,
    vehicleNo: targetVehicle,
    category: "Fuel / Diesel (Fuel Out)",
    date: entryDate,
    amount: value,
    paymentMode: "Fuel Stock",
    paidTo: "Vehicle Fuel Stock",
    notes: `${numLitres}L @ ₹${usedRate}/L avg (Stock Consumption)`,
    source: "Fuel Stock Out",
  });

  // Also ensure tripStore reflects updated fuelCost
  if (trip) {
    updateTrip(tripId, { endKms: trip.endKms || undefined });
  }

  return stockRow;
};

export default {
  getFuelStockEntries,
  getVehicleFuelStockSummary,
  getTotalFuelStockValue,
  recordFuelIn,
  recordFuelOut,
};
