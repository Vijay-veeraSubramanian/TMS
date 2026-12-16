// ==========================================================================
// Driver Store (localStorage-backed, placeholder for a real drivers API)
// Lets the New Trip page create a driver on the fly (name + phone) and have
// it show up in the Driver dropdown immediately, without a page reload.
// Swap getDrivers/addDriver for GET /drivers and POST /drivers later —
// callers don't need to change.
// ==========================================================================

import { DRIVERS } from "./tripMasterData";

const STORAGE_KEY = "tms_drivers";

/** Returns the current driver list, seeding localStorage on first run. */
export const getDrivers = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) return JSON.parse(stored);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(DRIVERS));
    return DRIVERS;
  } catch (err) {
    console.error("driverStore: failed to read drivers", err);
    return DRIVERS;
  }
};

/**
 * addDriver
 * Creates a new driver record and persists it.
 * @param {{ name: string, phone: string }} driver
 * @returns {object} the created driver record (with its generated id)
 */
export const addDriver = ({ name, phone }) => {
  const current = getDrivers();
  const newDriver = {
    id: `drv-${Date.now().toString().slice(-6)}`,
    name,
    phone,
  };
  const updated = [newDriver, ...current];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error("driverStore: failed to save driver", err);
  }
  return newDriver;
};

export default { getDrivers, addDriver };
