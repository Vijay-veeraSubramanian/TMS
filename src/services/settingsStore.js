/**
 * Central Settings Store (localStorage-backed)
 * Manages:
 *  1. User Profile & Security (synced live with Header & Booking defaults)
 *  2. Company Branding, GSTIN, Document Series & Operational Defaults
 *  3. PDF Templates (5 Invoice templates + 5 POD templates) & Print Toggles
 */

const USER_PROFILE_KEY = "tms_user_profile";
const COMPANY_SETTINGS_KEY = "tms_company_settings";
const PDF_SETTINGS_KEY = "tms_pdf_settings";

export const INVOICE_TEMPLATES = [
  {
    id: "classic-ledger",
    name: "Classic Transport Ledger",
    tagline: "Traditional bordered Indian GTA tax invoice format",
    accent: "#0f4c81",
    headerBg: "#ffffff",
  },
  {
    id: "corporate-blue",
    name: "Modern Corporate Blue",
    tagline: "Blue accent header bar with structured summary cards",
    accent: "#1d4ed8",
    headerBg: "#eff6ff",
  },
  {
    id: "compact-gst",
    name: "Compact GST One-Pager",
    tagline: "Tight spacing tailored for multi-LR consolidated bills",
    accent: "#0284c7",
    headerBg: "#f0f9ff",
  },
  {
    id: "minimal-mono",
    name: "Minimal Monochrome",
    tagline: "High-contrast B&W layout optimized for laser & dot-matrix",
    accent: "#1e293b",
    headerBg: "#f8fafc",
  },
  {
    id: "executive-banner",
    name: "Executive Branded Letterhead",
    tagline: "Bold dark navy banner with highlighted payment & stamp block",
    accent: "#0f172a",
    headerBg: "#0f172a",
  },
];

export const POD_TEMPLATES = [
  {
    id: "pod-standard",
    name: "Standard POD Certificate",
    tagline: "Clean acknowledgement certificate with consignee sign & photo",
    accent: "#059669",
    headerBg: "#ecfdf5",
  },
  {
    id: "pod-compact",
    name: "Compact Dispatch Slip",
    tagline: "2-column condensed delivery slip for fast hub filing",
    accent: "#0f4c81",
    headerBg: "#f8fafc",
  },
  {
    id: "pod-corporate",
    name: "Corporate Blue Verification",
    tagline: "Corporate banner with trip, vehicle & GPS timestamp strip",
    accent: "#2563eb",
    headerBg: "#eff6ff",
  },
  {
    id: "pod-detailed",
    name: "Detailed Cargo & Shortage",
    tagline: "Full item weight/qty table with shortage & damage log box",
    accent: "#7c3aed",
    headerBg: "#f5f3ff",
  },
  {
    id: "pod-minimal",
    name: "Minimal Audit Stamp",
    tagline: "Print-friendly B&W copy built for billing verification",
    accent: "#1e293b",
    headerBg: "#ffffff",
  },
];

export const DEFAULT_USER_PROFILE = {
  id: "USR-ADMIN-01",
  fullName: "Arun Kumar",
  role: "Fleet Manager",
  designation: "Head of Operations",
  email: "arun.kumar@wheeltruckerz.example",
  phone: "98400 73577",
  defaultBranch: "Wheel Truckerz — Chennai",
  signatoryName: "Arun Kumar",
  avatarColor: "#0f4c81",
  notifyEwayExpiry: true,
  notifyPodPending: true,
  notifyDriverClaims: true,
  passwordUpdatedAt: "2026-11-01",
  passwordPin: "Admin@123",
};

export const DEFAULT_COMPANY_SETTINGS = {
  companyName: "WHEEL TRUCKERZ LOGISTICS",
  tagline: "Fleet Owners • Heavy Cargo Freight Contractors",
  address: "NH-44 Transport Nagar, Chennai, Tamil Nadu — 600032",
  phone: "+91 87600 73577",
  email: "accounts@wheeltruckerz.example",
  pan: "ABOCS3852N",
  gstin: "33ABOCS3852N1ZQ",
  sacCode: "996511",
  lrPrefix: "B1-2026-",
  tripPrefix: "TRP-2026-",
  invoicePrefix: "INV-2026-",
  defaultGstRate: 5,
  defaultGstMechanism: "RCM",
  defaultTdsRate: 1,
  dieselPricePerLitre: 94.5,
};

export const DEFAULT_PDF_SETTINGS = {
  defaultInvoiceTemplate: "classic-ledger",
  defaultPodTemplate: "pod-standard",
  showBankDetails: true,
  showUpiId: true,
  showSignatory: true,
  showTerms: true,
  showPodImage: true,
  showRouteGps: true,
  invoiceTerms: [
    "Subject to Chennai Jurisdiction only.",
    "Balance payment due within 15 days of invoice submission.",
    "Interest @ 18% p.a. will be charged if payment is not made within credit period.",
    "Goods & Service Tax (GST) is payable by the recipient under Reverse Charge Mechanism (RCM) as per Notification No. 13/2017.",
    "We declare that this invoice shows the actual price of services described.",
  ].join("\n"),
  podFooterNote: "Certified that the consignment listed above was delivered and acknowledged by the consignee.",
};

const emitUpdate = (eventName) => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(eventName));
  }
};

export const getUserProfile = () => {
  try {
    const raw = localStorage.getItem(USER_PROFILE_KEY);
    if (!raw) {
      localStorage.setItem(USER_PROFILE_KEY, JSON.stringify(DEFAULT_USER_PROFILE));
      return DEFAULT_USER_PROFILE;
    }
    return { ...DEFAULT_USER_PROFILE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_USER_PROFILE;
  }
};

export const updateUserProfile = (updates) => {
  const next = { ...getUserProfile(), ...updates };
  localStorage.setItem(USER_PROFILE_KEY, JSON.stringify(next));
  emitUpdate("tms-profile-updated");
  return next;
};

export const changeUserPassword = ({ currentPassword, newPassword }) => {
  const profile = getUserProfile();
  if (profile.passwordPin && currentPassword !== profile.passwordPin) {
    return { success: false, message: "Current password does not match." };
  }
  if (!newPassword || newPassword.length < 6) {
    return { success: false, message: "New password must be at least 6 characters." };
  }
  const updated = updateUserProfile({
    passwordPin: newPassword,
    passwordUpdatedAt: new Date().toISOString().split("T")[0],
  });
  return { success: true, profile: updated };
};

export const getCompanySettings = () => {
  try {
    const raw = localStorage.getItem(COMPANY_SETTINGS_KEY);
    if (!raw) {
      localStorage.setItem(COMPANY_SETTINGS_KEY, JSON.stringify(DEFAULT_COMPANY_SETTINGS));
      return DEFAULT_COMPANY_SETTINGS;
    }
    return { ...DEFAULT_COMPANY_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_COMPANY_SETTINGS;
  }
};

export const updateCompanySettings = (updates) => {
  const next = { ...getCompanySettings(), ...updates };
  localStorage.setItem(COMPANY_SETTINGS_KEY, JSON.stringify(next));
  emitUpdate("tms-settings-updated");
  return next;
};

export const getPdfSettings = () => {
  try {
    const raw = localStorage.getItem(PDF_SETTINGS_KEY);
    if (!raw) {
      localStorage.setItem(PDF_SETTINGS_KEY, JSON.stringify(DEFAULT_PDF_SETTINGS));
      return DEFAULT_PDF_SETTINGS;
    }
    return { ...DEFAULT_PDF_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PDF_SETTINGS;
  }
};

export const updatePdfSettings = (updates) => {
  const next = { ...getPdfSettings(), ...updates };
  localStorage.setItem(PDF_SETTINGS_KEY, JSON.stringify(next));
  emitUpdate("tms-settings-updated");
  return next;
};

export const exportAllTmsBackup = () => {
  const payload = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith("tms_")) {
      try {
        payload[key] = JSON.parse(localStorage.getItem(key));
      } catch {
        payload[key] = localStorage.getItem(key);
      }
    }
  }
  return {
    exportedAt: new Date().toISOString(),
    app: "TransLogix TMS",
    data: payload,
  };
};

export const resetAllDemoData = () => {
  const keys = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith("tms_")) keys.push(k);
  }
  keys.forEach((k) => localStorage.removeItem(k));
  emitUpdate("tms-profile-updated");
  emitUpdate("tms-settings-updated");
};
