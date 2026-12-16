// ==========================================================================
// API Route Constants
// Central place for every backend endpoint path used by the app.
// Keeps services/pages free of hard-coded URL strings.
// ==========================================================================

export const API_ROUTES = {
  // ---------- Auth ----------
  AUTH: {
    LOGIN: "/auth/login",
    LOGOUT: "/auth/logout",
    REFRESH: "/auth/refresh",
    PROFILE: "/auth/profile",
  },

  // ---------- Dashboard ----------
  DASHBOARD: {
    SUMMARY: "/dashboard/summary",
    RECENT_TRIPS: "/dashboard/recent-trips",
    REVENUE_CHART: "/dashboard/revenue-chart",
  },

  // ---------- Trip Management ----------
  TRIPS: {
    LIST: "/trips",
    DETAIL: (id) => `/trips/${id}`,
    CREATE: "/trips",
    UPDATE: (id) => `/trips/${id}`,
    DELETE: (id) => `/trips/${id}`,
  },

  // ---------- Vehicle Management ----------
  VEHICLES: {
    LIST: "/vehicles",
    DETAIL: (id) => `/vehicles/${id}`,
    CREATE: "/vehicles",
    UPDATE: (id) => `/vehicles/${id}`,
    DELETE: (id) => `/vehicles/${id}`,
  },

  // ---------- Driver Management ----------
  DRIVERS: {
    LIST: "/drivers",
    DETAIL: (id) => `/drivers/${id}`,
    CREATE: "/drivers",
    UPDATE: (id) => `/drivers/${id}`,
    DELETE: (id) => `/drivers/${id}`,
  },

  // ---------- Customer Management ----------
  CUSTOMERS: {
    LIST: "/customers",
    DETAIL: (id) => `/customers/${id}`,
    CREATE: "/customers",
    UPDATE: (id) => `/customers/${id}`,
    DELETE: (id) => `/customers/${id}`,
  },

  // ---------- Transport Vendor Management ----------
  VENDORS: {
    LIST: "/vendors",
    DETAIL: (id) => `/vendors/${id}`,
    CREATE: "/vendors",
    UPDATE: (id) => `/vendors/${id}`,
    DELETE: (id) => `/vendors/${id}`,
  },

  // ---------- Broker Trips ----------
  BROKER_TRIPS: {
    LIST: "/broker-trips",
    DETAIL: (id) => `/broker-trips/${id}`,
    CREATE: "/broker-trips",
  },

  // ---------- Expenses / Accounting ----------
  EXPENSES: {
    LIST: "/expenses",
    CREATE: "/expenses",
    DETAIL: (id) => `/expenses/${id}`,
  },

  // ---------- Fuel Management ----------
  FUEL: {
    LIST: "/fuel",
    CREATE: "/fuel",
  },

  // ---------- Toll / FASTag ----------
  TOLL: {
    LIST: "/toll",
  },
  FASTAG: {
    LIST: "/fastag",
    RECHARGE: "/fastag/recharge",
  },

  // ---------- Invoice Management ----------
  INVOICES: {
    LIST: "/invoices",
    DETAIL: (id) => `/invoices/${id}`,
    CREATE: "/invoices",
    UPDATE: (id) => `/invoices/${id}`,
    DELETE: (id) => `/invoices/${id}`,
    DOWNLOAD: (id) => `/invoices/${id}/download`,
  },

  // ---------- Reports ----------
  REPORTS: {
    TRIPS: "/reports/trips",
    REVENUE: "/reports/revenue",
    EXPENSES: "/reports/expenses",
  },

  // ---------- Staff Management ----------
  STAFF: {
    LIST: "/staff",
    DETAIL: (id) => `/staff/${id}`,
    CREATE: "/staff",
    UPDATE: (id) => `/staff/${id}`,
    DELETE: (id) => `/staff/${id}`,
    ATTENDANCE: "/staff/attendance",
    PAYROLL: "/staff/payroll",
  },

  // ---------- Settings ----------
  SETTINGS: {
    COMPANY: "/settings/company",
    USERS: "/settings/users",
  },
};

export default API_ROUTES;
