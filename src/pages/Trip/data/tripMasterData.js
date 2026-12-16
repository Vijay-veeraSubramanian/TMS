// ==========================================================================
// Trip Master Data (dummy)
// Placeholder lookup lists for form dropdowns until these are wired to the
// real Customer / Vehicle / Driver / Vendor APIs.
// ==========================================================================

// `city` is the customer's registered address, shown as the small preview
// line under the "From Customer" / "To Customer" selects on the New Trip page.
// `phone` / `email` are used on the Trip Overview send-details card.
export const CUSTOMERS = [
  { id: "cust-1", name: "Ashok Leyland Ltd — Ennore", city: "Chennai 600099", phone: "98400 10001", email: "logistics@ashokleyland-ennore.example" },
  { id: "cust-2", name: "TVS Logistics", city: "Coimbatore 641014", phone: "98400 10002", email: "ops@tvslogistics.example" },
  { id: "cust-3", name: "Hyundai Motors India", city: "Sriperumbudur 602105", phone: "98400 10003", email: "supplychain@hyundai-india.example" },
  { id: "cust-4", name: "ITC Foods", city: "Bengaluru 560058", phone: "98400 10004", email: "dispatch@itcfoods.example" },
  { id: "cust-5", name: "UltraTech Cement", city: "Nellore 524002", phone: "98400 10005", email: "transport@ultratechcement.example" },
];

// Materials shown in the "Material" dropdown on the New Trip page.
export const MATERIALS = [
  "Steel Coils",
  "Auto Parts",
  "Cement",
  "FMCG / Packaged Goods",
  "Leather Goods",
  "Textiles",
  "Electronics",
  "General Cargo",
];

// mileage (km/l) is used to estimate fuel cost for the route insight panel.
// `driverId` is that truck's regularly assigned driver — auto-fills the
// Driver field on the New Trip page when this truck is selected.
export const VEHICLES = [
  { id: "veh-1", regNo: "TN 38 AB 1234", type: "Container - 32ft", mileage: 4.2, driverId: "drv-1" },
  { id: "veh-2", regNo: "TN 29 CJ 8871", type: "Open Body - 20ft", mileage: 5.1, driverId: "drv-2" },
  { id: "veh-3", regNo: "TN 38 A8 9812", type: "Tanker - 12KL", mileage: 3.6, driverId: "drv-3" },
  { id: "veh-4", regNo: "KA 05 MF 4420", type: "Container - 32ft", mileage: 4.0, driverId: "drv-4" },
  { id: "veh-5", regNo: "MH 12 QR 5501", type: "Trailer - 40ft", mileage: 3.2, driverId: "drv-5" },
];

export const DRIVERS = [
  { id: "drv-1", name: "S. Murugan", phone: "98400 11223" },
  { id: "drv-2", name: "K. Prabhu", phone: "98410 22334" },
  { id: "drv-3", name: "R. Selvam", phone: "98420 33445" },
  { id: "drv-4", name: "M. Anand", phone: "98430 44556" },
  { id: "drv-5", name: "T. Karthik", phone: "98440 55667" },
];

export const VENDORS = [
  { id: "ven-1", name: "Sharma Carriers", phone: "98450 66778" },
  { id: "ven-2", name: "TVS Logistics Partners", phone: "98460 77889" },
  { id: "ven-3", name: "National Roadways", phone: "98470 88990" },
];

// City nodes used to build the route distance lookup below.
export const CITIES = [
  "Chennai — Ennore Port",
  "Chennai — Guindy",
  "Hosur — Plant 2",
  "Ranipet",
  "Pune",
  "Nellore",
  "Krishnagiri",
  "Kochi",
  "Bengaluru",
  "Coimbatore",
];

export default { CUSTOMERS, VEHICLES, DRIVERS, VENDORS, CITIES, MATERIALS };
