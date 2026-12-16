// ==========================================================================
// Invoice Store (localStorage-backed, placeholder for a real invoices API)
// A trip can have multiple invoices, each tied to its own LR (Lorry
// Receipt) number. The first invoice+LR is auto-generated the moment a
// trip is created (see TripCreate.jsx); additional ones can be added
// manually from the Trip Overview panel or the Invoice module.
//
// Swap getInvoices/addInvoice for GET /invoices and POST /invoices once
// the backend exists — callers don't need to change.
// ==========================================================================

const STORAGE_KEY = "tms_invoices";

/** Seed invoices so the Invoice module isn't empty before any trip exists. */
const SEED_INVOICES = [
  {
    id: "INV-100001",
    lrNumber: "LR-100001",
    tripId: "TRP-2418",
    customer: "Ashok Leyland Ltd — Ennore",
    route: "Chennai 600099 → Hosur — Plant 2",
    driverOrVendor: "S. Murugan",
    contactPhone: "98400 11223",
    amount: 42000,
    date: "2026-03-12",
    status: "Unpaid",
  },
];

/**
 * getInvoices
 * Returns the full invoice list, seeding localStorage on first run.
 */
export const getInvoices = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) return JSON.parse(stored);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_INVOICES));
    return SEED_INVOICES;
  } catch (err) {
    console.error("invoiceStore: failed to read invoices", err);
    return SEED_INVOICES;
  }
};

/** Returns only the invoices (LRs) that belong to a given trip. */
export const getInvoicesByTrip = (tripId) => getInvoices().filter((inv) => inv.tripId === tripId);

/**
 * addInvoice
 * Prepends a newly created invoice and persists the updated list.
 * @param {object} invoice
 * @returns {object[]} the updated invoice list
 */
export const addInvoice = (invoice) => {
  const current = getInvoices();
  const updated = [invoice, ...current];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error("invoiceStore: failed to save invoice", err);
  }
  return updated;
};

/** Generates a new Invoice ID, e.g. INV-483920. */
export const generateInvoiceId = () => `INV-${Date.now().toString().slice(-6)}`;

/** Generates a new LR (Lorry Receipt) number, e.g. LR-483921. */
export const generateLrNumber = () => `LR-${(Date.now() + 1).toString().slice(-6)}`;

export default { getInvoices, getInvoicesByTrip, addInvoice, generateInvoiceId, generateLrNumber };
