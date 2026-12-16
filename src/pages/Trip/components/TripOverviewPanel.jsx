import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Swal from "sweetalert2";
import {
  FiX as FiClose,
  FiMapPin as FiPin,
  FiMail as FiEmail,
  FiDownload as FiDown,
  FiPlus as FiAdd,
  FiSmartphone as FiPhone,
  FiCheckCircle as FiCheck,
  FiTruck,
  FiClock,
  FiFileText,
} from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import Badge from "../../../components/Badge/Badge";
import EmptyState from "../../../components/EmptyState/EmptyState";
import { getInvoicesByTrip } from "../data/invoiceStore";
import { CUSTOMERS } from "../data/tripMasterData";
import { shareViaWhatsApp, shareViaEmail, downloadTripSummary } from "../utils/shareUtils";
import { getLRs } from "../../../services/lrStore";
import InvoiceFormModal from "../../Invoice/components/InvoiceFormModal";
import styles from "./TripOverviewPanel.module.css";

const STATUS_VARIANT = {
  Running: "info",
  Loading: "warning",
  "In Transit": "info",
  "At Party Point": "purple",
  Delivered: "success",
  Unbilled: "default",
  Closed: "default",
  Delayed: "danger",
  Unpaid: "warning",
  Sent: "info",
  Paid: "success",
};

const TRIP_STEPS = ["Loading", "Loaded", "In Transit", "At Party Point", "Delivered"];

const TripOverviewPanel = ({ open, trip, onClose }) => {
  const [invoices, setInvoices] = useState([]);
  const [tripStatus, setTripStatus] = useState("In Transit");
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);

  useEffect(() => {
    if (open && trip) {
      setInvoices(getInvoicesByTrip(trip.id));
      setTripStatus(trip.status || "In Transit");
    }
  }, [open, trip]);

  if (!open || !trip) return null;

  const customerRecord = CUSTOMERS.find((c) => c.name === trip.customer);
  const customerPhone = customerRecord?.phone || "";
  const customerEmail = customerRecord?.email || "";
  const latestInvoice = invoices[0] || null;

  const refreshInvoices = () => setInvoices(getInvoicesByTrip(trip.id));

  // Find LRs attached to this trip
  const attachedLRs = getLRs().filter((l) => l.tripId === trip.id);

  const handleUpdateStatus = (newStatus) => {
    setTripStatus(newStatus);
    trip.status = newStatus;
    Swal.fire({
      icon: "success",
      title: `Status: ${newStatus}`,
      text: "Trip status updated and pushed to Driver Mobile App.",
      timer: 1400,
      showConfirmButton: false,
    });
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.panel} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.header}>
          <div>
            <div className={styles.headerTop}>
              <h4 className={styles.title}>{trip.id}</h4>
              <Badge variant={STATUS_VARIANT[tripStatus] || "default"}>{tripStatus}</Badge>
            </div>
            <p className={styles.subtitle}>
              <FiPin size={12} /> {trip.route}
            </p>
          </div>
          <button className={styles.closeBtn} onClick={onClose} aria-label="Close">
            <FiClose size={18} />
          </button>
        </div>

        <div className={styles.body}>
          {/* Driver Mobile App Sync Banner (Own Truck) */}
          {trip.category === "Own Truck" && (
            <div className={styles.driverSyncCard}>
              <div className={styles.driverSyncLeft}>
                <FiPhone size={18} />
                <div>
                  <strong>Driver Mobile App &bull; Active Sync</strong>
                  <p>
                    Vehicle: <strong>{trip.vehicle}</strong> &bull; Driver: {trip.driverOrVendor}
                  </p>
                </div>
              </div>
              <Link to="/driver-app" target="_blank" className={styles.openDriverAppBtn}>
                Open Driver View &rarr;
              </Link>
            </div>
          )}

          {/* Trip Lifecycle Stepper */}
          <div className={styles.stepperContainer}>
            <span className={styles.stepperLabel}>Trip Lifecycle Progress:</span>
            <div className={styles.stepperPills}>
              {TRIP_STEPS.map((st) => (
                <button
                  key={st}
                  type="button"
                  className={`${styles.stepPill} ${tripStatus === st ? styles.stepPillActive : ""}`}
                  onClick={() => handleUpdateStatus(st)}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Trip Summary Grid */}
          <div className={styles.summaryGrid}>
            <div className={styles.summaryItem}>
              <span>Category</span>
              <strong>{trip.category}</strong>
            </div>
            <div className={styles.summaryItem}>
              <span>Party</span>
              <strong>{trip.customer}</strong>
            </div>
            <div className={styles.summaryItem}>
              <span>Vehicle</span>
              <strong>{trip.vehicle}</strong>
            </div>
            <div className={styles.summaryItem}>
              <span>Driver / Vendor</span>
              <strong>{trip.driverOrVendor}</strong>
            </div>
            <div className={styles.summaryItem}>
              <span>Freight</span>
              <strong>₹{trip.freight.toLocaleString("en-IN")}</strong>
            </div>
            <div className={styles.summaryItem}>
              <span>Date</span>
              <strong>{trip.date}</strong>
            </div>
          </div>

          {/* Send Trip Details Card */}
          <div className={styles.sendCard}>
            <div className={styles.sendCardHeading}>Send Trip Details via WhatsApp / Email</div>
            <p className={styles.sendCardHint}>
              Share dispatch details, truck reg no, and tracking with party or driver.
            </p>
            <div className={styles.sendActions}>
              <button
                className={`${styles.sendBtn} ${styles.whatsappBtn}`}
                onClick={() => shareViaWhatsApp(trip, latestInvoice, customerPhone)}
              >
                <FaWhatsapp size={15} /> WhatsApp
              </button>
              <button
                className={styles.sendBtn}
                onClick={() => shareViaEmail(trip, latestInvoice, customerEmail)}
              >
                <FiEmail size={15} /> Email
              </button>
              <button
                className={styles.sendBtn}
                onClick={() => downloadTripSummary(trip, invoices)}
              >
                <FiDown size={15} /> Download
              </button>
            </div>
          </div>

          {/* Attached LRs & Invoices */}
          <div className={styles.invoiceSection}>
            <div className={styles.invoiceSectionHeader}>
              <h5>Attached Consignments (LRs)</h5>
              <button className={styles.addInvoiceBtn} onClick={() => setInvoiceModalOpen(true)}>
                <FiAdd size={14} /> New Invoice
              </button>
            </div>

            {attachedLRs.length > 0 ? (
              <div className={styles.invoiceList}>
                {attachedLRs.map((lr) => (
                  <div key={lr.id} className={styles.invoiceRow}>
                    <div>
                      <p className={styles.invoiceId}>{lr.lrNumber}</p>
                      <p className={styles.invoiceLr}>
                        {lr.partyName} &bull; {lr.fromStation.split(",")[0]} &rarr; {lr.toStation.split(",")[0]}
                      </p>
                    </div>
                    <div className={styles.invoiceRight}>
                      <span className={styles.invoiceAmount}>
                        ₹{lr.freight.toLocaleString("en-IN")}
                      </span>
                      <Badge variant={STATUS_VARIANT[lr.status] || "default"}>{lr.status}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : invoices.length > 0 ? (
              <div className={styles.invoiceList}>
                {invoices.map((inv) => (
                  <div key={inv.id} className={styles.invoiceRow}>
                    <div>
                      <p className={styles.invoiceId}>{inv.id}</p>
                      <p className={styles.invoiceLr}>LR {inv.lrNumber} &bull; {inv.date}</p>
                    </div>
                    <div className={styles.invoiceRight}>
                      <span className={styles.invoiceAmount}>
                        ₹{inv.amount.toLocaleString("en-IN")}
                      </span>
                      <Badge variant={STATUS_VARIANT[inv.status] || "default"}>{inv.status}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                title="No LRs attached yet"
                message="Attach an existing LR or create a new invoice for this trip."
              />
            )}
          </div>
        </div>
      </div>

      <InvoiceFormModal
        open={invoiceModalOpen}
        presetTripId={trip.id}
        onClose={() => setInvoiceModalOpen(false)}
        onCreated={refreshInvoices}
      />
    </div>
  );
};

export default TripOverviewPanel;
