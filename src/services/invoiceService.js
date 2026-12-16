/**
 * Invoice & Billing Service
 * Handles multi-LR billing, deductions (Claims, TDS), payment vouchers, and tax invoices.
 * Unified with lrStore and customerStore.
 */

import { getLRById, updateLR } from "./lrStore";

const INVOICE_STORAGE_KEY = "tms_enhanced_invoices";

export const DUMMY_ENHANCED_INVOICES = [
  {
    id: "INV-2026-2",
    invoiceNumber: "INV-2026-001",
    invoiceDate: "2026-11-12",
    dueDate: "2026-11-27",
    partyId: "CUST-100002",
    partyName: "Coastal Foods & Beverages",
    partyGst: "33AAFCC5678K1Z2",
    partyAddress: "No. 22, RS Puram, Coimbatore, Tamil Nadu",
    branch: "Wheel Truckerz — Chennai",
    transportType: "Regular Transport",
    billingMode: "Against LR",
    category: "Own Truck",
    vehicleNo: "TN 38 AB 1234",
    lrIds: ["LR-1002"],
    lrs: [
      {
        lrNumber: "B1-2026-2",
        lrDate: "2026-11-10",
        route: "Coimbatore → Bengaluru",
        podNumber: "POD-6666",
        items: "850 Bags Organic Beverages (9.5 TON)",
        freight: 24500,
        advance: 5000,
      },
    ],
    totalFreight: 24500,
    claimsReceivable: 0,
    claimsPayable: 0,
    tdsRate: 2,
    tdsAmount: 490,
    freightReceivedAdvance: 5000,
    invoiceAmount: 24500,
    balanceDue: 19010,
    status: "Partial", // Pending | Partial | Paid
    vouchers: [
      {
        id: "VCH-ADV-1002",
        voucherNo: "#ADV1002",
        type: "Freight Received",
        category: "Booking Advance",
        date: "2026-11-10 10:15 AM",
        amount: 5000,
        paymentMode: "UPI / Bank",
        fromAccount: "Coastal Foods & Beverages",
        toAccount: "Bank Account",
        status: "Completed",
        debitAccount: "Bank / Cash",
        creditAccount: "Accounts Receivable",
      },
    ],
  },
];

const seedInvoicesIfEmpty = () => {
  const existing = localStorage.getItem(INVOICE_STORAGE_KEY);
  if (!existing) {
    localStorage.setItem(INVOICE_STORAGE_KEY, JSON.stringify(DUMMY_ENHANCED_INVOICES));
  }
};

export const getEnhancedInvoices = () => {
  seedInvoicesIfEmpty();
  try {
    const raw = localStorage.getItem(INVOICE_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : DUMMY_ENHANCED_INVOICES;
    return Array.isArray(parsed) ? parsed : DUMMY_ENHANCED_INVOICES;
  } catch {
    return DUMMY_ENHANCED_INVOICES;
  }
};

export const getInvoiceById = (id) => {
  const list = getEnhancedInvoices();
  return list.find((inv) => inv.id === id || inv.invoiceNumber === id) || null;
};

export const getInvoicesByParty = (partyId) => {
  if (!partyId) return [];
  return getEnhancedInvoices().filter((inv) => inv.partyId === partyId);
};

export const createBillRaise = (billData) => {
  const list = getEnhancedInvoices();
  const year = new Date().getFullYear();
  const nextNum = list.length + 1;
  const newInvoice = {
    id: `INV-${year}-${nextNum}`,
    invoiceNumber: billData.invoiceNumber || `INV-${year}-00${nextNum}`,
    createdAt: new Date().toISOString(),
    status:
      billData.balanceDue <= 0
        ? "Paid"
        : (billData.freightReceivedAdvance || 0) > 0
        ? "Partial"
        : "Pending",
    vouchers: [],
    ...billData,
  };

  const updated = [newInvoice, ...list];
  localStorage.setItem(INVOICE_STORAGE_KEY, JSON.stringify(updated));

  // Mark all selected LRs as "Bill Raised" and link invoiceNo
  (billData.lrIds || []).forEach((lrId) => {
    updateLR(lrId, {
      status: "Bill Raised",
      invoiceNo: newInvoice.invoiceNumber,
    });
  });

  return newInvoice;
};

export const addVoucherToInvoice = (invoiceId, voucher) => {
  const list = getEnhancedInvoices();
  const inv = list.find((i) => i.id === invoiceId || i.invoiceNumber === invoiceId);
  if (!inv) return null;

  const newVch = {
    id: `VCH-${Date.now().toString(36).toUpperCase()}`,
    voucherNo: `#${Date.now().toString(36).toUpperCase()}`,
    date: new Date().toLocaleString(),
    status: "Completed",
    ...voucher,
  };

  inv.vouchers = [newVch, ...(inv.vouchers || [])];

  if (voucher.type === "Freight Received" || voucher.type === "Payment") {
    inv.freightReceivedAdvance = (inv.freightReceivedAdvance || 0) + Number(voucher.amount);
  } else if (voucher.type === "Pay Party (Claim)") {
    inv.claimsPayable = (inv.claimsPayable || 0) + Number(voucher.amount);
  } else if (voucher.type === "Charge Party (Claim)") {
    inv.claimsReceivable = (inv.claimsReceivable || 0) + Number(voucher.amount);
  }

  inv.balanceDue = Math.max(
    (inv.totalFreight || 0) +
      (inv.claimsReceivable || 0) -
      (inv.freightReceivedAdvance || 0) -
      (inv.claimsPayable || 0) -
      (inv.tdsAmount || 0),
    0
  );

  if (inv.balanceDue <= 0) {
    inv.status = "Paid";
  } else if (inv.freightReceivedAdvance > 0) {
    inv.status = "Partial";
  }

  localStorage.setItem(INVOICE_STORAGE_KEY, JSON.stringify(list));
  return inv;
};

export const addTdsToInvoice = (invoiceId, tdsRate) => {
  const list = getEnhancedInvoices();
  const inv = list.find((i) => i.id === invoiceId || i.invoiceNumber === invoiceId);
  if (!inv) return null;

  const rate = Number(tdsRate) || 0;
  const tdsAmt = Math.round(((inv.totalFreight || 0) * rate) / 100);
  inv.tdsRate = rate;
  inv.tdsAmount = tdsAmt;

  inv.balanceDue = Math.max(
    (inv.totalFreight || 0) +
      (inv.claimsReceivable || 0) -
      (inv.freightReceivedAdvance || 0) -
      (inv.claimsPayable || 0) -
      tdsAmt,
    0
  );

  localStorage.setItem(INVOICE_STORAGE_KEY, JSON.stringify(list));
  return inv;
};

export const updateInvoice = (invoiceId, updates) => {
  const list = getEnhancedInvoices();
  const existing = list.find((i) => i.id === invoiceId || i.invoiceNumber === invoiceId);
  if (!existing) return null;

  const prevLrIds = existing.lrIds || [];
  const nextLrIds = updates.lrIds !== undefined ? updates.lrIds : prevLrIds;

  const totalFreight =
    updates.totalFreight !== undefined ? Number(updates.totalFreight) : Number(existing.totalFreight) || 0;
  const freightReceivedAdvance =
    updates.freightReceivedAdvance !== undefined
      ? Number(updates.freightReceivedAdvance)
      : Number(existing.freightReceivedAdvance) || 0;
  const claimsReceivable =
    updates.claimsReceivable !== undefined
      ? Number(updates.claimsReceivable)
      : Number(existing.claimsReceivable) || 0;
  const claimsPayable =
    updates.claimsPayable !== undefined ? Number(updates.claimsPayable) : Number(existing.claimsPayable) || 0;
  const tdsRate =
    updates.tdsRate !== undefined ? Number(updates.tdsRate) : Number(existing.tdsRate) || 0;
  const tdsAmount = Math.round((totalFreight * tdsRate) / 100);

  const balanceDue = Math.max(
    totalFreight + claimsReceivable - freightReceivedAdvance - claimsPayable - tdsAmount,
    0
  );

  const status =
    existing.status === "Cancelled"
      ? "Cancelled"
      : balanceDue <= 0
      ? "Paid"
      : freightReceivedAdvance > 0
      ? "Partial"
      : "Pending";

  const updatedInv = {
    ...existing,
    ...updates,
    lrIds: nextLrIds,
    totalFreight,
    invoiceAmount: totalFreight,
    freightReceivedAdvance,
    claimsReceivable,
    claimsPayable,
    tdsRate,
    tdsAmount,
    balanceDue,
    status,
    updatedAt: new Date().toISOString(),
  };

  const updatedList = list.map((i) => (i.id === existing.id ? updatedInv : i));
  localStorage.setItem(INVOICE_STORAGE_KEY, JSON.stringify(updatedList));

  // Release LRs that were removed from this invoice
  prevLrIds
    .filter((id) => !nextLrIds.includes(id))
    .forEach((removedId) => {
      const lr = getLRById(removedId);
      if (lr) {
        updateLR(removedId, {
          status: lr.pod?.received ? "Delivered" : lr.tripId ? "In Transit" : "Pending",
          invoiceNo: null,
        });
      }
    });

  // Mark newly attached LRs as Bill Raised
  nextLrIds
    .filter((id) => !prevLrIds.includes(id))
    .forEach((addedId) => {
      updateLR(addedId, {
        status: "Bill Raised",
        invoiceNo: updatedInv.invoiceNumber,
      });
    });

  return updatedInv;
};

export const cancelInvoice = (invoiceId, reason = "Cancelled by Accounts") => {
  const list = getEnhancedInvoices();
  const existing = list.find((i) => i.id === invoiceId || i.invoiceNumber === invoiceId);
  if (!existing) return null;

  const updatedInv = {
    ...existing,
    status: "Cancelled",
    balanceDue: 0,
    cancelReason: reason,
    cancelledAt: new Date().toISOString(),
  };

  const updatedList = list.map((i) => (i.id === existing.id ? updatedInv : i));
  localStorage.setItem(INVOICE_STORAGE_KEY, JSON.stringify(updatedList));

  // Revert linked LRs so they can be re-billed cleanly
  (existing.lrIds || []).forEach((lrId) => {
    const lr = getLRById(lrId);
    if (lr) {
      updateLR(lrId, {
        status: lr.pod?.received ? "Delivered" : lr.tripId ? "In Transit" : "Pending",
        invoiceNo: null,
      });
    }
  });

  return updatedInv;
};
