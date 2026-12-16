// ==========================================================================
// Route Insight Calculator
// Supports both string stations ("Chennai, Tamil Nadu") and rich location
// objects ({ station, address, pincode, lat, lng, source }).
// Uses GPS road-adjusted distance when coordinates are present, normalized
// highway lane tables for toll plaza accuracy, and deterministic fallback.
// ==========================================================================

import {
  findStationMeta,
  haversineRoadKm,
  normalizeStationKey,
} from "../../../utils/locationUtils";

// Known highway lane distances + toll plaza data
const ROUTE_LANES = {
  "chennai — ennore port|hosur — plant 2": { distanceKm: 342, tollPlazaCount: 2, tollCost: 260 },
  "ranipet|pune": { distanceKm: 1092, tollPlazaCount: 7, tollCost: 1450 },
  "chennai — guindy|nellore": { distanceKm: 421, tollPlazaCount: 3, tollCost: 385 },
  "krishnagiri|kochi": { distanceKm: 604, tollPlazaCount: 4, tollCost: 520 },
  "bengaluru|coimbatore": { distanceKm: 366, tollPlazaCount: 2, tollCost: 240 },
  "chennai|coimbatore": { distanceKm: 506, tollPlazaCount: 5, tollCost: 690 },
  "chennai|bengaluru": { distanceKm: 346, tollPlazaCount: 4, tollCost: 540 },
  "chennai|hosur": { distanceKm: 312, tollPlazaCount: 3, tollCost: 410 },
  "chennai|salem": { distanceKm: 344, tollPlazaCount: 4, tollCost: 480 },
  "chennai|madurai": { distanceKm: 462, tollPlazaCount: 5, tollCost: 650 },
  "salem|coimbatore": { distanceKm: 168, tollPlazaCount: 2, tollCost: 210 },
  "salem|bengaluru": { distanceKm: 204, tollPlazaCount: 2, tollCost: 245 },
  "coimbatore|kochi": { distanceKm: 192, tollPlazaCount: 2, tollCost: 225 },
  "coimbatore|madurai": { distanceKm: 216, tollPlazaCount: 2, tollCost: 255 },
  "hosur|bengaluru": { distanceKm: 42, tollPlazaCount: 1, tollCost: 85 },
  "pune|mumbai": { distanceKm: 149, tollPlazaCount: 2, tollCost: 320 },
  "hyderabad|bengaluru": { distanceKm: 575, tollPlazaCount: 6, tollCost: 820 },
  "hyderabad|chennai": { distanceKm: 627, tollPlazaCount: 6, tollCost: 860 },
};

const TODAY_DIESEL_PRICE_PER_LITRE = 94.5;

const estimateUnknownLane = (from, to) => {
  const seed = `${from}|${to}`.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const distanceKm = 80 + (seed % 900);
  const tollPlazaCount = 1 + Math.floor(distanceKm / 220);
  const tollCost = tollPlazaCount * 135;
  return { distanceKm, tollPlazaCount, tollCost };
};

const hasValidCoords = (obj) =>
  obj &&
  Number.isFinite(Number(obj.lat)) &&
  Number.isFinite(Number(obj.lng)) &&
  Number(obj.lat) !== 0 &&
  Number(obj.lng) !== 0;

const resolveWaypoint = (input) => {
  if (!input) return null;
  if (typeof input === "string") {
    const label = input.trim();
    if (!label) return null;
    const meta = findStationMeta({ station: label });
    return {
      label,
      key: normalizeStationKey(label),
      lat: meta?.lat ?? null,
      lng: meta?.lng ?? null,
      hasExactGps: false,
      hasHubCoords: Boolean(meta),
    };
  }

  const label = (input.station || input.address || input.placeName || "").trim();
  if (!label && !hasValidCoords(input)) return null;
  const meta = findStationMeta({
    station: input.station,
    pincode: input.pincode,
    address: input.address,
  });
  const exact = hasValidCoords(input);
  return {
    label: label || `${input.lat}, ${input.lng}`,
    key: normalizeStationKey(input.station || label),
    lat: exact ? Number(input.lat) : meta?.lat ?? null,
    lng: exact ? Number(input.lng) : meta?.lng ?? null,
    hasExactGps: exact,
    hasHubCoords: !exact && Boolean(meta),
  };
};

const findLaneEntry = (fromPoint, toPoint) => {
  const rawFrom = fromPoint.label.toLowerCase();
  const rawTo = toPoint.label.toLowerCase();
  const candidates = [
    `${rawFrom}|${rawTo}`,
    `${rawTo}|${rawFrom}`,
    `${fromPoint.key}|${toPoint.key}`,
    `${toPoint.key}|${fromPoint.key}`,
  ];
  for (const k of candidates) {
    if (ROUTE_LANES[k]) return ROUTE_LANES[k];
  }
  return null;
};

const computeLegSync = (fromInput, toInput, vehicle) => {
  const fromPt = resolveWaypoint(fromInput);
  const toPt = resolveWaypoint(toInput);
  if (!fromPt || !toPt) return null;

  const lane = findLaneEntry(fromPt, toPt);
  const bothHaveCoords = hasValidCoords(fromPt) && hasValidCoords(toPt);
  const bothExactGps = fromPt.hasExactGps && toPt.hasExactGps;

  let distanceKm;
  let tollPlazaCount;
  let tollCost;
  let calculationMethod = "estimated";

  if (bothExactGps) {
    const gpsDist = haversineRoadKm(fromPt.lat, fromPt.lng, toPt.lat, toPt.lng);
    distanceKm = gpsDist;
    if (lane && fromPt.key !== toPt.key) {
      tollPlazaCount = lane.tollPlazaCount;
      tollCost = lane.tollCost;
    } else {
      tollPlazaCount = distanceKm < 40 ? 0 : 1 + Math.floor(distanceKm / 170);
      tollCost = tollPlazaCount * 140;
    }
    calculationMethod = "gps";
  } else if (lane) {
    distanceKm = lane.distanceKm;
    tollPlazaCount = lane.tollPlazaCount;
    tollCost = lane.tollCost;
    calculationMethod = "lane_table";
  } else if (bothHaveCoords) {
    distanceKm = haversineRoadKm(fromPt.lat, fromPt.lng, toPt.lat, toPt.lng);
    tollPlazaCount = distanceKm < 40 ? 0 : 1 + Math.floor(distanceKm / 170);
    tollCost = tollPlazaCount * 140;
    calculationMethod = "hub_coords";
  } else {
    const est = estimateUnknownLane(fromPt.label, toPt.label);
    distanceKm = est.distanceKm;
    tollPlazaCount = est.tollPlazaCount;
    tollCost = est.tollCost;
  }

  const mileage = vehicle?.mileage || 4.0;
  const estimatedFuelCost = Math.round((distanceKm / mileage) * TODAY_DIESEL_PRICE_PER_LITRE);
  const estimatedTotalExpense = estimatedFuelCost + tollCost;
  const estimatedDurationHrs = Number((distanceKm / 48).toFixed(1));

  return {
    distanceKm,
    tollPlazaCount,
    tollCost,
    dieselPricePerLitre: TODAY_DIESEL_PRICE_PER_LITRE,
    estimatedFuelCost,
    estimatedTotalExpense,
    estimatedDurationHrs,
    calculationMethod,
  };
};

/**
 * getRouteInsight
 * Async wrapper resolving route distance, tolls, diesel price & ETA.
 */
export const getRouteInsight = (from, to, vehicle) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      const result = computeLegSync(from, to, vehicle);
      resolve(
        result || {
          distanceKm: 0,
          tollPlazaCount: 0,
          tollCost: 0,
          dieselPricePerLitre: TODAY_DIESEL_PRICE_PER_LITRE,
          estimatedFuelCost: 0,
          estimatedTotalExpense: 0,
          estimatedDurationHrs: 0,
          calculationMethod: "estimated",
        }
      );
    }, 280);
  });
};

export default getRouteInsight;

/**
 * getMultiStopRouteInsight
 * Calculates leg-by-leg distance, tolls, fuel cost, and ETA for multi-stop routes.
 * Accepts string stations or rich location objects ({ station, address, lat, lng }).
 */
export const getMultiStopRouteInsight = (points, vehicle) => {
  const waypoints = (points || []).filter((p) => {
    if (!p) return false;
    if (typeof p === "string") return Boolean(p.trim());
    return Boolean(p.station || p.address || hasValidCoords(p));
  });

  if (waypoints.length < 2) return Promise.resolve(null);

  const legs = [];
  for (let i = 0; i < waypoints.length - 1; i++) {
    legs.push(getRouteInsight(waypoints[i], waypoints[i + 1], vehicle));
  }

  return Promise.all(legs).then((results) =>
    results.reduce(
      (total, leg) => ({
        distanceKm: total.distanceKm + leg.distanceKm,
        tollPlazaCount: total.tollPlazaCount + leg.tollPlazaCount,
        tollCost: total.tollCost + leg.tollCost,
        dieselPricePerLitre: leg.dieselPricePerLitre,
        estimatedFuelCost: total.estimatedFuelCost + leg.estimatedFuelCost,
        estimatedTotalExpense: total.estimatedTotalExpense + leg.estimatedTotalExpense,
        estimatedDurationHrs: Number((total.estimatedDurationHrs + (leg.estimatedDurationHrs || 0)).toFixed(1)),
        calculationMethod:
          total.calculationMethod === "gps" && leg.calculationMethod === "gps"
            ? "gps"
            : leg.calculationMethod === "gps" || total.calculationMethod === "gps"
            ? "gps_partial"
            : leg.calculationMethod,
      }),
      {
        distanceKm: 0,
        tollPlazaCount: 0,
        tollCost: 0,
        dieselPricePerLitre: 0,
        estimatedFuelCost: 0,
        estimatedTotalExpense: 0,
        estimatedDurationHrs: 0,
        calculationMethod: "gps",
      }
    )
  );
};
