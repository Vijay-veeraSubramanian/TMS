import dayjs from "dayjs";

// ---------- tiny seeded RNG so each driver's numbers are stable across
// re-renders/reloads instead of jumping around randomly ----------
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

const ROUTES = [
  "Chennai → Bangalore",
  "Coimbatore → Chennai",
  "Madurai → Trichy",
  "Hyderabad → Chennai",
  "Bangalore → Kochi",
  "Chennai → Vijayawada",
  "Salem → Coimbatore",
  "Chennai → Pondicherry",
];

const REIMBURSEMENT_CATEGORIES = ["Fuel", "Toll", "Food", "Lodging", "Vehicle Repair", "Other"];

/**
 * generateDriverOverview
 * Builds ~14 months of trips, payouts, and reimbursement claims for a
 * given driver id. Deterministic (seeded by driverId), so the same driver
 * always sees the same mock history. Dates are relative to "today" so the
 * Week/Month/Year filters on DriverOverview always have data to show.
 */
export const generateDriverOverview = (driverId) => {
  const rand = seededRandom(hashSeed(driverId || "driver"));
  const today = dayjs();

  // ---------- Trips ----------
  const tripCount = 40 + Math.floor(rand() * 15);
  const trips = [];
  for (let i = 0; i < tripCount; i++) {
    const daysAgo = Math.floor(rand() * 400);
    const date = today.subtract(daysAgo, "day");
    const isOngoing = daysAgo <= 1 && i % 11 === 0;
    trips.push({
      id: `T-${1000 + i}`,
      date: date.format("YYYY-MM-DD"),
      route: ROUTES[Math.floor(rand() * ROUTES.length)],
      status: isOngoing ? "Ongoing" : "Completed",
      earning: isOngoing ? 0 : Math.round(1400 + rand() * 3200),
    });
  }
  trips.sort((a, b) => (a.date < b.date ? 1 : -1));

  // ---------- Payments made to the driver ----------
  const paymentCount = 18 + Math.floor(rand() * 8);
  const payments = [];
  for (let i = 0; i < paymentCount; i++) {
    const daysAgo = Math.floor(rand() * 400);
    payments.push({
      id: `PAY-${2000 + i}`,
      date: today.subtract(daysAgo, "day").format("YYYY-MM-DD"),
      amount: Math.round(1200 + rand() * 3000),
      mode: rand() > 0.5 ? "Bank Transfer" : "UPI",
    });
  }
  payments.sort((a, b) => (a.date < b.date ? 1 : -1));

  // ---------- Reimbursement claims ----------
  const reimbursementCount = 12 + Math.floor(rand() * 8);
  const reimbursements = [];
  const statusRoll = () => {
    const r = rand();
    if (r < 0.65) return "Approved";
    if (r < 0.88) return "Pending";
    return "Rejected";
  };
  for (let i = 0; i < reimbursementCount; i++) {
    const daysAgo = Math.floor(rand() * 400);
    reimbursements.push({
      id: `RB-${3000 + i}`,
      date: today.subtract(daysAgo, "day").format("YYYY-MM-DD"),
      category: REIMBURSEMENT_CATEGORIES[Math.floor(rand() * REIMBURSEMENT_CATEGORIES.length)],
      amount: Math.round(200 + rand() * 2800),
      status: statusRoll(),
    });
  }
  reimbursements.sort((a, b) => (a.date < b.date ? 1 : -1));

  // ---------- Performance / safety (indicative mock scoring) ----------
  const performance = {
    avgRating: Math.round((3.8 + rand() * 1.2) * 10) / 10,
    onTimePercent: Math.round(82 + rand() * 15),
    safetyScore: Math.round(75 + rand() * 22),
    incidentCount: rand() > 0.75 ? Math.floor(rand() * 2) + 1 : 0,
    leavesTakenThisMonth: Math.floor(rand() * 3),
  };

  return { trips, payments, reimbursements, performance };
};

// Filters any array of {date: "YYYY-MM-DD", ...} records to a rolling
// window ending today, based on the selected period.
export const filterByPeriod = (records, period, dateKey = "date") => {
  const today = dayjs();
  const cutoff =
    period === "week"
      ? today.subtract(7, "day")
      : period === "year"
      ? today.subtract(365, "day")
      : today.subtract(30, "day"); // month (rolling 30 days)

  return records.filter((r) => dayjs(r[dateKey]).isAfter(cutoff));
};
