# TransLogix TMS — Application Flow & Architecture

## Overview

**TransLogix TMS** is a React 19 + Vite single-page application built with `react-router-dom` v7. It is a Transport Management System (TMS) for managing fleet trips, drivers, vehicles, customers, vendors, invoices, expenses, and reports.

---

## 1. Entry Point & Bootstrapping

```
main.jsx
 └── StrictMode
      └── BrowserRouter (react-router-dom)
           └── App.jsx
                └── AppRoutes.jsx
                     └── Routes
                          ├── "/" → MainLayout (layout shell)
                          │    └── Outlet → routed page components
                          └── "*" → fallback → /dashboard
```

**Files:**
- `src/main.jsx` — React root mount, wraps everything in `BrowserRouter`
- `src/App.jsx` — Thin root component, renders `<AppRoutes />`
- `src/routes/AppRoutes.jsx` — Central routing configuration (all routes defined here)

---

## 2. Application Shell — MainLayout

Every authenticated page renders inside `MainLayout`, which provides the persistent chrome:

```
MainLayout
 ├── Header          (sticky top bar: brand, search, notifications, theme toggle, profile)
 ├── Sidebar         (collapsible left nav with grouped menu items)
 ├── Content Area    (<Outlet /> renders the active page)
 └── Footer
```

**Files:**
- `src/layouts/MainLayout.jsx`
- `src/components/Header/Header.jsx`
- `src/components/Sidebar/Sidebar.jsx`
- `src/components/Footer/Footer.jsx`

---

## 3. Route Map

```
/ (root)
 ├── /dashboard                          → Dashboard
 │
 ├── /trips/new                           → TripCreate (New Trip form)
 ├── /trips/fleet                         → Trip (Own Vehicle Trip tab)
 ├── /trips/broker                        → Trip (Brokerage tab)
 ├── /broker-trips                        → Trip (alias)
 │
 ├── /vehicles                            → Vehicle
 ├── /drivers                             → Driver
 ├── /customers                           → Customer
 ├── /addcustomervendor                   → (sidebar link, Vendor/Customer page)
 ├── /vendors                             → Vendor
 │
 ├── /expenses                            → Expenses
 ├── /expenses/fuel                       → Expenses
 ├── /expenses/toll                       → Expenses
 ├── /fuel                                → Expenses
 ├── /fastag                              → Expenses
 │
 ├── /invoices                            → Invoice
 ├── /accounting                          → Invoice
 │
 ├── /reports                             → Reports
 └── /settings                            → Settings
```

**File:** `src/routes/AppRoutes.jsx`

---

## 4. Sidebar Navigation Structure

```
Dashboard
TRIP OPERATIONS
 ├── Trip Management                     → /trips/fleet
 ├── Invoices                            → /invoices
 ├── Expenses (expandable)
 │    ├── All Expenses                   → /expenses
 │    ├── Fuel                           → /expenses/fuel
 │    └── Toll                           → /expenses/toll
 └── Accounting                          → /accounting

FLEET & PARTNERS
 ├── Own Vehicles (expandable)
 │    ├── Vehicle Details                → /vehicles
 │    └── Driver Details                 → /drivers
 ├── Customers & Vendors                 → /addcustomervendor
 └── Vehicle Availability                → /vehicle-availability

SYSTEM
 ├── Reports                             → /reports
 └── Settings                            → /settings

[Logout]
```

**File:** `src/components/Sidebar/Sidebar.jsx`

---

## 5. Page / Module Breakdown

### 5.1 Dashboard (`src/pages/Dashboard/Dashboard.jsx`)

```
Dashboard
 ├── PageTitle
 ├── Stats Grid (4 KPI cards)
 │    ├── Active Trips
 │    ├── Total Drivers
 │    ├── Monthly Revenue
 │    └── Pending Invoices
 └── Recent Trips Table (ReportTable)
      └── 5 hardcoded dummy rows (placeholders for API)
```

### 5.2 Trip Management (`src/pages/Trip/`)

```
Trip (list page)
 ├── PageTitle
 │    └── "Add Trip" button → /trips/new
 ├── Tab Bar
 │    ├── Own Vehicle Trip
 │    └── Brokerage Vehicle Trip
 ├── ReportTable (filtered by active tab)
 │    └── Each row → "View" button
 │         └── TripOverviewPanel (slide-over)
 │                ├── Trip Summary
 │                ├── Send Details Card (WhatsApp / Email / Download)
 │                ├── LR & Invoices list
 │                │    └── InvoiceFormModal (create invoice)
 │                └── EmptyState (when no invoices)
 └── TripFormPanel (NOT in Trip.jsx — opened from TripCreate)

TripCreate (form page /trips/new)
 ├── TripFormPanel (slide-over, the actual form lives here)
 │    ├── Category Tabs: "Own truck" | "Brokerage / hired"
 │    ├── Form Fields
 │    │    ├── Customer, From, To
 │    │    ├── Vehicle + Driver (Own)  OR  Vendor + VendorVehicleNo (Brokerage)
 │    │    ├── Pickup datetime, Expected drop datetime
 │    │    ├── Freight, Advance
 │    │    └── Push to driver app toggle (Own only)
 │    ├── Route Insight (auto-calculated via routeCalculator)
 │    │    ├── Distance
 │    │    ├── Toll plazas / toll cost
 │    │    ├── Diesel price / L
 │    │    ├── Est. fuel cost
 │    │    └── Total est. expense
 │    └── Actions
 │         ├── Cancel
 │         ├── Save draft
 │         └── Continue → LR details
 └── (redirects to /trips/fleet after create)
```

### 5.3 Invoice Management (`src/pages/Invoice/`)

```
Invoice (list page)
 ├── PageTitle
 │    └── "Create Invoice" button
 ├── ReportTable
 │    └── Columns: ID, LR Number, Trip ID, Customer, Route, Driver/Vendor, Amount, Date, Status
 └── InvoiceFormModal (slide-over)
      └── Form to create invoice against a trip
```

### 5.4 Other Pages

| Page | Component | Notes |
|---|---|---|
| `/vehicles` | `Vehicle.jsx` | Vehicle management |
| `/drivers` | `Driver.jsx` | Driver management |
| `/customers` | `Customer.jsx` | Customer management |
| `/vendors` | `Vendor.jsx` | Vendor management |
| `/expenses` | `Expenses.jsx` | Placeholder page (fuel/toll/FASTag all alias here) |
| `/reports` | `Reports.jsx` | Placeholder page |
| `/settings` | `Settings.jsx` | Placeholder page |

**Placeholder pattern:** Most modules not yet implemented render `PlaceholderPage` with a title/subtitle.

---

## 6. Shared Components Tree

```
src/components/
 ├── Badge/Badge.jsx                 — Status / category chips
 ├── Buttons/Button.jsx             — Reusable button (primary, outline variants)
 ├── Card/Card.jsx                  — Generic card container
 ├── EmptyState/EmptyState.jsx      — Empty list / no-data illustration
 ├── Footer/Footer.jsx              — App footer
 ├── Header/Header.jsx              — Top header bar
 ├── Loader/Loader.jsx              — Loading spinner
 ├── PageTitle/PageTitle.jsx        — Section heading + subtitle + actions slot
 ├── PlaceholderPage/PlaceholderPage.jsx — Dev placeholder for WIP modules
 ├── SearchBar/SearchBar.jsx        — Search input (used inside ReportTable)
 └── Sidebar/Sidebar.jsx            — Collapsible left navigation

src/reporttable/ReportTable.jsx     — Feature-rich table with search, sort, pagination
```

---

## 7. Data Layer

### 7.1 API Client

```
src/api/api.jsx
 └── axios instance (api)
      ├── Base URL: import.meta.env.VITE_API_BASE_URL
      ├── Request interceptor → injects Bearer token from localStorage
      └── Response interceptor → centralized error handling
           ├── 401 → clear token + redirect to /login
           ├── 403 → Access Denied toast
           ├── 404 → log error
           ├── 500 → Server Error toast
           └── Network error toast
```

### 7.2 API Route Constants

All backend endpoints are centralized in `src/constants/apiRoutes.js` as the `API_ROUTES` object:

| Module | Endpoints |
|---|---|
| Auth | LOGIN, LOGOUT, REFRESH, PROFILE |
| Dashboard | SUMMARY, RECENT_TRIPS, REVENUE_CHART |
| Trips | LIST, DETAIL, CREATE, UPDATE, DELETE |
| Vehicles | LIST, DETAIL, CREATE, UPDATE, DELETE |
| Drivers | LIST, DETAIL, CREATE, UPDATE, DELETE |
| Customers | LIST, DETAIL, CREATE, UPDATE, DELETE |
| Vendors | LIST, DETAIL, CREATE, UPDATE, DELETE |
| Broker Trips | LIST, DETAIL, CREATE |
| Expenses | LIST, CREATE, DETAIL |
| Fuel | LIST, CREATE |
| Toll | LIST |
| FASTag | LIST, RECHARGE |
| Invoices | LIST, DETAIL, CREATE, UPDATE, DELETE, DOWNLOAD |
| Reports | TRIPS, REVENUE, EXPENSES |
| Settings | COMPANY, USERS |

### 7.3 Local Data Stores (Trip domain)

Trip data is currently localStorage-backed, with a clear migration path to real API calls:

```
src/pages/Trip/data/
 ├── tripStore.js          — getTrips(), addTrip() → localStorage (seed with DUMMY_TRIPS)
 ├── dummyTrips.js         — DUMMY_TRIPS array (6 sample rows)
 ├── tripMasterData.js     — Static master data: CUSTOMERS, VEHICLES, DRIVERS, VENDORS, CITIES
 └── invoiceStore.js       — getInvoices(), getInvoicesByTrip()
```

### 7.4 Utilities

```
src/pages/Trip/utils/
 ├── routeCalculator.js    — getRouteInsight(from, to, vehicle) → distance, toll, diesel, fuel cost
 └── shareUtils.js         — shareViaWhatsApp(), shareViaEmail(), downloadTripSummary()

src/utils/exportUtils.js   — Generic export utility (used by ReportTable)
```

---

## 8. Key User Flows

### Flow A: Create a New Trip (Own Truck)

```
User clicks "Add Trip" on Trip Management page
 └── Navigate to /trips/new
      └── TripCreate page renders
           └── TripFormPanel (slide-over opens automatically)
                ├── User selects "Own truck" tab
                ├── Fills: Customer, From, To, Vehicle, Driver
                │    └── Route insight auto-fetches (distance, toll, fuel estimate)
                ├── Fills: Pickup, Drop, Freight, Advance
                ├── Clicks "Save draft"  → stores to localStorage via tripStore.addTrip()
                │    OR
                └── Clicks "Continue → LR details" → stores trip, then
                     └── Navigate to /trips/fleet (Trip list)
                          └── TripOverviewPanel → user can create Invoice/LR from there
```

### Flow B: View Trip Details & Send to Customer

```
Trip Management page
 └── User clicks "View" on a trip row
      └── TripOverviewPanel opens (slide-over)
           ├── Shows trip summary
           ├── Send trip details card
           │    ├── WhatsApp → shareViaWhatsApp()
           │    ├── Email → shareViaEmail()
           │    └── Download → downloadTripSummary()
           └── LR & Invoices section
                ├── EmptyState (no invoices yet)
                │    └── "Create the first invoice" → InvoiceFormModal
                └── Invoice list
                     └── Each invoice: ID, LR Number, Date, Amount, Status
```

### Flow C: Create an Invoice

```
Invoice page (/invoices)
 └── User clicks "Create Invoice"
      └── InvoiceFormModal opens
           ├── Select trip
           ├── Enter LR number, date, amount, status
           ├── Auto-fills customer/route/driver from selected trip
           └── Save → persists to localStorage via invoiceStore
                └── Invoice list refreshes
```

### Flow D: Dashboard Overview

```
/dashboard
 └── Dashboard page
      ├── 4 KPI stat cards (Active Trips, Drivers, Revenue, Pending Invoices)
      │    └── Icons: FiTruck, FiUsers, FiDollarSign, FiFileText
      └── Recent Trips table
           └── 5 hardcoded rows → ReportTable with status badges
```

---

## 9. State Management Strategy

| Scope | Mechanism | Notes |
|---|---|---|
| Page-level UI state | `useState` | Tabs, modals, panels, form state |
| Form state | `react-hook-form` | `useForm`, `register`, `handleSubmit`, `watch`, `reset` |
| Trip list | `localStorage` via `tripStore.js` | Seeded with `dummyTrips.js` on first load |
| Invoice list | `localStorage` via `invoiceStore.js` | Linked to trips by `tripId` |
| Auth token | `localStorage` (`tms_auth_token`) | Injected by API interceptor |
| Theme toggle | `document.documentElement.classList` | Header dark/light mode |
| Sidebar collapsed | `useState` in MainLayout | Passed down to Sidebar |

---

## 10. Styling Architecture

```
src/styles/
 ├── global.css        — Global CSS resets / base styles
 ├── typography.css    — Font stack and text utilities
 └── variables.css     — CSS custom properties (colors, spacing, etc.)

Every component uses CSS Modules:
 ComponentName.jsx
 ComponentName.module.css
```

---

## 11. Third-Party Libraries Used

| Library | Version | Purpose |
|---|---|---|
| react | ^19.2.8 | UI library |
| react-dom | ^19.2.8 | DOM rendering |
| react-router-dom | ^7.11.0 | Client-side routing |
| axios | ^1.19.0 | HTTP client |
| react-hook-form | ^7.84.0 | Form state management |
| react-icons | ^5.7.0 | Icon library (Feather Icons) |
| dayjs | ^1.11.21 | Date formatting |
| recharts | ^3.10.1 | Charts (Dashboard — if wired up) |
| sweetalert2 | ^11.26.25 | Alert/prompt modals (API errors) |

---

## 12. Component Dependency Graph (Simplified)

```
AppRoutes
 └── MainLayout
      ├── Header
      │    ├── SearchBar (SearchBar.jsx)
      │    └── ... (inline dropdowns)
      ├── Sidebar
      │    └── NavLink (react-router-dom)
      └── <Outlet /> → one of:

           ├── Dashboard
           │    ├── PageTitle
           │    ├── Card
           │    └── ReportTable
           │         └── SearchBar
           │
           ├── Trip
           │    ├── PageTitle
           │    ├── Button
           │    ├── Badge
           │    ├── ReportTable
           │    └── TripOverviewPanel
           │         ├── Badge
           │         ├── EmptyState
           │         ├── InvoiceFormModal
           │         └── (share utils)
           │
           ├── TripCreate
           │    ├── TripFormPanel
           │    │    ├── Button
           │    │    ├── (react-hook-form)
           │    │    ├── (tripMasterData)
           │    │    └── (routeCalculator)
           │    └── (TripCreate.module.css)
           │
           ├── Invoice
           │    ├── PageTitle
           │    ├── Button
           │    ├── Badge
           │    ├── ReportTable
           │    └── InvoiceFormModal
           │
           ├── Vehicle, Driver, Customer, Vendor
           ├── Expenses → PlaceholderPage
           ├── Reports  → PlaceholderPage
           └── Settings → PlaceholderPage
```

---

## 13. File Tree (source)

```
src/
 ├── App.jsx
 ├── main.jsx
 ├── api/
 │    └── api.jsx                          # Axios instance + interceptors
 ├── constants/
 │    └── apiRoutes.js                     # Centralized backend endpoint constants
 ├── layouts/
 │    ├── MainLayout.jsx                   # App shell
 │    └── MainLayout.module.css
 ├── routes/
 │    └── AppRoutes.jsx                    # Route definitions
 ├── styles/
 │    ├── global.css
 │    ├── typography.css
 │    └── variables.css
 ├── utils/
 │    └── exportUtils.js                   # Export helper
 ├── components/
 │    ├── Badge/
 │    ├── Buttons/
 │    ├── Card/
 │    ├── EmptyState/
 │    ├── Footer/
 │    ├── Header/
 │    ├── Loader/
 │    ├── PageTitle/
 │    ├── PlaceholderPage/
 │    ├── SearchBar/
 │    └── Sidebar/
 ├── reporttable/
 │    ├── ReportTable.jsx
 │    └── ReportTable.module.css
 └── pages/
      ├── Dashboard/
      │    ├── Dashboard.jsx
      │    └── Dashboard.module.css
      ├── Trip/
      │    ├── Trip.jsx                    # Trip list (own + brokerage tabs)
      │    ├── TripCreate.jsx              # New trip form page
      │    ├── Trip.module.css
      │    ├── TripCreate.module.css
      │    ├── data/
      │    │    ├── tripStore.js           # localStorage CRUD for trips
      │    │    ├── dummyTrips.js          # Seed data
      │    │    ├── tripMasterData.js      # Static master data
      │    │    └── invoiceStore.js        # localStorage CRUD for invoices
      │    ├── components/
      │    │    ├── TripFormPanel.jsx      # Slide-over new trip form
      │    │    ├── TripFormPanel.module.css
      │    │    ├── TripOverviewPanel.jsx  # Slide-over trip detail + send card
      │    │    └── TripOverviewPanel.module.css
      │    └── utils/
      │         ├── routeCalculator.js     # Distance / toll / fuel estimation
      │         └── shareUtils.js          # WhatsApp / Email / Download
      ├── Invoice/
      │    ├── Invoice.jsx
      │    └── components/
      │         └── InvoiceFormModal.jsx
      ├── Expenses/
      │    └── Expenses.jsx                # Placeholder
      ├── Reports/
      │    └── Reports.jsx                 # Placeholder
      ├── Settings/
      │    └── Settings.jsx                # Placeholder
      ├── Vehicle/
      ├── Driver/
      ├── Customer/
      └── Vendor/
```

---

## 14. Current Implementation Status

| Module | Status | Notes |
|---|---|---|
| Dashboard | Partial | Static KPI cards + hardcoded recent trips |
| Trip Management | Functional | List with tabs, create form, overview panel, invoice creation |
| Invoices | Functional | List + create modal (linked to trips) |
| Expenses | Placeholder | All expense routes alias to same placeholder |
| Reports | Placeholder | — |
| Settings | Placeholder | — |
| Vehicles | Placeholder | — |
| Drivers | Placeholder | — |
| Customers | Placeholder | — |
| Vendors | Placeholder | — |

---

## 15. How to Add a New Feature Module

1. Create page component under `src/pages/<ModuleName>/<ModuleName>.jsx`
2. Add route in `src/routes/AppRoutes.jsx`
3. Add sidebar entry in `src/components/Sidebar/Sidebar.jsx` `NAV_SECTIONS` or `BOTTOM_ITEMS`
4. Add API endpoints to `src/constants/apiRoutes.js`
5. Use shared components: `PageTitle`, `ReportTable`, `Card`, `Badge`, `Button`
6. If it needs modals/panels, follow the slide-over pattern used by `TripFormPanel` and `TripOverviewPanel`

---

*Generated for developer onboarding. Last updated: 2026-08-11*
