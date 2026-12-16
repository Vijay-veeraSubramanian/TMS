import { DUMMY_VEHICLES } from "./dummyVehicles";

const STORAGE_KEY = "tms_vehicles";

const seedIfEmpty = () => {
  const existing = localStorage.getItem(STORAGE_KEY);
  if (!existing) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(DUMMY_VEHICLES));
  }
};

export const getVehicles = () => {
  seedIfEmpty();
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(parsed) ? parsed : DUMMY_VEHICLES;
  } catch {
    return DUMMY_VEHICLES;
  }
};

export const getVehicleById = (id) => {
  return getVehicles().find((v) => v.id === id) || null;
};

export const addVehicle = (vehicle) => {
  const vehicles = getVehicles();
  const updated = [vehicle, ...vehicles];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return vehicle;
};

export const updateVehicle = (id, updates) => {
  const vehicles = getVehicles();
  const updated = vehicles.map((v) => (v.id === id ? { ...v, ...updates } : v));
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated.find((v) => v.id === id) || null;
};

export const getVehicleStats = (vehicles) => ({
  total: vehicles.length,
  available: vehicles.filter((v) => v.status === "Available").length,
  onTrip: vehicles.filter((v) => v.status === "In Transit").length,
  maintenance: vehicles.filter((v) => v.status === "Maintenance").length,
  inactive: vehicles.filter((v) => v.status === "Inactive").length,
});
