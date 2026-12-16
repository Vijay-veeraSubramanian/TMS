/**
 * Unified Voucher & Double-Entry Journal Store (localStorage-backed)
 * Supports:
 *  - Driver Khata: Pay Driver, Charge Driver, Trip Charges (Driver Khata), Recoverable Driver Claims
 *  - Party Claims (LR & Invoice level): Charge Party (+Receivable, +Claims P&L) & Pay Party (-Receivable, -Claims P&L)
 *  - Trip Receipts & General Receipts (Other Charges Income)
 *  - General / Vendor Credit Bills (Pending -> Record Payment with GST, Discount & TDS)
 *  - Immutable Reversal Vouchers for audit-safe edits/deletions
 */

import {
  formatBankLabel,
  getBankAccountById,
  getDefaultBankAccount,
  isBankPaymentMode,
} from "./bankStore";
import { getLRById, updateLR } from "./lrStore";
import { addVoucherToInvoice, getInvoiceById, updateInvoice } from "./invoiceService";

const VOUCHERS_KEY = "tms_vouchers";

const SEED_VOUCHERS = [
  {
    id: "VCH-SEED-101",
    voucherNo: "DRV-101",
    type: "Pay Driver",
    date: "2026-11-11",
    level: "TRIP",
    tripKind: "OWN",
    tripId: "TRP-2026-101",
    driverId: "drv-1",
    driverName: "Swami Murugan",
    vehicleNo: "TN55J5542",
    category: "Driver Advance",
    plLine: "NONE",
    plSign: 0,
    paymentMode: "Cash",
    amount: 2000,
    notes: "Dispatch advance paid to driver for TRP-2026-101",
    status: "Completed",
    reversedOf: null,
    journalLines: [
      { ledgerType: "DRIVER", entityId: "drv-1", entityName: "Swami Murugan", dr: 2000, cr: 0 },
      { ledgerType: "CASH", entityId: "PETTY-CASH", entityName: "Office Petty Cash", dr: 0, cr: 2000 },
    ],
  },
];

const seedIfEmpty = () => {
  if (!localStorage.getItem(VOUCHERS_KEY)) {
    localStorage.setItem(VOUCHERS_KEY, JSON.stringify(SEED_VOUCHERS));
  }
};

export const getVouchers = () => {
  seedIfEmpty();
  try {
    const raw = JSON.parse(localStorage.getItem(VOUCHERS_KEY));
    return Array.isArray(raw) ? raw : SEED_VOUCHERS;
  } catch {
    return SEED_VOUCHERS;
  }
};

const saveVouchers = (list) => {
  localStorage.setItem(VOUCHERS_KEY, JSON.stringify(list));
};

/**
 * Resolves a money payment mode into a standardized money ledger line target.
 */
export const resolveMoneyLedger = (paymentMode = "Cash", bankAccountId = null, bankAccountName = "") => {
  const m = String(paymentMode || "Cash").toLowerCase();
  if (m.includes("fastag")) {
    return { ledgerType: "WALLET", entityId: "FASTAG-WALLET", entityName: "NHAI FASTag Wallet" };
  }
  if (m.includes("bpcl")) {
    return { ledgerType: "WALLET", entityId: "FUEL-CARD-BPCL", entityName: "BPCL Fuel Card Wallet" };
  }
  if (m.includes("hpcl") || m.includes("fuel card")) {
    return { ledgerType: "WALLET", entityId: "FUEL-CARD-HPCL", entityName: "HPCL Fuel Card Wallet" };
  }
  if (isBankPaymentMode(paymentMode)) {
    const bank = bankAccountId ? getBankAccountById(bankAccountId) : getDefaultBankAccount();
    return {
      ledgerType: "BANK",
      entityId: bank?.id || bankAccountId || "BANK-HDFC-01",
      entityName: bankAccountName || (bank ? formatBankLabel(bank) : "Company Bank"),
    };
  }
  return { ledgerType: "CASH", entityId: "PETTY-CASH", entityName: "Office Petty Cash" };
};

export const addVoucher = (voucherData) => {
  const list = getVouchers();
  const num = list.length + 1;
  const created = {
    id: voucherData.id || `VCH-${Date.now().toString().slice(-6)}-${num}`,
    voucherNo: voucherData.voucherNo || `V${100 + num}`,
    date: voucherData.date || new Date().toISOString().split("T")[0],
    status: voucherData.status || "Completed",
    reversedOf: voucherData.reversedOf || null,
    plLine: voucherData.plLine || "NONE",
    plSign: voucherData.plSign ?? 0,
    journalLines: voucherData.journalLines || [],
    ...voucherData,
  };
  saveVouchers([created, ...list]);
  return created;
};

/**
 * Posts an immutable reversal voucher against an existing voucher.
 */
export const reverseVoucher = (voucherId, reason = "Reversed by Accounts") => {
  const list = getVouchers();
  const target = list.find((v) => v.id === voucherId);
  if (!target || target.status === "Reversed") return null;

  const updatedList = list.map((v) =>
    v.id === voucherId ? { ...v, status: "Reversed", reverseReason: reason } : v
  );

  const reversal = {
    id: `REV-${Date.now().toString().slice(-6)}`,
    voucherNo: `REV-${target.voucherNo || target.id}`,
    type: `Reversal: ${target.type}`,
    date: new Date().toISOString().split("T")[0],
    level: target.level,
    tripKind: target.tripKind,
    tripId: target.tripId || null,
    lrId: target.lrId || null,
    partyId: target.partyId || null,
    partyName: target.partyName || null,
    vendorId: target.vendorId || null,
    vendorName: target.vendorName || null,
    driverId: target.driverId || null,
    driverName: target.driverName || null,
    vehicleNo: target.vehicleNo || null,
    category: target.category || "Reversal",
    plLine: target.plLine || "NONE",
    plSign: -(target.plSign || 0),
    paymentMode: target.paymentMode || "Reversal",
    amount: target.amount || 0,
    notes: `${reason} (Reverses ${target.voucherNo || target.id})`,
    status: "Completed",
    reversedOf: target.id,
    journalLines: (target.journalLines || []).map((jl) => ({
      ...jl,
      dr: jl.cr || 0,
      cr: jl.dr || 0,
    })),
  };

  saveVouchers([reversal, ...updatedList]);
  return reversal;
};

/**
 * Pay Driver (Advance or Khata Settlement): Dr Driver, Cr Cash/Bank (No P&L)
 */
export const recordPayDriver = ({
  driverId,
  driverName,
  tripId = null,
  vehicleNo = "",
  amount,
  paymentMode = "Cash",
  bankAccountId = null,
  bankAccountName = "",
  date,
  notes = "",
}) => {
  const numAmount = Number(amount) || 0;
  if (numAmount <= 0 || !driverName) return null;
  const money = resolveMoneyLedger(paymentMode, bankAccountId, bankAccountName);
  const dKey = driverId || driverName;

  return addVoucher({
    type: "Pay Driver",
    date: date || new Date().toISOString().split("T")[0],
    level: tripId ? "TRIP" : "COMPANY",
    tripKind: "OWN",
    tripId,
    driverId: dKey,
    driverName,
    vehicleNo,
    category: "Driver Settlement / Advance",
    plLine: "NONE",
    plSign: 0,
    paymentMode,
    bankAccountId: money.ledgerType === "BANK" ? money.entityId : null,
    bankAccountName: money.ledgerType === "BANK" ? money.entityName : "",
    amount: numAmount,
    notes: notes || `Paid ₹${numAmount.toLocaleString("en-IN")} to ${driverName}`,
    journalLines: [
      { ledgerType: "DRIVER", entityId: dKey, entityName: driverName, dr: numAmount, cr: 0 },
      { ledgerType: money.ledgerType, entityId: money.entityId, entityName: money.entityName, dr: 0, cr: numAmount },
    ],
  });
};

/**
 * Charge Driver (Fine / Shortage / Damage recovery from Driver Balance):
 * Dr Driver, Other Charges Income (+1)
 */
export const recordChargeDriver = ({
  driverId,
  driverName,
  tripId = null,
  vehicleNo = "",
  category = "Driver Penalty / Shortage",
  amount,
  date,
  notes = "",
}) => {
  const numAmount = Number(amount) || 0;
  if (numAmount <= 0 || !driverName) return null;
  const dKey = driverId || driverName;

  return addVoucher({
    type: "Charge Driver",
    date: date || new Date().toISOString().split("T")[0],
    level: tripId ? "TRIP" : "COMPANY",
    tripKind: "OWN",
    tripId,
    driverId: dKey,
    driverName,
    vehicleNo,
    category,
    plLine: "OTHER",
    plSign: 1,
    paymentMode: "Driver Khata",
    amount: numAmount,
    notes: notes || `Charged ₹${numAmount.toLocaleString("en-IN")} to ${driverName} (${category})`,
    journalLines: [
      { ledgerType: "DRIVER", entityId: dKey, entityName: driverName, dr: numAmount, cr: 0 },
    ],
  });
};

/**
 * Recoverable Driver Claim (Driver paid e.g. Union/Loading/Halting to recover from Party):
 * Dr Party, Cr Driver (P&L Neutral). Also updates LR claimReceivable + balanceAmount.
 */
export const recordDriverClaim = ({
  driverId,
  driverName,
  tripId = null,
  lrId = null,
  partyId = null,
  partyName = "",
  vehicleNo = "",
  category = "Union / Unloading Claim",
  amount,
  date,
  notes = "",
}) => {
  const numAmount = Number(amount) || 0;
  if (numAmount <= 0 || !driverName || !partyName) return null;
  const dKey = driverId || driverName;
  const pKey = partyId || partyName;

  if (lrId) {
    const lr = getLRById(lrId);
    if (lr) {
      const nextClaimRec = (Number(lr.claimReceivable) || 0) + numAmount;
      const nextBal = Math.max(
        (Number(lr.freight) || 0) +
          nextClaimRec -
          (Number(lr.advanceAmount) || 0) -
          (Number(lr.claimPayable) || 0),
        0
      );
      updateLR(lr.id, { claimReceivable: nextClaimRec, balanceAmount: nextBal });
      if (lr.invoiceNo) {
        const inv = getInvoiceById(lr.invoiceNo);
        if (inv) {
          updateInvoice(inv.id, {
            claimsReceivable: (Number(inv.claimsReceivable) || 0) + numAmount,
          });
        }
      }
    }
  }

  return addVoucher({
    type: "Driver Claim (Recoverable)",
    date: date || new Date().toISOString().split("T")[0],
    level: "LR+TRIP",
    tripKind: "OWN",
    tripId,
    lrId,
    partyId: pKey,
    partyName,
    driverId: dKey,
    driverName,
    vehicleNo,
    category,
    plLine: "NONE",
    plSign: 0,
    paymentMode: "Driver Khata",
    amount: numAmount,
    notes: notes || `${driverName} paid ${category} — recoverable from ${partyName}`,
    journalLines: [
      { ledgerType: "PARTY", entityId: pKey, entityName: partyName, dr: numAmount, cr: 0 },
      { ledgerType: "DRIVER", entityId: dKey, entityName: driverName, dr: 0, cr: numAmount },
    ],
  });
};

/**
 * Party Claims at LR or Invoice level:
 *  - CHARGE: Dr Party, Claims P&L (+1) (e.g., Detention / Extra Halt charged to Party)
 *  - PAY: Cr Party, Claims P&L (-1) (e.g., Shortage / Damage / Late Delivery paid to Party)
 */
export const recordPartyClaim = ({
  lrId = null,
  invoiceId = null,
  tripId = null,
  tripKind = "OWN",
  partyId,
  partyName,
  direction = "CHARGE", // "CHARGE" | "PAY"
  category = "Detention / Extra Charge",
  amount,
  date,
  notes = "",
}) => {
  const numAmount = Number(amount) || 0;
  if (numAmount <= 0 || !partyName) return null;
  const pKey = partyId || partyName;
  const isCharge = direction === "CHARGE";

  if (lrId) {
    const lr = getLRById(lrId);
    if (lr) {
      const nextClaimRec = (Number(lr.claimReceivable) || 0) + (isCharge ? numAmount : 0);
      const nextClaimPay = (Number(lr.claimPayable) || 0) + (!isCharge ? numAmount : 0);
      const nextBal = Math.max(
        (Number(lr.freight) || 0) +
          nextClaimRec -
          (Number(lr.advanceAmount) || 0) -
          nextClaimPay,
        0
      );
      updateLR(lr.id, {
        claimReceivable: nextClaimRec,
        claimPayable: nextClaimPay,
        balanceAmount: nextBal,
      });
    }
  }

  if (invoiceId) {
    const inv = getInvoiceById(invoiceId);
    if (inv) {
      if (isCharge) {
        addVoucherToInvoice(inv.id, {
          type: "Charge Party (Claim)",
          category,
          amount: numAmount,
          date: date || new Date().toISOString().split("T")[0],
          paymentMode: "Claim Receivable",
          fromAccount: partyName,
          toAccount: "Claims Receivable",
          description: notes || `Charged to party (${category})`,
          debitAccount: `Accounts Receivable (${partyName})`,
          creditAccount: "Party Claims Income",
        });
      } else {
        addVoucherToInvoice(inv.id, {
          type: "Pay Party (Claim)",
          category,
          amount: numAmount,
          date: date || new Date().toISOString().split("T")[0],
          paymentMode: "Deduction",
          fromAccount: partyName,
          toAccount: "Claims Payable",
          description: notes || `Claim deduction (${category})`,
          debitAccount: "Claims & Damages",
          creditAccount: `Accounts Receivable (${partyName})`,
        });
      }
      // Note: Invoice-level voucher already sits in inv.vouchers for journal, so avoid double-counting in journal by marking sourceInvoiceVoucher: true
      return addVoucher({
        type: isCharge ? "Charge Party (Claim)" : "Pay Party (Claim)",
        date: date || new Date().toISOString().split("T")[0],
        level: "LR",
        tripKind,
        tripId,
        lrId,
        invoiceId: inv.id,
        partyId: pKey,
        partyName,
        category,
        plLine: "CLAIM",
        plSign: isCharge ? 1 : -1,
        paymentMode: isCharge ? "Claim Receivable" : "Deduction",
        amount: numAmount,
        notes: notes || `${isCharge ? "Charged" : "Paid"} party claim: ${category}`,
        syncedToInvoice: true,
        journalLines: [], // Already emitted from inv.vouchers in getAutomaticJournal
      });
    }
  }

  return addVoucher({
    type: isCharge ? "Charge Party (Claim)" : "Pay Party (Claim)",
    date: date || new Date().toISOString().split("T")[0],
    level: "LR",
    tripKind,
    tripId,
    lrId,
    partyId: pKey,
    partyName,
    category,
    plLine: "CLAIM",
    plSign: isCharge ? 1 : -1,
    paymentMode: isCharge ? "Claim Receivable" : "Deduction",
    amount: numAmount,
    notes: notes || `${isCharge ? "Charged" : "Paid"} party claim: ${category}`,
    journalLines: [
      {
        ledgerType: "PARTY",
        entityId: pKey,
        entityName: partyName,
        dr: isCharge ? numAmount : 0,
        cr: isCharge ? 0 : numAmount,
      },
    ],
  });
};

/**
 * Trip Receipt (Detention / Return Load / Other Trip Income collected in Cash/Bank):
 * Dr Cash/Bank, Other Charges Income (+1)
 */
export const recordTripReceipt = ({
  tripId,
  tripKind = "OWN",
  vehicleNo = "",
  category = "Detention / Trip Receipt",
  amount,
  paymentMode = "Cash",
  bankAccountId = null,
  bankAccountName = "",
  date,
  notes = "",
}) => {
  const numAmount = Number(amount) || 0;
  if (numAmount <= 0) return null;
  const money = resolveMoneyLedger(paymentMode, bankAccountId, bankAccountName);

  return addVoucher({
    type: "Trip Receipt",
    date: date || new Date().toISOString().split("T")[0],
    level: "TRIP",
    tripKind,
    tripId,
    vehicleNo,
    category,
    plLine: "OTHER",
    plSign: 1,
    paymentMode,
    bankAccountId: money.ledgerType === "BANK" ? money.entityId : null,
    bankAccountName: money.ledgerType === "BANK" ? money.entityName : "",
    amount: numAmount,
    notes: notes || `Trip receipt (${category})`,
    journalLines: [
      { ledgerType: money.ledgerType, entityId: money.entityId, entityName: money.entityName, dr: numAmount, cr: 0 },
    ],
  });
};

/**
 * General Receipt (Company level income outside trips): Dr Cash/Bank, Other Charges Income (+1)
 */
export const recordGeneralReceipt = ({
  category = "General Receipt / Scrap / Misc Income",
  amount,
  paymentMode = "Bank (NEFT/RTGS)",
  bankAccountId = null,
  bankAccountName = "",
  partyName = "",
  date,
  notes = "",
}) => {
  const numAmount = Number(amount) || 0;
  if (numAmount <= 0) return null;
  const money = resolveMoneyLedger(paymentMode, bankAccountId, bankAccountName);

  return addVoucher({
    type: "General Receipt",
    date: date || new Date().toISOString().split("T")[0],
    level: "COMPANY",
    tripKind: "GENERAL",
    partyName,
    category,
    plLine: "OTHER",
    plSign: 1,
    paymentMode,
    bankAccountId: money.ledgerType === "BANK" ? money.entityId : null,
    bankAccountName: money.ledgerType === "BANK" ? money.entityName : "",
    amount: numAmount,
    notes: notes || `General receipt: ${category}`,
    journalLines: [
      { ledgerType: money.ledgerType, entityId: money.entityId, entityName: money.entityName, dr: numAmount, cr: 0 },
    ],
  });
};

/**
 * Vendor / General Expense Bill (supports Credit/Pending -> Record Payment, GST, Discount & TDS)
 *  - Pending Bill: Cr Vendor (Net = Base + GST - Discount - TDS), P&L General or Truck (-1)
 *  - Paid Bill: Cr Money (or Cr Driver Khata), P&L General or Truck (-1)
 */
export const recordVendorBill = ({
  vendorId = null,
  vendorName = "Vendor",
  scope = "Other", // "Other" | "Truck" | "Trip"
  tripId = null,
  tripKind = "OWN",
  vehicleNo = null,
  category = "Office & Yard Rent",
  baseAmount,
  gstEnabled = false,
  gstRate = 18,
  discountAmount = 0,
  tdsRate = 0,
  status = "Pending", // "Pending" | "Completed"
  paymentMode = "Credit (Pending)",
  bankAccountId = null,
  bankAccountName = "",
  driverId = null,
  driverName = "",
  date,
  notes = "",
}) => {
  const base = Number(baseAmount) || 0;
  const disc = Number(discountAmount) || 0;
  const gstAmt = gstEnabled ? Math.round(((base - disc) * (Number(gstRate) || 0)) / 100) : 0;
  const grossAfterDisc = Math.max(base - disc + gstAmt, 0);
  const tdsAmt = Math.round(((base - disc) * (Number(tdsRate) || 0)) / 100);
  const netPayable = Math.max(grossAfterDisc - tdsAmt, 0);
  if (netPayable <= 0 && grossAfterDisc <= 0) return null;

  const plAmount = Math.max(base - disc, 0); // GST is tax tag, not P&L expense
  const isTruck = scope === "Truck";
  const isTrip = scope === "Trip";
  const level = isTrip ? "TRIP" : "COMPANY";
  const plLine = isTrip ? "TRIP_CHG" : isTruck ? "TRUCK" : "GENERAL";

  const vKey = vendorId || vendorName;
  const journalLines = [];

  if (status === "Pending") {
    journalLines.push({
      ledgerType: "VENDOR",
      entityId: vKey,
      entityName: vendorName,
      dr: 0,
      cr: netPayable,
    });
  } else if (paymentMode === "Driver Khata") {
    const dKey = driverId || driverName || "Driver";
    journalLines.push({
      ledgerType: "DRIVER",
      entityId: dKey,
      entityName: driverName || dKey,
      dr: 0,
      cr: netPayable,
    });
  } else {
    const money = resolveMoneyLedger(paymentMode, bankAccountId, bankAccountName);
    journalLines.push({
      ledgerType: money.ledgerType,
      entityId: money.entityId,
      entityName: money.entityName,
      dr: 0,
      cr: netPayable,
    });
  }

  return addVoucher({
    type: status === "Pending" ? "General Expense Bill (Pending)" : "General Expense Bill (Paid)",
    date: date || new Date().toISOString().split("T")[0],
    level,
    tripKind: isTrip ? tripKind : isTruck ? "OWN" : "GENERAL",
    tripId,
    vehicleNo,
    vendorId: vKey,
    vendorName,
    driverId: driverId || null,
    driverName: driverName || "",
    scope,
    category,
    plLine,
    plSign: -1,
    plAmount,
    amount: netPayable,
    baseAmount: base,
    discountAmount: disc,
    gstEnabled,
    gstRate: gstEnabled ? Number(gstRate) || 0 : 0,
    gstAmount: gstAmt,
    tdsRate: Number(tdsRate) || 0,
    tdsAmount: tdsAmt,
    netPayable,
    paidAmount: status === "Completed" ? netPayable : 0,
    paymentMode: status === "Pending" ? "Credit (Pending)" : paymentMode,
    bankAccountId: status === "Completed" && isBankPaymentMode(paymentMode) ? bankAccountId : null,
    bankAccountName: status === "Completed" && isBankPaymentMode(paymentMode) ? bankAccountName : "",
    status,
    notes: notes || `${category} — ${vendorName}`,
    journalLines,
  });
};

/**
 * Settle a Pending Vendor Bill or Fuel Station Credit entry:
 * Dr Vendor, Cr Cash/Bank/Driver Khata (No P&L)
 */
export const recordVendorBillSettlement = ({
  billVoucherId = null,
  vendorId,
  vendorName,
  amount,
  paymentMode = "Bank (NEFT/RTGS)",
  bankAccountId = null,
  bankAccountName = "",
  driverId = null,
  driverName = "",
  date,
  notes = "",
}) => {
  const numAmount = Number(amount) || 0;
  if (numAmount <= 0 || !vendorName) return null;
  const vKey = vendorId || vendorName;

  if (billVoucherId) {
    const list = getVouchers();
    const updated = list.map((v) => {
      if (v.id !== billVoucherId) return v;
      const newPaid = (Number(v.paidAmount) || 0) + numAmount;
      const done = newPaid >= (Number(v.netPayable ?? v.amount) || 0);
      return {
        ...v,
        paidAmount: newPaid,
        status: done ? "Completed" : "Pending",
      };
    });
    saveVouchers(updated);
  }

  let creditLine;
  let bankId = null;
  let bankName = "";
  if (paymentMode === "Driver Khata") {
    const dKey = driverId || driverName || "Driver";
    creditLine = {
      ledgerType: "DRIVER",
      entityId: dKey,
      entityName: driverName || dKey,
      dr: 0,
      cr: numAmount,
    };
  } else {
    const money = resolveMoneyLedger(paymentMode, bankAccountId, bankAccountName);
    creditLine = {
      ledgerType: money.ledgerType,
      entityId: money.entityId,
      entityName: money.entityName,
      dr: 0,
      cr: numAmount,
    };
    if (money.ledgerType === "BANK") {
      bankId = money.entityId;
      bankName = money.entityName;
    }
  }

  return addVoucher({
    type: "Pay Vendor / Fuel Station",
    date: date || new Date().toISOString().split("T")[0],
    level: "COMPANY",
    tripKind: "GENERAL",
    vendorId: vKey,
    vendorName,
    category: "Vendor Payable Settlement",
    plLine: "NONE",
    plSign: 0,
    paymentMode,
    bankAccountId: bankId,
    bankAccountName: bankName,
    amount: numAmount,
    notes: notes || `Vendor payment to ${vendorName}`,
    journalLines: [
      { ledgerType: "VENDOR", entityId: vKey, entityName: vendorName, dr: numAmount, cr: 0 },
      creditLine,
    ],
  });
};

export default {
  getVouchers,
  addVoucher,
  reverseVoucher,
  resolveMoneyLedger,
  recordPayDriver,
  recordChargeDriver,
  recordDriverClaim,
  recordPartyClaim,
  recordTripReceipt,
  recordGeneralReceipt,
  recordVendorBill,
  recordVendorBillSettlement,
};
