import dayjs from "dayjs";
import { getTrips } from "../Trip/data/tripStore";
import { getExpenses } from "../../services/expenseStore";
import { getDrivers } from "../Driver/driverStore";

// ---------- Deterministic seeded RNG so each vehicle's analytics stay
// stable across reloads while merging live trips/expenses from localStorage ----------
const hashSeed = (str) => {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h << 5) - h + str.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h) || 1;
};

const seededRandom = (seed) => {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
};

const normalizeReg = (reg) => (reg || "").replace(/\s+/g, "").toUpperCase();

const SAMPLE_CORRIDORS = [
  { route: "Chennai → Coimbatore", distanceKm: 508, customer: "Everest Textiles Pvt Ltd" },
  { route: "Coimbatore → Bengaluru", distanceKm: 366, customer: "Coastal Foods & Beverages" },
  { route: "Chennai → Bengaluru", distanceKm: 348, customer: "Hyundai Motors India" },
  { route: "Hosur → Pune", distanceKm: 842, customer: "Ashok Leyland Ltd" },
  { route: "Chennai → Nellore", distanceKm: 175, customer: "UltraTech Cement" },
  { route: "Bengaluru → Kochi", distanceKm: 545, customer: "ITC Foods" },
];

const FUEL_STATIONS = [
  "BPCL Highway Pump, Krishnagiri",
  "IOCL Coco Plaza, Salem",
  "HPCL Auto Care, Hosur",
  "Reliance Fleet Point, Sriperumbudur",
  "NHAI FASTag Corridor",
];

const SERVICE_JOBS = [
  { job: "10,000 km Oil & Filter Service", workshop: "Sri Murugan Heavy Motors", type: "Preventive" },
  { job: "Rear Axle Brake Pad & Lining", workshop: "Highway Truck Care Bay", type: "Brakes" },
  { job: "Tyre Rotation & Wheel Alignment", workshop: "MRF Fleet Tyre Hub", type: "Tyres" },
  { job: "DEF Fluid Top-up & Injector Check", workshop: "Authorized Fleet Service", type: "Engine" },
  { job: "Leaf Spring & Suspension Bushings", workshop: "National Commercial Garage", type: "Suspension" },
];

export const filterByPeriod = (items, period) => {
  const today = dayjs();
  const cutoff =
    period === "week"
      ? today.subtract(7, "day")
      : period === "month"
      ? today.subtract(30, "day")
      : today.subtract(365, "day");
  return items.filter((item) => {
    const d = dayjs(item.date);
    return d.isValid() && (d.isAfter(cutoff, "day") || d.isSame(cutoff, "day"));
  });
};

export const formatInr = (amount) => {
  const num = Number(amount) || 0;
  return `₹${Math.round(num).toLocaleString("en-IN")}`;
};

export const getComplianceItems = (vehicle) => {
  const rand = seededRandom(hashSeed((vehicle?.id || "veh") + "_docs"));
  const today = dayjs();

  const isUserManaged = Boolean(vehicle && "documents" in vehicle);
  const fallbackDate = (minDays, maxDays) =>
    isUserManaged
      ? ""
      : today.add(Math.round(minDays + rand() * (maxDays - minDays)), "day").format("YYYY-MM-DD");

  const rc = vehicle?.rc || {};
  const certs = vehicle?.certificates || {};
  const uploaded = vehicle?.documents || {};
  const isMaint = vehicle?.status === "Maintenance";

  const docs = [
    {
      key: "rc",
      label: "Registration Certificate (RC)",
      number:
        uploaded.rc?.number ||
        (rc.chassisNumber
          ? `CH-${rc.chassisNumber.slice(-6)}`
          : isUserManaged
          ? ""
          : `RC-${(vehicle?.regNo || "0000").replace(/[^A-Z0-9]/gi, "").slice(-6)}`),
      expiryDate: uploaded.rc?.expiryDate || rc.expiryDate || fallbackDate(180, 900),
      fileName: uploaded.rc?.fileName || "",
      fileDataUrl: uploaded.rc?.fileDataUrl || "",
    },
    {
      key: "insurance",
      label: "Motor Insurance",
      number:
        uploaded.insurance?.number ||
        certs.insurancePolicyNo ||
        (isUserManaged ? "" : `POL-${Math.floor(100000 + rand() * 899999)}`),
      expiryDate:
        uploaded.insurance?.expiryDate ||
        certs.insuranceExpiry ||
        fallbackDate(isMaint ? -10 : 12, 240),
      fileName: uploaded.insurance?.fileName || "",
      fileDataUrl: uploaded.insurance?.fileDataUrl || "",
    },
    {
      key: "fitness",
      label: "Fitness Certificate (FC)",
      number:
        uploaded.fitness?.number ||
        certs.fitnessCertNo ||
        (isUserManaged ? "" : `FC-${Math.floor(10000 + rand() * 89999)}`),
      expiryDate:
        uploaded.fitness?.expiryDate || certs.fitnessExpiry || fallbackDate(25, 340),
      fileName: uploaded.fitness?.fileName || "",
      fileDataUrl: uploaded.fitness?.fileDataUrl || "",
    },
    {
      key: "nationalPermit",
      label: "National Permit",
      number:
        uploaded.nationalPermit?.number ||
        certs.permitNumber ||
        (isUserManaged ? "" : `NP-${Math.floor(10000 + rand() * 89999)}`),
      expiryDate:
        uploaded.nationalPermit?.expiryDate || certs.permitExpiry || fallbackDate(45, 420),
      fileName: uploaded.nationalPermit?.fileName || "",
      fileDataUrl: uploaded.nationalPermit?.fileDataUrl || "",
    },
    {
      key: "statePermit",
      label: "State Permit",
      number:
        uploaded.statePermit?.number ||
        certs.statePermitNumber ||
        (isUserManaged ? "" : `SP-${Math.floor(10000 + rand() * 89999)}`),
      expiryDate:
        uploaded.statePermit?.expiryDate || certs.statePermitExpiry || fallbackDate(60, 360),
      fileName: uploaded.statePermit?.fileName || "",
      fileDataUrl: uploaded.statePermit?.fileDataUrl || "",
    },
    {
      key: "puc",
      label: "Pollution PUC",
      number:
        uploaded.puc?.number ||
        certs.pollutionCertNo ||
        (isUserManaged ? "" : `PUC-${Math.floor(10000 + rand() * 89999)}`),
      expiryDate:
        uploaded.puc?.expiryDate || certs.pollutionExpiry || fallbackDate(5, 160),
      fileName: uploaded.puc?.fileName || "",
      fileDataUrl: uploaded.puc?.fileDataUrl || "",
    },
    {
      key: "roadTax",
      label: "Road Tax",
      number:
        uploaded.roadTax?.number ||
        certs.roadTaxReceiptNo ||
        (isUserManaged ? "" : `RT-${Math.floor(10000 + rand() * 89999)}`),
      expiryDate:
        uploaded.roadTax?.expiryDate || certs.roadTaxExpiry || fallbackDate(40, 300),
      fileName: uploaded.roadTax?.fileName || "",
      fileDataUrl: uploaded.roadTax?.fileDataUrl || "",
    },
  ];

  return docs.map((doc) => {
    if (!doc.expiryDate) {
      if (doc.fileName || doc.number) {
        return { ...doc, daysLeft: null, statusLabel: "Uploaded", variant: "info" };
      }
      return { ...doc, daysLeft: null, statusLabel: "Not Fetched", variant: "default" };
    }
    const daysLeft = dayjs(doc.expiryDate).diff(today, "day");
    if (daysLeft < 0) {
      return { ...doc, daysLeft, statusLabel: `Expired ${Math.abs(daysLeft)}d ago`, variant: "danger" };
    }
    if (daysLeft <= 30) {
      return { ...doc, daysLeft, statusLabel: `Expires in ${daysLeft}d`, variant: "warning" };
    }
    return { ...doc, daysLeft, statusLabel: "Valid", variant: "success" };
  });
};

export const buildVehicleOverviewData = (vehicle) => {
  if (!vehicle) return null;

  const rand = seededRandom(hashSeed(vehicle.id || vehicle.regNo || "vehicle"));
  const today = dayjs();
  const targetReg = normalizeReg(vehicle.regNo || vehicle.id);

  // 1. Cross-reference real trips & expenses from stores
  const liveTrips = getTrips()
    .filter((t) => normalizeReg(t.vehicle) === targetReg || t.vehicleId === vehicle.id)
    .map((t) => ({
      id: t.id,
      date: t.date || today.format("YYYY-MM-DD"),
      route: t.route || `${t.routeFrom || "Origin"} → ${t.routeTo || "Destination"}`,
      customer: t.customer || "Fleet Client",
      distanceKm: Number(t.distanceKm) || 350,
      freight: Number(t.freight) || 0,
      expense: Number(t.totalExpense) || 0,
      profit: Number(t.profit ?? (Number(t.freight) || 0) - (Number(t.totalExpense) || 0)),
      status: t.status || "Delivered",
      lrId: t.lrIds?.[0] || null,
      expensesBreakdown: t.expenses || {
        fuelCost: Math.round((Number(t.totalExpense) || 0) * 0.68),
        tollExpense: Math.round((Number(t.totalExpense) || 0) * 0.14),
        driverBata: Math.round((Number(t.totalExpense) || 0) * 0.12),
        loadingUnloading: 0,
        otherExpense: Math.round((Number(t.totalExpense) || 0) * 0.06),
      },
      isReal: true,
    }));

  const liveExpenses = getExpenses().filter(
    (e) => normalizeReg(e.vehicleNo) === targetReg && e.status !== "Rejected"
  );

  // 2. Deterministic realistic history so every vehicle (including dummy ones) has rich data
  const seedTrips = [];
  const totalSeedCount = vehicle.status === "Maintenance" ? 10 : 18 + Math.floor(rand() * 8);
  for (let i = 0; i < totalSeedCount; i++) {
    const daysAgo = vehicle.status === "Maintenance" ? 10 + i * 16 : Math.floor(rand() * 340);
    const corridor = SAMPLE_CORRIDORS[Math.floor(rand() * SAMPLE_CORRIDORS.length)];
    const freight = Math.round(16000 + corridor.distanceKm * (42 + rand() * 14));
    const fuelCost = Math.round(corridor.distanceKm * (21 + rand() * 4));
    const tollExpense = Math.round(corridor.distanceKm * (2.6 + rand() * 0.8));
    const driverBata = Math.round(1000 + rand() * 900);
    const otherExpense = Math.round(rand() * 650);
    const expense = fuelCost + tollExpense + driverBata + otherExpense;

    seedTrips.push({
      id: `TRP-${2026}-${300 + i}`,
      date: today.subtract(daysAgo, "day").format("YYYY-MM-DD"),
      route: corridor.route,
      customer: corridor.customer,
      distanceKm: corridor.distanceKm,
      freight,
      expense,
      profit: freight - expense,
      status: daysAgo === 0 && vehicle.status === "In Transit" ? "In Transit" : "Delivered",
      lrId: `LR-${1200 + i}`,
      expensesBreakdown: { fuelCost, tollExpense, driverBata, loadingUnloading: 0, otherExpense },
      isReal: false,
    });
  }

  const allTrips = [...liveTrips, ...seedTrips].sort((a, b) => (a.date < b.date ? 1 : -1));

  // 3. Fuel & FASTag logs (combine real fuel/toll expenses + deterministic logs)
  const realFuelLogs = liveExpenses
    .filter((e) => {
      const cat = (e.category || "").toLowerCase();
      return cat.includes("fuel") || cat.includes("diesel") || cat.includes("toll") || cat.includes("fastag");
    })
    .map((e) => ({
      id: e.id,
      date: e.date,
      type: (e.category || "").toLowerCase().includes("toll") ? "FASTag" : "Diesel",
      station: e.paidTo || "Highway Plaza",
      notes: e.notes || e.paymentMode || "Recorded entry",
      amount: Number(e.amount) || 0,
      liters: (e.category || "").toLowerCase().includes("fuel")
        ? Math.round((Number(e.amount) || 0) / 94.5)
        : 0,
      mileageKmL: (e.category || "").toLowerCase().includes("fuel")
        ? Number((3.8 + rand() * 1.1).toFixed(1))
        : null,
    }));

  const baseOdometer = vehicle.odometerKm || Math.round(68000 + rand() * 85000);
  const seedFuelLogs = [];
  for (let i = 0; i < 14; i++) {
    const daysAgo = i * 9 + Math.floor(rand() * 5);
    const isToll = i % 3 === 1;
    const liters = isToll ? 0 : Math.round(85 + rand() * 95);
    const amount = isToll ? Math.round(850 + rand() * 1400) : Math.round(liters * 94.4);
    seedFuelLogs.push({
      id: `FL-${4000 + i}`,
      date: today.subtract(daysAgo, "day").format("YYYY-MM-DD"),
      type: isToll ? "FASTag" : "Diesel",
      station: isToll ? "NHAI FASTag Corridor" : FUEL_STATIONS[i % (FUEL_STATIONS.length - 1)],
      notes: isToll
        ? `${Math.floor(3 + rand() * 5)} Toll Plazas`
        : `${liters} L @ ₹94.40/L · Odo ${(baseOdometer - i * 520).toLocaleString("en-IN")} km`,
      amount,
      liters,
      mileageKmL: isToll ? null : Number((3.7 + rand() * 1.2).toFixed(1)),
    });
  }
  const fuelLogs = [...realFuelLogs, ...seedFuelLogs].sort((a, b) => (a.date < b.date ? 1 : -1));

  // 4. Maintenance & Tyre logs (combine real Truck expenses + deterministic service records)
  const realMaintLogs = liveExpenses
    .filter((e) => e.scope === "Truck" || (e.category || "").toLowerCase().includes("maint"))
    .map((e) => ({
      id: e.id,
      date: e.date,
      job: e.notes || e.category || "Workshop Service",
      type: e.category || "Maintenance",
      workshop: e.paidTo || "Fleet Workshop",
      amount: Number(e.amount) || 0,
      status: e.status || "Completed",
    }));

  const seedMaintLogs = [];
  for (let i = 0; i < 6; i++) {
    const svc = SERVICE_JOBS[i % SERVICE_JOBS.length];
    const daysAgo = i * 38 + Math.floor(rand() * 15);
    seedMaintLogs.push({
      id: `MNT-${500 + i}`,
      date: today.subtract(daysAgo, "day").format("YYYY-MM-DD"),
      job: svc.job,
      type: svc.type,
      workshop: svc.workshop,
      amount: Math.round(2800 + rand() * 11500),
      status: i === 0 && vehicle.status === "Maintenance" ? "In Shop" : "Completed",
    });
  }
  const maintenanceLogs = [...realMaintLogs, ...seedMaintLogs].sort((a, b) =>
    a.date < b.date ? 1 : -1
  );

  // 5. Specs & Live Signals
  const capacityTons =
    vehicle.capacityTons || (vehicle.capacityLbs ? Number((vehicle.capacityLbs / 2000).toFixed(1)) : 22);
  const capacityCubicFt = vehicle.capacityCubicFt || Math.round(capacityTons * 52);
  const avgMileageKmL = vehicle.avgMileageKmL || Number((3.9 + rand() * 1.1).toFixed(1));
  const fastagBalance = vehicle.fastagBalance ?? Math.round(1400 + rand() * 3800);
  const fuelPercent = vehicle.telemetry?.estRangePercent ?? 80;
  const tankCapacityLiters = 360;
  const fuelLiters = Math.round((fuelPercent / 100) * tankCapacityLiters);
  const speedKmh =
    vehicle.status === "In Transit"
      ? Math.round((vehicle.telemetry?.speedMph || 38) * 1.609)
      : 0;
  const loadPercent =
    vehicle.status === "In Transit"
      ? Math.round(68 + rand() * 28)
      : vehicle.status === "Available"
      ? 0
      : 12;

  const activeTrip =
    allTrips.find((t) => t.status === "In Transit") ||
    (vehicle.status === "In Transit"
      ? {
          id: "TRP-LIVE-1",
          route: `${vehicle.location?.split(",")[0] || "Chennai"} → Destination Hub`,
          customer: "Priority Freight Client",
          distanceKm: 480,
          lrId: "LR-1094",
          eta: "Today, 18:45 IST",
          progressPct: Math.round(45 + rand() * 35),
        }
      : null);

  // 6. Match assigned driver with Driver Store for cross-linking
  const matchedDriver = vehicle.driver
    ? getDrivers().find((d) => d.name.toLowerCase() === vehicle.driver.name.toLowerCase()) || null
    : null;

  return {
    trips: allTrips,
    fuelLogs,
    maintenanceLogs,
    compliance: getComplianceItems(vehicle),
    matchedDriver,
    activeTrip:
      vehicle.status === "In Transit"
        ? {
            ...activeTrip,
            eta: activeTrip?.eta || "Today, 18:30 IST",
            progressPct: activeTrip?.progressPct || Math.round(52 + rand() * 28),
          }
        : null,
    specs: {
      capacityTons,
      capacityCubicFt,
      odometerKm: baseOdometer,
      avgMileageKmL,
      fastagBalance,
      fuelPercent,
      fuelLiters,
      tankCapacityLiters,
      speedKmh,
      loadPercent,
      bodyType:
        vehicle.bodyType ||
        (vehicle.name?.toLowerCase().includes("volvo")
          ? "Heavy Container (16-Wheeler)"
          : vehicle.name?.toLowerCase().includes("peterbilt")
          ? "Multi-Axle Trailer"
          : "Closed Container Truck"),
      chassisNumber: vehicle.rc?.chassisNumber || `MAT448${Math.floor(100000 + rand() * 899999)}`,
      engineNumber: vehicle.rc?.engineNumber || `ENG${Math.floor(1000000 + rand() * 8999999)}`,
      gpsProvider: vehicle.gps?.hasGps === false ? "Not Installed" : vehicle.gps?.provider || "FleetTrack AIS-140",
      gpsDeviceNumber:
        vehicle.gps?.hasGps === false ? "—" : vehicle.gps?.deviceNumber || `86429103${Math.floor(100000 + rand() * 899999)}`,
      ignition: vehicle.status === "In Transit" ? "ON" : "OFF",
      lastPing: vehicle.status === "In Transit" ? "12 secs ago" : vehicle.status === "Available" ? "2 mins ago" : "Shop Offline",
    },
  };
};
