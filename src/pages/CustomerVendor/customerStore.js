import { DUMMY_CUSTOMERS } from "./dummyCustomers";

const STORAGE_KEY = "tms_customers";

const seedIfEmpty = () => {
  const existing = localStorage.getItem(STORAGE_KEY);
  if (!existing) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(DUMMY_CUSTOMERS));
  }
};

export const getCustomers = () => {
  seedIfEmpty();
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(parsed) ? parsed : DUMMY_CUSTOMERS;
  } catch {
    return DUMMY_CUSTOMERS;
  }
};

export const getCustomerById = (id) => getCustomers().find((c) => c.id === id) || null;

export const addCustomer = (customer) => {
  const customers = getCustomers();
  const updated = [customer, ...customers];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return customer;
};

export const updateCustomer = (id, updates) => {
  const customers = getCustomers();
  const updated = customers.map((c) => (c.id === id ? { ...c, ...updates, id } : c));
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated.find((c) => c.id === id) || null;
};

/**
 * Saves driver-verified or map-pinned loading gate coordinates back onto the customer master.
 */
export const updateCustomerGateCoords = (idOrName, { lat, lng, source = "driver_gps" }) => {
  if (!idOrName || !Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng))) return null;
  const customers = getCustomers();
  const needle = String(idOrName).trim().toLowerCase();
  const target = customers.find(
    (c) => c.id.toLowerCase() === needle || (c.companyName || "").trim().toLowerCase() === needle
  );
  if (!target) return null;

  const cleanLat = Number(Number(lat).toFixed(6));
  const cleanLng = Number(Number(lng).toFixed(6));
  return updateCustomer(target.id, {
    latitude: cleanLat,
    longitude: cleanLng,
    googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${cleanLat},${cleanLng}`,
    locationSource: source,
    gpsVerifiedAt: new Date().toISOString(),
  });
};

export const generateCustomerId = () => `CUST-${Date.now().toString().slice(-6)}`;