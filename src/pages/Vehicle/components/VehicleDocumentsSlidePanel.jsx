import React, { useEffect, useState } from "react";
import Swal from "sweetalert2";
import { FiCheckCircle, FiFileText, FiTrash2, FiUpload } from "react-icons/fi";
import SlidePanel from "../../../components/SlidePanel/SlidePanel";
import formStyles from "../../../components/SlidePanel/SlidePanelForm.module.css";
import { updateVehicle } from "../vehicleStore";

export const VEHICLE_DOC_DEFS = [
  { key: "rc", label: "Registration Certificate (RC)" },
  { key: "insurance", label: "Motor Insurance" },
  { key: "fitness", label: "Fitness Certificate (FC)" },
  { key: "nationalPermit", label: "National Permit" },
  { key: "statePermit", label: "State Permit" },
  { key: "puc", label: "Pollution PUC" },
  { key: "roadTax", label: "Road Tax" },
];

const buildInitialDocs = (vehicle) => {
  const existingDocs = vehicle?.documents || {};
  const rc = vehicle?.rc || {};
  const certs = vehicle?.certificates || {};

  return {
    rc: {
      number: existingDocs.rc?.number || rc.chassisNumber || "",
      expiryDate: existingDocs.rc?.expiryDate || rc.expiryDate || "",
      fileName: existingDocs.rc?.fileName || "",
      fileDataUrl: existingDocs.rc?.fileDataUrl || "",
    },
    insurance: {
      number: existingDocs.insurance?.number || certs.insurancePolicyNo || "",
      expiryDate: existingDocs.insurance?.expiryDate || certs.insuranceExpiry || "",
      fileName: existingDocs.insurance?.fileName || "",
      fileDataUrl: existingDocs.insurance?.fileDataUrl || "",
    },
    fitness: {
      number: existingDocs.fitness?.number || certs.fitnessCertNo || "",
      expiryDate: existingDocs.fitness?.expiryDate || certs.fitnessExpiry || "",
      fileName: existingDocs.fitness?.fileName || "",
      fileDataUrl: existingDocs.fitness?.fileDataUrl || "",
    },
    nationalPermit: {
      number: existingDocs.nationalPermit?.number || certs.permitNumber || "",
      expiryDate: existingDocs.nationalPermit?.expiryDate || certs.permitExpiry || "",
      fileName: existingDocs.nationalPermit?.fileName || "",
      fileDataUrl: existingDocs.nationalPermit?.fileDataUrl || "",
    },
    statePermit: {
      number: existingDocs.statePermit?.number || certs.statePermitNumber || "",
      expiryDate: existingDocs.statePermit?.expiryDate || certs.statePermitExpiry || "",
      fileName: existingDocs.statePermit?.fileName || "",
      fileDataUrl: existingDocs.statePermit?.fileDataUrl || "",
    },
    puc: {
      number: existingDocs.puc?.number || certs.pollutionCertNo || "",
      expiryDate: existingDocs.puc?.expiryDate || certs.pollutionExpiry || "",
      fileName: existingDocs.puc?.fileName || "",
      fileDataUrl: existingDocs.puc?.fileDataUrl || "",
    },
    roadTax: {
      number: existingDocs.roadTax?.number || certs.roadTaxReceiptNo || "",
      expiryDate: existingDocs.roadTax?.expiryDate || certs.roadTaxExpiry || "",
      fileName: existingDocs.roadTax?.fileName || "",
      fileDataUrl: existingDocs.roadTax?.fileDataUrl || "",
    },
  };
};

/**
 * VehicleDocumentsSlidePanel
 * Upload & edit statutory vehicle documents (RC, Insurance, Fitness, Permits,
 * PUC, Road Tax) + Owner Name from the Vehicle Overview page.
 */
const VehicleDocumentsSlidePanel = ({ open, vehicle, onClose, onSaved }) => {
  const [ownerName, setOwnerName] = useState(vehicle?.ownerName || "");
  const [docs, setDocs] = useState(() => buildInitialDocs(vehicle));

  useEffect(() => {
    if (open && vehicle) {
      setOwnerName(vehicle.ownerName || "");
      setDocs(buildInitialDocs(vehicle));
    }
  }, [open, vehicle]);

  if (!vehicle) return null;

  const setDocField = (docKey, field, value) => {
    setDocs((prev) => ({
      ...prev,
      [docKey]: { ...prev[docKey], [field]: value },
    }));
  };

  const handleFileChange = (docKey, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1500000) {
      Swal.fire({
        icon: "info",
        title: "Large File Attached",
        text: `${file.name} exceeds 1.5MB local preview limit; filename will be saved without inline preview.`,
        timer: 2000,
        showConfirmButton: false,
      });
      setDocs((prev) => ({
        ...prev,
        [docKey]: { ...prev[docKey], fileName: file.name, fileDataUrl: "" },
      }));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setDocs((prev) => ({
        ...prev,
        [docKey]: { ...prev[docKey], fileName: file.name, fileDataUrl: reader.result },
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const updated = updateVehicle(vehicle.id, {
      ownerName: ownerName.trim(),
      documents: docs,
      rc: {
        ...(vehicle.rc || {}),
        expiryDate: docs.rc.expiryDate || vehicle.rc?.expiryDate || "",
      },
      certificates: {
        ...(vehicle.certificates || {}),
        insurancePolicyNo: docs.insurance.number,
        insuranceExpiry: docs.insurance.expiryDate,
        fitnessCertNo: docs.fitness.number,
        fitnessExpiry: docs.fitness.expiryDate,
        permitNumber: docs.nationalPermit.number,
        permitExpiry: docs.nationalPermit.expiryDate,
        statePermitNumber: docs.statePermit.number,
        statePermitExpiry: docs.statePermit.expiryDate,
        pollutionCertNo: docs.puc.number,
        pollutionExpiry: docs.puc.expiryDate,
        roadTaxReceiptNo: docs.roadTax.number,
        roadTaxExpiry: docs.roadTax.expiryDate,
      },
    });

    Swal.fire({
      icon: "success",
      title: "Documents Updated",
      text: `Compliance documents saved for ${vehicle.regNo}.`,
      timer: 1500,
      showConfirmButton: false,
    });

    if (onSaved) onSaved(updated);
    onClose();
  };

  return (
    <SlidePanel
      open={open}
      title="Vehicle Documents & Compliance"
      subtitle={`${vehicle.regNo} · Upload & update statutory documents`}
      onClose={onClose}
      onSubmit={handleSubmit}
      width="560px"
      footer={
        <>
          <button type="button" className={formStyles.cancelBtn} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={formStyles.submitBtn}>
            <FiCheckCircle size={14} /> Save Documents
          </button>
        </>
      }
    >
      <div className={formStyles.field}>
        <label className={formStyles.label}>Registered Owner Name</label>
        <input
          type="text"
          className={formStyles.input}
          placeholder="e.g. Wheel Truckerz Logistics Pvt Ltd"
          value={ownerName}
          onChange={(e) => setOwnerName(e.target.value)}
        />
      </div>

      {VEHICLE_DOC_DEFS.map((def) => {
        const entry = docs[def.key] || {};
        return (
          <div
            key={def.key}
            style={{
              border: "1px solid var(--line-slate-100)",
              borderRadius: 8,
              padding: "0.75rem",
              background: "var(--bg-slate-50-2)",
              display: "flex",
              flexDirection: "column",
              gap: "0.55rem",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <strong style={{ fontSize: "0.84rem", color: "var(--fg-slate-900)" }}>{def.label}</strong>
              {entry.fileName && (
                <span style={{ fontSize: "0.74rem", color: "var(--fg-green-600)", fontWeight: 600 }}>
                  <FiFileText size={12} style={{ verticalAlign: "-2px", marginRight: 3 }} />
                  {entry.fileName}
                </span>
              )}
            </div>

            <div className={formStyles.fieldRow}>
              <div className={formStyles.field}>
                <label className={formStyles.label}>Document / Policy No.</label>
                <input
                  type="text"
                  className={formStyles.input}
                  placeholder="Enter number"
                  value={entry.number || ""}
                  onChange={(e) => setDocField(def.key, "number", e.target.value)}
                />
              </div>
              <div className={formStyles.field}>
                <label className={formStyles.label}>Expiry / Valid Upto</label>
                <input
                  type="date"
                  className={formStyles.input}
                  value={entry.expiryDate || ""}
                  onChange={(e) => setDocField(def.key, "expiryDate", e.target.value)}
                />
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <label
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.4rem",
                  padding: "0.38rem 0.7rem",
                  borderRadius: 6,
                  border: "1px dashed #94a3b8",
                  background: "var(--bg-slate-50)",
                  color: "var(--fg-slate-700)",
                  fontSize: "0.78rem",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                <FiUpload size={13} />
                {entry.fileName ? "Replace File" : "Upload Document (PDF/Image)"}
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  hidden
                  onChange={(e) => handleFileChange(def.key, e)}
                />
              </label>

              {entry.fileName && (
                <button
                  type="button"
                  onClick={() => {
                    setDocField(def.key, "fileName", "");
                    setDocField(def.key, "fileDataUrl", "");
                  }}
                  style={{
                    background: "transparent",
                    border: "1px solid var(--line-red-100)",
                    color: "var(--fg-red-500)",
                    borderRadius: 6,
                    padding: "0.35rem 0.55rem",
                    fontSize: "0.75rem",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.25rem",
                  }}
                >
                  <FiTrash2 size={12} /> Remove
                </button>
              )}
            </div>
          </div>
        );
      })}
    </SlidePanel>
  );
};

export default VehicleDocumentsSlidePanel;

