import React, { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import Swal from "sweetalert2";
import { FiChevronRight, FiMapPin, FiCheckCircle, FiExternalLink } from "react-icons/fi";
import EmptyState from "../../components/EmptyState/EmptyState";
import { addCustomer, updateCustomer, getCustomerById, generateCustomerId } from "./customerStore";
import { canWrite } from "./permissions";
import styles from "./PartyForm.module.css";

const PAN_PATTERN = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const GST_PATTERN = /^[0-9]{2}[A-Z0-9]{13}$/;

/**
 * CustomerCreate
 * Add / Edit Customer form — one component handles both. Reached as
 * /customers/new (add) or /customers/:customerId/edit (edit, from the
 * Edit button on CustomerVendor.jsx's ReportTable row). Captures company/
 * contact info, an address plus an optional GPS pin (via the browser
 * Geolocation API) so the mobile app can deep-link into Google Maps
 * navigation for that customer, and PAN/GST/bank details for invoicing.
 */
const CustomerCreate = () => {
  const navigate = useNavigate();
  const { customerId } = useParams();
  const isEditMode = Boolean(customerId);
  const existing = isEditMode ? getCustomerById(customerId) : null;
  const hasWriteAccess = canWrite("customerVendor");

  const [coords, setCoords] = useState(
    existing?.latitude != null && existing?.longitude != null
      ? { latitude: existing.latitude, longitude: existing.longitude }
      : null
  );
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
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
    },
  });

  const address = watch("address");

  const captureLocation = () => {
    if (!navigator.geolocation) {
      setLocError(true);
      return;
    }
    setLocating(true);
    setLocError(false);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
        setLocating(false);
      },
      () => {
        setLocError(true);
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const mapsPreviewUrl = coords
    ? `https://www.google.com/maps/search/?api=1&query=${coords.latitude},${coords.longitude}`
    : address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`
    : null;

  const onSubmit = (data) => {
    const googleMapsUrl = coords
      ? `https://www.google.com/maps/search/?api=1&query=${coords.latitude},${coords.longitude}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(data.address)}`;

    const customerPayload = {
      companyName: data.companyName,
      contactPerson: data.contactPerson,
      phone: data.phone,
      altPhone: data.altPhone,
      email: data.email,
      address: data.address,
      latitude: coords?.latitude ?? null,
      longitude: coords?.longitude ?? null,
      googleMapsUrl,
      pan: data.pan.toUpperCase(),
      gst: data.gst.toUpperCase(),
      bank: {
        bankName: data.bankName,
        accountHolderName: data.accountHolderName,
        accountNumber: data.accountNumber,
        ifscCode: data.ifscCode.toUpperCase(),
      },
    };

    if (isEditMode) {
      updateCustomer(existing.id, customerPayload);
      Swal.fire({
        icon: "success",
        title: "Party updated",
        text: `${customerPayload.companyName} has been updated.`,
        confirmButtonColor: "var(--fg-sky-700)",
        timer: 2000,
        showConfirmButton: false,
      });
    } else {
      addCustomer({ id: generateCustomerId(), ...customerPayload });
      Swal.fire({
        icon: "success",
        title: "Party added",
        text: `${customerPayload.companyName} added to your party list.`,
        confirmButtonColor: "var(--fg-sky-700)",
        timer: 2000,
        showConfirmButton: false,
      });
    }

    navigate("/customers");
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
        <EmptyState title="Party not found" message="This party may have been removed." />
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.breadcrumb}>
        <Link to="/customers">Parties &amp; Vendors</Link>
        <FiChevronRight size={12} />
        <span>{isEditMode ? "Edit Party" : "Add Party"}</span>
      </div>

      <div className={styles.pageHeader}>
        <h3>{isEditMode ? `Edit Party — ${existing.companyName}` : "Add Party"}</h3>
        <p>Company, contact, location and billing details</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        <div className={styles.card}>
          <div className={styles.sectionDivider}>
            <span>Party Details</span>
          </div>

          <div className={styles.fieldRow}>
            <div className={styles.field}>
              <label className={styles.label}>
                Party company name <span className={styles.required}>*</span>
              </label>
              <input
                className={styles.input}
                placeholder="e.g. Everest Textiles Pvt Ltd"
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
            <div />
          </div>

          <div className={styles.sectionDivider}>
            <span>Address &amp; Location</span>
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Address</label>
            <textarea
              className={styles.textarea}
              rows={2}
              placeholder="Enter full address for delivery / pickup..."
              {...register("address")}
            />
            <p className={styles.hint}>
              Used by the mobile app to open turn-by-turn navigation to this party in Google Maps.
            </p>

            <div className={styles.locationRow}>
              <button
                type="button"
                className={styles.locateBtn}
                onClick={captureLocation}
                disabled={locating}
              >
                <FiMapPin size={13} />
                {locating ? "Locating..." : coords ? "Location captured" : "Use current location"}
              </button>

              {coords && (
                <span className={styles.locationStatus}>
                  <FiCheckCircle size={12} />
                  {coords.latitude.toFixed(5)}, {coords.longitude.toFixed(5)}
                </span>
              )}
              {locError && (
                <span className={styles.locationStatusError}>
                  Couldn't get location — the address text will be used for navigation instead.
                </span>
              )}
              {mapsPreviewUrl && (
                <a
                  href={mapsPreviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.mapPreviewLink}
                >
                  <FiExternalLink size={11} /> Preview in Google Maps
                </a>
              )}
            </div>
          </div>

          <div className={styles.sectionDivider}>
            <span>PAN &amp; GST</span>
          </div>

          <div className={styles.fieldRow}>
            <div className={styles.field}>
              <label className={styles.label}>PAN</label>
              <input
                className={styles.input}
                placeholder="AAECE1234F"
                style={{ textTransform: "uppercase" }}
                {...register("pan", { pattern: PAN_PATTERN })}
              />
              {errors.pan && <p className={styles.errorText}>Enter a valid PAN (e.g. AAECE1234F)</p>}
            </div>
            <div className={styles.field}>
              <label className={styles.label}>GST</label>
              <input
                className={styles.input}
                placeholder="33AAECE1234F1Z5"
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
              <input className={styles.input} placeholder="e.g. HDFC Bank" {...register("bankName")} />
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
            {isEditMode ? "Update Party" : "Save Party"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CustomerCreate;
