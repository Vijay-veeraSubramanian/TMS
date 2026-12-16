import React, { useEffect, useMemo, useRef } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import Swal from "sweetalert2";
import { FiArrowLeft, FiChevronRight, FiSave } from "react-icons/fi";
import PageTitle from "../../components/PageTitle/PageTitle";
import EmptyState from "../../components/EmptyState/EmptyState";
import {
  BRANCHES,
  DEPARTMENTS,
  addStaff,
  getRoles,
  getStaffById,
  updateStaff,
} from "./staffStore";
import styles from "./Staff.module.css";

const EMPTY_DEFAULTS = {
  name: "",
  mobile: "",
  email: "",
  department: DEPARTMENTS[0],
  designation: "",
  branch: BRANCHES[0],
  role: "Dispatcher",
  joiningDate: new Date().toISOString().split("T")[0],
  employmentType: "Full-Time",
  status: "Active",
  basicPay: "",
  hra: "",
  allowances: "",
  grossSalary: "",
  pfDeduction: 0,
  paymentMode: "Bank (NEFT/IMPS)",
  bankAccount: "",
  ifsc: "",
  upiId: "",
  panNumber: "",
  aadharLast4: "",
  emergencyContact: "",
  address: "",
};

const StaffCreate = () => {
  const { staffId } = useParams();
  const isEdit = Boolean(staffId);
  const navigate = useNavigate();

  const existingStaff = useMemo(
    () => (isEdit ? getStaffById(staffId) : null),
    [isEdit, staffId]
  );

  const availableRoles = useMemo(() => {
    const list = getRoles();
    if (existingStaff?.role && !list.includes(existingStaff.role)) {
      return [...list, existingStaff.role];
    }
    return list;
  }, [existingStaff]);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: existingStaff ? { ...EMPTY_DEFAULTS, ...existingStaff } : EMPTY_DEFAULTS,
  });

  // Reset form ONLY when staffId changes, avoiding infinite re-render loops
  const loadedIdRef = useRef(isEdit ? staffId : null);
  useEffect(() => {
    if (isEdit && existingStaff && loadedIdRef.current !== staffId) {
      reset({ ...EMPTY_DEFAULTS, ...existingStaff });
      loadedIdRef.current = staffId;
    } else if (!isEdit && loadedIdRef.current !== null) {
      reset(EMPTY_DEFAULTS);
      loadedIdRef.current = null;
    }
  }, [isEdit, staffId, existingStaff, reset]);

  const basicPay = watch("basicPay");
  const hra = watch("hra");
  const allowances = watch("allowances");

  const prevBreakdownRef = useRef({
    basicPay: existingStaff?.basicPay ?? "",
    hra: existingStaff?.hra ?? "",
    allowances: existingStaff?.allowances ?? "",
  });

  useEffect(() => {
    const prev = prevBreakdownRef.current;
    const changed =
      prev.basicPay !== basicPay ||
      prev.hra !== hra ||
      prev.allowances !== allowances;

    if (!changed) return;

    prevBreakdownRef.current = { basicPay, hra, allowances };
    const sum =
      (Number(basicPay) || 0) + (Number(hra) || 0) + (Number(allowances) || 0);
    if (sum > 0) {
      setValue("grossSalary", sum, { shouldDirty: true });
    }
  }, [basicPay, hra, allowances, setValue]);

  const handleGoBack = () => {
    if (window.history.state && window.history.state.idx > 0) {
      navigate(-1);
    } else {
      navigate("/staff");
    }
  };

  if (isEdit && !existingStaff) {
    return (
      <div className={styles.page}>
        <div className={styles.toolbarCard}>
          <button
            type="button"
            className={styles.secondaryActionBtn}
            onClick={() => navigate("/staff")}
          >
            <FiArrowLeft size={14} /> Back to Staff
          </button>
        </div>
        <EmptyState
          title="Staff member not found"
          message={`Could not find employee record "${staffId}".`}
        />
      </div>
    );
  }

  const onSubmit = (formData) => {
    const payload = {
      ...formData,
      basicPay: Number(formData.basicPay) || 0,
      hra: Number(formData.hra) || 0,
      allowances: Number(formData.allowances) || 0,
      grossSalary: Number(formData.grossSalary) || 0,
      pfDeduction: Number(formData.pfDeduction) || 0,
    };

    if (isEdit) {
      updateStaff(staffId, payload);
      Swal.fire({
        icon: "success",
        title: "Staff Updated",
        text: `${payload.name} (${staffId}) details updated.`,
        confirmButtonColor: "var(--fg-sky-700)",
        timer: 1800,
        showConfirmButton: false,
      });
      navigate(`/staff/${staffId}`);
      return;
    }

    const created = addStaff(payload);
    Swal.fire({
      icon: "success",
      title: "Staff Registered",
      text: `${created.name} (${created.id}) added to Staff Directory.`,
      confirmButtonColor: "var(--fg-sky-700)",
      timer: 1800,
      showConfirmButton: false,
    });
    navigate("/staff");
  };

  return (
    <div className={styles.page}>
      <div className={styles.toolbarCard}>
        <div className={styles.breadcrumb}>
          <Link to="/staff">Staff Management</Link>
          <FiChevronRight size={14} />
          <span>{isEdit ? `Edit ${staffId}` : "Add New Staff"}</span>
        </div>

        <button
          type="button"
          className={styles.secondaryActionBtn}
          onClick={handleGoBack}
        >
          <FiArrowLeft size={14} /> Back
        </button>
      </div>

      <PageTitle
        title={isEdit ? `Edit Staff — ${existingStaff?.name || staffId}` : "Register New Staff Member"}
        subtitle="Configure profile, branch assignment, access role & monthly salary structure"
      />

      <form onSubmit={handleSubmit(onSubmit)} className={styles.formCard}>
        <div>
          <h4 className={styles.formSectionTitle}>1. Identity &amp; Role Assignment</h4>
          <div className={styles.formGrid}>
            <div className={styles.fieldGroup}>
              <label>Full Name *</label>
              <input
                type="text"
                {...register("name", { required: "Full name is required" })}
                placeholder="e.g. Karthik Subramanian"
              />
              {errors.name && (
                <span className={styles.fieldError}>{errors.name.message}</span>
              )}
            </div>

            <div className={styles.fieldGroup}>
              <label>Mobile Number *</label>
              <input
                type="tel"
                {...register("mobile", {
                  required: "Mobile number is required",
                  pattern: { value: /^[0-9]{10}$/, message: "Enter 10-digit mobile" },
                })}
                placeholder="10-digit mobile"
              />
              {errors.mobile && (
                <span className={styles.fieldError}>{errors.mobile.message}</span>
              )}
            </div>

            <div className={styles.fieldGroup}>
              <label>Email</label>
              <input
                type="email"
                {...register("email")}
                placeholder="name@company.in"
              />
            </div>

            <div className={styles.fieldGroup}>
              <label>Department *</label>
              <select {...register("department", { required: true })}>
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.fieldGroup}>
              <label>Designation *</label>
              <input
                type="text"
                {...register("designation", { required: "Designation is required" })}
                placeholder="e.g. Fleet Dispatcher"
              />
              {errors.designation && (
                <span className={styles.fieldError}>{errors.designation.message}</span>
              )}
            </div>

            <div className={styles.fieldGroup}>
              <label>Assigned Branch *</label>
              <select {...register("branch", { required: true })}>
                {BRANCHES.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.fieldGroup}>
              <label>ERP Access Role *</label>
              <select {...register("role", { required: true })}>
                {availableRoles.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.fieldGroup}>
              <label>Joining Date</label>
              <input type="date" {...register("joiningDate")} />
            </div>

            <div className={styles.fieldGroup}>
              <label>Status</label>
              <select {...register("status")}>
                <option value="Active">Active</option>
                <option value="On Leave">On Leave</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>
        </div>

        <div>
          <h4 className={styles.formSectionTitle}>2. Salary &amp; Bank Details</h4>
          <div className={styles.formGrid}>
            <div className={styles.fieldGroup}>
              <label>Basic Pay (₹)</label>
              <input type="number" min="0" {...register("basicPay")} placeholder="15000" />
            </div>
            <div className={styles.fieldGroup}>
              <label>HRA (₹)</label>
              <input type="number" min="0" {...register("hra")} placeholder="5000" />
            </div>
            <div className={styles.fieldGroup}>
              <label>Other Allowances (₹)</label>
              <input type="number" min="0" {...register("allowances")} placeholder="4000" />
            </div>
            <div className={styles.fieldGroup}>
              <label>Total Gross Salary (₹) *</label>
              <input
                type="number"
                min="0"
                {...register("grossSalary", { required: "Gross salary is required" })}
                placeholder="24000"
              />
              {errors.grossSalary && (
                <span className={styles.fieldError}>{errors.grossSalary.message}</span>
              )}
            </div>
            <div className={styles.fieldGroup}>
              <label>PF / Statutory Deduction (₹)</label>
              <input type="number" min="0" {...register("pfDeduction")} placeholder="1200" />
            </div>
            <div className={styles.fieldGroup}>
              <label>Salary Payment Mode</label>
              <select {...register("paymentMode")}>
                <option value="Bank (NEFT/IMPS)">Bank (NEFT/IMPS)</option>
                <option value="UPI / Bank">UPI / Bank</option>
                <option value="Cash">Cash</option>
              </select>
            </div>
            <div className={styles.fieldGroup}>
              <label>Bank Account No.</label>
              <input type="text" {...register("bankAccount")} placeholder="HDFC •••• 4412" />
            </div>
            <div className={styles.fieldGroup}>
              <label>IFSC Code</label>
              <input type="text" {...register("ifsc")} placeholder="HDFC0001204" />
            </div>
            <div className={styles.fieldGroup}>
              <label>UPI ID</label>
              <input type="text" {...register("upiId")} placeholder="name@okbank" />
            </div>
          </div>
        </div>

        <div>
          <h4 className={styles.formSectionTitle}>3. KYC &amp; Contact</h4>
          <div className={styles.formGrid}>
            <div className={styles.fieldGroup}>
              <label>PAN Number</label>
              <input type="text" {...register("panNumber")} placeholder="ABCDE1234F" />
            </div>
            <div className={styles.fieldGroup}>
              <label>Aadhaar (Last 4 Digits)</label>
              <input type="text" maxLength={4} {...register("aadharLast4")} placeholder="7821" />
            </div>
            <div className={styles.fieldGroup}>
              <label>Emergency Contact</label>
              <input type="tel" {...register("emergencyContact")} placeholder="9840000000" />
            </div>
            <div className={styles.fieldGroup} style={{ gridColumn: "1 / -1" }}>
              <label>Residential Address</label>
              <textarea rows={2} {...register("address")} placeholder="Full address" />
            </div>
          </div>
        </div>

        <div className={styles.formActions}>
          <button
            type="button"
            className={styles.secondaryActionBtn}
            onClick={handleGoBack}
          >
            Cancel
          </button>
          <button type="submit" className={styles.primaryActionBtn}>
            <FiSave size={15} /> {isEdit ? "Save Changes" : "Register Staff"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default StaffCreate;
