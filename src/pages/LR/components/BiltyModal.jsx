import React, { useRef, useState } from "react";
import { FiX, FiPrinter, FiDownload, FiCheckCircle, FiTruck } from "react-icons/fi";
import styles from "./BiltyModal.module.css";

const COPIES = ["Consignor Copy", "Consignee Copy", "Transporter Copy", "Driver Copy"];

const BiltyModal = ({ open, lr, onClose }) => {
  const [selectedCopy, setSelectedCopy] = useState("Consignor Copy");
  const printAreaRef = useRef(null);

  if (!open || !lr) return null;

  const handlePrint = () => {
    window.print();
  };

  const totalAmount = lr.freight || 0;
  const advance = lr.advanceAmount || 0;
  const balance = lr.balanceAmount || Math.max(totalAmount - advance, 0);

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        {/* Top Control Bar (Hidden in Print) */}
        <div className={styles.topBar}>
          <div className={styles.copyTabs}>
            {COPIES.map((copy) => (
              <button
                key={copy}
                type="button"
                className={`${styles.copyBtn} ${selectedCopy === copy ? styles.copyBtnActive : ""}`}
                onClick={() => setSelectedCopy(copy)}
              >
                {copy}
              </button>
            ))}
          </div>

          <div className={styles.actionGroup}>
            <button type="button" className={styles.printActionBtn} onClick={handlePrint}>
              <FiPrinter size={15} /> Print Bilty
            </button>
            <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close">
              <FiX size={18} />
            </button>
          </div>
        </div>

        {/* Bilty Document Sheet (Visible & Printable) */}
        <div className={styles.sheetWrap}>
          <div className={styles.biltySheet} data-keep-light ref={printAreaRef}>
            {/* Header */}
            <div className={styles.biltyHeader}>
              <div className={styles.transporterBranding}>
                <h2>WHEEL TRUCKERZ LOGISTICS</h2>
                <p className={styles.transporterSub}>
                  Fleet Owners &amp; Heavy Cargo Transport Contractors (South India Network)
                </p>
                <p className={styles.transporterAddress}>
                  Head Office: 48, Transport Nagar, NH-44, Chennai, Tamil Nadu — 600032
                </p>
                <p className={styles.transporterContact}>
                  Phone: +91 87600 73577 &bull; Email: dispatch@wheeltruckerz.example &bull; GSTIN: 33ABOCS3852N1ZQ
                </p>
              </div>

              <div className={styles.biltyMeta}>
                <div className={styles.copyBadge}>{selectedCopy}</div>
                <div className={styles.lrNoBox}>
                  <span>LR / BILTY NO.</span>
                  <strong>{lr.lrNumber}</strong>
                </div>
                <div className={styles.lrDateRow}>
                  <span>Date:</span>
                  <strong>{lr.lrDate}</strong>
                </div>
                {lr.tripId && (
                  <div className={styles.lrDateRow}>
                    <span>Trip ID:</span>
                    <strong>{lr.tripId}</strong>
                  </div>
                )}
              </div>
            </div>

            {/* Sub-Header Notice */}
            <div className={styles.subNotice}>
              <span>CONSIGNMENT NOTE ISSUED UNDER THE CARRIAGE BY ROAD ACT, 2007</span>
              <span>E-WAY BILL NO: <strong>{lr.ewayBillNumber || "—"}</strong></span>
            </div>

            {/* Consignor & Consignee Columns */}
            <div className={styles.partyGrid}>
              <div className={styles.partyCol}>
                <div className={styles.colTitle}>CONSIGNOR (From / Sender)</div>
                <div className={styles.partyDetails}>
                  <p className={styles.partyName}>{lr.partyName}</p>
                  <p className={styles.partyAddr}>{lr.fromAddress || lr.fromStation}</p>
                  <p className={styles.partyGst}>
                    <span>GSTIN:</span> <strong>{lr.partyGst || "Unregistered"}</strong>
                  </p>
                  <p className={styles.partyPhone}>
                    <span>Contact:</span> {lr.partyPhone || "—"}
                  </p>
                </div>
                <div className={styles.stationBadge}>
                  <span>FROM STATION:</span> <strong>{lr.fromStation}</strong>
                </div>
              </div>

              <div className={styles.partyCol}>
                <div className={styles.colTitle}>CONSIGNEE (To / Receiver)</div>
                <div className={styles.partyDetails}>
                  <p className={styles.partyName}>{lr.consigneeName || lr.partyName}</p>
                  <p className={styles.partyAddr}>{lr.consigneeAddress || lr.toAddress || lr.toStation}</p>
                  <p className={styles.partyGst}>
                    <span>GSTIN:</span> <strong>{lr.consigneeGst || "—"}</strong>
                  </p>
                  <p className={styles.partyPhone}>
                    <span>Contact:</span> {lr.consigneePhone || "—"}
                  </p>
                </div>
                <div className={styles.stationBadge}>
                  <span>TO STATION:</span> <strong>{lr.toStation}</strong>
                </div>
              </div>
            </div>

            {/* Vehicle & Driver Strip */}
            <div className={styles.vehicleStrip}>
              <div>
                <span>VEHICLE REG NO:</span>
                <strong>{lr.vehicleNo || "Awaiting Assignment"}</strong>
              </div>
              <div>
                <span>DRIVER NAME:</span>
                <strong>{lr.driverName || "—"}</strong>
              </div>
              <div>
                <span>DRIVER CONTACT:</span>
                <strong>{lr.driverPhone || "—"}</strong>
              </div>
              <div>
                <span>DELIVERY DUE DATE:</span>
                <strong>{lr.dueDate || "—"}</strong>
              </div>
            </div>

            {/* Goods / Consignment Table */}
            <table className={styles.goodsTable}>
              <thead>
                <tr>
                  <th style={{ width: "8%" }}>Sr.</th>
                  <th style={{ width: "42%" }}>Description of Goods (Said to Contain)</th>
                  <th style={{ width: "15%" }}>Packages / Qty</th>
                  <th style={{ width: "15%" }}>Charged Weight</th>
                  <th style={{ width: "20%", textAlign: "right" }}>Amount (₹)</th>
                </tr>
              </thead>
              <tbody>
                {(lr.items || []).map((item, idx) => (
                  <tr key={idx}>
                    <td>{idx + 1}</td>
                    <td>
                      <strong>{item.description}</strong>
                      <div className={styles.itemRemark}>Standard Commercial Goods Packaging</div>
                    </td>
                    <td>
                      {item.qty} {item.unit || lr.qtyUnit || "Units"}
                    </td>
                    <td>
                      {item.weight} {item.weightUnit || lr.weightUnit || "TON"}
                    </td>
                    <td style={{ textAlign: "right", fontWeight: 600 }}>
                      ₹{(item.amount || lr.freight).toLocaleString("en-IN")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Financial Summary & Conditions */}
            <div className={styles.bottomSection}>
              <div className={styles.termsBox}>
                <h4>TERMS &amp; CONDITIONS</h4>
                <ol>
                  <li>Goods booked and transported at Owner's risk.</li>
                  <li>Company is not responsible for any internal leakage, breakage, or climatic damage.</li>
                  <li>
                    Demurrage charges applicable @ ₹1,500/day after 24 hours of arrival at destination.
                  </li>
                  <li>All disputes are strictly subject to Chennai Jurisdiction only.</li>
                  <li>
                    GST Liability:{" "}
                    <strong>
                      {lr.gstMechanism === "RCM"
                        ? "Tax payable on Reverse Charge (RCM) by recipient"
                        : "Forward Charge (FCM)"}
                    </strong>
                  </li>
                </ol>
              </div>

              <div className={styles.chargesBox}>
                <div className={styles.chargeRow}>
                  <span>Freight Rate ({lr.rateType || "Flat"}):</span>
                  <span>₹{(lr.rate || lr.freight).toLocaleString("en-IN")}</span>
                </div>
                <div className={styles.chargeRow}>
                  <span>Basic Freight:</span>
                  <strong>₹{totalAmount.toLocaleString("en-IN")}</strong>
                </div>
                <div className={styles.chargeRow}>
                  <span>Advance Received:</span>
                  <span>₹{advance.toLocaleString("en-IN")}</span>
                </div>
                <div className={`${styles.chargeRow} ${styles.totalRow}`}>
                  <span>BALANCE TO PAY:</span>
                  <strong>₹{balance.toLocaleString("en-IN")}</strong>
                </div>
                <div className={styles.billingTypeChip}>
                  <span>Billing: <strong>{lr.billingType || "To Be Billed"}</strong></span>
                </div>
              </div>
            </div>

            {/* Signatures */}
            <div className={styles.signatureGrid}>
              <div className={styles.signBox}>
                <div className={styles.signLine} />
                <p>Consignor / Agent Signature</p>
              </div>
              <div className={styles.signBox}>
                <div className={styles.signLine} />
                <p>Driver / Carrier Signature</p>
              </div>
              <div className={styles.signBox}>
                <div className={styles.signStamp}>FOR WHEEL TRUCKERZ LOGISTICS</div>
                <div className={styles.signLine} />
                <p>Authorised Booking Clerk</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BiltyModal;
