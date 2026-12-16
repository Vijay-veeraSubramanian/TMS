import React, { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import dayjs from "dayjs";
import Swal from "sweetalert2";
import {
  FiArrowLeft,
  FiPrinter,
  FiCheckCircle,
  FiUpload,
  FiTruck,
  FiFileText,
  FiMapPin,
  FiShield,
  FiDollarSign,
  FiClock,
  FiExternalLink,
  FiPackage,
  FiPlus,
  FiEdit2,
} from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import Badge from "../../components/Badge/Badge";
import EmptyState from "../../components/EmptyState/EmptyState";
import { getLRById, updateLR } from "../../services/lrStore";
import { getTripById } from "../Trip/data/tripStore";
import { getInvoiceById } from "../../services/invoiceService";
import { recordPartyClaim } from "../../services/voucherStore";
import BiltyModal from "./components/BiltyModal";
import PodModal from "./components/PodModal";
import TaxInvoiceModal from "../Invoice/components/TaxInvoiceModal";
import styles from "./LROverview.module.css";

const STATUS_VARIANT = {
  Pending: "warning",
  Dispatched: "info",
  "In Transit": "info",
  "At Party Point": "purple",
  Delivered: "success",
  "Bill Raised": "default",
  Cancelled: "danger",
};

const LIFECYCLE_STEPS = [
  { key: "Pending", label: "LR Booked" },
  { key: "In Transit", label: "Trip Assigned / Transit" },
  { key: "At Party Point", label: "At Party Point" },
  { key: "Delivered", label: "Delivered" },
  { key: "POD Verified", label: "POD Verified" },
  { key: "Bill Raised", label: "Invoice Raised" },
];

const LROverview = () => {
  const { lrId } = useParams();
  const navigate = useNavigate();

  const [lr, setLr] = useState(() => getLRById(lrId));
  const [biltyOpen, setBiltyOpen] = useState(false);
  const [podOpen, setPodOpen] = useState(false);
  const [taxInvoiceOpen, setTaxInvoiceOpen] = useState(false);
  const [claimModalOpen, setClaimModalOpen] = useState(false);
  const [claimDirection, setClaimDirection] = useState("CHARGE");
  const [claimCategory, setClaimCategory] = useState("Detention / Waiting Charge");
  const [claimAmount, setClaimAmount] = useState("");
  const [claimNotes, setClaimNotes] = useState("");

  const reloadLr = () => {
    setLr(getLRById(lrId));
  };

  const handleSaveLrClaim = (e) => {
    e.preventDefault();
    const amt = Number(claimAmount);
    if (!amt || amt <= 0) return;
    recordPartyClaim({
      lrId: lr.id,
      invoiceId: invoice?.id || null,
      tripId: lr.tripId || null,
      tripKind: trip?.category === "Brokerage" ? "MARKET" : "OWN",
      partyId: lr.partyId,
      partyName: lr.partyName,
      direction: claimDirection,
      category: claimCategory,
      amount: amt,
      notes: claimNotes || `${claimDirection === "CHARGE" ? "Charged" : "Paid"} on ${lr.lrNumber}`,
    });
    setClaimModalOpen(false);
    setClaimAmount("");
    setClaimNotes("");
    reloadLr();
    Swal.fire({
      icon: "success",
      title: claimDirection === "CHARGE" ? "Party Charged" : "Claim Deduction Logged",
      text: `₹${amt.toLocaleString("en-IN")} synced to LR ${lr.lrNumber}, Party Ledger & P&L.`,
      timer: 1500,
      showConfirmButton: false,
    });
  };

  const trip = useMemo(() => (lr?.tripId ? getTripById(lr.tripId) : null), [lr]);
  const invoice = useMemo(
    () => (lr?.invoiceNo ? getInvoiceById(lr.invoiceNo) : null),
    [lr]
  );

  if (!lr) {
    return (
      <div className={styles.page}>
        <button type="button" className={styles.backBtn} onClick={() => navigate("/lr")}>
          <FiArrowLeft size={15} /> Back to LR / Bilty Register
        </button>
        <EmptyState
          title="Lorry Receipt not found"
          message="This LR may have been deleted or does not exist."
        />
      </div>
    );
  }

  const gstAmount = lr.chargeGst
    ? Math.round(((lr.freight || 0) * (lr.gstRate || 5)) / 100)
    : 0;

  const currentStageIndex = (() => {
    if (lr.status === "Bill Raised") return 5;
    if (lr.pod?.received) return 4;
    if (lr.status === "Delivered") return 3;
    if (lr.status === "At Party Point") return 2;
    if (lr.status === "In Transit" || lr.status === "Dispatched" || lr.tripId) return 1;
    return 0;
  })();

  const handleManualStatusUpdate = (statusKey) => {
    if (statusKey === "POD Verified") {
      setPodOpen(true);
      return;
    }
    if (statusKey === "Bill Raised") {
      navigate("/invoices");
      return;
    }
    if (statusKey === "In Transit" && !lr.tripId) {
      navigate(`/trips/new?attachLr=${lr.lrNumber}`);
      return;
    }
    const updated = updateLR(lr.id, { status: statusKey });
    setLr(updated);
    Swal.fire({
      icon: "success",
      title: `LR Status: ${statusKey}`,
      text: `${lr.lrNumber} updated successfully.`,
      timer: 1300,
      showConfirmButton: false,
    });
  };

  const sendWhatsApp = () => {
    const text =
      `*WHEEL TRUCKERZ LOGISTICS — LR Overview*%0A` +
      `LR No: ${lr.lrNumber} (${lr.status})%0A` +
      `Date: ${lr.lrDate}%0A` +
      `Consignor: ${lr.partyName}%0A` +
      `Route: ${lr.fromStation} -> ${lr.toStation}%0A` +
      `Trip: ${lr.tripId || "Awaiting Dispatch"} | Vehicle: ${lr.vehicleNo || "Pending"}%0A` +
      `Freight: ₹${(lr.freight || 0).toLocaleString("en-IN")} | Balance: ₹${(lr.balanceAmount || 0).toLocaleString("en-IN")}`;
    window.open(`https://wa.me/?text=${text}`, "_blank", "noopener,noreferrer");
  };

  return (
    <div className={styles.page}>
      <button type="button" className={styles.backBtn} onClick={() => navigate("/lr")}>
        <FiArrowLeft size={15} /> Back to LR / Bilty Register
      </button>

      {/* ================= HEADER ================= */}
      <div className={styles.headerCard}>
        <div className={styles.headerLeft}>
          <div className={styles.lrBadgeIcon}>
            <FiFileText size={24} />
          </div>
          <div>
            <div className={styles.titleRow}>
              <h2>{lr.lrNumber}</h2>
              <Badge variant={STATUS_VARIANT[lr.status] || "default"}>{lr.status}</Badge>
              <span className={styles.idChip}>{lr.id}</span>
            </div>
            <p className={styles.subMeta}>
              Booked: <strong>{dayjs(lr.lrDate).format("DD MMM YYYY")}</strong>
              <span className={styles.dot}>&bull;</span>
              Due: <strong>{lr.dueDate ? dayjs(lr.dueDate).format("DD MMM YYYY") : "—"}</strong>
              <span className={styles.dot}>&bull;</span>
              Branch: <strong>{lr.branch || "Main Branch"}</strong>
            </p>
          </div>
        </div>

        <div className={styles.headerActions}>
          {!lr.tripId ? (
            <button
              type="button"
              className={styles.primaryActionBtn}
              onClick={() => navigate(`/trips/new?attachLr=${lr.lrNumber}`)}
            >
              <FiTruck size={15} /> Create Trip for LR
            </button>
          ) : (
            <button
              type="button"
              className={styles.outlinePrimaryBtn}
              onClick={() => navigate(`/trips/${lr.tripId}`)}
            >
              <FiTruck size={15} /> View Trip ({lr.tripId})
            </button>
          )}

          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={() => navigate(`/lr/${lr.id}/edit`)}
          >
            <FiEdit2 size={15} /> Edit LR
          </button>

          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={() => setPodOpen(true)}
          >
            {lr.pod?.received ? <FiCheckCircle size={15} /> : <FiUpload size={15} />}
            {lr.pod?.received ? "View POD" : "Upload POD"}
          </button>

          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={() => setBiltyOpen(true)}
          >
            <FiPrinter size={15} /> Print Bilty
          </button>

          <button
            type="button"
            className={styles.waBtn}
            onClick={sendWhatsApp}
            title="Send on WhatsApp"
          >
            <FaWhatsapp size={15} /> WhatsApp
          </button>
        </div>
      </div>

      {/* ================= LIFECYCLE STEPPER ================= */}
      <div className={styles.stepperCard}>
        <div className={styles.stepperHeader}>
          <span>End-to-End Consignment Lifecycle (LR &rarr; Trip &rarr; POD &rarr; Invoice)</span>
          <small>Click a stage to update or proceed</small>
        </div>
        <div className={styles.stepperGrid}>
          {LIFECYCLE_STEPS.map((st, idx) => {
            const done = idx <= currentStageIndex;
            const current = idx === currentStageIndex;
            return (
              <button
                key={st.key}
                type="button"
                className={`${styles.stepNode} ${done ? styles.stepDone : ""} ${current ? styles.stepCurrent : ""}`}
                onClick={() => handleManualStatusUpdate(st.key)}
              >
                <span className={styles.stepCircle}>{done ? <FiCheckCircle size={13} /> : idx + 1}</span>
                <span className={styles.stepText}>{st.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ================= MAIN TWO-COLUMN OVERVIEW ================= */}
      <div className={styles.layout}>
        {/* LEFT COLUMN */}
        <div className={styles.leftCol}>
          {/* Consignor & Consignee */}
          <div className={styles.partyPairGrid}>
            <div className={styles.card}>
              <div className={styles.cardHeading}>
                <span><FiMapPin size={14} /> Consignor (Billed Party)</span>
                <Badge variant="info">{lr.fromStation?.split(",")[0]}</Badge>
              </div>
              <h4 className={styles.partyName}>{lr.partyName}</h4>
              <p className={styles.partyDetail}>{lr.fromAddress || lr.fromStation}</p>
              <div className={styles.metaList}>
                <div><span>GSTIN</span><strong>{lr.partyGst || "Unregistered"}</strong></div>
                <div><span>Phone</span><strong>{lr.partyPhone || "—"}</strong></div>
                <div><span>Origin</span><strong>{lr.fromStation}</strong></div>
              </div>
            </div>

            <div className={styles.card}>
              <div className={styles.cardHeading}>
                <span><FiMapPin size={14} /> Consignee (Delivery Receiver)</span>
                <Badge variant="success">{lr.toStation?.split(",")[0]}</Badge>
              </div>
              <h4 className={styles.partyName}>{lr.consigneeName || lr.partyName}</h4>
              <p className={styles.partyDetail}>{lr.consigneeAddress || lr.toAddress || lr.toStation}</p>
              <div className={styles.metaList}>
                <div><span>GSTIN</span><strong>{lr.consigneeGst || "—"}</strong></div>
                <div><span>Phone</span><strong>{lr.consigneePhone || "—"}</strong></div>
                <div><span>Destination</span><strong>{lr.toStation}</strong></div>
              </div>
            </div>
          </div>

          {/* Consignment Goods & Weight */}
          <div className={styles.card}>
            <div className={styles.cardHeading}>
              <span><FiPackage size={14} /> Consignment Items &amp; Weight</span>
              <span className={styles.tagMuted}>
                {lr.totalQty || 0} {lr.qtyUnit || "Units"} &bull; {lr.totalWeight || 0} {lr.weightUnit || "TON"}
              </span>
            </div>

            <div className={styles.tableWrap}>
              <table className={styles.itemsTable}>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Description of Goods</th>
                    <th>Quantity</th>
                    <th>Weight</th>
                    <th style={{ textAlign: "right" }}>Amount (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  {(lr.items || []).map((item, i) => (
                    <tr key={item.id || i}>
                      <td>{i + 1}</td>
                      <td><strong>{item.description || "Commercial Cargo"}</strong></td>
                      <td>{item.qty} {item.unit || lr.qtyUnit}</td>
                      <td>{item.weight} {item.weightUnit || lr.weightUnit}</td>
                      <td style={{ textAlign: "right", fontWeight: 600 }}>
                        ₹{(item.amount || lr.freight || 0).toLocaleString("en-IN")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* E-Way Bill & Remarks */}
          <div className={styles.card}>
            <div className={styles.cardHeading}>
              <span><FiShield size={14} /> E-Way Bill &amp; Dispatch Instructions</span>
              {lr.ewayBillNumber ? (
                <Badge variant="success">EWB Linked</Badge>
              ) : (
                <Badge variant="warning">No EWB</Badge>
              )}
            </div>
            <div className={styles.ewayGrid}>
              <div className={styles.infoBox}>
                <span>E-Way Bill Number</span>
                <strong>{lr.ewayBillNumber || "Not Provided"}</strong>
              </div>
              <div className={styles.infoBox}>
                <span>Valid Upto</span>
                <strong>{lr.ewayExpiry || "—"}</strong>
              </div>
              <div className={styles.infoBoxFull}>
                <span>Delivery Remarks / Gate Instructions</span>
                <p>{lr.remarks || "Standard commercial delivery instructions."}</p>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className={styles.rightCol}>
          {/* Freight & GST Summary */}
          <div className={styles.card}>
            <div className={styles.cardHeading}>
              <span><FiDollarSign size={14} /> Freight &amp; GST Summary</span>
              <Badge variant={lr.billingType === "Paid" ? "success" : "info"}>
                {lr.billingType || "To Be Billed"}
              </Badge>
            </div>

            <div className={styles.financeList}>
              <div className={styles.financeRow}>
                <span>Rate Basis</span>
                <strong>{lr.rateType || "Flat Rate"} (₹{(lr.rate || lr.freight || 0).toLocaleString("en-IN")})</strong>
              </div>
              <div className={styles.financeRow}>
                <span>Basic Freight</span>
                <strong>₹{(lr.freight || 0).toLocaleString("en-IN")}</strong>
              </div>
              <div className={styles.financeRow}>
                <span>GST ({lr.chargeGst ? `${lr.gstRate || 5}% ${lr.gstMechanism || "RCM"}` : "Exempt"})</span>
                <span>
                  {lr.chargeGst
                    ? lr.gstMechanism === "RCM"
                      ? `₹${gstAmount.toLocaleString("en-IN")} (Paid by Party)`
                      : `₹${gstAmount.toLocaleString("en-IN")} (FCM)`
                    : "₹0"}
                </span>
              </div>
              <div className={styles.financeRow}>
                <span>Advance Received</span>
                <span className={styles.greenText}>-₹{(lr.advanceAmount || 0).toLocaleString("en-IN")}</span>
              </div>
              {(lr.claimReceivable || 0) > 0 && (
                <div className={styles.financeRow}>
                  <span>Party Claims Charged (+)</span>
                  <span>+₹{(lr.claimReceivable || 0).toLocaleString("en-IN")}</span>
                </div>
              )}
              {(lr.claimPayable || 0) > 0 && (
                <div className={styles.financeRow}>
                  <span>Party Claims Paid / Deducted (−)</span>
                  <span className={styles.greenText}>-₹{(lr.claimPayable || 0).toLocaleString("en-IN")}</span>
                </div>
              )}
              <div className={styles.financeDivider} />
              <div className={styles.financeTotal}>
                <span>Balance Receivable</span>
                <strong>
                  ₹
                  {(
                    lr.balanceAmount ??
                    Math.max(
                      (lr.freight || 0) +
                        (lr.claimReceivable || 0) -
                        (lr.advanceAmount || 0) -
                        (lr.claimPayable || 0),
                      0
                    )
                  ).toLocaleString("en-IN")}
                </strong>
              </div>
              <button
                type="button"
                className={styles.secondaryBtnFull}
                style={{ marginTop: "0.75rem" }}
                onClick={() => setClaimModalOpen(true)}
              >
                + Record Party Claim (Charge / Pay Party)
              </button>
            </div>
          </div>

          {/* Trip Allocation Card */}
          <div className={styles.card}>
            <div className={styles.cardHeading}>
              <span><FiTruck size={14} /> Trip &amp; Vehicle Allocation</span>
              {trip ? (
                <Badge variant={trip.category === "Own Truck" ? "info" : "warning"}>
                  {trip.category}
                </Badge>
              ) : (
                <Badge variant="warning">Unassigned</Badge>
              )}
            </div>

            {lr.tripId ? (
              <div className={styles.tripLinkedBox}>
                <div className={styles.tripTopRow}>
                  <div>
                    <span className={styles.smallLabel}>Linked Trip ID</span>
                    <strong className={styles.tripIdTitle}>{lr.tripId}</strong>
                  </div>
                  <button
                    type="button"
                    className={styles.linkActionBtn}
                    onClick={() => navigate(`/trips/${lr.tripId}`)}
                  >
                    Open Trip Overview <FiExternalLink size={13} />
                  </button>
                </div>

                <div className={styles.metaList}>
                  <div><span>Vehicle No</span><strong>{trip?.vehicle || lr.vehicleNo || "—"}</strong></div>
                  <div><span>Driver / Vendor</span><strong>{trip?.driverOrVendor || lr.driverName || "—"}</strong></div>
                  <div><span>Contact</span><strong>{trip?.driverPhone || lr.driverPhone || "—"}</strong></div>
                  <div><span>Trip Status</span><strong>{trip?.status || lr.status}</strong></div>
                </div>
              </div>
            ) : (
              <div className={styles.emptyActionBox}>
                <p>This LR is currently pending dispatch and has not been assigned to a vehicle or trip.</p>
                <button
                  type="button"
                  className={styles.primaryActionBtnFull}
                  onClick={() => navigate(`/trips/new?attachLr=${lr.lrNumber}`)}
                >
                  <FiPlus size={14} /> Create &amp; Dispatch Trip Against This LR
                </button>
              </div>
            )}
          </div>

          {/* POD Proof Card */}
          <div className={styles.card}>
            <div className={styles.cardHeading}>
              <span><FiCheckCircle size={14} /> Proof of Delivery (POD)</span>
              <Badge variant={lr.pod?.received ? "success" : "warning"}>
                {lr.pod?.received ? "POD Verified" : "Pending POD"}
              </Badge>
            </div>

            {lr.pod?.received ? (
              <div className={styles.podCardBody}>
                <div className={styles.metaList}>
                  <div><span>POD No</span><strong>{lr.pod.podNumber}</strong></div>
                  <div><span>Received At</span><strong>{lr.pod.receivedAt || "—"}</strong></div>
                </div>
                {lr.pod.notes && <p className={styles.podNotes}>{lr.pod.notes}</p>}
                {lr.pod.fileUrl && (
                  <img src={lr.pod.fileUrl} alt="POD Preview" className={styles.podThumb} />
                )}
                <button
                  type="button"
                  className={styles.secondaryBtnFull}
                  onClick={() => setPodOpen(true)}
                >
                  View Full POD Document
                </button>
              </div>
            ) : (
              <div className={styles.emptyActionBox}>
                <p>Upload consignee-signed POD copy upon delivery to unlock tax billing.</p>
                <button
                  type="button"
                  className={styles.secondaryBtnFull}
                  onClick={() => setPodOpen(true)}
                >
                  <FiUpload size={14} /> Upload Signed POD Copy
                </button>
              </div>
            )}
          </div>

          {/* Billing / Invoice Card */}
          <div className={styles.card}>
            <div className={styles.cardHeading}>
              <span><FiClock size={14} /> Billing &amp; Invoice Status</span>
              <Badge variant={invoice ? (invoice.status === "Paid" ? "success" : "warning") : "default"}>
                {invoice ? invoice.status : "Unbilled"}
              </Badge>
            </div>

            {invoice ? (
              <div className={styles.tripLinkedBox}>
                <div className={styles.tripTopRow}>
                  <div>
                    <span className={styles.smallLabel}>Tax Invoice</span>
                    <strong className={styles.tripIdTitle}>{invoice.invoiceNumber}</strong>
                  </div>
                  <button
                    type="button"
                    className={styles.linkActionBtn}
                    onClick={() => setTaxInvoiceOpen(true)}
                  >
                    View Tax Invoice <FiExternalLink size={13} />
                  </button>
                </div>
                <div className={styles.metaList}>
                  <div><span>Invoice Date</span><strong>{invoice.invoiceDate}</strong></div>
                  <div><span>Billed Amount</span><strong>₹{(invoice.totalFreight || 0).toLocaleString("en-IN")}</strong></div>
                  <div><span>Received</span><strong>₹{(invoice.freightReceivedAdvance || 0).toLocaleString("en-IN")}</strong></div>
                  <div><span>Balance Due</span><strong>₹{(invoice.balanceDue || 0).toLocaleString("en-IN")}</strong></div>
                </div>
              </div>
            ) : (
              <div className={styles.emptyActionBox}>
                <p>
                  {lr.pod?.received
                    ? "POD is verified! You can raise the party tax invoice now."
                    : "Complete delivery & POD to raise the tax invoice in Billing."}
                </p>
                <button
                  type="button"
                  className={styles.secondaryBtnFull}
                  onClick={() => navigate("/invoices")}
                >
                  Go to Freight Invoicing &rarr;
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      <BiltyModal open={biltyOpen} lr={lr} onClose={() => setBiltyOpen(false)} />
      <PodModal
        open={podOpen}
        lr={lr}
        onClose={() => setPodOpen(false)}
        onPodUpdated={reloadLr}
      />
      <TaxInvoiceModal
        open={taxInvoiceOpen}
        invoice={invoice}
        onClose={() => setTaxInvoiceOpen(false)}
      />

      {claimModalOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15,23,42,0.55)",
            zIndex: 1100,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "1rem",
          }}
          onClick={() => setClaimModalOpen(false)}
        >
          <form
            style={{
              background: "var(--bg-slate-50, #fff)",
              width: "100%",
              maxWidth: 420,
              borderRadius: 12,
              padding: "1.2rem",
              display: "flex",
              flexDirection: "column",
              gap: "0.75rem",
            }}
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveLrClaim}
          >
            <h4 style={{ margin: 0 }}>Party Claim — {lr.lrNumber}</h4>
            <label style={{ fontSize: "0.8rem", fontWeight: 600 }}>
              Claim Type
              <select
                value={claimDirection}
                onChange={(e) => setClaimDirection(e.target.value)}
                style={{ width: "100%", padding: "0.5rem", marginTop: 4, borderRadius: 6, border: "1px solid var(--line-slate-200)" }}
              >
                <option value="CHARGE">Charge Party (Detention / Extra — Dr Party)</option>
                <option value="PAY">Pay Party (Shortage / Damage / Late — Cr Party)</option>
              </select>
            </label>
            <label style={{ fontSize: "0.8rem", fontWeight: 600 }}>
              Category
              <select
                value={claimCategory}
                onChange={(e) => setClaimCategory(e.target.value)}
                style={{ width: "100%", padding: "0.5rem", marginTop: 4, borderRadius: 6, border: "1px solid var(--line-slate-200)" }}
              >
                <option value="Detention / Waiting Charge">Detention / Waiting Charge</option>
                <option value="Loading / Union Recovery">Loading / Union Recovery</option>
                <option value="Shortage">Shortage</option>
                <option value="Damage / Dented">Damage / Dented</option>
                <option value="Late Delivery">Late Delivery</option>
                <option value="Cut Open / Material Lost">Cut Open / Material Lost</option>
                <option value="Other">Other</option>
              </select>
            </label>
            <label style={{ fontSize: "0.8rem", fontWeight: 600 }}>
              Amount (₹)
              <input
                type="number"
                min="1"
                value={claimAmount}
                onChange={(e) => setClaimAmount(e.target.value)}
                required
                style={{ width: "100%", padding: "0.5rem", marginTop: 4, borderRadius: 6, border: "1px solid var(--line-slate-200)" }}
              />
            </label>
            <label style={{ fontSize: "0.8rem", fontWeight: 600 }}>
              Notes
              <input
                type="text"
                placeholder="Reason / remarks"
                value={claimNotes}
                onChange={(e) => setClaimNotes(e.target.value)}
                style={{ width: "100%", padding: "0.5rem", marginTop: 4, borderRadius: 6, border: "1px solid var(--line-slate-200)" }}
              />
            </label>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem" }}>
              <button type="button" className={styles.secondaryBtn} onClick={() => setClaimModalOpen(false)}>Cancel</button>
              <button type="submit" className={styles.primaryActionBtn}>Save Claim</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default LROverview;
