// src/utils/permissions.js
//
// Simple Admin / Office access-control layer for modules like Customer &
// Vendor management. This is intentionally lightweight and localStorage-
// backed for now — swap the internals for real auth/claims once the .NET
// API is wired up (see note below).
//
// IMPORTANT: this is a UI-only gate. It hides/disables buttons so Office
// users see the right experience, but it is NOT security. Anyone could
// bypass it by calling the API directly. The .NET backend must enforce
// the same rule server-side (e.g. an [Authorize(Policy = "...")] policy
// checked on every write endpoint) — never trust the frontend check alone
// for anything that touches real data.

const ROLE_KEY = "tms_user_role"; // "Admin" | "Office"
const PERMISSIONS_KEY = "tms_admin_permissions"; // set by Admin, e.g. in Settings

// Default permissions if nothing has been configured yet.
// Admin decides per module whether Office gets "ReadWrite" or "ReadOnly".
const DEFAULT_PERMISSIONS = {
  customerVendor: "ReadWrite",
};

export const getUserRole = () => localStorage.getItem(ROLE_KEY) || "Admin";

export const setUserRole = (role) => {
  localStorage.setItem(ROLE_KEY, role);
};

export const getModulePermissions = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem(PERMISSIONS_KEY));
    return parsed && typeof parsed === "object" ? { ...DEFAULT_PERMISSIONS, ...parsed } : DEFAULT_PERMISSIONS;
  } catch {
    return DEFAULT_PERMISSIONS;
  }
};

// Called from an Admin-only Settings screen, e.g.:
//   setModulePermission("customerVendor", "ReadOnly")
export const setModulePermission = (moduleKey, level) => {
  const current = getModulePermissions();
  const updated = { ...current, [moduleKey]: level };
  localStorage.setItem(PERMISSIONS_KEY, JSON.stringify(updated));
  return updated;
};

// Admin always has full access. Office access follows whatever the Admin
// configured for that module.
export const canWrite = (moduleKey) => {
  const role = getUserRole();
  if (role === "Admin") return true;
  const perms = getModulePermissions();
  return perms[moduleKey] === "ReadWrite";
};

export const isOffice = () => getUserRole() === "Office";
