/**
 * Company Bank Accounts & Contra Transfers Store (localStorage-backed)
 * Manages multiple company bank accounts, default bank selection,
 * payment-mode detection, and internal Contra / Wallet transfers.
 */

const BANK_ACCOUNTS_KEY = "tms_bank_accounts";
const BANK_TRANSFERS_KEY = "tms_bank_transfers";
const CASH_WALLETS_KEY = "tms_cash_wallets";

export const SEED_CASH_WALLETS = [
  {
    id: "PETTY-CASH",
    name: "Office Petty Cash",
    kind: "Cash",
    openingBalance: 35000,
    openingDate: "2026-11-01",
    status: "Active",
  },
  {
    id: "FASTAG-WALLET",
    name: "NHAI FASTag Wallet",
    kind: "Wallet",
    openingBalance: 10000,
    openingDate: "2026-11-01",
    status: "Active",
  },
  {
    id: "FUEL-CARD-BPCL",
    name: "BPCL Fuel Card Wallet",
    kind: "Wallet",
    openingBalance: 25000,
    openingDate: "2026-11-01",
    status: "Active",
  },
  {
    id: "FUEL-CARD-HPCL",
    name: "HPCL Fuel Card Wallet",
    kind: "Wallet",
    openingBalance: 15000,
    openingDate: "2026-11-01",
    status: "Active",
  },
];

export const SEED_BANK_ACCOUNTS = [
  {
    id: "BANK-HDFC-01",
    bankName: "HDFC Bank Ltd",
    accountHolder: "Wheel Truckerz Logistics",
    accountNumber: "50200088991122",
    ifsc: "HDFC0000123",
    branch: "Guindy Industrial Estate, Chennai",
    accountType: "Current",
    upiId: "wheeltruckerz@hdfcbank",
    openingBalance: 450000,
    openingDate: "2026-11-01",
    isDefault: true,
    status: "Active",
  },
  {
    id: "BANK-ICICI-02",
    bankName: "ICICI Bank Ltd",
    accountHolder: "Wheel Truckerz Logistics",
    accountNumber: "000905012345",
    ifsc: "ICIC0000009",
    branch: "Avinashi Road, Coimbatore",
    accountType: "Current",
    upiId: "wheeltruckerz@icici",
    openingBalance: 225000,
    openingDate: "2026-11-01",
    isDefault: false,
    status: "Active",
  },
];

export const SEED_BANK_TRANSFERS = [
  {
    id: "CTR-1001",
    date: "2026-11-12",
    transferType: "Bank to Wallet",
    fromType: "Bank",
    fromAccountId: "BANK-HDFC-01",
    fromAccountName: "HDFC Bank Ltd (••1122)",
    toType: "Wallet",
    toAccountId: "FASTAG-WALLET",
    toAccountName: "NHAI FASTag Wallet",
    amount: 15000,
    referenceNo: "FTG2026111201",
    notes: "Monthly FASTag fleet wallet top-up",
  },
  {
    id: "CTR-1002",
    date: "2026-11-14",
    transferType: "Bank to Cash",
    fromType: "Bank",
    fromAccountId: "BANK-ICICI-02",
    fromAccountName: "ICICI Bank Ltd (••2345)",
    toType: "Cash",
    toAccountId: "PETTY-CASH",
    toAccountName: "Office Petty Cash",
    amount: 20000,
    referenceNo: "CHQ004512",
    notes: "Cash withdrawal for Driver Bata & yard hamali",
  },
];

const seedIfEmpty = () => {
  if (!localStorage.getItem(BANK_ACCOUNTS_KEY)) {
    localStorage.setItem(BANK_ACCOUNTS_KEY, JSON.stringify(SEED_BANK_ACCOUNTS));
  }
  if (!localStorage.getItem(BANK_TRANSFERS_KEY)) {
    localStorage.setItem(BANK_TRANSFERS_KEY, JSON.stringify(SEED_BANK_TRANSFERS));
  }
  if (!localStorage.getItem(CASH_WALLETS_KEY)) {
    localStorage.setItem(CASH_WALLETS_KEY, JSON.stringify(SEED_CASH_WALLETS));
  }
};

export const getCashWalletAccounts = () => {
  seedIfEmpty();
  try {
    const raw = JSON.parse(localStorage.getItem(CASH_WALLETS_KEY));
    return Array.isArray(raw) && raw.length > 0 ? raw : SEED_CASH_WALLETS;
  } catch {
    return SEED_CASH_WALLETS;
  }
};

export const addCashWalletAccount = ({ name, kind = "Cash", openingBalance = 0, openingDate }) => {
  const list = getCashWalletAccounts();
  const created = {
    id: `${kind.toUpperCase()}-${Date.now().toString().slice(-5)}`,
    name: name.trim(),
    kind,
    openingBalance: Number(openingBalance) || 0,
    openingDate: openingDate || new Date().toISOString().split("T")[0],
    status: "Active",
  };
  localStorage.setItem(CASH_WALLETS_KEY, JSON.stringify([...list, created]));
  return created;
};

export const maskAccountNumber = (accNo = "") => {
  const clean = String(accNo).trim();
  if (clean.length <= 4) return clean;
  return `••${clean.slice(-4)}`;
};

export const formatBankLabel = (bank) => {
  if (!bank) return "Bank Account";
  return `${bank.bankName} (${maskAccountNumber(bank.accountNumber)})`;
};

/**
 * Returns true if a paymentMode string represents a bank-routed transaction
 * (NEFT, RTGS, IMPS, UPI, Cheque, Bank Transfer) rather than Cash or Wallets.
 */
export const isBankPaymentMode = (mode = "") => {
  const m = String(mode).toLowerCase();
  if (!m) return false;
  if (
    m.includes("fuel card") ||
    m.includes("fastag") ||
    m.includes("reimbursement") ||
    m.includes("deduction") ||
    m.includes("driver khata") ||
    m.includes("fuel stock") ||
    m.includes("credit")
  ) {
    return false;
  }
  if (m === "cash") return false;
  return (
    m.includes("bank") ||
    m.includes("upi") ||
    m.includes("neft") ||
    m.includes("rtgs") ||
    m.includes("imps") ||
    m.includes("cheque") ||
    m.includes("qr")
  );
};

export const getBankAccounts = () => {
  seedIfEmpty();
  try {
    const raw = JSON.parse(localStorage.getItem(BANK_ACCOUNTS_KEY));
    return Array.isArray(raw) && raw.length > 0 ? raw : SEED_BANK_ACCOUNTS;
  } catch {
    return SEED_BANK_ACCOUNTS;
  }
};

export const getActiveBankAccounts = () =>
  getBankAccounts().filter((b) => b.status !== "Inactive");

export const getBankAccountById = (id) => {
  if (!id) return null;
  return getBankAccounts().find((b) => b.id === id) || null;
};

export const getDefaultBankAccount = () => {
  const active = getActiveBankAccounts();
  return active.find((b) => b.isDefault) || active[0] || getBankAccounts()[0] || null;
};

export const addBankAccount = (data) => {
  const list = getBankAccounts();
  const isFirstOrDefault = list.length === 0 || Boolean(data.isDefault);
  const cleaned = list.map((b) => (isFirstOrDefault ? { ...b, isDefault: false } : b));

  const newBank = {
    id: `BANK-${Date.now().toString().slice(-5)}`,
    bankName: data.bankName.trim(),
    accountHolder: data.accountHolder?.trim() || "Wheel Truckerz Logistics",
    accountNumber: data.accountNumber.trim(),
    ifsc: (data.ifsc || "").trim().toUpperCase(),
    branch: data.branch?.trim() || "Main Branch",
    accountType: data.accountType || "Current",
    upiId: data.upiId?.trim() || "",
    openingBalance: Number(data.openingBalance) || 0,
    openingDate: data.openingDate || new Date().toISOString().split("T")[0],
    isDefault: isFirstOrDefault,
    status: "Active",
  };

  localStorage.setItem(BANK_ACCOUNTS_KEY, JSON.stringify([...cleaned, newBank]));
  return newBank;
};

export const updateBankAccount = (id, updates) => {
  const list = getBankAccounts();
  const makeDefault = updates.isDefault === true;
  const updated = list.map((b) => {
    if (b.id === id) {
      return {
        ...b,
        ...updates,
        ifsc: updates.ifsc !== undefined ? String(updates.ifsc).trim().toUpperCase() : b.ifsc,
        openingBalance:
          updates.openingBalance !== undefined ? Number(updates.openingBalance) || 0 : b.openingBalance,
      };
    }
    return makeDefault ? { ...b, isDefault: false } : b;
  });
  localStorage.setItem(BANK_ACCOUNTS_KEY, JSON.stringify(updated));
  return updated.find((b) => b.id === id) || null;
};

export const setDefaultBankAccount = (id) => {
  const list = getBankAccounts();
  const updated = list.map((b) => ({ ...b, isDefault: b.id === id }));
  localStorage.setItem(BANK_ACCOUNTS_KEY, JSON.stringify(updated));
  return updated;
};

export const toggleBankStatus = (id) => {
  const list = getBankAccounts();
  const updated = list.map((b) =>
    b.id === id ? { ...b, status: b.status === "Inactive" ? "Active" : "Inactive" } : b
  );
  localStorage.setItem(BANK_ACCOUNTS_KEY, JSON.stringify(updated));
  return updated;
};

// ============================================================================
// CONTRA / INTERNAL TRANSFERS
// ============================================================================
export const getBankTransfers = () => {
  seedIfEmpty();
  try {
    const raw = JSON.parse(localStorage.getItem(BANK_TRANSFERS_KEY));
    return Array.isArray(raw) ? raw : SEED_BANK_TRANSFERS;
  } catch {
    return SEED_BANK_TRANSFERS;
  }
};

export const addBankTransfer = ({
  date,
  transferType = "Bank to Bank",
  fromType = "Bank",
  fromAccountId,
  fromAccountName,
  toType = "Bank",
  toAccountId,
  toAccountName,
  amount,
  referenceNo = "",
  notes = "",
}) => {
  const list = getBankTransfers();
  const numAmount = Number(amount) || 0;
  if (numAmount <= 0) return null;

  const newTransfer = {
    id: `CTR-${Date.now().toString().slice(-5)}`,
    date: date || new Date().toISOString().split("T")[0],
    transferType,
    fromType,
    fromAccountId,
    fromAccountName,
    toType,
    toAccountId,
    toAccountName,
    amount: numAmount,
    referenceNo: referenceNo.trim() || `CTR${Date.now().toString().slice(-6)}`,
    notes: notes.trim() || `${transferType}: ${fromAccountName} → ${toAccountName}`,
  };

  localStorage.setItem(BANK_TRANSFERS_KEY, JSON.stringify([newTransfer, ...list]));
  return newTransfer;
};
