import { DUMMY_VENDORS } from "./dummyVendors";

const STORAGE_KEY = "tms_vendors";

const seedIfEmpty = () => {
  const existing = localStorage.getItem(STORAGE_KEY);
  if (!existing) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(DUMMY_VENDORS));
  }
};

export const getVendors = () => {
  seedIfEmpty();
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(parsed) ? parsed : DUMMY_VENDORS;
  } catch {
    return DUMMY_VENDORS;
  }
};

export const getVendorById = (id) => getVendors().find((v) => v.id === id) || null;

export const addVendor = (vendor) => {
  const vendors = getVendors();
  const updated = [vendor, ...vendors];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return vendor;
};

export const updateVendor = (id, updates) => {
  const vendors = getVendors();
  const updated = vendors.map((v) => (v.id === id ? { ...v, ...updates, id } : v));
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated.find((v) => v.id === id) || null;
};

export const generateVendorId = () => `VEND-${Date.now().toString().slice(-6)}`;