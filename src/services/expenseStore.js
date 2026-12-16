/**
 * Expense Store & Service
 * Tracks Trip Expenses (Fuel, Toll, Driver Bata, Loading/Hamali, Repair/RTO),
 * Truck Expenses (Maintenance, Tyres, Insurance, Permit), and Other Expenses (Office/Overheads).
 * Automatically syncs Trip expenses into tripStore for live Trip-wise P&L!
 */

import { getTripById, updateTrip } from "../pages/Trip/data/tripStore";

const EXPENSE_KEY = "tms_expenses";
const DRIVER_FUEL_KEY = "tms_driver_fuel_logs";
const DRIVER_CLAIMS_KEY = "tms_driver_claims";

export const DUMMY_EXPENSES = [
  {
    id: "EXP-1001",
    scope: "Trip", // "Trip" | "Truck" | "Other"
    tripId: "TRP-2026-101",
    vehicleNo: "TN55J5542",
    category: "Fuel / Diesel",
    date: "2026-11-11",
    amount: 11800,
    paymentMode: "Fuel Card (BPCL)",
    paidTo: "BPCL Highway Pump, Krishnagiri",
    notes: "125 Litres @ ₹94.40/L",
    source: "Office Entry",
    status: "Approved",
  },
  {
    id: "EXP-1002",
    scope: "Trip",
    tripId: "TRP-2026-101",
    vehicleNo: "TN55J5542",
    category: "Toll / FASTag",
    date: "2026-11-11",
    amount: 1450,
    paymentMode: "FASTag Wallet",
    paidTo: "NHAI FASTag",
    notes: "Chennai - Coimbatore 4 Toll Plazas",
    source: "FASTag Sync",
    status: "Approved",
  },
  {
    id: "EXP-1003",
    scope: "Trip",
    tripId: "TRP-2026-101",
    vehicleNo: "TN55J5542",
    category: "Driver Bata",
    date: "2026-11-11",
    amount: 1500,
    paymentMode: "Cash",
    paidTo: "Swami Murugan",
    notes: "Trip allowance paid at dispatch",
    source: "Office Entry",
    status: "Approved",
  },
  {
    id: "EXP-1004",
    scope: "Trip",
    tripId: "TRP-2026-101",
    vehicleNo: "TN55J5542",
    category: "Loading / Hamali",
    date: "2026-11-11",
    amount: 600,
    paymentMode: "Cash",
    paidTo: "Guindy Loading Union",
    notes: "Bay 3 loading charges",
    source: "Office Entry",
    status: "Approved",
  },
  {
    id: "EXP-1005",
    scope: "Trip",
    tripId: "TRP-2026-102",
    vehicleNo: "TN 38 AB 1234",
    category: "Fuel / Diesel",
    date: "2026-11-10",
    amount: 8400,
    paymentMode: "Fuel Card (HPCL)",
    paidTo: "HPCL Auto Care, Hosur",
    notes: "89 Litres Diesel",
    source: "Office Entry",
    status: "Approved",
  },
  {
    id: "EXP-1006",
    scope: "Trip",
    tripId: "TRP-2026-102",
    vehicleNo: "TN 38 AB 1234",
    category: "Toll / FASTag",
    date: "2026-11-10",
    amount: 980,
    paymentMode: "FASTag Wallet",
    paidTo: "NHAI FASTag",
    notes: "Coimbatore - Bengaluru tolls",
    source: "FASTag Sync",
    status: "Approved",
  },
  {
    id: "EXP-1007",
    scope: "Trip",
    tripId: "TRP-2026-102",
    vehicleNo: "TN 38 AB 1234",
    category: "Driver Bata",
    date: "2026-11-10",
    amount: 1200,
    paymentMode: "Cash",
    paidTo: "S. Murugan",
    notes: "Trip allowance",
    source: "Office Entry",
    status: "Approved",
  },
  {
    id: "EXP-1008",
    scope: "Trip",
    tripId: "TRP-2026-102",
    vehicleNo: "TN 38 AB 1234",
    category: "Loading / Hamali",
    date: "2026-11-11",
    amount: 400,
    paymentMode: "Cash",
    paidTo: "Whitefield Yard",
    notes: "Unloading tip",
    source: "Office Entry",
    status: "Approved",
  },
  {
    id: "EXP-1009",
    scope: "Truck",
    tripId: null,
    vehicleNo: "TN55J5542",
    category: "Maintenance & Service",
    date: "2026-11-08",
    amount: 4200,
    paymentMode: "Bank (NEFT/UPI)",
    paidTo: "Sri Murugan Ashok Leyland Workshop",
    notes: "10,000 km oil filter & brake pad check",
    source: "Office Entry",
    status: "Approved",
  },
  {
    id: "EXP-1010",
    scope: "Other",
    tripId: null,
    vehicleNo: null,
    category: "Office & Yard Rent",
    date: "2026-11-01",
    amount: 22000,
    paymentMode: "Bank Transfer",
    paidTo: "Chennai Transport Nagar Yard",
    notes: "Monthly branch yard rent & dispatch office",
    source: "Office Entry",
    status: "Approved",
  },
];

const seedIfEmpty = () => {
  if (!localStorage.getItem(EXPENSE_KEY)) {
    localStorage.setItem(EXPENSE_KEY, JSON.stringify(DUMMY_EXPENSES));
  }
};

export const getAllExpensesRaw = () => {
  seedIfEmpty();
  try {
    const raw = JSON.parse(localStorage.getItem(EXPENSE_KEY));
    return Array.isArray(raw) ? raw : DUMMY_EXPENSES;
  } catch {
    return DUMMY_EXPENSES;
  }
};

export const getExpenses = () => {
  return getAllExpensesRaw().filter((e) => e.status !== "Reversed");
};

export const getExpensesByTrip = (tripId) => {
  if (!tripId) return [];
  return getExpenses().filter((e) => e.tripId === tripId && e.status !== "Rejected");
};

export const syncTripExpensesToTrip = (tripId) => {
  if (!tripId) return null;
  const trip = getTripById(tripId);
  if (!trip) return null;

  const tripExpenses = getExpensesByTrip(tripId);
  if (trip.category === "Brokerage") {
    const extraClaims = tripExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    const vendorFreight = Number(trip.vendorHire?.vendorFreight) || 0;
    const totalExpense = vendorFreight + extraClaims;
    return updateTrip(tripId, {
      totalExpense,
      profit: (Number(trip.freight) || 0) - totalExpense,
    });
  }

  // Own Truck expense breakdown
  const breakdown = {
    fuelCost: 0,
    tollExpense: 0,
    driverBata: 0,
    loadingUnloading: 0,
    otherExpense: 0,
  };

  tripExpenses.forEach((e) => {
    const amt = Number(e.amount) || 0;
    const cat = (e.category || "").toLowerCase();
    if (cat.includes("fuel") || cat.includes("diesel")) breakdown.fuelCost += amt;
    else if (cat.includes("toll") || cat.includes("fastag")) breakdown.tollExpense += amt;
    else if (cat.includes("bata") || cat.includes("allowance")) breakdown.driverBata += amt;
    else if (cat.includes("loading") || cat.includes("hamali") || cat.includes("unloading"))
      breakdown.loadingUnloading += amt;
    else breakdown.otherExpense += amt;
  });

  const totalExpense =
    breakdown.fuelCost +
    breakdown.tollExpense +
    breakdown.driverBata +
    breakdown.loadingUnloading +
    breakdown.otherExpense;

  return updateTrip(tripId, {
    expenses: breakdown,
    totalExpense,
    profit: (Number(trip.freight) || 0) - totalExpense,
  });
};

export const addExpense = (expense, skipSync = false) => {
  const list = getAllExpensesRaw();
  const newExp = {
    id: `EXP-${Date.now().toString().slice(-5)}`,
    date: new Date().toISOString().split("T")[0],
    status: "Approved",
    source: "Office Entry",
    ...expense,
    amount: Number(expense.amount) || 0,
  };
  const updated = [newExp, ...list];
  localStorage.setItem(EXPENSE_KEY, JSON.stringify(updated));

  if (!skipSync && newExp.tripId) {
    syncTripExpensesToTrip(newExp.tripId);
  }
  return newExp;
};

export const seedInitialTripExpenses = (trip) => {
  if (!trip || trip.category !== "Own Truck" || !trip.expenses) return;
  const { fuelCost, tollExpense, driverBata, loadingUnloading, otherExpense } = trip.expenses;
  const entries = [
    { category: "Fuel / Diesel", amount: fuelCost, paymentMode: "Fuel Card" },
    { category: "Toll / FASTag", amount: tollExpense, paymentMode: "FASTag Wallet" },
    { category: "Driver Bata", amount: driverBata, paymentMode: "Cash" },
    { category: "Loading / Hamali", amount: loadingUnloading, paymentMode: "Cash" },
    { category: "Other Trip Expense", amount: otherExpense, paymentMode: "Cash" },
  ];

  entries.forEach((item) => {
    if (Number(item.amount) > 0) {
      addExpense(
        {
          scope: "Trip",
          tripId: trip.id,
          vehicleNo: trip.vehicle,
          category: item.category,
          date: trip.date,
          amount: Number(item.amount),
          paymentMode: item.paymentMode,
          paidTo: trip.driverOrVendor || "Trip Dispatch",
          notes: `Initial dispatch estimate for ${trip.id}`,
          source: "Trip Dispatch",
        },
        true
      );
    }
  });
};

export const deleteExpense = (id, reason = "Reversed / Deleted by Accounts") => {
  const list = getAllExpensesRaw();
  const target = list.find((e) => e.id === id);
  const updated = list.map((e) =>
    e.id === id
      ? {
          ...e,
          status: "Reversed",
          reversedAt: new Date().toISOString().split("T")[0],
          reverseReason: reason,
        }
      : e
  );
  localStorage.setItem(EXPENSE_KEY, JSON.stringify(updated));
  if (target?.tripId) {
    syncTripExpensesToTrip(target.tripId);
  }
  return true;
};

// Driver App inbox helpers
export const getPendingDriverSubmissions = () => {
  let fuelLogs = [];
  let claims = [];
  try {
    fuelLogs = JSON.parse(localStorage.getItem(DRIVER_FUEL_KEY) || "[]");
    claims = JSON.parse(localStorage.getItem(DRIVER_CLAIMS_KEY) || "[]");
  } catch {
    fuelLogs = [];
    claims = [];
  }
  return {
    fuelLogs: fuelLogs.filter((f) => f.syncStatus !== "Approved" && f.syncStatus !== "Rejected"),
    claims: claims.filter((c) => c.status === "Pending Approval"),
  };
};

export const approveDriverFuelLog = (fuelId, tripId) => {
  const fuelLogs = JSON.parse(localStorage.getItem(DRIVER_FUEL_KEY) || "[]");
  const item = fuelLogs.find((f) => f.id === fuelId);
  if (!item) return null;

  const updated = fuelLogs.map((f) => (f.id === fuelId ? { ...f, syncStatus: "Approved" } : f));
  localStorage.setItem(DRIVER_FUEL_KEY, JSON.stringify(updated));

  return addExpense({
    scope: "Trip",
    tripId: tripId || item.tripId || null,
    vehicleNo: item.vehicleNo,
    category: "Fuel / Diesel",
    date: new Date().toISOString().split("T")[0],
    amount: Number(item.totalAmount) || 0,
    paymentMode: item.mode || "Fuel Card",
    paidTo: `Driver: ${item.driverName}`,
    notes: `${item.litres}L @ ₹${item.rate}/L (Odo: ${item.kms} km)`,
    source: "Driver Mobile App",
  });
};

export const approveDriverClaim = (claimId, tripId, { skipExpense = false, paymentMode = "Driver Khata" } = {}) => {
  const claims = JSON.parse(localStorage.getItem(DRIVER_CLAIMS_KEY) || "[]");
  const item = claims.find((c) => c.id === claimId);
  if (!item) return null;

  const updated = claims.map((c) => (c.id === claimId ? { ...c, status: "Approved" } : c));
  localStorage.setItem(DRIVER_CLAIMS_KEY, JSON.stringify(updated));

  if (skipExpense) return item;

  return addExpense({
    scope: "Trip",
    tripId: tripId || item.tripId || null,
    vehicleNo: item.vehicleNo,
    category: item.category || "Driver Claim",
    date: new Date().toISOString().split("T")[0],
    amount: Number(item.amount) || 0,
    paymentMode,
    driverName: item.driverName,
    paidTo: `Driver: ${item.driverName}`,
    notes: item.notes || "Approved from Driver Mobile App",
    source: "Driver Mobile App",
  });
};

export default {
  getAllExpensesRaw,
  getExpenses,
  getExpensesByTrip,
  addExpense,
  deleteExpense,
  syncTripExpensesToTrip,
  seedInitialTripExpenses,
  getPendingDriverSubmissions,
  approveDriverFuelLog,
  approveDriverClaim,
};
