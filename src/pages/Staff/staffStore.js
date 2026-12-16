/**
 * Staff Management Store (localStorage-backed)
 * Manages Staff Directory, Role & Module Permissions (RBAC),
 * Daily Attendance, Salary Advances, and Monthly Payroll Runs.
 *
 * Automatically syncs paid Salaries and Staff Advances into expenseStore
 * (`scope: "Other"`) so Income & P&L Reports stay accurate without double entry.
 */

import dayjs from "dayjs";
import { addExpense } from "../../services/expenseStore";

const STAFF_KEY = "tms_staff_members";
const ROLES_KEY = "tms_staff_role_permissions";
const ATTENDANCE_KEY = "tms_staff_attendance";
const ADVANCES_KEY = "tms_staff_advances";
const PAYROLL_KEY = "tms_staff_payroll";

export const DEPARTMENTS = [
  "Operations / Dispatch",
  "Accounts & Billing",
  "Fleet & Maintenance",
  "Yard / Loading",
  "Administration",
];

export const BRANCHES = [
  "Wheel Truckerz — Chennai",
  "Coimbatore Hub",
  "Bengaluru Hub",
  "Salem Branch",
];

export const ROLES = [
  "Super Admin",
  "Branch Manager",
  "Dispatcher",
  "Accountant",
  "Yard Supervisor",
  "Viewer",
];

export const DEFAULT_ROLES = [...ROLES];

export const PERMISSION_MODULES = [
  { key: "lr", label: "LR / Bilty" },
  { key: "trips", label: "Trip Management" },
  { key: "invoices", label: "Invoices & Billing" },
  { key: "expenses", label: "Expenses" },
  { key: "accounting", label: "Accounting & Ledgers" },
  { key: "reports", label: "Reports & GST" },
  { key: "staff", label: "Staff & Payroll" },
];

export const DEFAULT_ROLE_PERMISSIONS = {
  "Super Admin": {
    lr: { view: true, create: true, edit: true, approve: true },
    trips: { view: true, create: true, edit: true, approve: true },
    invoices: { view: true, create: true, edit: true, approve: true },
    expenses: { view: true, create: true, edit: true, approve: true },
    accounting: { view: true, create: true, edit: true, approve: true },
    reports: { view: true, create: true, edit: true, approve: true },
    staff: { view: true, create: true, edit: true, approve: true },
  },
  "Branch Manager": {
    lr: { view: true, create: true, edit: true, approve: true },
    trips: { view: true, create: true, edit: true, approve: true },
    invoices: { view: true, create: true, edit: true, approve: false },
    expenses: { view: true, create: true, edit: true, approve: true },
    accounting: { view: true, create: true, edit: false, approve: false },
    reports: { view: true, create: false, edit: false, approve: true },
    staff: { view: true, create: true, edit: true, approve: false },
  },
  Dispatcher: {
    lr: { view: true, create: true, edit: true, approve: false },
    trips: { view: true, create: true, edit: true, approve: false },
    invoices: { view: true, create: false, edit: false, approve: false },
    expenses: { view: true, create: true, edit: false, approve: false },
    accounting: { view: false, create: false, edit: false, approve: false },
    reports: { view: true, create: false, edit: false, approve: false },
    staff: { view: false, create: false, edit: false, approve: false },
  },
  Accountant: {
    lr: { view: true, create: false, edit: false, approve: false },
    trips: { view: true, create: false, edit: false, approve: false },
    invoices: { view: true, create: true, edit: true, approve: true },
    expenses: { view: true, create: true, edit: true, approve: true },
    accounting: { view: true, create: true, edit: true, approve: true },
    reports: { view: true, create: true, edit: false, approve: true },
    staff: { view: true, create: false, edit: false, approve: true },
  },
  "Yard Supervisor": {
    lr: { view: true, create: true, edit: false, approve: false },
    trips: { view: true, create: false, edit: true, approve: false },
    invoices: { view: false, create: false, edit: false, approve: false },
    expenses: { view: true, create: true, edit: false, approve: false },
    accounting: { view: false, create: false, edit: false, approve: false },
    reports: { view: false, create: false, edit: false, approve: false },
    staff: { view: true, create: false, edit: false, approve: false },
  },
  Viewer: {
    lr: { view: true, create: false, edit: false, approve: false },
    trips: { view: true, create: false, edit: false, approve: false },
    invoices: { view: true, create: false, edit: false, approve: false },
    expenses: { view: true, create: false, edit: false, approve: false },
    accounting: { view: true, create: false, edit: false, approve: false },
    reports: { view: true, create: false, edit: false, approve: false },
    staff: { view: false, create: false, edit: false, approve: false },
  },
};

export const DUMMY_STAFF = [
  {
    id: "STF-1001",
    name: "Karthik Subramanian",
    mobile: "9840112233",
    email: "karthik@wheeltruckerz.in",
    department: "Operations / Dispatch",
    designation: "Branch Operations Manager",
    branch: "Wheel Truckerz — Chennai",
    role: "Branch Manager",
    joiningDate: "2023-04-10",
    employmentType: "Full-Time",
    grossSalary: 45000,
    basicPay: 28000,
    hra: 10000,
    allowances: 7000,
    pfDeduction: 1800,
    paymentMode: "Bank (NEFT/IMPS)",
    bankAccount: "HDFC •••• 4412",
    ifsc: "HDFC0001204",
    upiId: "karthik.tms@okhdfcbank",
    panNumber: "ABCDE1234F",
    aadharLast4: "7821",
    emergencyContact: "9840112200",
    address: "24, Anna Nagar West, Chennai, TN 600040",
    status: "Active",
  },
  {
    id: "STF-1002",
    name: "Priya Natarajan",
    mobile: "9840223344",
    email: "priya.accounts@wheeltruckerz.in",
    department: "Accounts & Billing",
    designation: "Senior Accounts Executive",
    branch: "Wheel Truckerz — Chennai",
    role: "Accountant",
    joiningDate: "2023-08-01",
    employmentType: "Full-Time",
    grossSalary: 32000,
    basicPay: 20000,
    hra: 8000,
    allowances: 4000,
    pfDeduction: 1500,
    paymentMode: "Bank (NEFT/IMPS)",
    bankAccount: "ICICI •••• 9901",
    ifsc: "ICIC0000342",
    upiId: "priya.acc@okicici",
    panNumber: "FGHIJ5678K",
    aadharLast4: "4419",
    emergencyContact: "9840223399",
    address: "12, T. Nagar, Chennai, TN 600017",
    status: "Active",
  },
  {
    id: "STF-1003",
    name: "Vignesh Kumar",
    mobile: "9790334455",
    email: "vignesh.dispatch@wheeltruckerz.in",
    department: "Operations / Dispatch",
    designation: "Fleet & Trip Dispatcher",
    branch: "Wheel Truckerz — Chennai",
    role: "Dispatcher",
    joiningDate: "2024-02-15",
    employmentType: "Full-Time",
    grossSalary: 24000,
    basicPay: 15000,
    hra: 5000,
    allowances: 4000,
    pfDeduction: 1200,
    paymentMode: "UPI / Bank",
    bankAccount: "SBI •••• 1188",
    ifsc: "SBIN0004421",
    upiId: "vignesh@oksbi",
    panNumber: "KLMNO9012P",
    aadharLast4: "9032",
    emergencyContact: "9790334400",
    address: "88, Madhavaram High Rd, Chennai, TN 600060",
    status: "Active",
  },
  {
    id: "STF-1004",
    name: "Senthil Nathan",
    mobile: "9443445566",
    email: "senthil.yard@wheeltruckerz.in",
    department: "Yard / Loading",
    designation: "Yard & Loading Supervisor",
    branch: "Coimbatore Hub",
    role: "Yard Supervisor",
    joiningDate: "2024-06-01",
    employmentType: "Full-Time",
    grossSalary: 19500,
    basicPay: 13000,
    hra: 4000,
    allowances: 2500,
    pfDeduction: 900,
    paymentMode: "Bank (NEFT/IMPS)",
    bankAccount: "IOB •••• 7731",
    ifsc: "IOBA0000192",
    upiId: "senthil.cbe@ybl",
    panNumber: "PQRST3456L",
    aadharLast4: "6120",
    emergencyContact: "9443445511",
    address: "19, Peelamedu Goods Yard Rd, Coimbatore, TN 641004",
    status: "Active",
  },
  {
    id: "STF-1005",
    name: "Meena Lakshmi",
    mobile: "9940556677",
    email: "meena.billing@wheeltruckerz.in",
    department: "Accounts & Billing",
    designation: "LR & Billing Coordinator",
    branch: "Wheel Truckerz — Chennai",
    role: "Accountant",
    joiningDate: "2025-01-12",
    employmentType: "Full-Time",
    grossSalary: 22000,
    basicPay: 14000,
    hra: 5000,
    allowances: 3000,
    pfDeduction: 1000,
    paymentMode: "Bank (NEFT/IMPS)",
    bankAccount: "Axis •••• 3310",
    ifsc: "UTIB0000488",
    upiId: "meena@okaxis",
    panNumber: "UVWXY7890M",
    aadharLast4: "2284",
    emergencyContact: "9940556611",
    address: "5, Guindy Industrial Estate, Chennai, TN 600032",
    status: "On Leave",
  },
];

const SEED_ADVANCES = [
  {
    id: "SADV-1001",
    staffId: "STF-1003",
    staffName: "Vignesh Kumar",
    date: "2026-11-18",
    amount: 3000,
    recoveredAmount: 0,
    balance: 3000,
    paymentMode: "UPI",
    notes: "Medical / festival advance — recover in month-end payroll",
    expenseId: null,
  },
];

const SEED_PAYROLL = [
  {
    id: "PAY-2026-11-STF-1001",
    monthKey: "2026-11",
    staffId: "STF-1001",
    staffName: "Karthik Subramanian",
    department: "Operations / Dispatch",
    branch: "Wheel Truckerz — Chennai",
    grossSalary: 45000,
    workingDays: 30,
    lopDays: 0,
    lopDeduction: 0,
    advanceRecovery: 0,
    statutoryDeduction: 1800,
    netPayable: 43200,
    status: "Paid",
    paidDate: "2026-11-30",
    paymentMode: "Bank (NEFT/IMPS)",
    expenseId: null,
  },
  {
    id: "PAY-2026-11-STF-1002",
    monthKey: "2026-11",
    staffId: "STF-1002",
    staffName: "Priya Natarajan",
    department: "Accounts & Billing",
    branch: "Wheel Truckerz — Chennai",
    grossSalary: 32000,
    workingDays: 30,
    lopDays: 0,
    lopDeduction: 0,
    advanceRecovery: 0,
    statutoryDeduction: 1500,
    netPayable: 30500,
    status: "Paid",
    paidDate: "2026-11-30",
    paymentMode: "Bank (NEFT/IMPS)",
    expenseId: null,
  },
];

const readJson = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
    localStorage.setItem(key, JSON.stringify(fallback));
    return fallback;
  } catch {
    return fallback;
  }
};

const writeJson = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error(`staffStore: failed to write ${key}`, err);
  }
};

// ============================================================================
// STAFF DIRECTORY CRUD
// ============================================================================
export const getStaff = () => readJson(STAFF_KEY, DUMMY_STAFF);

export const getStaffById = (staffId) =>
  getStaff().find((s) => s.id === staffId) || null;

export const generateNextStaffId = () => {
  const list = getStaff();
  const maxNum = list.reduce((max, s) => {
    const m = String(s.id || "").match(/(\d+)$/);
    const n = m ? Number(m[1]) : 1000;
    return Math.max(max, n);
  }, 1000);
  return `STF-${maxNum + 1}`;
};

export const addStaff = (staffData) => {
  const list = getStaff();
  const newStaff = {
    id: staffData.id || generateNextStaffId(),
    status: "Active",
    ...staffData,
  };
  const updated = [newStaff, ...list];
  writeJson(STAFF_KEY, updated);
  return newStaff;
};

export const updateStaff = (staffId, updates) => {
  const list = getStaff();
  const updated = list.map((s) =>
    s.id === staffId ? { ...s, ...updates, id: staffId } : s
  );
  writeJson(STAFF_KEY, updated);
  return updated.find((s) => s.id === staffId) || null;
};

export const deleteStaff = (staffId) => {
  const list = getStaff();
  const updated = list.filter((s) => s.id !== staffId);
  writeJson(STAFF_KEY, updated);
  return true;
};

export const getStaffStats = (staffList = getStaff()) => ({
  total: staffList.length,
  active: staffList.filter((s) => s.status === "Active").length,
  onLeave: staffList.filter((s) => s.status === "On Leave").length,
  inactive: staffList.filter((s) => s.status === "Inactive").length,
  monthlyPayrollLiability: staffList
    .filter((s) => s.status !== "Inactive")
    .reduce((sum, s) => sum + (Number(s.grossSalary) || 0), 0),
});

// ============================================================================
// ROLE & MODULE PERMISSIONS (RBAC)
// ============================================================================
export const getRolePermissions = () => readJson(ROLES_KEY, DEFAULT_ROLE_PERMISSIONS);

export const getRoles = () => {
  const matrix = getRolePermissions();
  const customRoles = Object.keys(matrix).filter((r) => !DEFAULT_ROLES.includes(r));
  return [...DEFAULT_ROLES, ...customRoles];
};

export const createCustomRole = (roleName, copyFromRole = "") => {
  const trimmed = (roleName || "").trim();
  if (!trimmed) {
    return { ok: false, error: "Role name is required." };
  }
  const matrix = getRolePermissions();
  const exists = Object.keys(matrix).some(
    (r) => r.toLowerCase() === trimmed.toLowerCase()
  );
  if (exists) {
    return { ok: false, error: `Role "${trimmed}" already exists.` };
  }

  const template = {};
  const source = copyFromRole && matrix[copyFromRole] ? matrix[copyFromRole] : null;
  PERMISSION_MODULES.forEach((mod) => {
    template[mod.key] = source?.[mod.key]
      ? { ...source[mod.key] }
      : { view: false, create: false, edit: false, approve: false };
  });

  const updated = { ...matrix, [trimmed]: template };
  writeJson(ROLES_KEY, updated);
  return { ok: true, roleName: trimmed, matrix: updated, roles: getRoles() };
};

export const deleteCustomRole = (roleName) => {
  if (DEFAULT_ROLES.includes(roleName)) {
    return { ok: false, error: "Built-in roles cannot be deleted." };
  }
  const assignedCount = getStaff().filter((s) => s.role === roleName).length;
  if (assignedCount > 0) {
    return {
      ok: false,
      error: `Cannot delete "${roleName}" because ${assignedCount} staff member(s) are assigned to it.`,
    };
  }
  const matrix = getRolePermissions();
  const updated = { ...matrix };
  delete updated[roleName];
  writeJson(ROLES_KEY, updated);
  return { ok: true, matrix: updated, roles: getRoles() };
};

export const updateRolePermission = (role, moduleKey, actionKey, value) => {
  const matrix = getRolePermissions();
  const updated = {
    ...matrix,
    [role]: {
      ...(matrix[role] || {}),
      [moduleKey]: {
        ...(matrix[role]?.[moduleKey] || {}),
        [actionKey]: Boolean(value),
      },
    },
  };
  writeJson(ROLES_KEY, updated);
  return updated;
};

export const resetRolePermissions = () => {
  writeJson(ROLES_KEY, DEFAULT_ROLE_PERMISSIONS);
  return DEFAULT_ROLE_PERMISSIONS;
};

// ============================================================================
// DAILY ATTENDANCE & LEAVE TRACKER
// ============================================================================
export const getAttendanceLogs = () => readJson(ATTENDANCE_KEY, []);

export const markStaffAttendance = ({
  date,
  staffId,
  status, // "Present" | "Half Day" | "Leave" | "Absent"
  shift = "Day",
  notes = "",
}) => {
  const logs = getAttendanceLogs();
  const id = `${date}_${staffId}`;
  const entry = { id, date, staffId, status, shift, notes };
  const idx = logs.findIndex((l) => l.id === id);
  const updated =
    idx >= 0 ? logs.map((l) => (l.id === id ? entry : l)) : [entry, ...logs];
  writeJson(ATTENDANCE_KEY, updated);
  return entry;
};

export const markAllPresentForDate = (date) => {
  const activeStaff = getStaff().filter((s) => s.status !== "Inactive");
  activeStaff.forEach((s) => {
    markStaffAttendance({
      date,
      staffId: s.id,
      status: s.status === "On Leave" ? "Leave" : "Present",
      shift: "Day",
    });
  });
  return getAttendanceLogs();
};

export const getMonthlyAttendanceSummary = (staffId, monthKey) => {
  const logs = getAttendanceLogs().filter(
    (l) => l.staffId === staffId && l.date?.startsWith(monthKey)
  );
  const workingDays = dayjs(`${monthKey}-01`).daysInMonth() || 30;
  let present = 0;
  let halfDay = 0;
  let leave = 0;
  let absent = 0;

  logs.forEach((l) => {
    if (l.status === "Present") present += 1;
    else if (l.status === "Half Day") halfDay += 1;
    else if (l.status === "Leave") leave += 1;
    else if (l.status === "Absent") absent += 1;
  });

  const lopDays = absent + halfDay * 0.5;
  return {
    workingDays,
    markedDays: logs.length,
    present,
    halfDay,
    leave,
    absent,
    lopDays,
  };
};

// ============================================================================
// STAFF ADVANCES & PAYROLL (AUTO-SYNCED TO EXPENSE STORE)
// ============================================================================
export const getStaffAdvances = () => readJson(ADVANCES_KEY, SEED_ADVANCES);

export const getPendingAdvanceBalance = (staffId) =>
  getStaffAdvances()
    .filter((a) => a.staffId === staffId && (Number(a.balance) || 0) > 0)
    .reduce((sum, a) => sum + (Number(a.balance) || 0), 0);

export const recordStaffAdvance = ({
  staffId,
  amount,
  date,
  paymentMode = "UPI",
  bankAccountId = null,
  bankAccountName = "",
  notes = "",
}) => {
  const staff = getStaffById(staffId);
  if (!staff) return null;

  const numAmount = Number(amount) || 0;
  if (numAmount <= 0) return null;

  const expDate = date || dayjs().format("YYYY-MM-DD");

  // Sync directly into Expenses (scope: Other) so P&L & Cashflow stay live
  const exp = addExpense({
    scope: "Other",
    tripId: null,
    vehicleNo: null,
    category: "Staff Advance",
    date: expDate,
    amount: numAmount,
    paymentMode,
    bankAccountId: bankAccountId || null,
    bankAccountName: bankAccountName || "",
    paidTo: `${staff.name} (${staff.id})`,
    notes: notes || `Staff salary advance paid to ${staff.name}`,
    source: "Staff Payroll",
  });

  const advances = getStaffAdvances();
  const newAdv = {
    id: `SADV-${Date.now().toString().slice(-5)}`,
    staffId: staff.id,
    staffName: staff.name,
    date: expDate,
    amount: numAmount,
    recoveredAmount: 0,
    balance: numAmount,
    paymentMode,
    bankAccountId: bankAccountId || null,
    bankAccountName: bankAccountName || "",
    notes: notes || "Staff salary advance",
    expenseId: exp?.id || null,
  };
  writeJson(ADVANCES_KEY, [newAdv, ...advances]);
  return newAdv;
};

export const getPayrollRuns = () => readJson(PAYROLL_KEY, SEED_PAYROLL);

export const generateMonthlyPayroll = (monthKey) => {
  const staffList = getStaff().filter((s) => s.status !== "Inactive");
  const existing = getPayrollRuns();
  const generated = [...existing];

  staffList.forEach((s) => {
    const id = `PAY-${monthKey}-${s.id}`;
    if (generated.some((p) => p.id === id)) return;

    const gross = Number(s.grossSalary) || 0;
    const att = getMonthlyAttendanceSummary(s.id, monthKey);
    const perDay = att.workingDays > 0 ? gross / att.workingDays : 0;
    const lopDeduction = Math.round(perDay * att.lopDays);
    const statutoryDeduction = Number(s.pfDeduction) || 0;
    const openAdvance = getPendingAdvanceBalance(s.id);
    const maxRecoverable = Math.max(gross - lopDeduction - statutoryDeduction, 0);
    const advanceRecovery = Math.min(openAdvance, maxRecoverable);
    const netPayable = Math.max(
      gross - lopDeduction - statutoryDeduction - advanceRecovery,
      0
    );

    generated.unshift({
      id,
      monthKey,
      staffId: s.id,
      staffName: s.name,
      department: s.department,
      branch: s.branch,
      grossSalary: gross,
      workingDays: att.workingDays,
      lopDays: att.lopDays,
      lopDeduction,
      advanceRecovery,
      statutoryDeduction,
      netPayable,
      status: "Pending",
      paidDate: "",
      paymentMode: s.paymentMode || "Bank (NEFT/IMPS)",
      expenseId: null,
    });
  });

  writeJson(PAYROLL_KEY, generated);
  return generated.filter((p) => p.monthKey === monthKey);
};

export const markPayrollPaid = (
  payrollId,
  { paymentMode, paidDate, bankAccountId = null, bankAccountName = "" } = {}
) => {
  const runs = getPayrollRuns();
  const target = runs.find((r) => r.id === payrollId);
  if (!target || target.status === "Paid") return target || null;

  const payDate = paidDate || dayjs().format("YYYY-MM-DD");
  const mode = paymentMode || target.paymentMode || "Bank (NEFT/IMPS)";

  // 1. Recover open advances up to target.advanceRecovery
  let remainingToRecover = Number(target.advanceRecovery) || 0;
  if (remainingToRecover > 0) {
    const advances = getStaffAdvances();
    const updatedAdv = advances.map((adv) => {
      if (adv.staffId !== target.staffId || adv.balance <= 0 || remainingToRecover <= 0) {
        return adv;
      }
      const deduct = Math.min(adv.balance, remainingToRecover);
      remainingToRecover -= deduct;
      return {
        ...adv,
        recoveredAmount: (Number(adv.recoveredAmount) || 0) + deduct,
        balance: Math.max((Number(adv.balance) || 0) - deduct, 0),
      };
    });
    writeJson(ADVANCES_KEY, updatedAdv);
  }

  // 2. Push Staff Salary Expense into expenseStore so Reports/Accounting stay synced
  const exp = addExpense({
    scope: "Other",
    tripId: null,
    vehicleNo: null,
    category: "Staff Salary",
    date: payDate,
    amount: Number(target.netPayable) || 0,
    paymentMode: mode,
    bankAccountId: bankAccountId || null,
    bankAccountName: bankAccountName || "",
    paidTo: `${target.staffName} (${target.staffId})`,
    notes: `${dayjs(`${target.monthKey}-01`).format("MMM YYYY")} Salary Payout (Gross ₹${target.grossSalary.toLocaleString("en-IN")})`,
    source: "Staff Payroll",
  });

  const updatedRuns = runs.map((r) =>
    r.id === payrollId
      ? {
          ...r,
          status: "Paid",
          paidDate: payDate,
          paymentMode: mode,
          bankAccountId: bankAccountId || null,
          bankAccountName: bankAccountName || "",
          expenseId: exp?.id || null,
        }
      : r
  );
  writeJson(PAYROLL_KEY, updatedRuns);
  return updatedRuns.find((r) => r.id === payrollId) || null;
};
