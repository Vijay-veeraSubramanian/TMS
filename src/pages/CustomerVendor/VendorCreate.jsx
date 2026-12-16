import React from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useForm, useFieldArray } from "react-hook-form";
import Swal from "sweetalert2";
import { FiChevronRight, FiPlus, FiTrash2 } from "react-icons/fi";
import EmptyState from "../../components/EmptyState/EmptyState";
import { addVendor, updateVendor, getVendorById, generateVendorId } from "./vendorStore";
import { canWrite } from "./permissions";
import styles from "./PartyForm.module.css";

const PAN_PATTERN = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const GST_PATTERN = /^[0-9]{2}[A-Z0-9]{13}$/;

/**
 * VendorCreate
 * Add / Edit Vendor (lorry owner) form — one component handles both.
 * Reached as /vendors/new (add) or /vendors/:vendorId/edit (edit, from the
 * Edit button on CustomerVendor.jsx's ReportTable row). Same shape as
 * CustomerCreate — company, contact, PAN/GST, bank details — but no
 * location capture, plus a dynamic multi-vehicle list.
 */
const VendorCreate = () => {
  const navigate = useNavigate();
  const { vendorId } = useParams();
  const isEditMode = Boolean(vendorId);
  const existing = isEditMode ? getVendorById(vendorId) : null;
  const hasWriteAccess = canWrite("customerVendor");

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      companyName: existing?.companyName || "",
      contactPerson: existing?.contactPerson || "",
      phone: existing?.phone || "",
      altPhone: existing?.altPhone || "",
      email: existing?.email || "",
      address: existing?.address || "",
      pan: existing?.pan || "",
      gst: existing?.gst || "",
      bankName: existing?.bank?.bankName || "",
      accountHolderName: existing?.bank?.accountHolderName || "",
      accountNumber: existing?.bank?.accountNumber || "",
      ifscCode: existing?.bank?.ifscCode || "",
      vehicles:
        existing?.vehicles && existing.vehicles.length > 0
          ? existing.vehicles.map((v) => ({
              vehicleNo: v.vehicleNo,
              capacityTons: String(v.capacityTons),
            }))
          : [{ vehicleNo: "", capacityTons: "" }],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "vehicles" });

  const onSubmit = (data) => {
    const vehicles = data.vehicles
      .filter((v) => v.vehicleNo.trim())
      .map((v) => ({
        vehicleNo: v.vehicleNo.toUpperCase(),
        capacityTons: Number(v.capacityTons) || 0,
      }));

    const vendorPayload = {
      companyName: data.companyName,
      contactPerson: data.contactPerson,
      phone: data.phone,
      altPhone: data.altPhone,
      email: data.email,
      address: data.address,
      pan: data.pan.toUpperCase(),
      gst: data.gst.toUpperCase(),
      bank: {
        bankName: data.bankName,
        accountHolderName: data.accountHolderName,
        accountNumber: data.accountNumber,
        ifscCode: data.ifscCode.toUpperCase(),
      },
      vehicles,
      // Kept in sync with vehicles[0] for any older code still reading a
      // single vehicleNo/capacityTons off a vendor record.
      vehicleNo: vehicles[0]?.vehicleNo || "",
      capacityTons: vehicles[0]?.capacityTons || 0,
    };

    if (isEditMode) {
      updateVendor(existing.id, vendorPayload);
      Swal.fire({
        icon: "success",
        title: "Vendor updated",
        text: `${vendorPayload.companyName} has been updated.`,
        confirmButtonColor: "var(--fg-sky-700)",
        timer: 2000,
        showConfirmButton: false,
      });
    } else {
      addVendor({ id: generateVendorId(), ...vendorPayload });
      Swal.fire({
        icon: "success",
        title: "Vendor added",
        text: `${vendorPayload.companyName} added with ${vehicles.length} vehicle${
          vehicles.length === 1 ? "" : "s"
        }.`,
        confirmButtonColor: "var(--fg-sky-700)",
        timer: 2200,
        showConfirmButton: false,
      });
    }

    navigate("/vendors");
  };

  if (!hasWriteAccess) {
    return (
      <div className={styles.page}>
        <EmptyState
          title="Read-only access"
          message="Your Office account doesn't have write access to Parties & Vendors yet. Ask your Admin to enable it in Settings."
        />
      </div>
    );
  }

  if (isEditMode && !existing) {
    return (
      <div className={styles.page}>
        <EmptyState title="Vendor not found" message="This vendor may have been removed." />
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.breadcrumb}>
        <Link to="/vendors">Parties &amp; Vendors</Link>
        <FiChevronRight size={12} />
        <span>{isEditMode ? "Edit Vendor" : "Add Vendor"}</span>
      </div>

      <div className={styles.pageHeader}>
        <h3>{isEditMode ? `Edit Vendor — ${existing.companyName}` : "Add Vendor"}</h3>
        <p>Lorry owner / broker company, contact, vehicles and billing details</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        <div className={styles.card}>
          <div className={styles.sectionDivider}>
            <span>Company Details</span>
          </div>

          <div className={styles.fieldRow}>
            <div className={styles.field}>
              <label className={styles.label}>
                Vendor company name <span className={styles.required}>*</span>
              </label>
              <input
                className={styles.input}
                placeholder="e.g. Balaji Transport Co."
                {...register("companyName", { required: true })}
              />
              {errors.companyName && <p className={styles.errorText}>Company name is required</p>}
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Contact person</label>
              <input className={styles.input} placeholder="Full name" {...register("contactPerson")} />
            </div>
          </div>

          <div className={styles.fieldRow}>
            <div className={styles.field}>
              <label className={styles.label}>
                Phone number <span className={styles.required}>*</span>
              </label>
              <div className={styles.prefixInput}>
                <span>+91</span>
                <input
                  className={styles.input}
                  placeholder="98765 43210"
                  {...register("phone", { required: true })}
                />
              </div>
              {errors.phone && <p className={styles.errorText}>Phone number is required</p>}
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Alternate / WhatsApp number</label>
              <div className={styles.prefixInput}>
                <span>+91</span>
                <input className={styles.input} placeholder="98765 00000" {...register("altPhone")} />
              </div>
            </div>
          </div>

          <div className={styles.fieldRow}>
            <div className={styles.field}>
              <label className={styles.label}>Email</label>
              <input
                type="email"
                className={styles.input}
                placeholder="name@company.com"
                {...register("email")}
              />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Address</label>
              <textarea className={styles.textarea} rows={1} {...register("address")} />
            </div>
          </div>

          {/* ---------- Vehicles (dynamic list) ---------- */}
          <div className={styles.sectionDivider}>
            <span>Vehicles</span>
          </div>

          <div className={styles.vehicleList}>
            {fields.map((field, index) => (
              <div key={field.id} className={styles.vehicleRow}>
                <div className={styles.field}>
                  {index === 0 && (
                    <label className={styles.label}>
                      Vehicle no. <span className={styles.required}>*</span>
                    </label>
                  )}
                  <input
                    className={styles.input}
                    placeholder="e.g. TN28AB4455"
                    style={{ textTransform: "uppercase" }}
                    {...register(`vehicles.${index}.vehicleNo`, { required: index === 0 })}
                  />
                  {index === 0 && errors.vehicles?.[0]?.vehicleNo && (
                    <p className={styles.errorText}>At least one vehicle number is required</p>
                  )}
                </div>

                <div className={styles.field}>
                  {index === 0 && <label className={styles.label}>Capacity (tons)</label>}
                  <input
                    type="number"
                    className={styles.input}
                    placeholder="e.g. 16"
                    {...register(`vehicles.${index}.capacityTons`, { min: 0 })}
                  />
                </div>

                <button
                  type="button"
                  className={styles.removeVehicleBtn}
                  onClick={() => remove(index)}
                  disabled={fields.length === 1}
                  title={fields.length === 1 ? "At least one vehicle is required" : "Remove vehicle"}
                >
                  <FiTrash2 size={14} />
                </button>
              </div>
            ))}

            <button
              type="button"
              className={styles.addVehicleBtn}
              onClick={() => append({ vehicleNo: "", capacityTons: "" })}
            >
              <FiPlus size={14} /> Add another vehicle
            </button>
          </div>

          <div className={styles.sectionDivider}>
            <span>PAN &amp; GST</span>
          </div>

          <div className={styles.fieldRow}>
            <div className={styles.field}>
              <label className={styles.label}>PAN</label>
              <input
                className={styles.input}
                placeholder="AACPB4321M"
                style={{ textTransform: "uppercase" }}
                {...register("pan", { pattern: PAN_PATTERN })}
              />
              {errors.pan && <p className={styles.errorText}>Enter a valid PAN (e.g. AACPB4321M)</p>}
            </div>
            <div className={styles.field}>
              <label className={styles.label}>GST</label>
              <input
                className={styles.input}
                placeholder="33AACPB4321M1Z9"
                style={{ textTransform: "uppercase" }}
                {...register("gst", { pattern: GST_PATTERN })}
              />
              {errors.gst && <p className={styles.errorText}>Enter a valid 15-character GSTIN</p>}
            </div>
          </div>

          <div className={styles.sectionDivider}>
            <span>Bank Details</span>
          </div>

          <div className={styles.fieldRow}>
            <div className={styles.field}>
              <label className={styles.label}>Bank name</label>
              <input className={styles.input} placeholder="e.g. Indian Bank" {...register("bankName")} />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Account holder name</label>
              <input className={styles.input} {...register("accountHolderName")} />
            </div>
          </div>

          <div className={styles.fieldRow}>
            <div className={styles.field}>
              <label className={styles.label}>Account number</label>
              <input className={styles.input} {...register("accountNumber")} />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>IFSC code</label>
              <input
                className={styles.input}
                style={{ textTransform: "uppercase" }}
                {...register("ifscCode")}
              />
            </div>
          </div>
        </div>

        <div className={styles.formActions}>
          <button type="button" className={styles.cancelBtn} onClick={() => navigate(-1)}>
            Cancel
          </button>
          <button type="submit" className={styles.submitBtn}>
            {isEditMode ? "Update Vendor" : "Save Vendor"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default VendorCreate;
