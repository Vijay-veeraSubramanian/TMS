/**
 * Unified Accounting & Ledger Service
 * Double-entry journal, Own Money Ledgers (Cash, Bank, Wallets),
 * Entity Ledgers (Customer/Party, Broker, Fuel/General Vendor, Driver Khata),
 * and Trip/LR/Company Voucher integration.
 *
 * Accounting Convention (matches TMS Reference):
 *  - Money (Cash / Bank / Wallet): Dr = Money In, Cr = Money Out
 *  - Entity Balance = SUM(Dr) - SUM(Cr)
 *      * Party: + = Receivable (they owe us)
 *      * Vendor / Broker: - = Payable (we owe them)
 *      * Driver Khata: - = Company owes driver
 */

import { getEnhancedInvoices } from "./invoiceService";
import { getLRs } from "./lrStore";
import { getTrips, getTripById, updateTrip } from "../pages/Trip/data/tripStore";
import { getAllExpensesRaw, getExpenses } from "./expenseStore";
import { getCustomers } from "../pages/CustomerVendor/customerStore";
import { getVendors } from "../pages/CustomerVendor/vendorStore";
import { getDrivers } from "../pages/Trip/data/driverStore";
import {
  formatBankLabel,
  getBankAccountById,
  getBankAccounts,
  getBankTransfers,
  getCashWalletAccounts,
  getDefaultBankAccount,
  isBankPaymentMode,
} from "./bankStore";
import { getVouchers, resolveMoneyLedger } from "./voucherStore";

const VENDOR_PAYMENTS_KEY = "tms_vendor_payments";

const SEED_VENDOR_PAYMENTS = [
  {
    id: "VPAY-1001",
    tripId: "TRP-2026-103",
    vendorId: "VEND-200001",
    vendorName: "Balaji Transport Co.",
    date: "2026-11-15",
    amount: 25000,
    tdsDeducted: 560,
    paymentMode: "Bank (NEFT/RTGS)",
    referenceNo: "UTR449012388",
    notes: "Loading advance paid to Balaji Transport lorry TN28AB4455",
    type: "Advance",
  },
];

const seedVendorPaymentsIfEmpty = () => {
  if (!localStorage.getItem(VENDOR_PAYMENTS_KEY)) {
    localStorage.setItem(VENDOR_PAYMENTS_KEY, JSON.stringify(SEED_VENDOR_PAYMENTS));
  }
};

export const getVendorPayments = () => {
  seedVendorPaymentsIfEmpty();
  try {
    const raw = JSON.parse(localStorage.getItem(VENDOR_PAYMENTS_KEY));
    return Array.isArray(raw) ? raw : SEED_VENDOR_PAYMENTS;
  } catch {
    return SEED_VENDOR_PAYMENTS;
  }
};

export const recordVendorPayment = ({
  tripId,
  vendorId,
  vendorName,
  amount,
  paymentMode = "Bank (NEFT/RTGS)",
  bankAccountId = null,
  bankAccountName = "",
  referenceNo = "",
  notes = "",
  date,
  type = "Balance Settlement",
}) => {
  const payments = getVendorPayments();
  const numAmount = Number(amount) || 0;
  const resolvedBank =
    isBankPaymentMode(paymentMode) && bankAccountId
      ? getBankAccountById(bankAccountId)
      : isBankPaymentMode(paymentMode)
      ? getDefaultBankAccount()
      : null;

  const newPay = {
    id: `VPAY-${Date.now().toString().slice(-5)}`,
    tripId,
    vendorId,
    vendorName,
    date: date || new Date().toISOString().split("T")[0],
    amount: numAmount,
    tdsDeducted: 0,
    paymentMode,
    bankAccountId: resolvedBank?.id || bankAccountId || null,
    bankAccountName: bankAccountName || (resolvedBank ? formatBankLabel(resolvedBank) : ""),
    referenceNo: referenceNo || `UTR${Date.now().toString().slice(-8)}`,
    notes: notes || `Payment to ${vendorName} for ${tripId}`,
    type,
  };
  localStorage.setItem(VENDOR_PAYMENTS_KEY, JSON.stringify([newPay, ...payments]));

  if (tripId) {
    const trip = getTripById(tripId);
    if (trip && trip.category === "Brokerage" && trip.vendorHire) {
      const currentPaid = Number(trip.vendorHire.vendorPaid) || 0;
      const newPaid = currentPaid + numAmount;
      const hireFreight = Number(trip.vendorHire.vendorFreight) || 0;
      const tdsAmount = Number(trip.vendorHire.tdsAmount) || 0;
      const newBalance = Math.max(hireFreight - tdsAmount - newPaid, 0);

      updateTrip(tripId, {
        vendorHire: {
          ...trip.vendorHire,
          vendorPaid: newPaid,
          vendorBalance: newBalance,
        },
      });
    }
  }

  return newPay;
};

/**
 * Computes Customer Receivable summaries across Billed Invoices, Unbilled LRs,
 * Opening Balances, and LR/Driver Claims.
 */
export const getCustomerReceivables = () => {
  const customers = getCustomers();
  const invoices = getEnhancedInvoices();
  const lrs = getLRs();
  const vouchers = getVouchers().filter((v) => v.status !== "Reversed");

  const map = new Map();

  const ensureCustomer = (id, name, gst, phone) => {
    const key = id || name;
    if (!map.has(key)) {
      const master = customers.find((c) => c.id === id || c.companyName === name);
      const obRaw = Number(master?.openingBalance) || 0;
      const openingSigned = master?.balanceType === "pay" ? -obRaw : obRaw;

      map.set(key, {
        id: master?.id || key,
        name: master?.companyName || name || "Unknown Party",
        gst: master?.gst || gst || "—",
        phone: master?.phone || phone || "—",
        invoiceCount: 0,
        unbilledLrCount: 0,
        openingBalance: openingSigned,
        totalBilled: 0,
        unbilledFreight: 0,
        claimsReceivable: 0,
        totalReceived: 0,
        tdsDeducted: 0,
        claimsDeducted: 0,
        balanceDue: openingSigned,
      });
    }
    return map.get(key);
  };

  // Seed masters that have opening balance
  customers.forEach((c) => {
    if (Number(c.openingBalance) > 0) {
      ensureCustomer(c.id, c.companyName, c.gst, c.phone);
    }
  });

  invoices
    .filter((inv) => inv.status !== "Cancelled")
    .forEach((inv) => {
      const entry = ensureCustomer(inv.partyId, inv.partyName, inv.partyGst);
      entry.invoiceCount += 1;
      entry.totalBilled += Number(inv.totalFreight) || 0;
      entry.claimsReceivable += Number(inv.claimsReceivable) || 0;
      entry.totalReceived += Number(inv.freightReceivedAdvance) || 0;
      entry.tdsDeducted += Number(inv.tdsAmount) || 0;
      entry.claimsDeducted += Number(inv.claimsPayable) || 0;
      entry.balanceDue += Number(inv.balanceDue) || 0;
    });

  lrs
    .filter((lr) => lr.status !== "Bill Raised" && lr.status !== "Cancelled")
    .forEach((lr) => {
      const entry = ensureCustomer(lr.partyId, lr.partyName, lr.partyGst, lr.partyPhone);
      entry.unbilledLrCount += 1;
      const claimRec = Number(lr.claimReceivable) || 0;
      const claimPay = Number(lr.claimPayable) || 0;
      const lrBal =
        lr.balanceAmount ??
        Math.max((Number(lr.freight) || 0) + claimRec - (Number(lr.advanceAmount) || 0) - claimPay, 0);
      entry.unbilledFreight += Number(lr.freight) || 0;
      entry.claimsReceivable += claimRec;
      entry.claimsDeducted += claimPay;
      entry.balanceDue += lrBal;
      if (lr.advanceAmount) {
        entry.totalReceived += Number(lr.advanceAmount) || 0;
      }
    });

  // Account for unlinked standalone party claim vouchers (not tied to an LR/Invoice)
  vouchers
    .filter((v) => !v.lrId && !v.syncedToInvoice && (v.type === "Charge Party (Claim)" || v.type === "Pay Party (Claim)" || v.type === "Driver Claim (Recoverable)"))
    .forEach((v) => {
      const entry = ensureCustomer(v.partyId, v.partyName);
      if (v.type === "Pay Party (Claim)") {
        entry.claimsDeducted += Number(v.amount) || 0;
        entry.balanceDue -= Number(v.amount) || 0;
      } else {
        entry.claimsReceivable += Number(v.amount) || 0;
        entry.balanceDue += Number(v.amount) || 0;
      }
    });

  return Array.from(map.values())
    .map((c) => ({ ...c, balanceDue: Math.max(c.balanceDue, 0) }))
    .sort((a, b) => b.balanceDue - a.balanceDue);
};

/**
 * Computes Brokerage Vendor (Supplier) Payable summaries
 */
export const getVendorPayables = () => {
  const vendors = getVendors();
  const trips = getTrips().filter((t) => t.category === "Brokerage");
  const payments = getVendorPayments();

  const map = new Map();

  const ensureVendor = (id, name, phone) => {
    const key = id || name;
    if (!map.has(key)) {
      const master = vendors.find((v) => v.id === id || v.companyName === name);
      map.set(key, {
        id: master?.id || key,
        name: master?.companyName || name || "Market Vendor",
        vendorType: master?.vendorType || "Broker",
        gst: master?.gst || "—",
        phone: master?.phone || phone || "—",
        tripCount: 0,
        totalHiredFreight: 0,
        tdsDeducted: 0,
        totalPaid: 0,
        amountPayable: 0,
      });
    }
    return map.get(key);
  };

  trips.forEach((t) => {
    const vId = t.vendorId || t.driverOrVendor;
    const vName = t.vendorName || t.driverOrVendor;
    const entry = ensureVendor(vId, vName, t.vendorPhone || t.driverPhone);
    const hire = Number(t.vendorHire?.vendorFreight ?? t.totalExpense) || 0;
    const tds = Number(t.vendorHire?.tdsAmount) || 0;
    entry.tripCount += 1;
    entry.totalHiredFreight += hire;
    entry.tdsDeducted += tds;
  });

  payments.forEach((p) => {
    const key = p.vendorId || p.vendorName;
    const entry = ensureVendor(key, p.vendorName);
    entry.totalPaid += Number(p.amount) || 0;
  });

  return Array.from(map.values())
    .map((v) => ({
      ...v,
      amountPayable: Math.max(v.totalHiredFreight - v.tdsDeducted - v.totalPaid, 0),
    }))
    .sort((a, b) => b.amountPayable - a.amountPayable);
};

/**
 * Computes General & Fuel Station Vendor Payables from Pending Bills, Fuel In Credit & Settlements
 */
export const getGeneralVendorPayables = () => {
  const vendors = getVendors();
  const vouchers = getVouchers().filter((v) => v.status !== "Reversed");
  const map = new Map();

  const ensureVendor = (id, name) => {
    const key = id || name;
    if (!map.has(key)) {
      const master = vendors.find((v) => v.id === id || v.companyName === name);
      map.set(key, {
        id: master?.id || key,
        name: master?.companyName || name || "Vendor",
        vendorType: master?.vendorType || "General Vendor",
        gst: master?.gst || "—",
        phone: master?.phone || "—",
        billCount: 0,
        totalBilled: 0,
        tdsDeducted: 0,
        totalPaid: 0,
        amountPayable: 0,
      });
    }
    return map.get(key);
  };

  vouchers.forEach((v) => {
    const isCreditBill =
      v.type === "General Expense Bill (Pending)" ||
      v.type === "Fuel In (Fuel Station Credit)" ||
      (v.type === "General Expense Bill (Paid)" && v.vendorName);
    if (isCreditBill) {
      const entry = ensureVendor(v.vendorId, v.vendorName);
      entry.billCount += 1;
      if (v.type === "General Expense Bill (Paid)") {
        entry.totalBilled += Number(v.netPayable ?? v.amount) || 0;
        entry.totalPaid += Number(v.netPayable ?? v.amount) || 0;
      } else {
        entry.totalBilled += Number(v.netPayable ?? v.amount) || 0;
      }
      entry.tdsDeducted += Number(v.tdsAmount) || 0;
    } else if (v.type === "Pay Vendor / Fuel Station") {
      const entry = ensureVendor(v.vendorId, v.vendorName);
      entry.totalPaid += Number(v.amount) || 0;
    }
  });

  return Array.from(map.values())
    .map((v) => ({
      ...v,
      amountPayable: Math.max(v.totalBilled - v.totalPaid, 0),
    }))
    .sort((a, b) => b.amountPayable - a.amountPayable);
};

/**
 * Computes live Driver Khata balances across:
 *  - Dr Driver: Pay Driver (Advance/Settlement), Charge Driver (Fine/Shortage)
 *  - Cr Driver: Trip Expenses paid via Driver Khata, Recoverable Driver Claims
 * Balance = SUM(Dr) - SUM(Cr)  (-ve means Company owes Driver)
 */
export const getDriverKhataSummaries = () => {
  const drivers = getDrivers();
  const trips = getTrips().filter((t) => t.category === "Own Truck");
  const expenses = getExpenses();
  const vouchers = getVouchers().filter((v) => v.status !== "Reversed");

  const map = new Map();

  const ensureDriver = (id, name, phone = "") => {
    const master = drivers.find(
      (d) => d.id === id || d.name?.toLowerCase() === String(name || "").toLowerCase()
    );
    const canonicalName = master?.name || name || id || "Driver";
    const key = master?.id || canonicalName.toLowerCase();
    if (!map.has(key)) {
      map.set(key, {
        id: master?.id || id || canonicalName,
        name: canonicalName,
        phone: master?.mobile || master?.phone || phone || "—",
        tripCount: 0,
        advancePaid: 0,
        paidByDriver: 0,
        driverClaims: 0,
        chargedToDriver: 0,
        totalDr: 0,
        totalCr: 0,
        balance: 0,
        companyOwes: 0,
      });
    }
    return map.get(key);
  };

  drivers.forEach((d) => ensureDriver(d.id, d.name, d.mobile || d.phone));

  trips.forEach((t) => {
    if (t.driverOrVendor) {
      const entry = ensureDriver(t.driverId, t.driverOrVendor, t.driverPhone);
      entry.tripCount += 1;
    }
  });

  expenses
    .filter((e) => e.status !== "Rejected" && e.paymentMode === "Driver Khata")
    .forEach((e) => {
      const linkedTrip = e.tripId ? trips.find((t) => t.id === e.tripId) : null;
      const dName = e.driverName || linkedTrip?.driverOrVendor || e.paidTo;
      if (!dName) return;
      const entry = ensureDriver(e.driverId || linkedTrip?.driverId, dName);
      const amt = Number(e.amount) || 0;
      entry.paidByDriver += amt;
      entry.totalCr += amt;
    });

  vouchers.forEach((v) => {
    (v.journalLines || []).forEach((jl) => {
      if (jl.ledgerType !== "DRIVER") return;
      const entry = ensureDriver(jl.entityId || v.driverId, jl.entityName || v.driverName);
      const dr = Number(jl.dr) || 0;
      const cr = Number(jl.cr) || 0;
      entry.totalDr += dr;
      entry.totalCr += cr;
      if (v.type === "Pay Driver") entry.advancePaid += dr;
      else if (v.type === "Charge Driver") entry.chargedToDriver += dr;
      else if (v.type === "Driver Claim (Recoverable)") entry.driverClaims += cr;
      else if (cr > 0) entry.paidByDriver += cr;
    });
  });

  return Array.from(map.values())
    .map((d) => {
      const balance = d.totalDr - d.totalCr; // -ve => Company owes driver
      return {
        ...d,
        balance,
        companyOwes: balance < 0 ? Math.abs(balance) : 0,
      };
    })
    .sort((a, b) => b.companyOwes - a.companyOwes || Math.abs(b.balance) - Math.abs(a.balance));
};

/**
 * Generates an automatic double-entry Accounting Journal / Daybook across all modules
 */
export const getAutomaticJournal = ({ includeReversed = false } = {}) => {
  const entries = [];
  const lrs = getLRs();
  const invoices = getEnhancedInvoices();
  const trips = getTrips();
  const vendorPayments = getVendorPayments();
  const expenses = includeReversed
    ? getAllExpensesRaw().filter((e) => e.status !== "Rejected")
    : getExpenses().filter((e) => e.status !== "Rejected");
  const vouchers = includeReversed
    ? getVouchers()
    : getVouchers().filter((v) => v.status !== "Reversed");

  // 1. Unbilled LR Bookings & Booking Advances
  lrs
    .filter((lr) => lr.status !== "Bill Raised" && lr.status !== "Cancelled")
    .forEach((lr) => {
      entries.push({
        id: `JRN-LR-${lr.id}`,
        date: lr.lrDate,
        level: "LR",
        voucherType: "LR Booking (Accrual)",
        ref: lr.lrNumber,
        party: lr.partyName,
        debitAccount: `Accounts Receivable (${lr.partyName})`,
        creditAccount: "Freight Revenue (Unbilled)",
        plTag: "Revenue ↑",
        status: "Completed",
        amount: lr.freight || 0,
      });
      if ((lr.advanceAmount || 0) > 0) {
        const advBank = lr.advanceBankId
          ? getBankAccountById(lr.advanceBankId)
          : isBankPaymentMode(lr.advancePaymentMode)
          ? getDefaultBankAccount()
          : null;
        const advAccountLabel =
          lr.advanceBankName ||
          (advBank ? formatBankLabel(advBank) : lr.advancePaymentMode || "Office Petty Cash");
        entries.push({
          id: `JRN-LRADV-${lr.id}`,
          date: lr.lrDate,
          level: "LR",
          voucherType: "Receipt (LR Advance)",
          ref: lr.lrNumber,
          party: lr.partyName,
          debitAccount: advAccountLabel,
          creditAccount: `Accounts Receivable (${lr.partyName})`,
          plTag: "No P&L",
          status: "Completed",
          amount: lr.advanceAmount,
        });
      }
    });

  // 2. Tax Invoices & Payment / Claim Vouchers
  invoices
    .filter((inv) => inv.status !== "Cancelled")
    .forEach((inv) => {
      entries.push({
        id: `JRN-INV-${inv.id}`,
        date: inv.invoiceDate,
        level: "LR",
        voucherType: "Sales Tax Invoice",
        ref: inv.invoiceNumber,
        party: inv.partyName,
        debitAccount: `Accounts Receivable (${inv.partyName})`,
        creditAccount: "Freight Revenue (Billed)",
        plTag: "Revenue ↑",
        status: "Completed",
        amount: inv.totalFreight || 0,
      });
      if ((inv.tdsAmount || 0) > 0) {
        entries.push({
          id: `JRN-TDS-${inv.id}`,
          date: inv.invoiceDate,
          level: "LR",
          voucherType: "TDS Deduction u/s 194C",
          ref: inv.invoiceNumber,
          party: inv.partyName,
          debitAccount: "TDS Receivable (Asset)",
          creditAccount: `Accounts Receivable (${inv.partyName})`,
          plTag: "No P&L (Tax)",
          status: "Completed",
          amount: inv.tdsAmount,
        });
      }
      (inv.vouchers || []).forEach((v) => {
        const isChargeClaim = v.type === "Charge Party (Claim)";
        const isPayClaim = v.type === "Pay Party (Claim)";
        const vBank = v.bankAccountId
          ? getBankAccountById(v.bankAccountId)
          : isBankPaymentMode(v.paymentMode)
          ? getDefaultBankAccount()
          : null;
        const resolvedDebit = isChargeClaim
          ? `Accounts Receivable (${inv.partyName})`
          : isPayClaim
          ? v.debitAccount || "Claims & Damages"
          : v.bankAccountName || (vBank ? formatBankLabel(vBank) : v.debitAccount || v.paymentMode || "Office Petty Cash");
        const resolvedCredit = isChargeClaim
          ? "Party Claims Income"
          : v.creditAccount || `Accounts Receivable (${inv.partyName})`;
        entries.push({
          id: `JRN-VCH-${v.id}`,
          date: (v.date || inv.invoiceDate).slice(0, 10),
          level: "LR",
          voucherType: v.type,
          ref: `${inv.invoiceNumber} ${v.voucherNo || ""}`,
          party: inv.partyName,
          debitAccount: resolvedDebit,
          creditAccount: resolvedCredit,
          plTag: isChargeClaim ? "Claims ↑" : isPayClaim ? "Claims ↓" : "No P&L",
          status: "Completed",
          amount: v.amount || 0,
        });
      });
    });

  // 3. Brokerage Vendor Hire Payables
  trips
    .filter((t) => t.category === "Brokerage")
    .forEach((t) => {
      const hire = Number(t.vendorHire?.vendorFreight ?? t.totalExpense) || 0;
      const tds = Number(t.vendorHire?.tdsAmount) || 0;
      entries.push({
        id: `JRN-BRK-${t.id}`,
        date: t.date,
        level: "TRIP",
        voucherType: "Lorry Hire Payable",
        ref: t.id,
        party: t.vendorName || t.driverOrVendor,
        debitAccount: "Brokerage Lorry Hire Expense",
        creditAccount: `Broker Payable (${t.vendorName || t.driverOrVendor})`,
        plTag: "Trip Charges ↓",
        status: "Completed",
        amount: hire,
      });
      if (tds > 0) {
        entries.push({
          id: `JRN-BRKTDS-${t.id}`,
          date: t.date,
          level: "TRIP",
          voucherType: "Vendor TDS Payable",
          ref: t.id,
          party: t.vendorName || t.driverOrVendor,
          debitAccount: `Broker Payable (${t.vendorName || t.driverOrVendor})`,
          creditAccount: "TDS Payable (Govt)",
          plTag: "No P&L (Tax)",
          status: "Completed",
          amount: tds,
        });
      }
    });

  // 4. Brokerage Vendor Payments
  vendorPayments.forEach((vp) => {
    const money = resolveMoneyLedger(vp.paymentMode, vp.bankAccountId, vp.bankAccountName);
    entries.push({
      id: `JRN-VP-${vp.id}`,
      date: vp.date,
      level: vp.tripId ? "TRIP" : "COMPANY",
      voucherType: `Broker ${vp.type || "Payment"}`,
      ref: `${vp.tripId} (${vp.referenceNo})`,
      party: vp.vendorName,
      debitAccount: `Broker Payable (${vp.vendorName})`,
      creditAccount: money.entityName,
      plTag: "No P&L",
      status: "Completed",
      amount: vp.amount || 0,
    });
  });

  // 5. Operating Expenses (including Driver Khata & Fuel Out)
  expenses.forEach((e) => {
    const isFuelOut = e.paymentMode === "Fuel Stock" || e.source === "Fuel Stock Out";
    const isDriverKhata = e.paymentMode === "Driver Khata";
    const creditLabel = isFuelOut
      ? "Vehicle Fuel Stock (Asset)"
      : isDriverKhata
      ? `Driver Khata (${e.driverName || e.paidTo || "Driver"})`
      : resolveMoneyLedger(e.paymentMode, e.bankAccountId, e.bankAccountName).entityName;

    const lvl = e.scope === "Trip" ? "TRIP" : "COMPANY";
    const plTag = e.scope === "Trip" ? "Trip Charges ↓" : e.scope === "Truck" ? "Truck / Servicing ↓" : "General Expense ↓";

    entries.push({
      id: `JRN-EXP-${e.id}`,
      date: e.date,
      level: lvl,
      voucherType: `${e.scope} Expense`,
      ref: e.tripId || e.vehicleNo || e.id,
      party: e.paidTo || e.category,
      debitAccount: `${e.category} Expense`,
      creditAccount: creditLabel,
      plTag,
      status: e.status === "Reversed" ? "Reversed" : "Completed",
      amount: e.amount || 0,
    });

    if (includeReversed && e.status === "Reversed") {
      entries.push({
        id: `JRN-EXPREV-${e.id}`,
        date: e.reversedAt || e.date,
        level: lvl,
        voucherType: `Reversal: ${e.scope} Expense`,
        ref: `${e.tripId || e.vehicleNo || e.id} (REV)`,
        party: e.paidTo || e.category,
        debitAccount: creditLabel,
        creditAccount: `${e.category} Expense`,
        plTag: "Reversal",
        status: "Completed",
        amount: e.amount || 0,
      });
    }
  });

  // 6. Bank Contra & Wallet Transfers
  getBankTransfers().forEach((tr) => {
    entries.push({
      id: `JRN-CTR-${tr.id}`,
      date: tr.date,
      level: "COMPANY",
      voucherType: `Contra (${tr.transferType})`,
      ref: tr.referenceNo || tr.id,
      party: "Internal Transfer",
      debitAccount: tr.toAccountName,
      creditAccount: tr.fromAccountName,
      plTag: "No P&L",
      status: "Completed",
      amount: tr.amount || 0,
    });
  });

  // 7. Explicit Vouchers (Driver Khata, Party Claims, Receipts, Fuel Stock In, Credit Bills, Reversals)
  vouchers
    .filter((v) => !v.syncedToInvoice)
    .forEach((v) => {
      const drLines = (v.journalLines || []).filter((l) => l.dr > 0);
      const crLines = (v.journalLines || []).filter((l) => l.cr > 0);
      const drLabel = drLines.length
        ? drLines.map((l) => `${l.ledgerType === "DRIVER" ? "Driver Khata: " : l.ledgerType === "VENDOR" ? "Vendor Payable: " : ""}${l.entityName}`).join(", ")
        : v.category || v.type;
      const crLabel = crLines.length
        ? crLines.map((l) => `${l.ledgerType === "DRIVER" ? "Driver Khata: " : l.ledgerType === "VENDOR" ? "Vendor Payable: " : ""}${l.entityName}`).join(", ")
        : v.category || v.type;

      const plLabelMap = {
        REV: "Revenue",
        CLAIM: "Claims",
        TRIP_CHG: "Trip Charges",
        OTHER: "Other Charges",
        TRUCK: "Truck / Servicing",
        GENERAL: "General Expense",
        NONE: "No P&L",
      };
      const plBase = plLabelMap[v.plLine || "NONE"] || "No P&L";
      const plTag =
        v.plLine && v.plLine !== "NONE"
          ? `${plBase} ${v.plSign > 0 ? "↑" : v.plSign < 0 ? "↓" : ""}`
          : v.type?.includes("Fuel In")
          ? "No P&L (Stock ↑)"
          : "No P&L";

      entries.push({
        id: `JRN-${v.id}`,
        date: v.date,
        level: v.level || "COMPANY",
        voucherType: v.type,
        ref: v.tripId || v.lrId || v.voucherNo || v.id,
        party: v.partyName || v.driverName || v.vendorName || v.vehicleNo || "—",
        debitAccount: drLabel,
        creditAccount: crLabel,
        plTag,
        status: v.status || "Completed",
        amount: v.amount || 0,
      });
    });

  return entries.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
};

/**
 * Full running-balance ledger rows for a specific Customer, Vendor/Broker, or Driver
 * Follows Reference Rule: Balance = SUM(Dr) - SUM(Cr)
 */
export const getPartyLedgerEntries = (party) => {
  if (!party) return [];
  const rows = [];
  const vouchers = getVouchers().filter((v) => v.status !== "Reversed");

  if (party.type === "customer") {
    const master = getCustomers().find((c) => c.id === party.id || c.companyName === party.name);
    const ob = Number(master?.openingBalance) || 0;
    if (ob > 0) {
      const isPay = master?.balanceType === "pay";
      rows.push({
        date: "Opening",
        description: "Opening Balance",
        debit: isPay ? 0 : ob,
        credit: isPay ? ob : 0,
      });
    }

    const invoices = getEnhancedInvoices().filter(
      (i) => i.status !== "Cancelled" && (i.partyId === party.id || i.partyName === party.name)
    );
    const unbilledLRs = getLRs().filter(
      (l) =>
        (l.partyId === party.id || l.partyName === party.name) &&
        l.status !== "Bill Raised" &&
        l.status !== "Cancelled"
    );

    unbilledLRs.forEach((lr) => {
      rows.push({
        date: lr.lrDate,
        description: `LR ${lr.lrNumber} (${lr.fromStation.split(",")[0]} → ${lr.toStation.split(",")[0]}) [Unbilled]`,
        debit: lr.freight || 0,
        credit: 0,
      });
      if ((lr.advanceAmount || 0) > 0) {
        rows.push({
          date: lr.lrDate,
          description: `Booking Advance — LR ${lr.lrNumber}`,
          debit: 0,
          credit: lr.advanceAmount,
        });
      }
    });

    invoices.forEach((inv) => {
      rows.push({
        date: inv.invoiceDate,
        description: `Tax Invoice ${inv.invoiceNumber} (${(inv.lrs || []).map((l) => l.lrNumber).join(", ")})`,
        debit: inv.totalFreight || 0,
        credit: 0,
      });
      if ((inv.tdsAmount || 0) > 0) {
        rows.push({
          date: inv.invoiceDate,
          description: `TDS ${inv.tdsRate || 1}% u/s 194C — ${inv.invoiceNumber}`,
          debit: 0,
          credit: inv.tdsAmount,
        });
      }
      (inv.vouchers || []).forEach((v) => {
        const isCharge = v.type === "Charge Party (Claim)";
        rows.push({
          date: (v.date || inv.invoiceDate).slice(0, 10),
          description: `${v.type} (${v.paymentMode || v.category}) — ${inv.invoiceNumber}`,
          debit: isCharge ? v.amount || 0 : 0,
          credit: isCharge ? 0 : v.amount || 0,
        });
      });
    });

    // Include LR/Party claims & Driver Claims from voucherStore (not already inside inv.vouchers)
    vouchers
      .filter((v) => !v.syncedToInvoice)
      .forEach((v) => {
        (v.journalLines || []).forEach((jl) => {
          if (jl.ledgerType === "PARTY" && (jl.entityId === party.id || jl.entityName === party.name)) {
            rows.push({
              date: v.date,
              description: `${v.type}: ${v.notes || v.category}`,
              debit: jl.dr || 0,
              credit: jl.cr || 0,
            });
          }
        });
      });

    rows.sort((a, b) => {
      if (a.date === "Opening") return -1;
      if (b.date === "Opening") return 1;
      return (a.date || "").localeCompare(b.date || "");
    });
    let running = 0;
    return rows.map((r) => {
      running += (r.debit || 0) - (r.credit || 0);
      return { ...r, balance: running };
    });
  }

  if (party.type === "driver") {
    const trips = getTrips().filter((t) => t.category === "Own Truck");
    getExpenses()
      .filter((e) => e.status !== "Rejected" && e.paymentMode === "Driver Khata")
      .forEach((e) => {
        const linkedTrip = e.tripId ? trips.find((t) => t.id === e.tripId) : null;
        const dName = e.driverName || linkedTrip?.driverOrVendor || e.paidTo;
        if (e.driverId === party.id || dName?.toLowerCase() === party.name?.toLowerCase()) {
          rows.push({
            date: e.date,
            description: `Trip Charge Paid by Driver: ${e.category} (${e.tripId || e.vehicleNo || ""})`,
            debit: 0,
            credit: Number(e.amount) || 0,
          });
        }
      });

    vouchers.forEach((v) => {
      (v.journalLines || []).forEach((jl) => {
        if (
          jl.ledgerType === "DRIVER" &&
          (jl.entityId === party.id || jl.entityName?.toLowerCase() === party.name?.toLowerCase())
        ) {
          rows.push({
            date: v.date,
            description: `${v.type}: ${v.notes || v.category}`,
            debit: jl.dr || 0,
            credit: jl.cr || 0,
          });
        }
      });
    });

    rows.sort((a, b) => (a.date || "").localeCompare(b.date || ""));
    let running = 0;
    return rows.map((r) => {
      running += (r.debit || 0) - (r.credit || 0);
      return { ...r, balance: running };
    });
  }

  // Vendor / Broker ledger: Credit = Hire / Bill Due, Debit = Paid / TDS, Balance = SUM(Dr) - SUM(Cr) (-ve = Payable)
  const trips = getTrips().filter(
    (t) => t.category === "Brokerage" && (t.vendorId === party.id || t.driverOrVendor === party.name)
  );
  const payments = getVendorPayments().filter(
    (p) => p.vendorId === party.id || p.vendorName === party.name
  );

  trips.forEach((t) => {
    const hire = Number(t.vendorHire?.vendorFreight ?? t.totalExpense) || 0;
    const tds = Number(t.vendorHire?.tdsAmount) || 0;
    rows.push({
      date: t.date,
      description: `Lorry Hire — ${t.id} (${t.route}) [${t.vehicle}]`,
      debit: 0,
      credit: hire,
    });
    if (tds > 0) {
      rows.push({
        date: t.date,
        description: `TDS ${t.vendorHire?.tdsRate || 1}% Deducted — ${t.id}`,
        debit: tds,
        credit: 0,
      });
    }
  });

  payments.forEach((p) => {
    rows.push({
      date: p.date,
      description: `${p.type || "Payment"} via ${p.paymentMode} (${p.referenceNo}) — ${p.tripId}`,
      debit: p.amount || 0,
      credit: 0,
    });
  });

  // Also include Fuel Station Credit & General Vendor Credit Bills / Settlements
  vouchers.forEach((v) => {
    (v.journalLines || []).forEach((jl) => {
      if (
        jl.ledgerType === "VENDOR" &&
        (jl.entityId === party.id || jl.entityName === party.name)
      ) {
        rows.push({
          date: v.date,
          description: `${v.type}: ${v.notes || v.category}`,
          debit: jl.dr || 0,
          credit: jl.cr || 0,
        });
      }
    });
  });

  rows.sort((a, b) => (a.date || "").localeCompare(b.date || ""));
  let running = 0;
  return rows.map((r) => {
    running += (r.debit || 0) - (r.credit || 0);
    return { ...r, balance: running };
  });
};

/**
 * Resolves which company bank account a transaction belongs to (if bank-routed).
 */
const resolveTransactionBankId = (explicitBankId, paymentMode, defaultBankId) => {
  if (!isBankPaymentMode(paymentMode)) return null;
  if (explicitBankId) return explicitBankId;
  return defaultBankId || null;
};

/**
 * Computes running-balance Money Ledger entries for ANY Own Money Account
 * (Company Bank Account, Office Petty Cash, FASTag Wallet, Fuel Card Wallet).
 * Standardized Book Accounting Convention: Dr = Money In (+), Cr = Money Out (-)
 */
export const getMoneyLedgerEntries = (accountId) => {
  const bank = getBankAccountById(accountId);
  const cashWallet = !bank ? getCashWalletAccounts().find((w) => w.id === accountId) : null;
  const account = bank || cashWallet;
  if (!account) return [];

  const isBank = Boolean(bank);
  const defaultBankId = getDefaultBankAccount()?.id;
  const rows = [];

  const matchesAccount = (paymentMode, explicitBankId) => {
    if (isBank) {
      return resolveTransactionBankId(explicitBankId, paymentMode, defaultBankId) === account.id;
    }
    const resolved = resolveMoneyLedger(paymentMode, explicitBankId, "");
    return resolved.entityId === account.id;
  };

  // 1. Customer Invoice Payment Vouchers (Money In -> Dr)
  getEnhancedInvoices()
    .filter((inv) => inv.status !== "Cancelled")
    .forEach((inv) => {
      (inv.vouchers || []).forEach((v) => {
        if (v.type !== "Freight Received" && v.type !== "Payment") return;
        if (!matchesAccount(v.paymentMode, v.bankAccountId)) return;

        rows.push({
          id: `ML-VCH-${v.id}`,
          date: (v.date || inv.invoiceDate).slice(0, 10),
          voucherType: "Pay-In (Receipt)",
          ref: `${inv.invoiceNumber}${v.transactionNo ? ` · ${v.transactionNo}` : ""}`,
          party: inv.partyName,
          mode: v.paymentMode || account.name || "Bank",
          description: v.description || `Freight receipt against ${inv.invoiceNumber}`,
          debit: Number(v.amount) || 0,
          credit: 0,
        });
      });
    });

  // 2. LR Booking Advances (Money In -> Dr)
  getLRs()
    .filter((lr) => lr.status !== "Cancelled" && (Number(lr.advanceAmount) || 0) > 0)
    .forEach((lr) => {
      const advMode = lr.advancePaymentMode || (lr.advanceBankId ? "Bank" : "Cash");
      if (!matchesAccount(advMode, lr.advanceBankId)) return;

      rows.push({
        id: `ML-LRADV-${lr.id}`,
        date: lr.lrDate,
        voucherType: "Pay-In (LR Advance)",
        ref: lr.lrNumber,
        party: lr.partyName,
        mode: advMode,
        description: `Booking advance for ${lr.lrNumber} (${lr.fromStation.split(",")[0]} → ${lr.toStation.split(",")[0]})`,
        debit: Number(lr.advanceAmount) || 0,
        credit: 0,
      });
    });

  // 3. Brokerage Vendor Payments (Money Out -> Cr)
  getVendorPayments().forEach((vp) => {
    if (!matchesAccount(vp.paymentMode, vp.bankAccountId)) return;

    rows.push({
      id: `ML-VP-${vp.id}`,
      date: vp.date,
      voucherType: `Pay-Out (Broker ${vp.type || "Settlement"})`,
      ref: `${vp.tripId || vp.id}${vp.referenceNo ? ` · ${vp.referenceNo}` : ""}`,
      party: vp.vendorName,
      mode: vp.paymentMode || "Bank",
      description: vp.notes || `Lorry hire payment to ${vp.vendorName}`,
      debit: 0,
      credit: Number(vp.amount) || 0,
    });
  });

  // 4. Operating Expenses paid via Money account (Money Out -> Cr)
  getExpenses()
    .filter((e) => e.status !== "Rejected" && e.paymentMode !== "Driver Khata" && e.paymentMode !== "Fuel Stock")
    .forEach((e) => {
      if (!matchesAccount(e.paymentMode, e.bankAccountId)) return;

      rows.push({
        id: `ML-EXP-${e.id}`,
        date: e.date,
        voucherType: `Pay-Out (${e.scope} Expense)`,
        ref: e.tripId || e.vehicleNo || e.id,
        party: e.paidTo || e.category,
        mode: e.paymentMode || "Cash",
        description: `${e.category}${e.notes ? ` — ${e.notes}` : ""}`,
        debit: 0,
        credit: Number(e.amount) || 0,
      });
    });

  // 5. Contra / Internal Transfers
  getBankTransfers().forEach((tr) => {
    if (tr.fromAccountId === account.id) {
      rows.push({
        id: `ML-CTROUT-${tr.id}`,
        date: tr.date,
        voucherType: `Contra Out (${tr.transferType})`,
        ref: tr.referenceNo || tr.id,
        party: tr.toAccountName,
        mode: "Contra Transfer",
        description: tr.notes || `Transferred to ${tr.toAccountName}`,
        debit: 0,
        credit: Number(tr.amount) || 0,
      });
    }
    if (tr.toAccountId === account.id) {
      rows.push({
        id: `ML-CTRIN-${tr.id}`,
        date: tr.date,
        voucherType: `Contra In (${tr.transferType})`,
        ref: tr.referenceNo || tr.id,
        party: tr.fromAccountName,
        mode: "Contra Transfer",
        description: tr.notes || `Received from ${tr.fromAccountName}`,
        debit: Number(tr.amount) || 0,
        credit: 0,
      });
    }
  });

  // 6. Explicit Vouchers (Pay Driver, Trip Receipt, General Receipt, Fuel In Paid/Card, Vendor Settlement)
  getVouchers()
    .filter((v) => v.status !== "Reversed")
    .forEach((v) => {
      (v.journalLines || []).forEach((jl, idx) => {
        if (jl.entityId !== account.id) return;
        rows.push({
          id: `ML-${v.id}-${idx}`,
          date: v.date,
          voucherType: jl.dr > 0 ? `Pay-In (${v.type})` : `Pay-Out (${v.type})`,
          ref: v.tripId || v.voucherNo || v.id,
          party: v.driverName || v.vendorName || v.partyName || v.vehicleNo || v.category,
          mode: v.paymentMode || "Cash",
          description: v.notes || v.category,
          debit: Number(jl.dr) || 0,
          credit: Number(jl.cr) || 0,
        });
      });
    });

  rows.sort((a, b) => (a.date || "").localeCompare(b.date || ""));

  const opening = Number(account.openingBalance) || 0;
  let running = opening;
  const ledger = [
    {
      id: `ML-OPEN-${account.id}`,
      date: account.openingDate || "—",
      voucherType: "Opening Balance",
      ref: "OPENING",
      party: bank ? bank.bankName : account.name,
      mode: "—",
      description: bank
        ? `Opening balance (${bank.accountType} A/c ${bank.accountNumber})`
        : `Opening balance (${account.kind})`,
      debit: opening > 0 ? opening : 0,
      credit: opening < 0 ? Math.abs(opening) : 0,
      balance: opening,
      isOpening: true,
    },
  ];

  rows.forEach((r) => {
    running += (r.debit || 0) - (r.credit || 0);
    ledger.push({ ...r, balance: running });
  });

  return ledger;
};

export const getBankLedgerEntries = (bankId) => getMoneyLedgerEntries(bankId);

/**
 * Returns live balances and Pay-In (Dr) / Pay-Out (Cr) summaries for all registered banks.
 */
export const getBankSummaries = () => {
  return getBankAccounts().map((bank) => {
    const entries = getMoneyLedgerEntries(bank.id);
    const txns = entries.filter((e) => !e.isOpening);
    const totalPayIn = txns.reduce((s, e) => s + (Number(e.debit) || 0), 0);
    const totalPayOut = txns.reduce((s, e) => s + (Number(e.credit) || 0), 0);
    const opening = Number(bank.openingBalance) || 0;
    const closingBalance = entries.length ? entries[entries.length - 1].balance : opening;

    return {
      ...bank,
      openingBalance: opening,
      totalPayIn,
      totalPayOut,
      closingBalance,
      transactionCount: txns.length,
    };
  });
};

/**
 * Returns live balances and Dr/Cr summaries for Petty Cash & Fleet Wallets (FASTag / Fuel Cards).
 */
export const getCashWalletSummaries = () => {
  return getCashWalletAccounts().map((acct) => {
    const entries = getMoneyLedgerEntries(acct.id);
    const txns = entries.filter((e) => !e.isOpening);
    const totalPayIn = txns.reduce((s, e) => s + (Number(e.debit) || 0), 0);
    const totalPayOut = txns.reduce((s, e) => s + (Number(e.credit) || 0), 0);
    const opening = Number(acct.openingBalance) || 0;
    const closingBalance = entries.length ? entries[entries.length - 1].balance : opening;

    return {
      ...acct,
      bankName: acct.name,
      accountNumber: acct.id,
      ifsc: acct.kind,
      accountType: acct.kind,
      openingBalance: opening,
      totalPayIn,
      totalPayOut,
      closingBalance,
      transactionCount: txns.length,
    };
  });
};

export default {
  getVendorPayments,
  recordVendorPayment,
  getCustomerReceivables,
  getVendorPayables,
  getGeneralVendorPayables,
  getDriverKhataSummaries,
  getAutomaticJournal,
  getPartyLedgerEntries,
  getMoneyLedgerEntries,
  getBankLedgerEntries,
  getBankSummaries,
  getCashWalletSummaries,
};
