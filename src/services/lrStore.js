/**
 * LR (Lorry Receipt / Bilty) Store & Service
 * Single source of truth for consignments (LRs) across LR, Trip, Driver App, Invoice, and Accounts.
 * Backed by browser localStorage with realistic seed data.
 */

const STORAGE_KEY = "tms_lorry_receipts";

export const DUMMY_LRS = [
  {
    id: "LR-1001",
    lrNumber: "B1-2026-1",
    lrDate: "2026-11-11",
    dueDate: "2026-11-15",
    branch: "Wheel Truckerz — Chennai",
    partyId: "CUST-100001",
    partyName: "Everest Textiles Pvt Ltd",
    partyPhone: "9876543210",
    partyGst: "33AAECE1234F1Z5",
    fromStation: "Chennai, Tamil Nadu",
    fromAddress: "Plot 14, Guindy Industrial Estate, Chennai",
    toStation: "Coimbatore, Tamil Nadu",
    toAddress: "No. 22, RS Puram, Coimbatore",
    consigneeName: "Coimbatore Mill Stores",
    consigneePhone: "9443218765",
    consigneeGst: "33AAFCC5678K1Z2",
    consigneeAddress: "Near Goods Yard, Coimbatore, TN 641002",
    items: [
      {
        id: 1,
        description: "Cotton Yarn Cones 40s Count",
        qty: 2000,
        unit: "Box",
        weight: 12,
        weightUnit: "TON",
        amount: 28400,
      },
    ],
    totalQty: 2000,
    qtyUnit: "Box",
    totalWeight: 12,
    weightUnit: "TON",
    rateType: "Flat Rate",
    rate: 28400,
    freight: 28400,
    billingType: "To Be Billed",
    chargeGst: true,
    gstRate: 5,
    gstMechanism: "RCM",
    advanceAmount: 5000,
    balanceAmount: 23400,
    status: "In Transit",
    tripId: "TRP-2026-101",
    vehicleNo: "TN55J5542",
    driverName: "Swami Murugan",
    driverPhone: "8760073577",
    vendorId: null,
    vendorName: null,
    category: "Own Truck",
    ewayBillNumber: "241289456712",
    ewayExpiry: "2026-11-26",
    remarks: "Handle with care. Unload at Bay 3.",
    claimReceivable: 0,
    claimPayable: 0,
    invoiceNo: null,
    pod: {
      received: false,
      podNumber: "",
      receivedAt: "",
      notes: "",
      fileUrl: "",
    },
  },
  {
    id: "LR-1002",
    lrNumber: "B1-2026-2",
    lrDate: "2026-11-10",
    dueDate: "2026-11-13",
    branch: "Wheel Truckerz — Chennai",
    partyId: "CUST-100002",
    partyName: "Coastal Foods & Beverages",
    partyPhone: "9123456789",
    partyGst: "33AAFCC5678K1Z2",
    fromStation: "Coimbatore, Tamil Nadu",
    fromAddress: "No. 22, RS Puram, Coimbatore",
    toStation: "Bengaluru, Karnataka",
    toAddress: "Whitefield Warehousing Zone, Bengaluru",
    consigneeName: "Bengaluru Hyper Distribution Hub",
    consigneePhone: "9845012345",
    consigneeGst: "29AABCU9603R1ZV",
    consigneeAddress: "Plot 88, EPIP Industrial Area, Bengaluru, KA 560066",
    items: [
      {
        id: 1,
        description: "Packaged Organic Beverages & Syrups",
        qty: 850,
        unit: "Bags",
        weight: 9.5,
        weightUnit: "TON",
        amount: 24500,
      },
    ],
    totalQty: 850,
    qtyUnit: "Bags",
    totalWeight: 9.5,
    weightUnit: "TON",
    rateType: "Flat Rate",
    rate: 24500,
    freight: 24500,
    billingType: "To Be Billed",
    chargeGst: true,
    gstRate: 5,
    gstMechanism: "RCM",
    advanceAmount: 5000,
    balanceAmount: 19500,
    status: "Bill Raised",
    tripId: "TRP-2026-102",
    vehicleNo: "TN 38 AB 1234",
    driverName: "S. Murugan",
    driverPhone: "9840011223",
    vendorId: null,
    vendorName: null,
    category: "Own Truck",
    ewayBillNumber: "381098231456",
    ewayExpiry: "2026-11-12",
    remarks: "Delivered in full, no leakage.",
    claimReceivable: 0,
    claimPayable: 0,
    invoiceNo: "INV-2026-2",
    pod: {
      received: true,
      podNumber: "POD-6666",
      receivedAt: "2026-11-11 11:36 AM",
      notes: "Received 850 bags in sound condition with seal intact.",
      fileUrl: "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=600&auto=format&fit=crop&q=60",
    },
  },
  {
    id: "LR-1003",
    lrNumber: "B1-2026-3",
    lrDate: "2026-11-18",
    dueDate: "2026-11-22",
    branch: "Wheel Truckerz — Chennai",
    partyId: "CUST-100003",
    partyName: "Nilgiri Agro Exports",
    partyPhone: "9988776655",
    partyGst: "33ABGPA9988L1ZQ",
    fromStation: "Salem, Tamil Nadu",
    fromAddress: "45 Market Road, Salem",
    toStation: "Chennai, Tamil Nadu",
    toAddress: "Chennai Port Container Terminal",
    consigneeName: "Apex Maritime Forwarders",
    consigneePhone: "9840019922",
    consigneeGst: "33AAECE1234F1Z5",
    consigneeAddress: "Gate 4, Harbour Road, Chennai, TN 600001",
    items: [
      {
        id: 1,
        description: "Spices & Processed Turmeric Bags",
        qty: 400,
        unit: "Bags",
        weight: 6.2,
        weightUnit: "TON",
        amount: 16400,
      },
    ],
    totalQty: 400,
    qtyUnit: "Bags",
    totalWeight: 6.2,
    weightUnit: "TON",
    rateType: "Flat Rate",
    rate: 16400,
    freight: 16400,
    billingType: "To Be Billed",
    chargeGst: true,
    gstRate: 5,
    gstMechanism: "RCM",
    advanceAmount: 2000,
    balanceAmount: 14400,
    status: "Pending",
    tripId: null,
    vehicleNo: null,
    driverName: null,
    driverPhone: null,
    vendorId: null,
    vendorName: null,
    category: null,
    ewayBillNumber: "281093847291",
    ewayExpiry: "2026-11-27",
    remarks: "Export consignment - priority loading.",
    claimReceivable: 0,
    claimPayable: 0,
    invoiceNo: null,
    pod: {
      received: false,
      podNumber: "",
      receivedAt: "",
      notes: "",
      fileUrl: "",
    },
  },
  {
    id: "LR-1004",
    lrNumber: "B1-2026-4",
    lrDate: "2026-11-20",
    dueDate: "2026-11-25",
    branch: "Wheel Truckerz — Chennai",
    partyId: "CUST-100001",
    partyName: "Everest Textiles Pvt Ltd",
    partyPhone: "9876543210",
    partyGst: "33AAECE1234F1Z5",
    fromStation: "Salem, Tamil Nadu",
    fromAddress: "Textile Park Gate 2, Salem",
    toStation: "Chennai, Tamil Nadu",
    toAddress: "Ambattur Industrial Estate, Chennai",
    consigneeName: "Ambattur Garment Hub",
    consigneePhone: "9840122334",
    consigneeGst: "33AAECE1234F1Z5",
    consigneeAddress: "Plot 9, Ambattur Industrial Estate, Chennai, TN 600058",
    items: [
      {
        id: 1,
        description: "Woven Grey Fabric Rolls",
        qty: 120,
        unit: "Box",
        weight: 7.5,
        weightUnit: "TON",
        amount: 14800,
      },
    ],
    totalQty: 120,
    qtyUnit: "Box",
    totalWeight: 7.5,
    weightUnit: "TON",
    rateType: "Flat Rate",
    rate: 14800,
    freight: 14800,
    billingType: "To Be Billed",
    chargeGst: true,
    gstRate: 5,
    gstMechanism: "RCM",
    advanceAmount: 0,
    balanceAmount: 14800,
    status: "Pending",
    tripId: null,
    vehicleNo: null,
    driverName: null,
    driverPhone: null,
    vendorId: null,
    vendorName: null,
    category: null,
    ewayBillNumber: "281099112233",
    ewayExpiry: "2026-11-28",
    remarks: "Can be clubbed with Salem -> Chennai load.",
    claimReceivable: 0,
    claimPayable: 0,
    invoiceNo: null,
    pod: {
      received: false,
      podNumber: "",
      receivedAt: "",
      notes: "",
      fileUrl: "",
    },
  },
  {
    id: "LR-1005",
    lrNumber: "B1-2026-5",
    lrDate: "2026-11-15",
    dueDate: "2026-11-19",
    branch: "Wheel Truckerz — Chennai",
    partyId: "CUST-100002",
    partyName: "Coastal Foods & Beverages",
    partyPhone: "9123456789",
    partyGst: "33AAFCC5678K1Z2",
    fromStation: "Chennai, Tamil Nadu",
    fromAddress: "Madhavaram Logistics Park, Chennai",
    toStation: "Pune, Maharashtra",
    toAddress: "Chakan MIDC Phase II, Pune",
    consigneeName: "Deccan Retail Warehousing",
    consigneePhone: "9822011445",
    consigneeGst: "27AABCD4455E1Z1",
    consigneeAddress: "Chakan MIDC, Pune, MH 410501",
    items: [
      {
        id: 1,
        description: "Palletized Beverage Concentrates",
        qty: 600,
        unit: "Box",
        weight: 14.0,
        weightUnit: "TON",
        amount: 68500,
      },
    ],
    totalQty: 600,
    qtyUnit: "Box",
    totalWeight: 14.0,
    weightUnit: "TON",
    rateType: "Flat Rate",
    rate: 68500,
    freight: 68500,
    billingType: "To Be Billed",
    chargeGst: true,
    gstRate: 5,
    gstMechanism: "RCM",
    advanceAmount: 10000,
    balanceAmount: 58500,
    status: "Delivered",
    tripId: "TRP-2026-103",
    vehicleNo: "TN28AB4455",
    driverName: "Balaji Transport Co.",
    driverPhone: "9445566778",
    vendorId: "VEND-200001",
    vendorName: "Balaji Transport Co.",
    category: "Brokerage",
    ewayBillNumber: "241200889977",
    ewayExpiry: "2026-11-19",
    remarks: "POD signed — ready to raise customer bill.",
    claimReceivable: 0,
    claimPayable: 0,
    invoiceNo: null,
    pod: {
      received: true,
      podNumber: "POD-7789",
      receivedAt: "2026-11-19 04:15 PM",
      notes: "Delivered all 600 boxes intact.",
      fileUrl: "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=600&auto=format&fit=crop&q=60",
    },
  },
];

const seedIfEmpty = () => {
  const existing = localStorage.getItem(STORAGE_KEY);
  if (!existing) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(DUMMY_LRS));
  }
};

export const getLRs = () => {
  seedIfEmpty();
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(data) ? data : DUMMY_LRS;
  } catch {
    return DUMMY_LRS;
  }
};

export const getLRById = (id) => {
  const lrs = getLRs();
  return lrs.find((lr) => lr.id === id || lr.lrNumber === id) || null;
};

export const getPendingLRs = () => {
  return getLRs().filter((lr) => !lr.tripId && lr.status !== "Cancelled");
};

export const getLRsByTrip = (tripId) => {
  if (!tripId) return [];
  return getLRs().filter((lr) => lr.tripId === tripId);
};

export const addLR = (newLR) => {
  const lrs = getLRs();
  const created = {
    ...newLR,
    id: newLR.id || `LR-${Date.now().toString().slice(-4)}`,
    status: newLR.status || "Pending",
    createdAt: new Date().toISOString(),
  };
  const updated = [created, ...lrs];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return created;
};

export const updateLR = (id, updates) => {
  const lrs = getLRs();
  const updated = lrs.map((lr) =>
    lr.id === id || lr.lrNumber === id ? { ...lr, ...updates } : lr
  );
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated.find((lr) => lr.id === id || lr.lrNumber === id) || null;
};

export const attachLRsToTrip = (lrIds = [], tripMeta = {}) => {
  if (!lrIds.length) return [];
  const lrs = getLRs();
  const updated = lrs.map((lr) => {
    if (lrIds.includes(lr.id) || lrIds.includes(lr.lrNumber)) {
      return {
        ...lr,
        tripId: tripMeta.tripId,
        vehicleNo: tripMeta.vehicleNo || lr.vehicleNo,
        driverName: tripMeta.driverName || lr.driverName,
        driverPhone: tripMeta.driverPhone || lr.driverPhone,
        vendorId: tripMeta.vendorId || null,
        vendorName: tripMeta.vendorName || null,
        category: tripMeta.category || "Own Truck",
        status: tripMeta.status || (lr.status === "Pending" ? "In Transit" : lr.status),
      };
    }
    return lr;
  });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated.filter((lr) => lr.tripId === tripMeta.tripId);
};

export const detachLRFromTrip = (lrId) => {
  return updateLR(lrId, {
    tripId: null,
    vehicleNo: null,
    driverName: null,
    driverPhone: null,
    vendorId: null,
    vendorName: null,
    category: null,
    status: "Pending",
  });
};

export const updateLRsByTrip = (tripId, updates) => {
  const lrs = getLRs();
  const updated = lrs.map((lr) => {
    if (lr.tripId !== tripId) return lr;
    // Do not downgrade LRs that already have Bill Raised
    if (lr.status === "Bill Raised" && updates.status && updates.status !== "Bill Raised") {
      return lr;
    }
    return { ...lr, ...updates };
  });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated.filter((lr) => lr.tripId === tripId);
};

export const deleteLR = (id) => {
  const lrs = getLRs();
  const updated = lrs.filter((lr) => lr.id !== id && lr.lrNumber !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return true;
};

export const generateNextLrNumber = () => {
  const lrs = getLRs();
  const year = new Date().getFullYear();
  const nextNum = lrs.length + 1;
  return `B1-${year}-${nextNum}`;
};

export default {
  getLRs,
  getLRById,
  getPendingLRs,
  getLRsByTrip,
  addLR,
  updateLR,
  attachLRsToTrip,
  detachLRFromTrip,
  updateLRsByTrip,
  deleteLR,
  generateNextLrNumber,
};
