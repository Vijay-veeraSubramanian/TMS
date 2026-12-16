/**
 * Unified ERP Reports Service
 * Pure aggregation & analytics engine consuming live TMS stores:
 *  - Trips (Own Fleet & Brokerage)
 *  - Expenses (Trip, Truck, Office/Other)
 *  - LRs (Consignments, GST metadata, E-Way Bill, POD)
 *  - Enhanced Invoices & Payment Vouchers
 *  - Accounting (Vendor Payments)
 *  - Master Data (Vehicles, Customers, Vendors)
 */

import dayjs from "dayjs";
import { getTrips } from "../pages/Trip/data/tripStore";
import { getExpenses } from "./expenseStore";
import { getLRs } from "./lrStore";
import { getEnhancedInvoices } from "./invoiceService";
import { getCustomers } from "../pages/CustomerVendor/customerStore";
import { getVendors } from "../pages/CustomerVendor/vendorStore";
import { getVehicles } from "../pages/Vehicle/vehicleStore";
import { getVendorPayments } from "./accountingStore";
import { getVouchers } from "./voucherStore";

export const COMPANY_STATE_CODE = "33"; // Tamil Nadu (Wheel Truckerz — Chennai)

const STATE_CODE_MAP = {
  "07": "Delhi (07)",
  "24": "Gujarat (24)",
  "27": "Maharashtra (27)",
  "29": "Karnataka (29)",
  "32": "Kerala (32)",
  "33": "Tamil Nadu (33)",
  "36": "Telangana (36)",
  "37": "Andhra Pradesh (37)",
};

export const formatInr = (val) => {
  const num = Number(val) || 0;
  const sign = num < 0 ? "-" : "";
  return `${sign}₹${Math.abs(Math.round(num)).toLocaleString("en-IN")}`;
};

export const formatInrDecimal = (val) => {
  const num = Number(val) || 0;
  const sign = num < 0 ? "-" : "";
  return `${sign}₹${Math.abs(num).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

export const resolveDatePreset = (presetKey) => {
  const now = dayjs();
  switch (presetKey) {
    case "thisMonth":
      return {
        dateFrom: now.startOf("month").format("YYYY-MM-DD"),
        dateTo: now.endOf("month").format("YYYY-MM-DD"),
        label: now.format("MMM YYYY"),
      };
    case "lastMonth": {
      const prev = now.subtract(1, "month");
      return {
        dateFrom: prev.startOf("month").format("YYYY-MM-DD"),
        dateTo: prev.endOf("month").format("YYYY-MM-DD"),
        label: prev.format("MMM YYYY"),
      };
    }
    case "thisQuarter": {
      const qStartMonth = Math.floor(now.month() / 3) * 3;
      const start = now.month(qStartMonth).startOf("month");
      const end = start.add(2, "month").endOf("month");
      return {
        dateFrom: start.format("YYYY-MM-DD"),
        dateTo: end.format("YYYY-MM-DD"),
        label: `${start.format("MMM")}–${end.format("MMM YYYY")}`,
      };
    }
    case "thisFy": {
      const fyStartYear = now.month() >= 3 ? now.year() : now.year() - 1;
      return {
        dateFrom: `${fyStartYear}-04-01`,
        dateTo: `${fyStartYear + 1}-03-31`,
        label: `FY ${fyStartYear}–${String(fyStartYear + 1).slice(-2)}`,
      };
    }
    case "all":
    default:
      return { dateFrom: "", dateTo: "", label: "All Recorded Data" };
  }
};

export const isWithinDateRange = (dateStr, dateFrom, dateTo) => {
  if (!dateFrom && !dateTo) return true;
  if (!dateStr) return false;
  const d = dayjs(dateStr);
  if (!d.isValid()) return true;
  if (dateFrom && d.isBefore(dayjs(dateFrom), "day")) return false;
  if (dateTo && d.isAfter(dayjs(dateTo), "day")) return false;
  return true;
};

const normalizeReg = (reg = "") => reg.replace(/\s+/g, "").toUpperCase();

// ============================================================================
// 1. OWN VEHICLE REPORT
// ============================================================================
export const getOwnVehicleReportData = ({
  dateFrom = "",
  dateTo = "",
  vehicleNo = "ALL",
  expenseCategory = "ALL",
} = {}) => {
  const allTrips = getTrips();
  const allExpenses = getExpenses();
  const masterVehicles = getVehicles();

  const ownTripsAll = allTrips.filter(
    (t) => t.category === "Own Truck" || t.tripType === "own"
  );

  const filteredOwnTrips = ownTripsAll.filter((t) => {
    const inDate = isWithinDateRange(t.date, dateFrom, dateTo);
    const inTruck =
      vehicleNo === "ALL" || normalizeReg(t.vehicle) === normalizeReg(vehicleNo);
    return inDate && inTruck;
  });

  // Collect all known own-fleet vehicles from trips, truck expenses, and master
  const ownRegSet = new Set();
  ownTripsAll.forEach((t) => t.vehicle && ownRegSet.add(t.vehicle));
  allExpenses
    .filter((e) => e.scope === "Truck" && e.vehicleNo)
    .forEach((e) => ownRegSet.add(e.vehicleNo));

  const vehicleMap = new Map();

  const ensureVehicle = (regNo, meta = null) => {
    const key = normalizeReg(regNo);
    if (!key) return null;
    if (!vehicleMap.has(key)) {
      const matchedMaster =
        meta ||
        masterVehicles.find(
          (v) => normalizeReg(v.regNo || v.id) === key
        );
      vehicleMap.set(key, {
        id: key,
        vehicleNo: matchedMaster?.regNo || regNo,
        modelName: matchedMaster?.name || "Heavy Commercial Truck",
        driverName: matchedMaster?.driver?.name || "—",
        status: matchedMaster?.status || "Active",
        tripsCount: 0,
        totalKms: 0,
        revenue: 0,
        fuelCost: 0,
        tollCost: 0,
        bataCost: 0,
        otherTripCost: 0,
        maintenanceCost: 0,
        totalCost: 0,
        netProfit: 0,
        marginPct: 0,
        revenuePerKm: 0,
        costPerKm: 0,
        profitPerKm: 0,
        lastTripDate: "",
      });
    }
    return vehicleMap.get(key);
  };

  ownRegSet.forEach((reg) => ensureVehicle(reg));
  masterVehicles.forEach((v) => ensureVehicle(v.regNo || v.id, v));

  // Aggregate Trips
  filteredOwnTrips.forEach((t) => {
    const row = ensureVehicle(t.vehicle);
    if (!row) return;
    row.tripsCount += 1;
    row.totalKms += Number(t.distanceKm) || 0;
    row.revenue += Number(t.freight) || 0;
    if (t.driverOrVendor && row.driverName === "—") {
      row.driverName = t.driverOrVendor;
    }
    if (!row.lastTripDate || (t.date && t.date > row.lastTripDate)) {
      row.lastTripDate = t.date || "";
    }

    if (t.expenses) {
      row.fuelCost += Number(t.expenses.fuelCost) || 0;
      row.tollCost += Number(t.expenses.tollExpense) || 0;
      row.bataCost += Number(t.expenses.driverBata) || 0;
      row.otherTripCost +=
        (Number(t.expenses.loadingUnloading) || 0) +
        (Number(t.expenses.otherExpense) || 0);
    } else {
      row.otherTripCost += Number(t.totalExpense) || 0;
    }
  });

  // Aggregate Truck-level Maintenance / Insurance / Permit expenses
  const ownVehicleExpenses = allExpenses.filter((e) => {
    if (e.scope !== "Trip" && e.scope !== "Truck") return false;
    if (!e.vehicleNo) return false;
    // Exclude brokerage vendor vehicles
    const isBrokerageVehicle = allTrips.some(
      (t) =>
        t.category === "Brokerage" &&
        normalizeReg(t.vehicle) === normalizeReg(e.vehicleNo) &&
        !ownRegSet.has(e.vehicleNo)
    );
    if (isBrokerageVehicle) return false;
    if (!isWithinDateRange(e.date, dateFrom, dateTo)) return false;
    if (
      vehicleNo !== "ALL" &&
      normalizeReg(e.vehicleNo) !== normalizeReg(vehicleNo)
    ) {
      return false;
    }
    if (expenseCategory !== "ALL" && e.category !== expenseCategory) {
      return false;
    }
    return true;
  });

  allExpenses
    .filter(
      (e) =>
        e.scope === "Truck" &&
        e.status !== "Rejected" &&
        isWithinDateRange(e.date, dateFrom, dateTo) &&
        (vehicleNo === "ALL" || normalizeReg(e.vehicleNo) === normalizeReg(vehicleNo))
    )
    .forEach((e) => {
      const row = ensureVehicle(e.vehicleNo);
      if (row) {
        row.maintenanceCost += Number(e.amount) || 0;
      }
    });

  let vehicleSummaries = Array.from(vehicleMap.values()).map((v) => {
    const totalCost =
      v.fuelCost +
      v.tollCost +
      v.bataCost +
      v.otherTripCost +
      v.maintenanceCost;
    const netProfit = v.revenue - totalCost;
    const marginPct = v.revenue > 0 ? (netProfit / v.revenue) * 100 : 0;
    return {
      ...v,
      totalCost,
      netProfit,
      marginPct: Number(marginPct.toFixed(1)),
      revenuePerKm: v.totalKms > 0 ? Number((v.revenue / v.totalKms).toFixed(2)) : 0,
      costPerKm: v.totalKms > 0 ? Number((totalCost / v.totalKms).toFixed(2)) : 0,
      profitPerKm: v.totalKms > 0 ? Number((netProfit / v.totalKms).toFixed(2)) : 0,
    };
  });

  if (vehicleNo !== "ALL") {
    vehicleSummaries = vehicleSummaries.filter(
      (v) => normalizeReg(v.vehicleNo) === normalizeReg(vehicleNo)
    );
  }

  vehicleSummaries.sort((a, b) => b.revenue - a.revenue || b.totalCost - a.totalCost);

  const totals = vehicleSummaries.reduce(
    (acc, v) => {
      acc.tripsCount += v.tripsCount;
      acc.totalKms += v.totalKms;
      acc.revenue += v.revenue;
      acc.fuelCost += v.fuelCost;
      acc.tollCost += v.tollCost;
      acc.bataCost += v.bataCost;
      acc.otherTripCost += v.otherTripCost;
      acc.maintenanceCost += v.maintenanceCost;
      acc.totalCost += v.totalCost;
      acc.netProfit += v.netProfit;
      return acc;
    },
    {
      tripsCount: 0,
      totalKms: 0,
      revenue: 0,
      fuelCost: 0,
      tollCost: 0,
      bataCost: 0,
      otherTripCost: 0,
      maintenanceCost: 0,
      totalCost: 0,
      netProfit: 0,
    }
  );

  totals.marginPct =
    totals.revenue > 0 ? Number(((totals.netProfit / totals.revenue) * 100).toFixed(1)) : 0;
  totals.profitPerKm =
    totals.totalKms > 0 ? Number((totals.netProfit / totals.totalKms).toFixed(2)) : 0;
  totals.costPerKm =
    totals.totalKms > 0 ? Number((totals.totalCost / totals.totalKms).toFixed(2)) : 0;
  totals.activeVehicles = vehicleSummaries.filter((v) => v.tripsCount > 0).length;
  totals.idleVehicles = vehicleSummaries.filter((v) => v.tripsCount === 0).length;

  const expenseMixChart = [
    { name: "Fuel / Diesel", value: totals.fuelCost, color: "var(--chart-primary)" },
    { name: "Toll / FASTag", value: totals.tollCost, color: "#1d9bf0" },
    { name: "Driver Bata", value: totals.bataCost, color: "#f59e0b" },
    { name: "Hamali & Other", value: totals.otherTripCost, color: "#8b5cf6" },
    { name: "Truck Maintenance", value: totals.maintenanceCost, color: "#ef4444" },
  ].filter((d) => d.value > 0);

  const vehicleChartData = vehicleSummaries
    .filter((v) => v.revenue > 0 || v.totalCost > 0)
    .map((v) => ({
      vehicle: v.vehicleNo,
      Revenue: v.revenue,
      Expenses: v.totalCost,
      NetProfit: v.netProfit,
    }));

  const availableVehicles = Array.from(
    new Set(vehicleSummaries.map((v) => v.vehicleNo))
  );
  const availableCategories = Array.from(
    new Set(allExpenses.filter((e) => e.scope !== "Other").map((e) => e.category))
  );

  return {
    vehicleSummaries,
    tripRows: filteredOwnTrips,
    expenseRows: ownVehicleExpenses,
    totals,
    expenseMixChart,
    vehicleChartData,
    availableVehicles,
    availableCategories,
  };
};

// ============================================================================
// 2. PARTY (CUSTOMER) REPORT
// ============================================================================
export const getPartyReportData = ({
  dateFrom = "",
  dateTo = "",
  partyId = "ALL",
  billingStatus = "ALL",
} = {}) => {
  const customers = getCustomers();
  const lrs = getLRs();
  const invoices = getEnhancedInvoices().filter((inv) => inv.status !== "Cancelled");
  const trips = getTrips();
  const today = dayjs();

  const tripById = new Map(trips.map((t) => [t.id, t]));
  const invByNumber = new Map(invoices.map((i) => [i.invoiceNumber, i]));

  // Enriched LR / Trip detail rows per party
  const lrDetailRows = lrs
    .filter((lr) => lr.status !== "Cancelled")
    .filter((lr) => isWithinDateRange(lr.lrDate, dateFrom, dateTo))
    .filter((lr) => partyId === "ALL" || lr.partyId === partyId || lr.partyName === partyId)
    .map((lr) => {
      const linkedTrip = lr.tripId ? tripById.get(lr.tripId) : null;
      const linkedInv = lr.invoiceNo ? invByNumber.get(lr.invoiceNo) : null;
      const isBilled = lr.status === "Bill Raised" || Boolean(lr.invoiceNo);
      const freight = Number(lr.freight) || 0;
      const advance = Number(lr.advanceAmount) || 0;
      const balance = linkedInv
        ? Number(linkedInv.balanceDue) || 0
        : lr.balanceAmount ?? Math.max(freight - advance, 0);

      let overdueDays = 0;
      if (balance > 0 && lr.dueDate && dayjs(lr.dueDate).isValid()) {
        overdueDays = Math.max(0, today.diff(dayjs(lr.dueDate), "day"));
      }

      let ageingBucket = "Settled";
      if (balance > 0) {
        if (overdueDays === 0) ageingBucket = "Current";
        else if (overdueDays <= 15) ageingBucket = "1–15 Days";
        else if (overdueDays <= 30) ageingBucket = "16–30 Days";
        else if (overdueDays <= 60) ageingBucket = "31–60 Days";
        else ageingBucket = "60+ Days";
      }

      return {
        id: lr.id,
        lrNumber: lr.lrNumber,
        lrDate: lr.lrDate,
        dueDate: lr.dueDate || "—",
        partyId: lr.partyId,
        partyName: lr.partyName,
        partyGst: lr.partyGst || "—",
        tripId: lr.tripId || "Unassigned",
        vehicleNo: lr.vehicleNo || linkedTrip?.vehicle || "—",
        category: lr.category || linkedTrip?.category || "Pending Dispatch",
        route: `${lr.fromStation || ""} → ${lr.toStation || ""}`,
        weightTon: Number(lr.totalWeight) || 0,
        freight,
        advance,
        balance,
        podReceived: Boolean(lr.pod?.received),
        podNumber: lr.pod?.podNumber || "",
        billingStatus: isBilled ? "Billed" : "Unbilled",
        invoiceNo: lr.invoiceNo || "—",
        overdueDays,
        ageingBucket,
        status: lr.status,
      };
    })
    .filter((row) => {
      if (billingStatus === "ALL") return true;
      return row.billingStatus === billingStatus;
    });

  // Per-Party Summary
  const partyMap = new Map();
  const ensureParty = (id, name, gst, phone) => {
    const key = id || name;
    if (!partyMap.has(key)) {
      const master = customers.find((c) => c.id === id || c.companyName === name);
      partyMap.set(key, {
        id: master?.id || key,
        partyName: master?.companyName || name || "Unknown Party",
        partyGst: master?.gst || gst || "—",
        phone: master?.phone || phone || "—",
        lrCount: 0,
        billedCount: 0,
        unbilledCount: 0,
        podPendingCount: 0,
        totalFreight: 0,
        billedFreight: 0,
        unbilledFreight: 0,
        receivedAmount: 0,
        tdsDeducted: 0,
        claimsDeducted: 0,
        balanceDue: 0,
        overdueAmount: 0,
      });
    }
    return partyMap.get(key);
  };

  // Seed from invoices in date range
  invoices
    .filter((inv) => isWithinDateRange(inv.invoiceDate, dateFrom, dateTo))
    .filter((inv) => partyId === "ALL" || inv.partyId === partyId || inv.partyName === partyId)
    .forEach((inv) => {
      const p = ensureParty(inv.partyId, inv.partyName, inv.partyGst);
      p.billedCount += 1;
      p.billedFreight += Number(inv.totalFreight) || 0;
      p.totalFreight += Number(inv.totalFreight) || 0;
      p.receivedAmount += Number(inv.freightReceivedAdvance) || 0;
      p.tdsDeducted += Number(inv.tdsAmount) || 0;
      p.claimsDeducted += Number(inv.claimsPayable) || 0;
      p.balanceDue += Number(inv.balanceDue) || 0;
      if ((Number(inv.balanceDue) || 0) > 0 && inv.dueDate && today.isAfter(dayjs(inv.dueDate), "day")) {
        p.overdueAmount += Number(inv.balanceDue) || 0;
      }
    });

  // Add LR counts, POD pending & unbilled freight
  lrDetailRows.forEach((lr) => {
    const p = ensureParty(lr.partyId, lr.partyName, lr.partyGst);
    p.lrCount += 1;
    if (!lr.podReceived) p.podPendingCount += 1;
    if (lr.billingStatus === "Unbilled") {
      p.unbilledCount += 1;
      p.unbilledFreight += lr.freight;
      p.totalFreight += lr.freight;
      p.receivedAmount += lr.advance;
      p.balanceDue += lr.balance;
      if (lr.overdueDays > 0) p.overdueAmount += lr.balance;
    }
  });

  const partySummaries = Array.from(partyMap.values()).sort(
    (a, b) => b.totalFreight - a.totalFreight
  );

  // Ageing Breakdown across open receivables
  const bucketTotals = {
    Current: 0,
    "1–15 Days": 0,
    "16–30 Days": 0,
    "31–60 Days": 0,
    "60+ Days": 0,
  };

  lrDetailRows.forEach((r) => {
    if (r.balance > 0 && bucketTotals[r.ageingBucket] !== undefined) {
      bucketTotals[r.ageingBucket] += r.balance;
    }
  });

  const ageingChartData = Object.entries(bucketTotals).map(([bucket, amount]) => ({
    bucket,
    Amount: amount,
  }));

  const partyChartData = partySummaries.slice(0, 8).map((p) => ({
    party: p.partyName.length > 18 ? `${p.partyName.slice(0, 18)}…` : p.partyName,
    Earned: p.totalFreight,
    Received: p.receivedAmount,
    Balance: p.balanceDue,
  }));

  const totals = partySummaries.reduce(
    (acc, p) => {
      acc.lrCount += p.lrCount;
      acc.totalFreight += p.totalFreight;
      acc.billedFreight += p.billedFreight;
      acc.unbilledFreight += p.unbilledFreight;
      acc.receivedAmount += p.receivedAmount;
      acc.tdsDeducted += p.tdsDeducted;
      acc.balanceDue += p.balanceDue;
      acc.overdueAmount += p.overdueAmount;
      acc.podPendingCount += p.podPendingCount;
      return acc;
    },
    {
      lrCount: 0,
      totalFreight: 0,
      billedFreight: 0,
      unbilledFreight: 0,
      receivedAmount: 0,
      tdsDeducted: 0,
      balanceDue: 0,
      overdueAmount: 0,
      podPendingCount: 0,
    }
  );

  const availableParties = customers.map((c) => ({
    id: c.id,
    name: c.companyName,
  }));

  return {
    partySummaries,
    lrDetailRows,
    ageingChartData,
    partyChartData,
    totals,
    availableParties,
  };
};

// ============================================================================
// 3. VENDOR TRIP REPORT (BROKERAGE)
// ============================================================================
export const getVendorReportData = ({
  dateFrom = "",
  dateTo = "",
  vendorId = "ALL",
} = {}) => {
  const vendors = getVendors();
  const trips = getTrips().filter(
    (t) => t.category === "Brokerage" || t.tripType === "brokerage"
  );
  const payments = getVendorPayments();
  const lrs = getLRs();

  const filteredTrips = trips
    .filter((t) => isWithinDateRange(t.date, dateFrom, dateTo))
    .filter((t) => {
      if (vendorId === "ALL") return true;
      return (
        t.vendorId === vendorId ||
        t.vendorName === vendorId ||
        t.driverOrVendor === vendorId
      );
    });

  const tripRows = filteredTrips.map((t) => {
    const customerFreight = Number(t.freight) || 0;
    const vendorHire = Number(t.vendorHire?.vendorFreight ?? t.totalExpense) || 0;
    const tdsAmount = Number(t.vendorHire?.tdsAmount) || 0;
    const paid = Number(t.vendorHire?.vendorPaid ?? t.vendorHire?.vendorAdvance) || 0;
    const balancePayable =
      t.vendorHire?.vendorBalance !== undefined
        ? Number(t.vendorHire.vendorBalance)
        : Math.max(vendorHire - tdsAmount - paid, 0);
    const spread = customerFreight - vendorHire;
    const marginPct = customerFreight > 0 ? (spread / customerFreight) * 100 : 0;

    const linkedLrs = lrs.filter((lr) => (t.lrIds || []).includes(lr.id));
    const podReceived =
      linkedLrs.length > 0 ? linkedLrs.every((l) => l.pod?.received) : t.status === "Delivered";

    return {
      id: t.id,
      date: t.date,
      vendorId: t.vendorId || t.vendorName || t.driverOrVendor,
      vendorName: t.vendorName || t.driverOrVendor || "Market Vendor",
      vehicle: t.vehicle,
      customer: t.customer,
      route: t.route,
      distanceKm: Number(t.distanceKm) || 0,
      customerFreight,
      vendorHire,
      spread,
      marginPct: Number(marginPct.toFixed(1)),
      tdsAmount,
      paid,
      balancePayable,
      status: t.status,
      podReceived,
    };
  });

  const vendorMap = new Map();
  const ensureVendor = (id, name, phone) => {
    const key = id || name;
    if (!vendorMap.has(key)) {
      const master = vendors.find((v) => v.id === id || v.companyName === name);
      vendorMap.set(key, {
        id: master?.id || key,
        vendorName: master?.companyName || name || "Market Vendor",
        gst: master?.gst || "—",
        phone: master?.phone || phone || "—",
        tripCount: 0,
        customerFreight: 0,
        vendorHire: 0,
        commissionSpread: 0,
        marginPct: 0,
        tdsDeducted: 0,
        totalPaid: 0,
        balancePayable: 0,
        podPendingCount: 0,
      });
    }
    return vendorMap.get(key);
  };

  tripRows.forEach((tr) => {
    const v = ensureVendor(tr.vendorId, tr.vendorName);
    v.tripCount += 1;
    v.customerFreight += tr.customerFreight;
    v.vendorHire += tr.vendorHire;
    v.commissionSpread += tr.spread;
    v.tdsDeducted += tr.tdsAmount;
    v.totalPaid += tr.paid;
    v.balancePayable += tr.balancePayable;
    if (!tr.podReceived) v.podPendingCount += 1;
  });

  const vendorSummaries = Array.from(vendorMap.values())
    .map((v) => ({
      ...v,
      marginPct:
        v.customerFreight > 0
          ? Number(((v.commissionSpread / v.customerFreight) * 100).toFixed(1))
          : 0,
    }))
    .sort((a, b) => b.customerFreight - a.customerFreight);

  const filteredPayments = payments
    .filter((p) => isWithinDateRange(p.date, dateFrom, dateTo))
    .filter(
      (p) => vendorId === "ALL" || p.vendorId === vendorId || p.vendorName === vendorId
    );

  const totals = vendorSummaries.reduce(
    (acc, v) => {
      acc.tripCount += v.tripCount;
      acc.customerFreight += v.customerFreight;
      acc.vendorHire += v.vendorHire;
      acc.commissionSpread += v.commissionSpread;
      acc.tdsDeducted += v.tdsDeducted;
      acc.totalPaid += v.totalPaid;
      acc.balancePayable += v.balancePayable;
      acc.podPendingCount += v.podPendingCount;
      return acc;
    },
    {
      tripCount: 0,
      customerFreight: 0,
      vendorHire: 0,
      commissionSpread: 0,
      tdsDeducted: 0,
      totalPaid: 0,
      balancePayable: 0,
      podPendingCount: 0,
    }
  );

  totals.marginPct =
    totals.customerFreight > 0
      ? Number(((totals.commissionSpread / totals.customerFreight) * 100).toFixed(1))
      : 0;

  const vendorChartData = vendorSummaries.map((v) => ({
    vendor: v.vendorName.length > 18 ? `${v.vendorName.slice(0, 18)}…` : v.vendorName,
    CustomerFreight: v.customerFreight,
    VendorHire: v.vendorHire,
    Spread: v.commissionSpread,
  }));

  const availableVendors = vendors.map((v) => ({
    id: v.id,
    name: v.companyName,
  }));

  return {
    vendorSummaries,
    tripRows,
    paymentRows: filteredPayments,
    totals,
    vendorChartData,
    availableVendors,
  };
};

// ============================================================================
// 4. GST MONTHLY REPORT (GSTR-1 / GTA COMPLIANCE)
// ============================================================================
export const getGstMonthlyReportData = ({
  monthKey = "ALL", // "YYYY-MM" or "ALL"
  gstMechanism = "ALL", // "ALL" | "RCM" | "FCM"
  supplyType = "ALL", // "ALL" | "INTRA" | "INTER"
  sourceType = "ALL", // "ALL" | "INVOICED" | "UNBILLED_LR"
} = {}) => {
  const invoices = getEnhancedInvoices().filter((inv) => inv.status !== "Cancelled");
  const lrs = getLRs().filter((lr) => lr.status !== "Cancelled");
  const lrById = new Map(lrs.map((l) => [l.id, l]));

  const buildTaxRow = ({
    id,
    docNo,
    docDate,
    source,
    partyName,
    partyGst,
    route,
    taxableValue,
    gstRate = 5,
    mechanism = "RCM",
    ewayBillNumber = "",
    ewayExpiry = "",
    status = "",
  }) => {
    const cleanGst = (partyGst || "").trim().toUpperCase();
    const stateCode = /^\d{2}/.test(cleanGst) ? cleanGst.slice(0, 2) : COMPANY_STATE_CODE;
    const isInterState = stateCode !== COMPANY_STATE_CODE;
    const isB2B = cleanGst.length === 15;
    const rate = Number(gstRate) || 5;
    const taxAmt = Math.round((taxableValue * rate) / 100);
    const cgst = !isInterState ? Number((taxAmt / 2).toFixed(2)) : 0;
    const sgst = !isInterState ? Number((taxAmt / 2).toFixed(2)) : 0;
    const igst = isInterState ? taxAmt : 0;
    const invoiceTotal = mechanism === "FCM" ? taxableValue + taxAmt : taxableValue;

    return {
      id,
      docNo,
      docDate,
      monthKey: docDate ? dayjs(docDate).format("YYYY-MM") : "Unknown",
      monthLabel: docDate ? dayjs(docDate).format("MMM YYYY") : "Unknown",
      source,
      partyName,
      partyGst: cleanGst || "Unregistered",
      isB2B,
      placeOfSupply: STATE_CODE_MAP[stateCode] || `State (${stateCode})`,
      supplyKind: isInterState ? "Inter-State (IGST)" : "Intra-State (CGST+SGST)",
      isInterState,
      sacCode: "996511",
      route,
      taxableValue,
      gstRate: rate,
      gstMechanism: mechanism,
      cgst,
      sgst,
      igst,
      taxAmt,
      invoiceTotal,
      ewayBillNumber: ewayBillNumber || "—",
      ewayExpiry: ewayExpiry || "—",
      status,
    };
  };

  // Combine raised invoices + unbilled LRs so nothing in the pipeline is missed
  const allTaxRecords = [];
  const billedLrIds = new Set();

  invoices.forEach((inv) => {
    (inv.lrIds || []).forEach((id) => billedLrIds.add(id));
    const firstLr = inv.lrIds?.length ? lrById.get(inv.lrIds[0]) : null;
    allTaxRecords.push(
      buildTaxRow({
        id: inv.id,
        docNo: inv.invoiceNumber || inv.id,
        docDate: inv.invoiceDate,
        source: "Tax Invoice",
        partyName: inv.partyName,
        partyGst: inv.partyGst || firstLr?.partyGst,
        route: inv.lrs?.[0]?.route || (firstLr ? `${firstLr.fromStation} → ${firstLr.toStation}` : "—"),
        taxableValue: Number(inv.taxableValue ?? inv.totalFreight) || 0,
        gstRate: inv.gstRate ?? firstLr?.gstRate ?? 5,
        mechanism: inv.gstMechanism ?? firstLr?.gstMechanism ?? "RCM",
        ewayBillNumber: inv.ewayBillNumber || firstLr?.ewayBillNumber,
        ewayExpiry: inv.ewayExpiry || firstLr?.ewayExpiry,
        status: inv.status,
      })
    );
  });

  lrs.forEach((lr) => {
    if (billedLrIds.has(lr.id) || lr.status === "Bill Raised") return;
    if (lr.chargeGst === false) return;
    allTaxRecords.push(
      buildTaxRow({
        id: lr.id,
        docNo: lr.lrNumber,
        docDate: lr.lrDate,
        source: "LR (Unbilled)",
        partyName: lr.partyName,
        partyGst: lr.partyGst,
        route: `${lr.fromStation || ""} → ${lr.toStation || ""}`,
        taxableValue: Number(lr.freight) || 0,
        gstRate: lr.gstRate ?? 5,
        mechanism: lr.gstMechanism ?? "RCM",
        ewayBillNumber: lr.ewayBillNumber,
        ewayExpiry: lr.ewayExpiry,
        status: lr.status,
      })
    );
  });

  // Available months from all records
  const availableMonths = Array.from(
    new Set(allTaxRecords.map((r) => r.monthKey).filter((m) => m !== "Unknown"))
  )
    .sort()
    .reverse()
    .map((key) => ({ key, label: dayjs(`${key}-01`).format("MMM YYYY") }));

  // Monthly Trend Chart across all available months
  const monthAggMap = new Map();
  allTaxRecords.forEach((r) => {
    if (!monthAggMap.has(r.monthKey)) {
      monthAggMap.set(r.monthKey, {
        monthKey: r.monthKey,
        month: r.monthLabel,
        TaxableFreight: 0,
        RcmTax: 0,
        FcmTax: 0,
      });
    }
    const m = monthAggMap.get(r.monthKey);
    m.TaxableFreight += r.taxableValue;
    if (r.gstMechanism === "RCM") m.RcmTax += r.taxAmt;
    else m.FcmTax += r.taxAmt;
  });

  const monthlyTrend = Array.from(monthAggMap.values()).sort((a, b) =>
    a.monthKey.localeCompare(b.monthKey)
  );

  // Apply filters
  const filteredRows = allTaxRecords
    .filter((r) => monthKey === "ALL" || r.monthKey === monthKey)
    .filter((r) => gstMechanism === "ALL" || r.gstMechanism === gstMechanism)
    .filter((r) => {
      if (supplyType === "ALL") return true;
      return supplyType === "INTER" ? r.isInterState : !r.isInterState;
    })
    .filter((r) => {
      if (sourceType === "ALL") return true;
      return sourceType === "INVOICED"
        ? r.source === "Tax Invoice"
        : r.source !== "Tax Invoice";
    })
    .sort((a, b) => (b.docDate || "").localeCompare(a.docDate || ""));

  const summary = filteredRows.reduce(
    (acc, r) => {
      acc.docCount += 1;
      acc.taxableValue += r.taxableValue;
      acc.cgst += r.cgst;
      acc.sgst += r.sgst;
      acc.igst += r.igst;
      acc.totalTax += r.taxAmt;
      acc.invoiceTotal += r.invoiceTotal;
      if (r.gstMechanism === "RCM") {
        acc.rcmTaxable += r.taxableValue;
        acc.rcmTax += r.taxAmt;
      } else {
        acc.fcmTaxable += r.taxableValue;
        acc.fcmTax += r.taxAmt;
      }
      if (r.isB2B) acc.b2bCount += 1;
      else acc.b2cCount += 1;
      if (r.ewayBillNumber && r.ewayBillNumber !== "—") acc.ewayCount += 1;
      return acc;
    },
    {
      docCount: 0,
      taxableValue: 0,
      cgst: 0,
      sgst: 0,
      igst: 0,
      totalTax: 0,
      invoiceTotal: 0,
      rcmTaxable: 0,
      rcmTax: 0,
      fcmTaxable: 0,
      fcmTax: 0,
      b2bCount: 0,
      b2cCount: 0,
      ewayCount: 0,
    }
  );

  return {
    rows: filteredRows,
    summary,
    monthlyTrend,
    availableMonths,
  };
};

// ============================================================================
// 5. INCOME & CONSOLIDATED P&L REPORT (A: Own + B: Market - C: General)
// ============================================================================
export const getIncomeReportData = ({ dateFrom = "", dateTo = "" } = {}) => {
  const trips = getTrips().filter((t) => isWithinDateRange(t.date, dateFrom, dateTo));
  const expenses = getExpenses().filter(
    (e) => e.status !== "Rejected" && isWithinDateRange(e.date, dateFrom, dateTo)
  );
  const invoices = getEnhancedInvoices().filter(
    (inv) => inv.status !== "Cancelled" && isWithinDateRange(inv.invoiceDate, dateFrom, dateTo)
  );
  const lrs = getLRs().filter(
    (lr) => lr.status !== "Cancelled" && isWithinDateRange(lr.lrDate, dateFrom, dateTo)
  );
  const vendorPayments = getVendorPayments().filter((p) =>
    isWithinDateRange(p.date, dateFrom, dateTo)
  );
  const vouchers = getVouchers().filter(
    (v) => v.status !== "Reversed" && isWithinDateRange(v.date, dateFrom, dateTo)
  );

  let ownRevenue = 0;
  let brokerageRevenue = 0;
  let fuelCost = 0;
  let tollCost = 0;
  let bataOtherTripCost = 0;
  let vendorHireCost = 0;
  let marketExtraTripCost = 0;

  trips.forEach((t) => {
    if (t.category === "Brokerage" || t.tripType === "brokerage") {
      brokerageRevenue += Number(t.freight) || 0;
      const hire = Number(t.vendorHire?.vendorFreight ?? t.totalExpense) || 0;
      vendorHireCost += hire;
      const extra = Math.max((Number(t.totalExpense) || 0) - hire, 0);
      marketExtraTripCost += extra;
    } else {
      ownRevenue += Number(t.freight) || 0;
      if (t.expenses) {
        fuelCost += Number(t.expenses.fuelCost) || 0;
        tollCost += Number(t.expenses.tollExpense) || 0;
        bataOtherTripCost +=
          (Number(t.expenses.driverBata) || 0) +
          (Number(t.expenses.loadingUnloading) || 0) +
          (Number(t.expenses.otherExpense) || 0);
      } else {
        bataOtherTripCost += Number(t.totalExpense) || 0;
      }
    }
  });

  // Claims & Other Charges from Vouchers (Own vs Market vs General)
  let ownClaimsNet = 0;
  let marketClaimsNet = 0;
  let ownOtherCharges = 0;
  let marketOtherCharges = 0;
  let generalOtherIncome = 0;
  let voucherTruckExpense = 0;
  let voucherGeneralExpense = 0;

  vouchers.forEach((v) => {
    const amt = Number(v.plAmount ?? v.amount) || 0;
    const signed = amt * (Number(v.plSign) || 0);
    if (v.plLine === "CLAIM") {
      if (v.tripKind === "MARKET") marketClaimsNet += signed;
      else ownClaimsNet += signed;
    } else if (v.plLine === "OTHER") {
      if (v.level === "COMPANY" || v.tripKind === "GENERAL") generalOtherIncome += signed;
      else if (v.tripKind === "MARKET") marketOtherCharges += signed;
      else ownOtherCharges += signed;
    } else if (v.plLine === "TRUCK") {
      voucherTruckExpense += Math.abs(signed);
    } else if (v.plLine === "GENERAL") {
      voucherGeneralExpense += Math.abs(signed);
    }
  });

  // Include invoice-level claimsPayable / claimsReceivable if not already in vouchers
  const voucherInvoiceClaimIds = new Set(vouchers.filter((v) => v.syncedToInvoice && v.invoiceId).map((v) => v.invoiceId));
  invoices.forEach((inv) => {
    if (voucherInvoiceClaimIds.has(inv.id)) return;
    const netInvClaim = (Number(inv.claimsReceivable) || 0) - (Number(inv.claimsPayable) || 0);
    if (netInvClaim !== 0) {
      if (inv.category === "Brokerage") marketClaimsNet += netInvClaim;
      else ownClaimsNet += netInvClaim;
    }
  });

  const truckMaintenance =
    expenses
      .filter((e) => e.scope === "Truck")
      .reduce((s, e) => s + (Number(e.amount) || 0), 0) + voucherTruckExpense;

  const driverSalaryCost = expenses
    .filter((e) => e.scope === "Other" && String(e.category || "").toLowerCase().includes("driver sal"))
    .reduce((s, e) => s + (Number(e.amount) || 0), 0);

  const officeOverheads =
    expenses
      .filter((e) => e.scope === "Other" && !String(e.category || "").toLowerCase().includes("driver sal"))
      .reduce((s, e) => s + (Number(e.amount) || 0), 0) + voucherGeneralExpense;

  const ownTripCharges = fuelCost + tollCost + bataOtherTripCost;
  const ownTripProfit = ownRevenue + ownClaimsNet - ownTripCharges + ownOtherCharges;
  const netOwnProfit = ownTripProfit - truckMaintenance - driverSalaryCost;

  const marketTripCharges = vendorHireCost + marketExtraTripCost;
  const netMarketProfit = brokerageRevenue + marketClaimsNet - marketTripCharges + marketOtherCharges;

  const totalClaimsNet = ownClaimsNet + marketClaimsNet;
  const totalOtherIncome = ownOtherCharges + marketOtherCharges + generalOtherIncome;
  const totalRevenue = ownRevenue + brokerageRevenue;
  const directCosts = ownTripCharges + truckMaintenance + driverSalaryCost + marketTripCharges;
  const grossProfit = totalRevenue + totalClaimsNet + totalOtherIncome - directCosts;
  const netOperatingProfit = netOwnProfit + netMarketProfit + generalOtherIncome - officeOverheads;
  const grossMarginPct =
    totalRevenue > 0 ? Number(((grossProfit / totalRevenue) * 100).toFixed(1)) : 0;
  const netMarginPct =
    totalRevenue > 0
      ? Number(((netOperatingProfit / totalRevenue) * 100).toFixed(1))
      : 0;

  // Cash vs Accrual Collection metrics
  const billedCollection = invoices.reduce(
    (s, inv) => s + (Number(inv.freightReceivedAdvance) || 0),
    0
  );
  const unbilledAdvanceCollection = lrs
    .filter((lr) => lr.status !== "Bill Raised")
    .reduce((s, lr) => s + (Number(lr.advanceAmount) || 0), 0);
  const totalCashCollected = billedCollection + unbilledAdvanceCollection + Math.max(totalOtherIncome, 0);

  const totalVendorPaid = vendorPayments.reduce(
    (s, p) => s + (Number(p.amount) || 0),
    0
  );
  const totalExpensePaid = expenses
    .filter((e) => e.paymentMode !== "Fuel Stock")
    .reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const totalCashOutflow = totalVendorPaid + totalExpensePaid;
  const netCashFlow = totalCashCollected - totalCashOutflow;

  // Monthly Trend Chart
  const monthMap = new Map();
  const ensureMonth = (dateStr) => {
    const key = dateStr ? dayjs(dateStr).format("YYYY-MM") : "Unknown";
    if (!monthMap.has(key)) {
      monthMap.set(key, {
        monthKey: key,
        month: dateStr ? dayjs(dateStr).format("MMM YYYY") : "Unknown",
        OwnRevenue: 0,
        BrokerageRevenue: 0,
        TotalExpense: 0,
        NetProfit: 0,
      });
    }
    return monthMap.get(key);
  };

  trips.forEach((t) => {
    const m = ensureMonth(t.date);
    if (t.category === "Brokerage") {
      m.BrokerageRevenue += Number(t.freight) || 0;
      m.TotalExpense += Number(t.totalExpense ?? t.vendorHire?.vendorFreight) || 0;
    } else {
      m.OwnRevenue += Number(t.freight) || 0;
      m.TotalExpense += Number(t.totalExpense) || 0;
    }
  });

  expenses
    .filter((e) => e.scope === "Truck" || e.scope === "Other")
    .forEach((e) => {
      const m = ensureMonth(e.date);
      m.TotalExpense += Number(e.amount) || 0;
    });

  const monthlySeries = Array.from(monthMap.values())
    .filter((m) => m.monthKey !== "Unknown")
    .map((m) => ({
      ...m,
      TotalRevenue: m.OwnRevenue + m.BrokerageRevenue,
      NetProfit: m.OwnRevenue + m.BrokerageRevenue - m.TotalExpense,
    }))
    .sort((a, b) => a.monthKey.localeCompare(b.monthKey));

  // Route / Lane Profitability
  const laneMap = new Map();
  trips.forEach((t) => {
    const lane = t.route || `${t.routeFrom || ""} → ${t.routeTo || ""}`;
    if (!laneMap.has(lane)) {
      laneMap.set(lane, {
        id: lane,
        lane,
        tripsCount: 0,
        totalKms: 0,
        revenue: 0,
        cost: 0,
        netProfit: 0,
        marginPct: 0,
      });
    }
    const row = laneMap.get(lane);
    row.tripsCount += 1;
    row.totalKms += Number(t.distanceKm) || 0;
    row.revenue += Number(t.freight) || 0;
    row.cost += Number(t.totalExpense ?? t.vendorHire?.vendorFreight) || 0;
  });

  const laneProfitability = Array.from(laneMap.values())
    .map((l) => {
      const netProfit = l.revenue - l.cost;
      const marginPct = l.revenue > 0 ? Number(((netProfit / l.revenue) * 100).toFixed(1)) : 0;
      return { ...l, netProfit, marginPct };
    })
    .sort((a, b) => b.netProfit - a.netProfit);

  return {
    pnl: {
      ownRevenue,
      ownClaimsNet,
      ownTripCharges,
      ownOtherCharges,
      ownTripProfit,
      netOwnProfit,
      brokerageRevenue,
      marketClaimsNet,
      marketExtraTripCost,
      marketTripCharges,
      marketOtherCharges,
      netMarketProfit,
      generalOtherIncome,
      totalClaimsNet,
      totalOtherIncome,
      totalRevenue,
      fuelCost,
      tollCost,
      bataOtherTripCost,
      truckMaintenance,
      driverSalaryCost,
      vendorHireCost,
      directCosts,
      grossProfit,
      grossMarginPct,
      officeOverheads,
      netOperatingProfit,
      netMarginPct,
      tripCount: trips.length,
    },
    cashVsAccrual: {
      earnedRevenue: totalRevenue,
      totalCashCollected,
      pendingReceivables: Math.max(totalRevenue - totalCashCollected, 0),
      totalCashOutflow,
      netCashFlow,
    },
    monthlySeries,
    laneProfitability,
  };
};
