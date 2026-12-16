import React, { useEffect, useRef, useState } from "react";
import Swal from "sweetalert2";
import {
  FiCamera,
  FiCheckCircle,
  FiChevronDown,
  FiChevronUp,
  FiPlus,
  FiUpload,
} from "react-icons/fi";
import SlidePanel from "../../../components/SlidePanel/SlidePanel";
import formStyles from "../../../components/SlidePanel/SlidePanelForm.module.css";
import { addDriver, updateDriver } from "../driverStore";

const LICENSE_CLASSES = ["HMV", "LMV", "Transport", "Trailer", "MCWG"];
const GENDERS = ["Male", "Female", "Other"];
const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];
const BACKGROUND_STATUSES = ["Pending", "Cleared", "Rejected"];

const buildInitialForm = (driver) => ({
  name: driver?.name || "",
  mobile: driver?.mobile || "",
  licenseNumber: driver?.licenseNumber || "",
  licenseClass: driver?.licenseClass || "HMV",
  licenseExpiryDate: driver?.licenseExpiryDate || "",
  dob: driver?.dob || "",
  gender: driver?.gender || "",
  bloodGroup: driver?.bloodGroup || "",
  emergencyNumber: driver?.emergencyNumber || "",
  aadharNumber: driver?.aadharNumber || "",
  permanentAddress: driver?.permanentAddress || "",
  sameAsPermanent: Boolean(driver?.sameAsPermanent),
  currentAddress: driver?.currentAddress || "",
  dateOfJoining: driver?.dateOfJoining || "",
  yearsOfExperience: driver?.yearsOfExperience ?? "",
  backgroundCheckStatus: driver?.backgroundCheckStatus || "Pending",
  status: driver?.status || "Active",
});

/**
 * DriverSlidePanel
 * Create mode shows ONLY required inputs upfront (`Driver Full Name *`,
 * `Mobile Number *`, `Driving License Number *`, `License Expiry Date *`),
 * hiding optional/balance fields behind a collapsible toggle. Edit mode
 * (from Driver Overview) shows all fields expanded.
 */
const DriverSlidePanel = ({
  open,
  mode = "create",
  initialDriver = null,
  allowAddNew = true,
  zIndex = 1050,
  onClose,
  onSaved,
}) => {
  const isEdit = mode === "edit" && Boolean(initialDriver);
  const [form, setForm] = useState(() => buildInitialForm(initialDriver));
  const [errors, setErrors] = useState({});
  const [showOptional, setShowOptional] = useState(false);
  const [photoPreview, setPhotoPreview] = useState(initialDriver?.photoDataUrl || null);
  const [aadharDocName, setAadharDocName] = useState(initialDriver?.aadharDocName || "");
  const [aadharDocDataUrl, setAadharDocDataUrl] = useState(initialDriver?.aadharDocDataUrl || "");
  const photoInputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setForm(buildInitialForm(isEdit ? initialDriver : null));
      setErrors({});
      setShowOptional(isEdit);
      setPhotoPreview(isEdit ? initialDriver?.photoDataUrl || null : null);
      setAadharDocName(isEdit ? initialDriver?.aadharDocName || "" : "");
      setAadharDocDataUrl(isEdit ? initialDriver?.aadharDocDataUrl || "" : "");
    }
  }, [open, isEdit, initialDriver]);

  const setField = (key, value) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === "permanentAddress" && prev.sameAsPermanent) {
        next.currentAddress = value;
      }
      if (key === "sameAsPermanent" && value) {
        next.currentAddress = prev.permanentAddress;
      }
      return next;
    });
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: "" }));
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(reader.result);
    reader.readAsDataURL(file);
  };

  const handleAadharDocChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAadharDocName(file.name);
    if (file.size <= 1500000) {
      const reader = new FileReader();
      reader.onload = () => setAadharDocDataUrl(reader.result);
      reader.readAsDataURL(file);
    } else {
      setAadharDocDataUrl("");
    }
  };

  const validate = () => {
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = "Driver full name is required";
    if (!form.mobile.trim()) nextErrors.mobile = "Mobile number is required";
    if (!form.licenseNumber.trim()) nextErrors.licenseNumber = "Driving license number is required";
    if (!form.licenseExpiryDate) nextErrors.licenseExpiryDate = "License expiry date is required";
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const saveDriver = (createAnother = false) => {
    if (!validate()) return;

    const cleanLicense = form.licenseNumber.trim().toUpperCase();

    if (isEdit) {
      const updated = updateDriver(initialDriver.id, {
        name: form.name.trim(),
        mobile: form.mobile.trim(),
        licenseNumber: cleanLicense,
        licenseClass: form.licenseClass,
        licenseExpiryDate: form.licenseExpiryDate,
        photoDataUrl: photoPreview,
        dob: form.dob,
        gender: form.gender,
        bloodGroup: form.bloodGroup,
        emergencyNumber: form.emergencyNumber.trim(),
        aadharNumber: form.aadharNumber.trim(),
        aadharDocName,
        aadharDocDataUrl,
        permanentAddress: form.permanentAddress.trim(),
        sameAsPermanent: form.sameAsPermanent,
        currentAddress: form.sameAsPermanent
          ? form.permanentAddress.trim()
          : form.currentAddress.trim(),
        dateOfJoining: form.dateOfJoining,
        yearsOfExperience: Number(form.yearsOfExperience) || 0,
        backgroundCheckStatus: form.backgroundCheckStatus,
        status: form.status,
      });

      Swal.fire({
        icon: "success",
        title: "Driver updated",
        text: `${updated.name} details have been saved.`,
        timer: 1500,
        showConfirmButton: false,
      });

      if (onSaved) onSaved(updated);
      onClose();
      return;
    }

    const newDriver = {
      id: cleanLicense,
      name: form.name.trim(),
      photoDataUrl: photoPreview,
      dob: form.dob,
      gender: form.gender,
      bloodGroup: form.bloodGroup,
      mobile: form.mobile.trim(),
      emergencyNumber: form.emergencyNumber.trim(),
      aadharNumber: form.aadharNumber.trim(),
      aadharDocName,
      aadharDocDataUrl,
      permanentAddress: form.permanentAddress.trim(),
      sameAsPermanent: form.sameAsPermanent,
      currentAddress: form.sameAsPermanent
        ? form.permanentAddress.trim()
        : form.currentAddress.trim(),
      licenseNumber: cleanLicense,
      licenseClass: form.licenseClass || "HMV",
      licenseExpiryDate: form.licenseExpiryDate,
      dateOfJoining: form.dateOfJoining || new Date().toISOString().split("T")[0],
      yearsOfExperience: Number(form.yearsOfExperience) || 0,
      backgroundCheckStatus: form.backgroundCheckStatus || "Pending",
      status: form.status || "Active",
    };

    addDriver(newDriver);

    Swal.fire({
      icon: "success",
      title: "Driver added",
      text: `${newDriver.name} (${newDriver.licenseNumber}) added to roster.`,
      timer: 1500,
      showConfirmButton: false,
    });

    if (onSaved) onSaved(newDriver);

    if (createAnother) {
      setForm(buildInitialForm(null));
      setErrors({});
      setShowOptional(false);
      setPhotoPreview(null);
      setAadharDocName("");
      setAadharDocDataUrl("");
    } else {
      onClose();
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    saveDriver(false);
  };

  return (
    <SlidePanel
      open={open}
      title={isEdit ? "Edit Driver Details" : "Add Driver"}
      subtitle={isEdit ? `${initialDriver.name} · ${initialDriver.licenseNumber}` : "Own Fleet"}
      onClose={onClose}
      onSubmit={handleSubmit}
      width={isEdit ? "540px" : "470px"}
      zIndex={zIndex}
      footer={
        <>
          <button type="button" className={formStyles.cancelBtn} onClick={onClose}>
            Cancel
          </button>
          {!isEdit && allowAddNew && (
            <button
              type="button"
              className={formStyles.secondarySubmitBtn}
              onClick={() => saveDriver(true)}
            >
              <FiPlus size={14} /> Add &amp; New
            </button>
          )}
          <button type="submit" className={formStyles.submitBtn}>
            <FiCheckCircle size={14} /> {isEdit ? "Save Changes" : "Add Driver"}
          </button>
        </>
      }
    >
      {isEdit && (
        <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
          <button
            type="button"
            onClick={() => photoInputRef.current?.click()}
            style={{
              width: 58,
              height: 58,
              borderRadius: "50%",
              border: "1px dashed #94a3b8",
              background: "var(--bg-slate-50-2)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
              cursor: "pointer",
              flexShrink: 0,
            }}
            title="Upload driver photo"
          >
            {photoPreview ? (
              <img
                src={photoPreview}
                alt="Driver"
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            ) : (
              <FiCamera size={20} color="var(--fg-slate-500)" />
            )}
          </button>
          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={handlePhotoChange}
          />
          <div style={{ fontSize: "0.78rem", color: "var(--fg-slate-500)" }}>
            Click circle to upload or change driver profile photo.
          </div>
        </div>
      )}

      {/* Essential Required Fields */}
      <div className={formStyles.field}>
        <label className={formStyles.label}>
          Driver Full Name <span className={formStyles.required}>*</span>
        </label>
        <input
          type="text"
          className={formStyles.input}
          placeholder="e.g. Rajesh Kumar"
          value={form.name}
          onChange={(e) => setField("name", e.target.value)}
        />
        {errors.name && <p className={formStyles.errorText}>{errors.name}</p>}
      </div>

      <div className={formStyles.field}>
        <label className={formStyles.label}>
          Mobile Number <span className={formStyles.required}>*</span>
        </label>
        <div className={formStyles.prefixInput}>
          <span className={formStyles.prefixTag}>+91</span>
          <input
            type="tel"
            className={formStyles.input}
            placeholder="98765 43210"
            value={form.mobile}
            onChange={(e) => setField("mobile", e.target.value)}
          />
        </div>
        {errors.mobile && <p className={formStyles.errorText}>{errors.mobile}</p>}
      </div>

      <div className={formStyles.fieldRow}>
        <div className={formStyles.field}>
          <label className={formStyles.label}>
            Driving License No. <span className={formStyles.required}>*</span>
          </label>
          <input
            type="text"
            className={`${formStyles.input} ${formStyles.inputUpper}`}
            placeholder="e.g. TN55-20180012345"
            value={form.licenseNumber}
            onChange={(e) => setField("licenseNumber", e.target.value.toUpperCase())}
          />
          {errors.licenseNumber && <p className={formStyles.errorText}>{errors.licenseNumber}</p>}
        </div>

        <div className={formStyles.field}>
          <label className={formStyles.label}>
            License Expiry Date <span className={formStyles.required}>*</span>
          </label>
          <input
            type="date"
            className={formStyles.input}
            value={form.licenseExpiryDate}
            onChange={(e) => setField("licenseExpiryDate", e.target.value)}
          />
          {errors.licenseExpiryDate && (
            <p className={formStyles.errorText}>{errors.licenseExpiryDate}</p>
          )}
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
              : "+ Add Optional Details (License Class, Aadhar, Address, Experience)"}
          </span>
          {showOptional ? <FiChevronUp size={15} /> : <FiChevronDown size={15} />}
        </button>
      )}

      {(isEdit || showOptional) && (
        <div className={isEdit ? undefined : formStyles.optionalSection} style={isEdit ? { display: "flex", flexDirection: "column", gap: "0.95rem" } : undefined}>
          <div className={formStyles.field}>
            <label className={formStyles.label}>License Class</label>
            <select
              className={formStyles.select}
              value={form.licenseClass}
              onChange={(e) => setField("licenseClass", e.target.value)}
            >
              {LICENSE_CLASSES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className={formStyles.sectionDivider}>
            <span>Personal &amp; Emergency</span>
          </div>

          <div className={formStyles.fieldRow3}>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Date of Birth</label>
              <input
                type="date"
                className={formStyles.input}
                value={form.dob}
                onChange={(e) => setField("dob", e.target.value)}
              />
            </div>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Gender</label>
              <select
                className={formStyles.select}
                value={form.gender}
                onChange={(e) => setField("gender", e.target.value)}
              >
                <option value="">Select</option>
                {GENDERS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Blood Group</label>
              <select
                className={formStyles.select}
                value={form.bloodGroup}
                onChange={(e) => setField("bloodGroup", e.target.value)}
              >
                <option value="">Select</option>
                {BLOOD_GROUPS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className={formStyles.fieldRow}>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Emergency Number</label>
              <div className={formStyles.prefixInput}>
                <span className={formStyles.prefixTag}>+91</span>
                <input
                  type="tel"
                  className={formStyles.input}
                  placeholder="98765 00000"
                  value={form.emergencyNumber}
                  onChange={(e) => setField("emergencyNumber", e.target.value)}
                />
              </div>
            </div>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Aadhar Card Number</label>
              <input
                type="text"
                className={formStyles.input}
                placeholder="XXXX XXXX XXXX"
                value={form.aadharNumber}
                onChange={(e) => setField("aadharNumber", e.target.value)}
              />
            </div>
          </div>

          <div className={formStyles.field}>
            <label className={formStyles.label}>Aadhar Document</label>
            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                padding: "0.5rem 0.75rem",
                border: "1px dashed var(--line-slate-200)",
                borderRadius: 6,
                background: "var(--bg-slate-50)",
                cursor: "pointer",
                fontSize: "0.82rem",
                color: "var(--fg-slate-700)",
              }}
            >
              <FiUpload size={14} />
              <span>{aadharDocName || "Choose Aadhar PDF / JPG / PNG"}</span>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                hidden
                onChange={handleAadharDocChange}
              />
            </label>
          </div>

          <div className={formStyles.sectionDivider}>
            <span>Address</span>
          </div>

          <div className={formStyles.field}>
            <label className={formStyles.label}>Permanent Address</label>
            <textarea
              className={formStyles.textarea}
              rows={2}
              value={form.permanentAddress}
              onChange={(e) => setField("permanentAddress", e.target.value)}
            />
          </div>

          <div className={formStyles.field}>
            <label className={formStyles.checkboxLabel}>
              <input
                type="checkbox"
                checked={form.sameAsPermanent}
                onChange={(e) => setField("sameAsPermanent", e.target.checked)}
              />
              Current address same as permanent
            </label>
            <label className={formStyles.label}>Current Address</label>
            <textarea
              className={formStyles.textarea}
              rows={2}
              disabled={form.sameAsPermanent}
              value={form.currentAddress}
              onChange={(e) => setField("currentAddress", e.target.value)}
            />
          </div>

          <div className={formStyles.sectionDivider}>
            <span>Experience &amp; Verification</span>
          </div>

          <div className={formStyles.fieldRow}>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Date of Joining</label>
              <input
                type="date"
                className={formStyles.input}
                value={form.dateOfJoining}
                onChange={(e) => setField("dateOfJoining", e.target.value)}
              />
            </div>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Years of Experience</label>
              <input
                type="number"
                min="0"
                className={formStyles.input}
                value={form.yearsOfExperience}
                onChange={(e) => setField("yearsOfExperience", e.target.value)}
              />
            </div>
          </div>

          <div className={formStyles.fieldRow}>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Background Check</label>
              <select
                className={formStyles.select}
                value={form.backgroundCheckStatus}
                onChange={(e) => setField("backgroundCheckStatus", e.target.value)}
              >
                {BACKGROUND_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Status</label>
              <select
                className={formStyles.select}
                value={form.status}
                onChange={(e) => setField("status", e.target.value)}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>
        </div>
      )}
    </SlidePanel>
  );
};

export default DriverSlidePanel;
