import { DUMMY_LRS } from "./lrStore";
import { extractPincode, findStationMeta } from "../utils/locationUtils";

const STORAGE_KEY = "tms_consignees";

const buildSeedConsignees = () => {
  const seen = new Map();
  DUMMY_LRS.forEach((lr) => {
    const name = (lr.consigneeName || "").trim();
    if (!name) return;
    const key = name.toLowerCase();
    if (!seen.has(key)) {
      const address = lr.consigneeAddress || lr.toAddress || "";
      const station = lr.toStation || "";
      const pincode = lr.toLocation?.pincode || extractPincode(address);
      const meta = findStationMeta({ station, pincode, address });

      seen.set(key, {
        id: `CONS-${seen.size + 101}`,
        name,
        phone: lr.consigneePhone || "",
        gst: lr.consigneeGst && lr.consigneeGst !== "—" ? lr.consigneeGst : "",
        address,
        station: station || meta?.station || "",
        pincode: pincode || meta?.pincode || "",
        placeName: lr.toLocation?.placeName || name,
        lat: lr.toLocation?.lat ?? meta?.lat ?? null,
        lng: lr.toLocation?.lng ?? meta?.lng ?? null,
        locationSource: lr.toLocation?.source || (meta ? "hub_catalog" : "manual"),
      });
    }
  });
  return Array.from(seen.values());
};

const seedIfEmpty = () => {
  if (!localStorage.getItem(STORAGE_KEY)) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(buildSeedConsignees()));
  }
};

export const getConsignees = () => {
  seedIfEmpty();
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(parsed) ? parsed : buildSeedConsignees();
  } catch {
    return buildSeedConsignees();
  }
};

export const upsertConsignee = ({
  name,
  phone = "",
  gst = "",
  address = "",
  station = "",
  pincode = "",
  lat = null,
  lng = null,
  placeName = "",
  locationSource = "",
}) => {
  const cleanName = (name || "").trim();
  if (!cleanName || cleanName === "Consignee") return null;

  const list = getConsignees();
  const norm = cleanName.toLowerCase();
  const cleanPhone = phone && phone !== "—" ? phone.trim() : "";
  const cleanGst = gst && gst !== "—" ? gst.trim().toUpperCase() : "";
  const cleanAddr = address && address !== "—" ? address.trim() : "";
  const cleanPin = (pincode || extractPincode(cleanAddr) || "").trim();
  const hasCoords = Number.isFinite(Number(lat)) && Number.isFinite(Number(lng)) && Number(lat) !== 0;

  const idx = list.findIndex((c) => c.name.trim().toLowerCase() === norm);
  if (idx >= 0) {
    const existing = list[idx];
    const updatedItem = {
      ...existing,
      name: cleanName,
      phone: cleanPhone || existing.phone,
      gst: cleanGst || existing.gst,
      address: cleanAddr || existing.address,
      station: station || existing.station,
      pincode: cleanPin || existing.pincode || "",
      placeName: placeName || existing.placeName || cleanName,
      lat: hasCoords ? Number(lat) : existing.lat ?? null,
      lng: hasCoords ? Number(lng) : existing.lng ?? null,
      locationSource: hasCoords ? (locationSource || existing.locationSource || "manual") : (existing.locationSource || "manual"),
    };
    const next = list.map((c, i) => (i === idx ? updatedItem : c));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return updatedItem;
  }

  const created = {
    id: `CONS-${Date.now().toString().slice(-6)}`,
    name: cleanName,
    phone: cleanPhone,
    gst: cleanGst,
    address: cleanAddr,
    station,
    pincode: cleanPin,
    placeName: placeName || cleanName,
    lat: hasCoords ? Number(lat) : null,
    lng: hasCoords ? Number(lng) : null,
    locationSource: hasCoords ? (locationSource || "manual") : "manual",
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify([created, ...list]));
  return created;
};

/**
 * Updates verified GPS gate coordinates for an existing Consignee (typically from Driver App).
 */
export const updateConsigneeGateCoords = (nameOrId, { lat, lng, pincode, address, station, source = "driver_gps" }) => {
  if (!nameOrId || !Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng))) return null;
  const list = getConsignees();
  const needle = String(nameOrId).trim().toLowerCase();
  const idx = list.findIndex(
    (c) => c.id.toLowerCase() === needle || c.name.trim().toLowerCase() === needle
  );
  if (idx < 0) {
    return upsertConsignee({
      name: String(nameOrId),
      address: address || "",
      station: station || "",
      pincode: pincode || "",
      lat: Number(lat),
      lng: Number(lng),
      locationSource: source,
    });
  }

  const updated = {
    ...list[idx],
    lat: Number(Number(lat).toFixed(6)),
    lng: Number(Number(lng).toFixed(6)),
    pincode: pincode || list[idx].pincode || "",
    address: address || list[idx].address || "",
    station: station || list[idx].station || "",
    locationSource: source,
    gpsVerifiedAt: new Date().toISOString(),
  };
  const next = list.map((c, i) => (i === idx ? updated : c));
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return updated;
};
