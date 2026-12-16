import { DUMMY_DRIVERS } from "./dummyDrivers";

const STORAGE_KEY = "tms_drivers";

const seedIfEmpty = () => {
  const existing = localStorage.getItem(STORAGE_KEY);
  if (!existing) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(DUMMY_DRIVERS));
  }
};

export const getDrivers = () => {
  seedIfEmpty();
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(parsed) ? parsed : DUMMY_DRIVERS;
  } catch {
    return DUMMY_DRIVERS;
  }
};

export const getDriverById = (id) => {
  return getDrivers().find((d) => d.id === id) || null;
};

export const addDriver = (driver) => {
  const drivers = getDrivers();
  const updated = [driver, ...drivers];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return driver;
};

export const updateDriver = (id, updates) => {
  const drivers = getDrivers();
  const updated = drivers.map((d) => (d.id === id ? { ...d, ...updates } : d));
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated.find((d) => d.id === id) || null;
};

export const getDriverStats = (drivers) => ({
  total: drivers.length,
  active: drivers.filter((d) => d.status === "Active").length,
  inactive: drivers.filter((d) => d.status === "Inactive").length,
  pending: drivers.filter((d) => d.backgroundCheckStatus === "Pending").length,
});
