import React from "react";
import { FiEdit2, FiExternalLink, FiMapPin, FiTruck, FiUsers } from "react-icons/fi";
import SlidePanel from "../../../components/SlidePanel/SlidePanel";
import Badge from "../../../components/Badge/Badge";
import formStyles from "../../../components/SlidePanel/SlidePanelForm.module.css";

/**
 * PartyVendorOverviewSlidePanel
 * Displays complete Party or Vendor details (Contact, Tax, Address/Maps,
 * Opening Balance, Vehicles, Bank Details) and provides an "Edit Details"
 * action to add/update balance details from Overview.
 */
const PartyVendorOverviewSlidePanel = ({
  open,
  type = "party", // "party" | "vendor"
  record = null,
  canEdit = true,
  onClose,
  onEdit,
}) => {
  if (!record) return null;

  const isParty = type === "party";
  const vehicles =
    record.vehicles && record.vehicles.length > 0
      ? record.vehicles
      : record.vehicleNo
      ? [{ vehicleNo: record.vehicleNo, capacityTons: record.capacityTons }]
      : [];

  const bank = record.bank || {};

  return (
    <SlidePanel
      open={open}
      title={record.companyName}
      subtitle={
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          {isParty ? <FiUsers size={13} /> : <FiTruck size={13} />}
          {isParty ? "Party Overview" : "Vendor Overview"}
        </span>
      }
      onClose={onClose}
      width="500px"
      footer={
        <>
          <button type="button" className={formStyles.cancelBtn} onClick={onClose}>
            Close
          </button>
          {canEdit && (
            <button
              type="button"
              className={formStyles.submitBtn}
              onClick={() => onEdit && onEdit(record)}
            >
              <FiEdit2 size={14} /> Edit / Add Details
            </button>
          )}
        </>
      }
    >
      <div className={formStyles.sectionDivider}>
        <span>Contact Information</span>
      </div>

      <InfoRow label="Contact Person" value={record.contactPerson || "Not added"} />
      <InfoRow label="Phone" value={record.phone ? `+91 ${record.phone}` : "—"} />
      <InfoRow
        label="Alternate / WhatsApp"
        value={record.altPhone ? `+91 ${record.altPhone}` : "Not added"}
      />
      <InfoRow label="Email" value={record.email || "Not added"} />

      {isParty && (
        <InfoRow
          label="Opening Balance"
          value={
            record.openingBalance
              ? `₹${Number(record.openingBalance).toLocaleString("en-IN")} (${
                  record.balanceType === "pay" ? "To Pay" : "To Receive"
                })`
              : "₹0"
          }
        />
      )}

      <div className={formStyles.sectionDivider}>
        <span>Tax &amp; Address</span>
      </div>

      <InfoRow label="GSTIN" value={record.gst || "Not added"} />
      <InfoRow label="PAN" value={record.pan || "Not added"} />
      <InfoRow label="Address" value={record.address || "Not added"} />

      {record.googleMapsUrl && (
        <a
          href={record.googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            fontSize: "0.8rem",
            fontWeight: 600,
            color: "var(--fg-sky-700)",
            textDecoration: "none",
          }}
        >
          <FiMapPin size={13} /> Open in Google Maps <FiExternalLink size={12} />
        </a>
      )}

      {!isParty && (
        <>
          <div className={formStyles.sectionDivider}>
            <span>Registered Vehicles ({vehicles.length})</span>
          </div>
          {vehicles.length === 0 ? (
            <p className={formStyles.hint}>No vehicles added yet.</p>
          ) : (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
              {vehicles.map((v, idx) => (
                <Badge key={idx} variant="info">
                  {v.vehicleNo} {v.capacityTons ? `(${v.capacityTons}t)` : ""}
                </Badge>
              ))}
            </div>
          )}
        </>
      )}

      <div className={formStyles.sectionDivider}>
        <span>Bank Details</span>
      </div>

      <InfoRow label="Bank Name" value={bank.bankName || "Not added"} />
      <InfoRow label="Account Holder" value={bank.accountHolderName || "Not added"} />
      <InfoRow label="Account Number" value={bank.accountNumber || "Not added"} />
      <InfoRow label="IFSC Code" value={bank.ifscCode || "Not added"} />
    </SlidePanel>
  );
};

const InfoRow = ({ label, value }) => (
  <div
    style={{
      display: "flex",
      justifyContent: "space-between",
      alignItems: "flex-start",
      gap: "1rem",
      padding: "0.45rem 0",
      borderBottom: "1px dashed var(--line-slate-100)",
      fontSize: "0.84rem",
    }}
  >
    <span style={{ color: "var(--fg-slate-500)", flexShrink: 0 }}>{label}</span>
    <strong style={{ color: "var(--fg-slate-900)", textAlign: "right", wordBreak: "break-word" }}>
      {value}
    </strong>
  </div>
);

export default PartyVendorOverviewSlidePanel;
