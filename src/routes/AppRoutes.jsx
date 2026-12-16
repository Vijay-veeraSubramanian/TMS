import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import MainLayout from "../layouts/MainLayout";

import Dashboard from "../pages/Dashboard/Dashboard";
import LR from "../pages/LR/LR";
import LRCreate from "../pages/LR/LRCreate";
import LROverview from "../pages/LR/LROverview";
import Trip from "../pages/Trip/Trip";
import TripOverview from "../pages/Trip/TripOverview";
import Vehicle from "../pages/Vehicle/Vehicle";
import Expenses from "../pages/Expenses/Expenses";
import Invoice from "../pages/Invoice/Invoice";
import Reports from "../pages/Reports/Reports";
import Settings from "../pages/Settings/Settings";
import TripCreate from "../pages/Trip/TripCreate";
import VehicleDetail from "../pages/Vehicle/VehicleDetail";
import Driver from "../pages/Driver/Driver";
import DriverOverview from "../pages/Driver/DriverOverview";
import CustomerVendor from "../pages/CustomerVendor/CustomerVendor";
import CustomerCreate from "../pages/CustomerVendor/CustomerCreate";
import VendorCreate from "../pages/CustomerVendor/VendorCreate";
import Accounts from "../pages/Accounts/Accounts";
import DriverApp from "../pages/DriverApp/DriverApp";
import Staff from "../pages/Staff/Staff";
import StaffCreate from "../pages/Staff/StaffCreate";
import StaffOverview from "../pages/Staff/StaffOverview";

/**
 * AppRoutes
 * Central routing configuration for the whole application.
 * All routes render inside MainLayout (Header + Sidebar + Footer),
 * with child pages swapped in via <Outlet /> in the layout.
 */
const AppRoutes = () => {
  return (
    <Routes>
      {/* Standalone Driver Mobile App Route (Full Phone Screen / Mobile View) */}
      <Route path="driver-app" element={<DriverApp />} />

      <Route path="/" element={<MainLayout />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />

        {/* Lorry Receipt (LR / Bilty) */}
        <Route path="lr" element={<LR />} />
        <Route path="lr/new" element={<LRCreate />} />
        <Route path="lr/:lrId" element={<LROverview />} />
        <Route path="lr/:lrId/edit" element={<LRCreate />} />

        {/* Trip Management */}
        <Route path="trips/new" element={<TripCreate />} />
        <Route path="trips/fleet" element={<Trip />} />
        <Route path="trips/broker" element={<Trip />} />
        <Route path="trips/:tripId" element={<TripOverview />} />
        <Route path="trips/:tripId/edit" element={<TripCreate />} />
        <Route path="broker-trips" element={<Trip />} />

        {/* Core modules */}
        <Route path="vehicles" element={<Vehicle />} />
        <Route path="vehicles/new" element={<Vehicle initialOpenCreate />} />
        <Route path="vehicles/:vehicleId" element={<VehicleDetail />} />
        <Route path="drivers" element={<Driver />} />
        <Route path="drivers/:driverId" element={<DriverOverview />} />
        <Route path="drivers/new" element={<Driver initialOpenCreate />} />
        <Route path="customers" element={<CustomerVendor />} />
        <Route path="vendors" element={<CustomerVendor />} />
        <Route path="addcustomervendor" element={<CustomerVendor />} />
        <Route path="customers/new" element={<CustomerVendor initialCreateTab="customer" />} />
        <Route path="vendors/new" element={<CustomerVendor initialCreateTab="vendor" />} />
        <Route path="customers/:customerId/edit" element={<CustomerCreate />} />
        <Route path="vendors/:vendorId/edit" element={<VendorCreate />} />

        {/* Expenses / Fuel / Toll */}
        <Route path="expenses" element={<Expenses />} />
        <Route path="truckexpenses" element={<Expenses />} />
        <Route path="tripexpenses" element={<Expenses />} />
        <Route path="otherexpenses" element={<Expenses />} />
        <Route path="expenses/fuel" element={<Expenses />} />
        <Route path="expenses/toll" element={<Expenses />} />
        <Route path="fuel" element={<Expenses />} />
        <Route path="fastag" element={<Expenses />} />

        {/* Finance */}
        <Route path="invoices" element={<Invoice />} />
        <Route path="invoice" element={<Invoice />} />
        <Route path="accounting" element={<Accounts />} />

        {/* Staff & HR */}
        <Route path="staff" element={<Staff />} />
        <Route path="staff/new" element={<StaffCreate />} />
        <Route path="staff/:staffId" element={<StaffOverview />} />
        <Route path="staff/:staffId/edit" element={<StaffCreate />} />

        {/* Reports & Settings */}
        <Route path="reports" element={<Reports />} />
        <Route path="settings" element={<Settings />} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>
    </Routes>
  );
};

export default AppRoutes;
