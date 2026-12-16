// ==========================================================================
// Material Store (localStorage-backed, placeholder for a real materials API)
// Lets the New Trip page add a new material on the fly and have it show up
// in the Material dropdown immediately.
// ==========================================================================

import { MATERIALS } from "./tripMasterData";

const STORAGE_KEY = "tms_materials";

/** Returns the current material list, seeding localStorage on first run. */
export const getMaterials = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) return JSON.parse(stored);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(MATERIALS));
    return MATERIALS;
  } catch (err) {
    console.error("materialStore: failed to read materials", err);
    return MATERIALS;
  }
};

/**
 * addMaterial
 * Adds a new material name if it doesn't already exist (case-insensitive).
 * @param {string} name
 * @returns {string[]} the updated material list
 */
export const addMaterial = (name) => {
  const current = getMaterials();
  const exists = current.some((m) => m.toLowerCase() === name.toLowerCase());
  const updated = exists ? current : [name, ...current];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error("materialStore: failed to save material", err);
  }
  return updated;
};

export default { getMaterials, addMaterial };
