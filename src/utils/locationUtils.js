/**
 * Shared Station Catalog, Pincode & Google Maps Coordinate Utilities
 * Used across LR / Bilty, Trip Route Calculator, Customer/Consignee Masters, and Driver Mobile App.
 */

export const STATION_CATALOG = [
  // Tamil Nadu & Industrial Corridors
  { station: "Chennai, Tamil Nadu", key: "chennai", pincode: "600001", lat: 13.0827, lng: 80.2707, hub: "Chennai Metro" },
  { station: "Chennai — Guindy Industrial Estate", key: "chennai", pincode: "600032", lat: 13.0067, lng: 80.2206, hub: "Guindy SIDCO" },
  { station: "Chennai — Ennore Port", key: "chennai — ennore port", pincode: "600057", lat: 13.2167, lng: 80.3167, hub: "Ennore Port" },
  { station: "Sriperumbudur, Tamil Nadu", key: "sriperumbudur", pincode: "602105", lat: 12.9675, lng: 79.9419, hub: "SIPCOT Sriperumbudur" },
  { station: "Oragadam, Tamil Nadu", key: "oragadam", pincode: "602105", lat: 12.8336, lng: 79.9516, hub: "SIPCOT Oragadam" },
  { station: "Ranipet, Tamil Nadu", key: "ranipet", pincode: "632401", lat: 12.9277, lng: 79.3193, hub: "Ranipet SIPCOT" },
  { station: "Hosur, Tamil Nadu", key: "hosur", pincode: "635109", lat: 12.7409, lng: 77.8253, hub: "Hosur SIPCOT" },
  { station: "Hosur — Plant 2", key: "hosur — plant 2", pincode: "635126", lat: 12.7192, lng: 77.8614, hub: "Hosur Phase 2" },
  { station: "Krishnagiri, Tamil Nadu", key: "krishnagiri", pincode: "635001", lat: 12.5186, lng: 78.2137, hub: "Krishnagiri NH44" },
  { station: "Salem, Tamil Nadu", key: "salem", pincode: "636001", lat: 11.6643, lng: 78.146, hub: "Salem" },
  { station: "Erode, Tamil Nadu", key: "erode", pincode: "638001", lat: 11.341, lng: 77.7172, hub: "Erode" },
  { station: "Tiruppur, Tamil Nadu", key: "tiruppur", pincode: "641601", lat: 11.1085, lng: 77.3411, hub: "Tiruppur Textile Hub" },
  { station: "Coimbatore, Tamil Nadu", key: "coimbatore", pincode: "641002", lat: 11.0168, lng: 76.9558, hub: "Coimbatore" },
  { station: "Tiruchirappalli, Tamil Nadu", key: "tiruchirappalli", pincode: "620001", lat: 10.7905, lng: 78.7047, hub: "Trichy" },
  { station: "Madurai, Tamil Nadu", key: "madurai", pincode: "625001", lat: 9.9252, lng: 78.1198, hub: "Madurai" },
  { station: "Thoothukudi (Tuticorin), Tamil Nadu", key: "thoothukudi", pincode: "628004", lat: 8.7642, lng: 78.1348, hub: "VOC Port" },

  // South & West Logistics Hubs
  { station: "Bengaluru, Karnataka", key: "bengaluru", pincode: "560001", lat: 12.9716, lng: 77.5946, hub: "Bengaluru" },
  { station: "Bengaluru — Whitefield / EPIP", key: "bengaluru", pincode: "560066", lat: 12.9698, lng: 77.75, hub: "Whitefield EPIP" },
  { station: "Peenya Industrial Area, Bengaluru", key: "bengaluru", pincode: "560058", lat: 13.0285, lng: 77.5197, hub: "Peenya" },
  { station: "Kochi, Kerala", key: "kochi", pincode: "682001", lat: 9.9312, lng: 76.2673, hub: "Kochi / Vallarpadam" },
  { station: "Nellore, Andhra Pradesh", key: "nellore", pincode: "524001", lat: 14.4426, lng: 79.9865, hub: "Nellore" },
  { station: "Vijayawada, Andhra Pradesh", key: "vijayawada", pincode: "520001", lat: 16.5062, lng: 80.648, hub: "Vijayawada" },
  { station: "Hyderabad, Telangana", key: "hyderabad", pincode: "500001", lat: 17.385, lng: 78.4867, hub: "Hyderabad" },
  { station: "Pune, Maharashtra", key: "pune", pincode: "411001", lat: 18.5204, lng: 73.8567, hub: "Pune / Chakan" },
  { station: "Mumbai, Maharashtra", key: "mumbai", pincode: "400001", lat: 19.076, lng: 72.8777, hub: "Mumbai / JNPT" },
  { station: "Bhiwandi, Maharashtra", key: "bhiwandi", pincode: "421302", lat: 19.2813, lng: 73.0483, hub: "Bhiwandi Hub" },
  { station: "Ahmedabad, Gujarat", key: "ahmedabad", pincode: "380001", lat: 23.0225, lng: 72.5714, hub: "Ahmedabad" },
  { station: "Surat, Gujarat", key: "surat", pincode: "395003", lat: 21.1702, lng: 72.8311, hub: "Surat" },
  { station: "Delhi, NCR", key: "delhi", pincode: "110001", lat: 28.6139, lng: 77.209, hub: "Delhi NCR" },
  { station: "Gurugram, Haryana", key: "gurugram", pincode: "122001", lat: 28.4595, lng: 77.0266, hub: "Gurugram / Manesar" },
];

export const STATION_NAMES = STATION_CATALOG.map((s) => s.station);

/**
 * Normalizes a station string for lane lookup ("Chennai, Tamil Nadu" -> "chennai")
 */
export const normalizeStationKey = (station = "") => {
  const raw = String(station || "").trim().toLowerCase();
  if (!raw) return "";

  const exactCatalog = STATION_CATALOG.find(
    (item) => item.station.toLowerCase() === raw || item.key === raw
  );
  if (exactCatalog) return exactCatalog.key;

  // Strip ", State" suffix if present (e.g. "Coimbatore, Tamil Nadu" -> "coimbatore")
  const primary = raw.split(",")[0].trim();
  const baseCity = primary.split("—")[0].split("-")[0].trim();

  const partial = STATION_CATALOG.find(
    (item) =>
      item.key === primary ||
      item.key === baseCity ||
      item.station.toLowerCase().startsWith(primary)
  );
  return partial ? partial.key : primary;
};

/**
 * Extracts a 6-digit Indian pincode from any address string.
 */
export const extractPincode = (text = "") => {
  const match = String(text || "").match(/\b([1-9][0-9]{5})\b/);
  return match ? match[1] : "";
};

/**
 * Finds the best matching station catalog entry from a station name, address, or pincode.
 */
export const findStationMeta = ({ station = "", pincode = "", address = "" } = {}) => {
  const pin = String(pincode || extractPincode(address) || "").trim();
  if (pin) {
    const byExactPin = STATION_CATALOG.find((s) => s.pincode === pin);
    if (byExactPin) return byExactPin;

    const pinPrefix3 = pin.slice(0, 3);
    const byPrefix = STATION_CATALOG.find((s) => s.pincode.startsWith(pinPrefix3));
    if (byPrefix) return byPrefix;
  }

  const norm = String(station || "").trim().toLowerCase();
  if (norm) {
    const exact = STATION_CATALOG.find((s) => s.station.toLowerCase() === norm);
    if (exact) return exact;

    const cityPart = norm.split(",")[0].split("—")[0].trim();
    const byCity = STATION_CATALOG.find(
      (s) =>
        s.key === norm ||
        s.key === cityPart ||
        s.station.toLowerCase().includes(cityPart) ||
        s.hub.toLowerCase().includes(cityPart)
    );
    if (byCity) return byCity;
  }

  if (address) {
    const addrLower = address.toLowerCase();
    const byAddr = STATION_CATALOG.find(
      (s) => addrLower.includes(s.key.split("—")[0].trim()) || addrLower.includes(s.hub.toLowerCase())
    );
    if (byAddr) return byAddr;
  }

  return null;
};

/**
 * Parses coordinates from a Google Maps URL or raw "lat, lng" string.
 * Supports:
 * - https://www.google.com/maps?q=13.0107,80.2129
 * - https://www.google.com/maps/search/?api=1&query=13.0107,80.2129
 * - https://www.google.com/maps/@13.0107,80.2129,15z
 * - https://maps.google.com/...!3d13.0107!4d80.2129
 * - "13.0107, 80.2129"
 */
export const parseGoogleMapsLink = (input = "") => {
  const str = String(input || "").trim();
  if (!str) return null;

  // 1. !3dLAT!4dLNG pattern (embedded place links)
  const embedMatch = str.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  if (embedMatch) {
    return validateCoords(Number(embedMatch[1]), Number(embedMatch[2]));
  }

  // 2. @LAT,LNG pattern
  const atMatch = str.match(/@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/);
  if (atMatch) {
    return validateCoords(Number(atMatch[1]), Number(atMatch[2]));
  }

  // 3. q=LAT,LNG / query=LAT,LNG / ll=LAT,LNG / center=LAT,LNG
  const paramMatch = str.match(/(?:q|query|ll|center)=(-?\d+(?:\.\d+)?)(?:,|%2C)\s*(-?\d+(?:\.\d+)?)/i);
  if (paramMatch) {
    return validateCoords(Number(paramMatch[1]), Number(paramMatch[2]));
  }

  // 4. Raw "lat, lng"
  const rawMatch = str.match(/^\s*(-?\d{1,2}(?:\.\d+)?)\s*[, ]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/);
  if (rawMatch) {
    return validateCoords(Number(rawMatch[1]), Number(rawMatch[2]));
  }

  return null;
};

const validateCoords = (lat, lng) => {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return {
    lat: Number(lat.toFixed(6)),
    lng: Number(lng.toFixed(6)),
  };
};

/**
 * Great-circle Haversine distance multiplied by Indian highway circuity factor (1.24)
 * to estimate road km between two GPS points.
 */
export const haversineRoadKm = (lat1, lng1, lat2, lng2) => {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const straightKm = 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.max(5, Math.round(straightKm * 1.24));
};

/**
 * Formats a query string for Google Maps navigation links.
 * Prefers exact GPS coordinates when present.
 */
export const formatMapQuery = ({ lat, lng, address, station } = {}) => {
  if (Number.isFinite(Number(lat)) && Number.isFinite(Number(lng)) && Number(lat) !== 0 && Number(lng) !== 0) {
    return `${Number(lat)},${Number(lng)}`;
  }
  return encodeURIComponent(address || station || "India");
};

/**
 * Builds a clean Google Maps URL for previewing or navigating to a location.
 */
export const buildGoogleMapsUrl = (loc = {}) => {
  const query = formatMapQuery(loc);
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
};
