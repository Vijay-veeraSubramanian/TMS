import React, { useEffect, useState } from "react";
import Swal from "sweetalert2";
import {
  FiCheckCircle,
  FiChevronDown,
  FiChevronUp,
  FiLoader,
  FiPlus,
  FiSearch,
} from "react-icons/fi";
import SlidePanel from "../../../components/SlidePanel/SlidePanel";
import formStyles from "../../../components/SlidePanel/SlidePanelForm.module.css";
import { fetchGstDetails } from "../../../utils/gstUtils";
import {
  addCustomer,
  generateCustomerId,
  updateCustomer,
} from "../customerStore";

const PAN_PATTERN = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const GST_PATTERN = /^[0-9]{2}[A-Z0-9]{13}$/;

const buildInitialForm = (party) => ({
  companyName: party?.companyName || "",
  phone: party?.phone || "",
  contactPerson: party?.contactPerson || "",
  altPhone: party?.altPhone || "",
  email: party?.email || "",
  gst: party?.gst || "",
  pan: party?.pan || "",
  openingBalance: party?.openingBalance ?? "",
  balanceType: party?.balanceType || "receive",
  address: party?.address || "",
  bankName: party?.bank?.bankName || "",
  accountHolderName: party?.bank?.accountHolderName || "",
  accountNumber: party?.bank?.accountNumber || "",
  ifscCode: party?.bank?.ifscCode || "",
});

/**
 * CustomerSlidePanel (Party SlidePanel)
 * Create mode shows ONLY required inputs upfront (`Party Name *`, `Phone Number *`),
 * hiding optional/balance inputs behind a collapsible toggle. Edit mode expands all.
 */
const CustomerSlidePanel = ({
  open,
  mode = "create",
  initialParty = null,
  onClose,
  onSaved,
}) => {
  const isEdit = mode === "edit" && Boolean(initialParty);
  const [form, setForm] = useState(() => buildInitialForm(initialParty));
  const [errors, setErrors] = useState({});
  const [showOptional, setShowOptional] = useState(false);
  const [fetchingGst, setFetchingGst] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(buildInitialForm(isEdit ? initialParty : null));
      setErrors({});
      setShowOptional(isEdit);
      setFetchingGst(false);
    }
  }, [open, isEdit, initialParty]);

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: "" }));
  };

  const handleFetchGst = async () => {
    const gstTrim = form.gst.trim().toUpperCase();
    if (!gstTrim) {
      Swal.fire({
        icon: "warning",
        title: "GSTIN Required",
        text: "Enter a 15-character GSTIN to auto-fill party details.",
        confirmButtonColor: "var(--fg-sky-700)",
      });
      return;
    }
    setFetchingGst(true);
    try {
      const res = await fetchGstDetails(gstTrim);
      if (res.success && res.data) {
        setForm((prev) => ({
          ...prev,
          companyName: prev.companyName || res.data.tradeName || res.data.legalName || "",
          address: prev.address || res.data.address || "",
          pan: prev.pan || res.data.pan || "",
        }));
        Swal.fire({
          icon: "success",
          title: "GST Details Applied",
          text: "Party name, PAN & address populated from GSTIN.",
          timer: 1400,
          showConfirmButton: false,
        });
      }
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "GST Fetch Failed",
        text: err.message || "Could not retrieve GST records for this number.",
        confirmButtonColor: "var(--fg-sky-700)",
      });
    } finally {
      setFetchingGst(false);
    }
  };

  const validate = () => {
    const next = {};
    if (!form.companyName.trim()) next.companyName = "Party name is required";
    if (!form.phone.trim()) next.phone = "Phone number is required";
    const gstTrim = form.gst.trim().toUpperCase();
    if (gstTrim && !GST_PATTERN.test(gstTrim)) {
      next.gst = "Enter a valid 15-character GSTIN";
    }
    const panTrim = form.pan.trim().toUpperCase();
    if (panTrim && !PAN_PATTERN.test(panTrim)) {
      next.pan = "Enter a valid PAN (e.g. AAECE1234F)";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const saveParty = (addAnother = false) => {
    if (!validate()) return;

    const cleanAddress = form.address.trim();
    const gstTrim = form.gst.trim().toUpperCase();
    const panTrim =
      form.pan.trim().toUpperCase() ||
      (gstTrim.length === 15 ? gstTrim.slice(2, 12) : "");

    const payload = {
      companyName: form.companyName.trim(),
      contactPerson: form.contactPerson.trim(),
      phone: form.phone.trim(),
      altPhone: form.altPhone.trim(),
      email: form.email.trim(),
      address: cleanAddress,
      latitude: isEdit ? initialParty?.latitude ?? null : null,
      longitude: isEdit ? initialParty?.longitude ?? null : null,
      googleMapsUrl: cleanAddress
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(cleanAddress)}`
        : isEdit
        ? initialParty?.googleMapsUrl || ""
        : "",
      pan: panTrim,
      gst: gstTrim,
      openingBalance: Number(form.openingBalance) || 0,
      balanceType: form.balanceType,
      bank: {
        bankName: form.bankName.trim(),
        accountHolderName: form.accountHolderName.trim(),
        accountNumber: form.accountNumber.trim(),
        ifscCode: form.ifscCode.trim().toUpperCase(),
      },
    };

    if (isEdit) {
      const updated = updateCustomer(initialParty.id, payload);
      Swal.fire({
        icon: "success",
        title: "Party updated",
        text: `${payload.companyName} details saved.`,
        timer: 1500,
        showConfirmButton: false,
      });
      if (onSaved) onSaved(updated);
      onClose();
      return;
    }

    const created = addCustomer({ id: generateCustomerId(), ...payload });

    Swal.fire({
      icon: "success",
      title: "Party added",
      text: `${created.companyName} added to your party list.`,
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
    saveParty(false);
  };

  return (
    <SlidePanel
      open={open}
      title={isEdit ? "Edit Party Details" : "Add Party"}
      subtitle={
        isEdit
          ? `${initialParty.companyName}`
          : "Consignor / Billing Party Setup"
      }
      onClose={onClose}
      onSubmit={handleSubmit}
      width={isEdit ? "520px" : "470px"}
      footer={
        <>
          <button type="button" className={formStyles.cancelBtn} onClick={onClose}>
            Cancel
          </button>
          {!isEdit && (
            <button
              type="button"
              className={formStyles.secondarySubmitBtn}
              onClick={() => saveParty(true)}
            >
              <FiPlus size={14} /> Add &amp; New
            </button>
          )}
          <button type="submit" className={formStyles.submitBtn}>
            <FiCheckCircle size={14} /> {isEdit ? "Save Changes" : "Add Party"}
          </button>
        </>
      }
    >
      {/* Essential Required Inputs */}
      <div className={formStyles.field}>
        <label className={formStyles.label}>
          Party Name <span className={formStyles.required}>*</span>
        </label>
        <input
          type="text"
          className={formStyles.input}
          placeholder="e.g. Everest Textiles Pvt Ltd"
          value={form.companyName}
          onChange={(e) => setField("companyName", e.target.value)}
        />
        {errors.companyName && <p className={formStyles.errorText}>{errors.companyName}</p>}
      </div>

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

      {/* Collapsible Optional / Balance Inputs */}
      {!isEdit && (
        <button
          type="button"
          className={formStyles.optionalToggleBtn}
          onClick={() => setShowOptional((p) => !p)}
        >
          <span>
            {showOptional
              ? "Hide Optional Details"
              : "+ Add Optional Details (GSTIN, Address, Balance, Bank)"}
          </span>
          {showOptional ? <FiChevronUp size={15} /> : <FiChevronDown size={15} />}
        </button>
      )}

      {(isEdit || showOptional) && (
        <div
          className={isEdit ? undefined : formStyles.optionalSection}
          style={isEdit ? { display: "flex", flexDirection: "column", gap: "0.95rem" } : undefined}
        >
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
                  placeholder="98765 00000"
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
                placeholder="name@company.com"
                value={form.email}
                onChange={(e) => setField("email", e.target.value)}
              />
            </div>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Opening Balance (₹)</label>
              <input
                type="number"
                className={formStyles.input}
                placeholder="0.00"
                value={form.openingBalance}
                onChange={(e) => setField("openingBalance", e.target.value)}
              />
            </div>
          </div>

          <div className={formStyles.radioInlineRow}>
            <label className={formStyles.radioLabel}>
              <input
                type="radio"
                name="partyBalanceType"
                checked={form.balanceType === "receive"}
                onChange={() => setField("balanceType", "receive")}
              />
              To Receive (Party balance)
            </label>
            <label className={formStyles.radioLabel}>
              <input
                type="radio"
                name="partyBalanceType"
                checked={form.balanceType === "pay"}
                onChange={() => setField("balanceType", "pay")}
              />
              To Pay
            </label>
          </div>

          <div className={formStyles.sectionDivider}>
            <span>Tax &amp; Address</span>
          </div>

          <div className={formStyles.field}>
            <label className={formStyles.label}>GSTIN</label>
            <div className={formStyles.inputWithAction}>
              <input
                type="text"
                className={`${formStyles.input} ${formStyles.inputUpper}`}
                placeholder="e.g. 33AAECE1234F1Z5"
                maxLength={15}
                value={form.gst}
                onChange={(e) => setField("gst", e.target.value.toUpperCase())}
              />
              <button
                type="button"
                className={formStyles.fetchBtn}
                onClick={handleFetchGst}
                disabled={fetchingGst}
              >
                {fetchingGst ? <FiLoader size={13} /> : <FiSearch size={13} />} Fetch
              </button>
            </div>
            {errors.gst && <p className={formStyles.errorText}>{errors.gst}</p>}
          </div>

          <div className={formStyles.fieldRow}>
            <div className={formStyles.field}>
              <label className={formStyles.label}>PAN</label>
              <input
                type="text"
                className={`${formStyles.input} ${formStyles.inputUpper}`}
                placeholder="AAECE1234F"
                maxLength={10}
                value={form.pan}
                onChange={(e) => setField("pan", e.target.value.toUpperCase())}
              />
              {errors.pan && <p className={formStyles.errorText}>{errors.pan}</p>}
            </div>
            <div />
          </div>

          <div className={formStyles.field}>
            <label className={formStyles.label}>Address</label>
            <textarea
              className={formStyles.textarea}
              rows={2}
              placeholder="Pickup / delivery address..."
              value={form.address}
              onChange={(e) => setField("address", e.target.value)}
            />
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
                placeholder="e.g. HDFC Bank"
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

export default CustomerSlidePanel;
