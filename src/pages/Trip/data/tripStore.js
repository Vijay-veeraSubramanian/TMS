// ==========================================================================
// Trip Store (localStorage-backed)
// Manages Own Fleet & Brokerage trips, LR attachments, status updates, and
// live trip-wise P&L calculation.
// ==========================================================================

import { DUMMY_TRIPS } from "./dummyTrips";
import { getLRsByTrip } from "../../../services/lrStore";

const STORAGE_KEY = "tms_trips";

export const getTrips = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      return Array.isArray(parsed) ? parsed : DUMMY_TRIPS;
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(DUMMY_TRIPS));
    return DUMMY_TRIPS;
  } catch (err) {
    console.error("tripStore: failed to read trips", err);
    return DUMMY_TRIPS;
  }
};

export const getTripById = (tripId) => {
  if (!tripId) return null;
  return getTrips().find((t) => t.id === tripId) || null;
};

export const addTrip = (trip) => {
  const current = getTrips();
  const updated = [trip, ...current];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error("tripStore: failed to save trip", err);
  }
  return trip;
};

export const updateTrip = (tripId, updates) => {
  const current = getTrips();
  const updated = current.map((t) => {
    if (t.id !== tripId) return t;
    const merged = { ...t, ...updates };
    // Recompute profit cleanly if freight or totalExpense changed
    const freight = Number(merged.freight) || 0;
    const totalExpense = Number(merged.totalExpense) || 0;
    merged.profit = freight - totalExpense;
    return merged;
  });
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error("tripStore: failed to update trip", err);
  }
  return updated.find((t) => t.id === tripId) || null;
};

export const deleteTrip = (tripId) => {
  const current = getTrips();
  const updated = current.filter((t) => t.id !== tripId);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error("tripStore: failed to delete trip", err);
  }
  return true;
};

export const generateNextTripId = () => {
  const trips = getTrips();
  const year = new Date().getFullYear();
  const seq = 100 + trips.length + 1;
  return `TRP-${year}-${seq}`;
};

export const recalculateTripFromLRs = (tripId) => {
  const trip = getTripById(tripId);
  if (!trip) return null;

  const attached = getLRsByTrip(tripId);
  const lrIds = attached.map((l) => l.id);
  const freight = attached.reduce((s, l) => s + (Number(l.freight) || 0), 0);
  const advanceReceived = attached.reduce((s, l) => s + (Number(l.advanceAmount) || 0), 0);
  const totalWeightTon = Number(
    attached.reduce((s, l) => s + (Number(l.totalWeight) || 0), 0).toFixed(2)
  );
  const totalPackages = attached.reduce((s, l) => s + (Number(l.totalQty) || 0), 0);
  const uniqueParties = Array.from(new Set(attached.map((l) => l.partyName).filter(Boolean)));
  const customer =
    uniqueParties.length === 0
      ? trip.customer
      : uniqueParties.length === 1
      ? uniqueParties[0]
      : `${uniqueParties[0]} (+${uniqueParties.length - 1} more)`;

  return updateTrip(tripId, {
    lrIds,
    freight,
    advanceReceived,
    totalWeightTon,
    totalPackages,
    customer,
  });
};

export default {
  getTrips,
  getTripById,
  addTrip,
  updateTrip,
  deleteTrip,
  generateNextTripId,
  recalculateTripFromLRs,
};
