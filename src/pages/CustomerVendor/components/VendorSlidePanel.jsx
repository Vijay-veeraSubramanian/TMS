import React, { useEffect, useState } from "react";
import Swal from "sweetalert2";
import {
  FiCheckCircle,
  FiChevronDown,
  FiChevronUp,
  FiPlus,
  FiTrash2,
} from "react-icons/fi";
import SlidePanel from "../../../components/SlidePanel/SlidePanel";
import formStyles from "../../../components/SlidePanel/SlidePanelForm.module.css";
import { addVendor, generateVendorId, updateVendor } from "../vendorStore";

const PAN_PATTERN = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const GST_PATTERN = /^[0-9]{2}[A-Z0-9]{13}$/;

const VENDOR_TYPES = [
  "Broker",
  "Fuel Station",
  "Workshop / Repair",
  "Toll / Agent",
  "General Vendor",
];

const buildInitialForm = (vendor) => ({
  vendorType: vendor?.vendorType || "Broker",
  companyName: vendor?.companyName || "",
  phone: vendor?.phone || "",
  contactPerson: vendor?.contactPerson || "",
  altPhone: vendor?.altPhone || "",
  email: vendor?.email || "",
  address: vendor?.address || "",
  gst: vendor?.gst || "",
  pan: vendor?.pan || "",
  bankName: vendor?.bank?.bankName || "",
  accountHolderName: vendor?.bank?.accountHolderName || "",
  accountNumber: vendor?.bank?.accountNumber || "",
  ifscCode: vendor?.bank?.ifscCode || "",
  vehicles:
    vendor?.vehicles && vendor.vehicles.length > 0
      ? vendor.vehicles.map((v) => ({
          vehicleNo: v.vehicleNo || "",
          capacityTons: v.capacityTons ?? "",
        }))
      : [{ vehicleNo: vendor?.vehicleNo || "", capacityTons: vendor?.capacityTons ?? "" }],
});

/**
 * VendorSlidePanel
 * Create mode shows ONLY required inputs upfront (`Vendor Company Name *`,
 * `Phone Number *`, `Primary Vehicle No. *`), hiding optional/balance details
 * behind a collapsible toggle. Edit mode expands all fields.
 */
const VendorSlidePanel = ({
  open,
  mode = "create",
  initialVendor = null,
  onClose,
  onSaved,
}) => {
  const isEdit = mode === "edit" && Boolean(initialVendor);
  const [form, setForm] = useState(() => buildInitialForm(initialVendor));
  const [errors, setErrors] = useState({});
  const [showOptional, setShowOptional] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(buildInitialForm(isEdit ? initialVendor : null));
      setErrors({});
      setShowOptional(isEdit);
    }
  }, [open, isEdit, initialVendor]);

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: "" }));
  };

  const setVehicleField = (index, key, value) => {
    setForm((prev) => {
      const nextVehicles = prev.vehicles.map((v, idx) =>
        idx === index ? { ...v, [key]: value } : v
      );
      return { ...prev, vehicles: nextVehicles };
    });
    if (index === 0 && key === "vehicleNo" && errors.vehicleNo) {
      setErrors((prev) => ({ ...prev, vehicleNo: "" }));
    }
  };

  const addVehicleRow = () => {
    setForm((prev) => ({
      ...prev,
      vehicles: [...prev.vehicles, { vehicleNo: "", capacityTons: "" }],
    }));
  };

  const removeVehicleRow = (index) => {
    setForm((prev) => ({
      ...prev,
      vehicles:
        prev.vehicles.length > 1
          ? prev.vehicles.filter((_, idx) => idx !== index)
          : prev.vehicles,
    }));
  };

  const validate = () => {
    const next = {};
    if (!form.companyName.trim()) next.companyName = "Vendor company name is required";
    if (!form.phone.trim()) next.phone = "Phone number is required";
    if (form.vendorType === "Broker" && !form.vehicles[0]?.vehicleNo?.trim()) {
      next.vehicleNo = "Primary vehicle number is required for Brokers";
    }
    const gstTrim = form.gst.trim().toUpperCase();
    if (gstTrim && !GST_PATTERN.test(gstTrim)) {
      next.gst = "Enter a valid 15-character GSTIN";
    }
    const panTrim = form.pan.trim().toUpperCase();
    if (panTrim && !PAN_PATTERN.test(panTrim)) {
      next.pan = "Enter a valid PAN (e.g. AACPB4321M)";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const saveVendor = (addAnother = false) => {
    if (!validate()) return;

    const vehicles = form.vehicles
      .filter((v) => v.vehicleNo.trim())
      .map((v) => ({
        vehicleNo: v.vehicleNo.trim().toUpperCase(),
        capacityTons: Number(v.capacityTons) || 0,
      }));

    const vendorPayload = {
      vendorType: form.vendorType || "Broker",
      companyName: form.companyName.trim(),
      contactPerson: form.contactPerson.trim(),
      phone: form.phone.trim(),
      altPhone: form.altPhone.trim(),
      email: form.email.trim(),
      address: form.address.trim(),
      pan: form.pan.trim().toUpperCase(),
      gst: form.gst.trim().toUpperCase(),
      bank: {
        bankName: form.bankName.trim(),
        accountHolderName: form.accountHolderName.trim(),
        accountNumber: form.accountNumber.trim(),
        ifscCode: form.ifscCode.trim().toUpperCase(),
      },
      vehicles,
      vehicleNo: vehicles[0]?.vehicleNo || "",
      capacityTons: vehicles[0]?.capacityTons || 0,
    };

    if (isEdit) {
      const updated = updateVendor(initialVendor.id, vendorPayload);
      Swal.fire({
        icon: "success",
        title: "Vendor updated",
        text: `${vendorPayload.companyName} details saved.`,
        timer: 1500,
        showConfirmButton: false,
      });
      if (onSaved) onSaved(updated);
      onClose();
      return;
    }

    const created = addVendor({ id: generateVendorId(), ...vendorPayload });

    Swal.fire({
      icon: "success",
      title: "Vendor added",
      text: `${created.companyName} added with ${vehicles.length} vehicle${
        vehicles.length === 1 ? "" : "s"
      }.`,
      timer: 1500,
      showConfirmButton: false,
    });

    if (onSaved) onSaved(created);

    if (addAnother) {
      setForm(buildInitialForm(null));
      setErrors({});
      setShowOptional(false);
    } else {
      onClose();
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    saveVendor(false);
  };

  return (
    <SlidePanel
      open={open}
      title={isEdit ? "Edit Vendor Details" : "Add Vendor"}
      subtitle={isEdit ? initialVendor.companyName : "Lorry owner / broker setup"}
      onClose={onClose}
      onSubmit={handleSubmit}
      width={isEdit ? "520px" : "480px"}
      footer={
        <>
          <button type="button" className={formStyles.cancelBtn} onClick={onClose}>
            Cancel
          </button>
          {!isEdit && (
            <button
              type="button"
              className={formStyles.secondarySubmitBtn}
              onClick={() => saveVendor(true)}
            >
              <FiPlus size={14} /> Add &amp; New
            </button>
          )}
          <button type="submit" className={formStyles.submitBtn}>
            <FiCheckCircle size={14} /> {isEdit ? "Save Changes" : "Add Vendor"}
          </button>
        </>
      }
    >
      {/* Essential Required Inputs */}
      <div className={formStyles.field}>
        <label className={formStyles.label}>
          Vendor Type <span className={formStyles.required}>*</span>
        </label>
        <select
          className={formStyles.select}
          value={form.vendorType}
          onChange={(e) => setField("vendorType", e.target.value)}
        >
          {VENDOR_TYPES.map((vt) => (
            <option key={vt} value={vt}>
              {vt === "Broker" ? "Broker / Market Lorry Supplier" : vt}
            </option>
          ))}
        </select>
      </div>

      <div className={formStyles.field}>
        <label className={formStyles.label}>
          Vendor Company Name <span className={formStyles.required}>*</span>
        </label>
        <input
          type="text"
          className={formStyles.input}
          placeholder="e.g. Balaji Transport Co."
          value={form.companyName}
          onChange={(e) => setField("companyName", e.target.value)}
        />
        {errors.companyName && <p className={formStyles.errorText}>{errors.companyName}</p>}
      </div>

      <div className={formStyles.fieldRow}>
        <div className={formStyles.field}>
          <label className={formStyles.label}>
            Phone Number <span className={formStyles.required}>*</span>
          </label>
          <div className={formStyles.prefixInput}>
            <span className={formStyles.prefixTag}>+91</span>
            <input
              type="tel"
              className={formStyles.input}
              placeholder="98765 43210"
              value={form.phone}
              onChange={(e) => setField("phone", e.target.value)}
            />
          </div>
          {errors.phone && <p className={formStyles.errorText}>{errors.phone}</p>}
        </div>

        <div className={formStyles.field}>
          <label className={formStyles.label}>
            Primary Vehicle No. {form.vendorType === "Broker" && <span className={formStyles.required}>*</span>}
          </label>
          <input
            type="text"
            className={`${formStyles.input} ${formStyles.inputUpper}`}
            placeholder="e.g. TN28AB4455"
            value={form.vehicles[0]?.vehicleNo || ""}
            onChange={(e) =>
              setVehicleField(0, "vehicleNo", e.target.value.toUpperCase())
            }
          />
          {errors.vehicleNo && <p className={formStyles.errorText}>{errors.vehicleNo}</p>}
        </div>
      </div>

      {!isEdit && (
        <button
          type="button"
          className={formStyles.optionalToggleBtn}
          onClick={() => setShowOptional((p) => !p)}
        >
          <span>
            {showOptional
              ? "Hide Optional Details"
              : "+ Add Optional Details (Capacity, More Vehicles, GSTIN, Bank)"}
          </span>
          {showOptional ? <FiChevronUp size={15} /> : <FiChevronDown size={15} />}
        </button>
      )}

      {(isEdit || showOptional) && (
        <div
          className={isEdit ? undefined : formStyles.optionalSection}
          style={isEdit ? { display: "flex", flexDirection: "column", gap: "0.95rem" } : undefined}
        >
          <div className={formStyles.field}>
            <label className={formStyles.label}>Primary Vehicle Capacity (Tons)</label>
            <input
              type="number"
              min="0"
              className={formStyles.input}
              placeholder="e.g. 16"
              value={form.vehicles[0]?.capacityTons ?? ""}
              onChange={(e) => setVehicleField(0, "capacityTons", e.target.value)}
            />
          </div>

          {form.vehicles.slice(1).map((veh, sliceIdx) => {
            const idx = sliceIdx + 1;
            return (
              <div
                key={idx}
                style={{
                  display: "grid",
                  gridTemplateColumns: "1.3fr 1fr auto",
                  gap: "0.6rem",
                  alignItems: "end",
                }}
              >
                <div className={formStyles.field}>
                  <label className={formStyles.label}>Vehicle #{idx + 1}</label>
                  <input
                    type="text"
                    className={`${formStyles.input} ${formStyles.inputUpper}`}
                    placeholder="e.g. TN28AB9900"
                    value={veh.vehicleNo}
                    onChange={(e) =>
                      setVehicleField(idx, "vehicleNo", e.target.value.toUpperCase())
                    }
                  />
                </div>
                <div className={formStyles.field}>
                  <label className={formStyles.label}>Capacity (Tons)</label>
                  <input
                    type="number"
                    min="0"
                    className={formStyles.input}
                    value={veh.capacityTons}
                    onChange={(e) => setVehicleField(idx, "capacityTons", e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => removeVehicleRow(idx)}
                  title="Remove vehicle"
                  style={{
                    height: 36,
                    width: 34,
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    color: "#dc2626",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <FiTrash2 size={14} />
                </button>
              </div>
            );
          })}

          <button
            type="button"
            onClick={addVehicleRow}
            style={{
              alignSelf: "flex-start",
              background: "transparent",
              border: "none",
              color: "#2563eb",
              fontSize: "0.8rem",
              fontWeight: 600,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "0.3rem",
              padding: 0,
            }}
          >
            <FiPlus size={13} /> Add another vehicle
          </button>

          <div className={formStyles.sectionDivider}>
            <span>Contact &amp; Address</span>
          </div>

          <div className={formStyles.fieldRow}>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Contact Person</label>
              <input
                type="text"
                className={formStyles.input}
                placeholder="Full name"
                value={form.contactPerson}
                onChange={(e) => setField("contactPerson", e.target.value)}
              />
            </div>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Alternate / WhatsApp</label>
              <div className={formStyles.prefixInput}>
                <span className={formStyles.prefixTag}>+91</span>
                <input
                  type="tel"
                  className={formStyles.input}
                  value={form.altPhone}
                  onChange={(e) => setField("altPhone", e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className={formStyles.fieldRow}>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Email</label>
              <input
                type="email"
                className={formStyles.input}
                value={form.email}
                onChange={(e) => setField("email", e.target.value)}
              />
            </div>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Address</label>
              <input
                type="text"
                className={formStyles.input}
                value={form.address}
                onChange={(e) => setField("address", e.target.value)}
              />
            </div>
          </div>

          <div className={formStyles.sectionDivider}>
            <span>PAN &amp; GST</span>
          </div>

          <div className={formStyles.fieldRow}>
            <div className={formStyles.field}>
              <label className={formStyles.label}>PAN</label>
              <input
                type="text"
                className={`${formStyles.input} ${formStyles.inputUpper}`}
                placeholder="AACPB4321M"
                maxLength={10}
                value={form.pan}
                onChange={(e) => setField("pan", e.target.value.toUpperCase())}
              />
              {errors.pan && <p className={formStyles.errorText}>{errors.pan}</p>}
            </div>
            <div className={formStyles.field}>
              <label className={formStyles.label}>GSTIN</label>
              <input
                type="text"
                className={`${formStyles.input} ${formStyles.inputUpper}`}
                placeholder="33AACPB4321M1Z9"
                maxLength={15}
                value={form.gst}
                onChange={(e) => setField("gst", e.target.value.toUpperCase())}
              />
              {errors.gst && <p className={formStyles.errorText}>{errors.gst}</p>}
            </div>
          </div>

          <div className={formStyles.sectionDivider}>
            <span>Bank Details</span>
          </div>

          <div className={formStyles.fieldRow}>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Bank Name</label>
              <input
                type="text"
                className={formStyles.input}
                value={form.bankName}
                onChange={(e) => setField("bankName", e.target.value)}
              />
            </div>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Account Holder Name</label>
              <input
                type="text"
                className={formStyles.input}
                value={form.accountHolderName}
                onChange={(e) => setField("accountHolderName", e.target.value)}
              />
            </div>
          </div>

          <div className={formStyles.fieldRow}>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Account Number</label>
              <input
                type="text"
                className={formStyles.input}
                value={form.accountNumber}
                onChange={(e) => setField("accountNumber", e.target.value)}
              />
            </div>
            <div className={formStyles.field}>
              <label className={formStyles.label}>IFSC Code</label>
              <input
                type="text"
                className={`${formStyles.input} ${formStyles.inputUpper}`}
                value={form.ifscCode}
                onChange={(e) => setField("ifscCode", e.target.value.toUpperCase())}
              />
            </div>
          </div>
        </div>
      )}
    </SlidePanel>
  );
};

export default VendorSlidePanel;

