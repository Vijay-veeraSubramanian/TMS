/**
 * AI Automation & Intelligence Service
 * Provides client-side simulated AI capabilities:
 *  1. Document Reading / OCR Auto-Fill (E-Way Bill, POD Slip, Fuel Receipt)
 *  2. Payment, Overdue POD & Compliance Alerts
 *  3. Smart Trip & Dispatch Recommendations (Own Fleet vs Brokerage)
 *  4. Executive P&L Narrative & Margin Insights
 */

import dayjs from "dayjs";
import { getLRs } from "./lrStore";
import { getEnhancedInvoices } from "./invoiceService";
import { getTrips } from "../pages/Trip/data/tripStore";
import { getExpenses } from "./expenseStore";
import { getVehicles } from "../pages/Vehicle/vehicleStore";
import { getVendors } from "../pages/CustomerVendor/vendorStore";

/**
 * Simulates AI OCR extraction from uploaded document filename or pasted text
 */
export const parseDocumentWithAI = (docType, fileName = "") => {
  return new Promise((resolve) => {
    setTimeout(() => {
      const cleanName = fileName.toUpperCase();
      if (docType === "eway") {
        const digitsMatch = cleanName.match(/\d{12}/);
        resolve({
          confidence: 96,
          extracted: {
            ewayBillNumber: digitsMatch ? digitsMatch[0] : `2412${Date.now().toString().slice(-8)}`,
            ewayExpiry: dayjs().add(2, "day").format("YYYY-MM-DD 23:59"),
            gstin: "33AAECE1234F1Z5",
            remarks: "Verified via AI Document Scanner (Part-A & Part-B valid)",
          },
        });
      } else if (docType === "pod") {
        resolve({
          confidence: 94,
          extracted: {
            podNumber: `POD-${Math.floor(1000 + Math.random() * 9000)}`,
            receivedAt: dayjs().format("YYYY-MM-DDTHH:mm"),
            notes: "AI OCR: Consignee stamp & signature detected. Packages intact, 0 shortage reported.",
          },
        });
      } else {
        // Fuel / Toll slip
        const litres = 65 + Math.floor(Math.random() * 40);
        const rate = 94.5;
        resolve({
          confidence: 92,
          extracted: {
            category: cleanName.includes("TOLL") ? "Toll / FASTag" : "Fuel / Diesel",
            amount: cleanName.includes("TOLL") ? 480 : Math.round(litres * rate),
            paidTo: cleanName.includes("TOLL") ? "NHAI Krishnagiri Toll Plaza" : "IOCL Highway Pump",
            notes: cleanName.includes("TOLL")
              ? "AI OCR: FASTag/Cash toll receipt verified"
              : `AI OCR: ${litres}L Diesel @ ₹${rate}/L detected on pump slip`,
          },
        });
      }
    }, 550);
  });
};

/**
 * Recommends Own Fleet vs Brokerage and best vehicle/vendor for a set of LRs
 */
export const getSmartTripRecommendation = ({ totalWeightTon = 0, fromStation = "", toStation = "" }) => {
  const vehicles = getVehicles();
  const vendors = getVendors();
  const availableOwn = vehicles.filter((v) => v.status === "Available");

  const isLongInterstate =
    (fromStation.includes("Tamil Nadu") && !toStation.includes("Tamil Nadu")) ||
    totalWeightTon > 16;

  if (!isLongInterstate && availableOwn.length > 0) {
    const pick = availableOwn[0];
    return {
      mode: "own",
      title: `AI Recommendation: Assign Own Fleet (${pick.regNo || pick.truckNumber})`,
      reason: `High-margin regional lane (${totalWeightTon.toFixed(1)} TON). ${availableOwn.length} own truck(s) currently idle — running own fleet saves ~18% brokerage commission.`,
      suggestedVehicle: pick.regNo || pick.truckNumber,
      expectedMarginPct: "44–52%",
    };
  }

  const pickVendor = vendors[0];
  return {
    mode: availableOwn.length > 0 ? "own" : "brokerage",
    title:
      availableOwn.length > 0
        ? `AI Recommendation: Compare Own Fleet vs ${pickVendor?.companyName || "Brokerage"}`
        : `AI Recommendation: Hire Brokerage (${pickVendor?.companyName || "Market Lorry"})`,
    reason:
      totalWeightTon > 16
        ? `Heavy load (${totalWeightTon.toFixed(1)} TON) on long-haul lane — hiring ${pickVendor?.companyName || "a 20T market vehicle"} avoids empty return deadhead.`
        : `All own trucks busy or interstate return uncertain — market hire locks predictable commission spread.`,
    suggestedVendor: pickVendor?.companyName,
    expectedMarginPct: "15–22%",
  };
};

/**
 * Scans live operational & financial data to surface high-priority AI alerts
 */
export const getFinancialAlerts = () => {
  const lrs = getLRs();
  const invoices = getEnhancedInvoices();
  const trips = getTrips();

  const alerts = [];

  // 1. Delivered LRs with POD missing
  const podPending = lrs.filter((l) => (l.status === "Delivered" || l.status === "At Party Point") && !l.pod?.received);
  if (podPending.length > 0) {
    const blockedAmt = podPending.reduce((s, l) => s + (l.freight || 0), 0);
    alerts.push({
      id: "alert-pod",
      severity: "danger",
      title: `${podPending.length} POD(s) Awaited — ₹${blockedAmt.toLocaleString("en-IN")} Billing Blocked`,
      detail: `LRs (${podPending.map((l) => l.lrNumber).join(", ")}) need signed POD upload before tax invoice generation.`,
      actionLabel: "Open LR Desk",
      actionPath: "/lr",
    });
  }

  // 2. Ready to Bill (POD Received, not billed yet)
  const readyToBill = lrs.filter((l) => l.pod?.received && l.status !== "Bill Raised");
  if (readyToBill.length > 0) {
    const readyAmt = readyToBill.reduce((s, l) => s + (l.freight || 0), 0);
    alerts.push({
      id: "alert-bill",
      severity: "info",
      title: `${readyToBill.length} Consignment(s) POD-Verified & Ready to Bill`,
      detail: `₹${readyAmt.toLocaleString("en-IN")} in freight (${readyToBill.map((l) => l.lrNumber).join(", ")}) can be invoiced immediately.`,
      actionLabel: "Raise Bill",
      actionPath: "/invoices",
    });
  }

  // 3. Unassigned Pending LRs
  const pendingLRs = lrs.filter((l) => !l.tripId && l.status !== "Cancelled");
  if (pendingLRs.length > 0) {
    alerts.push({
      id: "alert-dispatch",
      severity: "warning",
      title: `${pendingLRs.length} Pending LR(s) Awaiting Trip Dispatch`,
      detail: `${pendingLRs.map((l) => `${l.lrNumber} (${l.fromStation.split(",")[0]}→${l.toStation.split(",")[0]})`).join(", ")} can be clubbed into a trip.`,
      actionLabel: "Dispatch Trip",
      actionPath: `/trips/new?attachLr=${pendingLRs[0].lrNumber}`,
    });
  }

  // 4. Unpaid / Partial Invoices
  const unpaidInvoices = invoices.filter((i) => (i.balanceDue || 0) > 0);
  if (unpaidInvoices.length > 0) {
    const dueTotal = unpaidInvoices.reduce((s, i) => s + (i.balanceDue || 0), 0);
    alerts.push({
      id: "alert-receivable",
      severity: "warning",
      title: `₹${dueTotal.toLocaleString("en-IN")} Party Receivables Pending`,
      detail: `${unpaidInvoices.length} invoice(s) awaiting collection (${unpaidInvoices.map((i) => i.invoiceNumber).join(", ")}).`,
      actionLabel: "Collect Payment",
      actionPath: "/invoices",
    });
  }

  // 5. Brokerage Vendor Balance Due
  const vendorDueTrips = trips.filter(
    (t) => t.category === "Brokerage" && (t.vendorHire?.vendorBalance || 0) > 0
  );
  if (vendorDueTrips.length > 0) {
    const vDue = vendorDueTrips.reduce((s, t) => s + (t.vendorHire?.vendorBalance || 0), 0);
    alerts.push({
      id: "alert-vendor-pay",
      severity: "info",
      title: `₹${vDue.toLocaleString("en-IN")} Brokerage Vendor Settlement Due`,
      detail: `${vendorDueTrips.length} market lorry trip(s) have balance payable after advance & TDS.`,
      actionLabel: "Settle in Accounts",
      actionPath: "/accounting",
    });
  }

  return alerts;
};

/**
 * Generates live executive AI P&L insights from actual Trips & Expenses
 */
export const getExecutiveInsights = () => {
  const trips = getTrips();
  const expenses = getExpenses();

  const ownTrips = trips.filter((t) => t.category === "Own Truck");
  const brokTrips = trips.filter((t) => t.category === "Brokerage");

  const ownRev = ownTrips.reduce((s, t) => s + (t.freight || 0), 0);
  const ownProfit = ownTrips.reduce((s, t) => s + (t.profit || 0), 0);
  const ownMargin = ownRev > 0 ? ((ownProfit / ownRev) * 100).toFixed(1) : "0.0";

  const brokRev = brokTrips.reduce((s, t) => s + (t.freight || 0), 0);
  const brokProfit = brokTrips.reduce((s, t) => s + (t.profit || 0), 0);
  const brokMargin = brokRev > 0 ? ((brokProfit / brokRev) * 100).toFixed(1) : "0.0";

  const fuelTotal = expenses
    .filter((e) => (e.category || "").toLowerCase().includes("fuel"))
    .reduce((s, e) => s + (e.amount || 0), 0);

  const insights = [
    `Own Fleet generated ₹${ownProfit.toLocaleString("en-IN")} net profit (${ownMargin}% margin) across ${ownTrips.length} trip(s).`,
    `Brokerage Operations delivered ₹${brokProfit.toLocaleString("en-IN")} commission spread (${brokMargin}% margin) across ${brokTrips.length} trip(s).`,
  ];

  if (ownRev > 0) {
    const fuelPct = ((fuelTotal / ownRev) * 100).toFixed(1);
    insights.push(
      `Fuel represents ${fuelPct}% of Own Fleet revenue (₹${fuelTotal.toLocaleString("en-IN")}) — ${
        Number(fuelPct) > 42
          ? "consider bulk diesel card discounts on highway corridors."
          : "within healthy industry benchmark (<42%)."
      }`
    );
  }

  const bestTrip = [...trips].sort((a, b) => (b.profit || 0) - (a.profit || 0))[0];
  if (bestTrip) {
    insights.push(
      `Top performing trip: ${bestTrip.id} (${bestTrip.route}) with ₹${(bestTrip.profit || 0).toLocaleString("en-IN")} net profit.`
    );
  }

  return insights;
};
