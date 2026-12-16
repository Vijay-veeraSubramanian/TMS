import React, { useRef } from "react";
import { FiX, FiPrinter, FiDownload, FiCheckCircle } from "react-icons/fi";
import { getDefaultBankAccount } from "../../../services/bankStore";
import styles from "./TaxInvoiceModal.module.css";

const TaxInvoiceModal = ({ open, invoice, onClose }) => {
  const printRef = useRef(null);
  const defaultBank = getDefaultBankAccount();

  if (!open || !invoice) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        {/* Top Control Bar */}
        <div className={styles.topBar}>
          <span className={styles.invoiceMetaTitle}>
            Tax Invoice Preview &bull; <strong>{invoice.invoiceNumber}</strong>
          </span>

          <div className={styles.topActions}>
            <button type="button" className={styles.printBtn} onClick={handlePrint}>
              <FiPrinter size={15} /> Print Invoice
            </button>
            <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close">
              <FiX size={18} />
            </button>
          </div>
        </div>

        {/* Printable Invoice Sheet */}
        <div className={styles.sheetWrap}>
          <div className={styles.invoiceSheet} data-keep-light ref={printRef}>
            {/* Header */}
            <div className={styles.header}>
              <div className={styles.branding}>
                <h2>WHEEL TRUCKERZ LOGISTICS</h2>
                <p>Fleet Owners &bull; Heavy Cargo Freight Contractors</p>
                <p>NH-44 Transport Nagar, Chennai, Tamil Nadu — 600032</p>
                <p>Phone: +91 87600 73577 &bull; Email: accounts@wheeltruckerz.example</p>
              </div>

              <div className={styles.headerRight}>
                <div className={styles.taxInvoiceTitle}>TAX INVOICE</div>
                <div className={styles.metaRow}>
                  <span>PAN:</span> <strong>ABOCS3852N</strong>
                </div>
                <div className={styles.metaRow}>
                  <span>GSTIN:</span> <strong>33ABOCS3852N1ZQ</strong>
                </div>
                <div className={styles.metaRow}>
                  <span>SAC/HSN:</span> <strong>996511</strong> (Goods Transport)
                </div>
              </div>
            </div>

            {/* Invoice & Party Details Grid */}
            <div className={styles.infoGrid}>
              <div className={styles.partyBox}>
                <span className={styles.sectionLabel}>BILLED TO (Party / Consignor):</span>
                <h4>{invoice.partyName}</h4>
                <p>{invoice.partyAddress}</p>
                <p>
                  <span>GSTIN:</span> <strong>{invoice.partyGst || "Unregistered"}</strong>
                </p>
              </div>

              <div className={styles.invoiceMetaBox}>
                <div className={styles.metaItem}>
                  <span>Invoice Number:</span>
                  <strong>{invoice.invoiceNumber}</strong>
                </div>
                <div className={styles.metaItem}>
                  <span>Invoice Date:</span>
                  <strong>{invoice.invoiceDate}</strong>
                </div>
                <div className={styles.metaItem}>
                  <span>Payment Due Date:</span>
                  <strong>{invoice.dueDate || "15 Days"}</strong>
                </div>
                <div className={styles.metaItem}>
                  <span>Billing Branch:</span>
                  <span>{invoice.branch || "Chennai"}</span>
                </div>
              </div>
            </div>

            {/* Consignment Particulars Table */}
            <table className={styles.itemsTable}>
              <thead>
                <tr>
                  <th style={{ width: "6%" }}>SN</th>
                  <th style={{ width: "22%" }}>LR Number &amp; Date</th>
                  <th style={{ width: "28%" }}>Route &amp; Vehicle Details</th>
                  <th style={{ width: "24%" }}>Cargo Particulars</th>
                  <th style={{ width: "20%", textAlign: "right" }}>Freight Amount (₹)</th>
                </tr>
              </thead>
              <tbody>
                {(invoice.lrs || [
                  {
                    lrNumber: "B1-2026-1",
                    lrDate: invoice.invoiceDate,
                    route: "Chennai → Coimbatore",
                    items: "Cotton Yarn Cones (12 TON)",
                    freight: invoice.totalFreight,
                  },
                ]).map((lr, idx) => (
                  <tr key={idx}>
                    <td>{idx + 1}</td>
                    <td>
                      <strong>{lr.lrNumber}</strong>
                      <span className={styles.cellSub}>{lr.lrDate}</span>
                      {lr.podNumber && (
                        <span className={styles.cellSub}>POD: {lr.podNumber}</span>
                      )}
                    </td>
                    <td>
                      <strong>{lr.route}</strong>
                      <span className={styles.cellSub}>Truck: {invoice.vehicleNo || "TN55J5542"}</span>
                    </td>
                    <td>{lr.items}</td>
                    <td style={{ textAlign: "right", fontWeight: 700 }}>
                      ₹{lr.freight.toLocaleString("en-IN")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Bottom Financials & Bank Details */}
            <div className={styles.bottomGrid}>
              {/* Payment Details */}
              <div className={styles.bankBox}>
                <span className={styles.sectionLabel}>PAYMENT DETAILS (NEFT / RTGS):</span>
                <p>
                  <span>Bank Name:</span> <strong>{defaultBank?.bankName || "HDFC Bank Ltd"}</strong>
                </p>
                <p>
                  <span>Account Name:</span> <strong>{defaultBank?.accountHolder || "Wheel Truckerz Logistics"}</strong>
                </p>
                <p>
                  <span>Account Number:</span> <strong>{defaultBank?.accountNumber || "50200088991122"}</strong>
                </p>
                <p>
                  <span>IFSC Code:</span> <strong>{defaultBank?.ifsc || "HDFC0000123"}</strong>
                </p>
                <p>
                  <span>Branch:</span> <strong>{defaultBank?.branch || "Guindy Branch, Chennai"}</strong>
                </p>
                {defaultBank?.upiId && (
                  <p>
                    <span>UPI ID:</span> <strong>{defaultBank.upiId}</strong>
                  </p>
                )}
              </div>

              {/* Financial Calculation Statement */}
              <div className={styles.statementBox}>
                <div className={styles.stmtRow}>
                  <span>Total Gross Freight:</span>
                  <strong>₹{invoice.totalFreight.toLocaleString("en-IN")}</strong>
                </div>
                {invoice.freightReceivedAdvance > 0 && (
                  <div className={styles.stmtRow}>
                    <span>Advance Received (-):</span>
                    <span>-₹{invoice.freightReceivedAdvance.toLocaleString("en-IN")}</span>
                  </div>
                )}
                {invoice.claimsPayable > 0 && (
                  <div className={styles.stmtRow}>
                    <span>Claims / Shortage Deduction (-):</span>
                    <span>-₹{invoice.claimsPayable.toLocaleString("en-IN")}</span>
                  </div>
                )}
                {invoice.tdsAmount > 0 && (
                  <div className={styles.stmtRow}>
                    <span>TDS Deducted ({invoice.tdsRate}% u/s 194C) (-):</span>
                    <span>-₹{invoice.tdsAmount.toLocaleString("en-IN")}</span>
                  </div>
                )}
                <div className={styles.stmtDivider} />
                <div className={styles.stmtTotalRow}>
                  <span>BALANCE DUE:</span>
                  <strong>₹{invoice.balanceDue.toLocaleString("en-IN")}</strong>
                </div>
              </div>
            </div>

            {/* Declarations & Signatures */}
            <div className={styles.declarationsSection}>
              <ol>
                <li>Subject to Chennai Jurisdiction only.</li>
                <li>Balance payment due within 15 days of invoice submission.</li>
                <li>Interest @ 18% p.a. will be charged if payment is not made within credit period.</li>
                <li>
                  Goods &amp; Service Tax (GST) is payable by the recipient under{" "}
                  <strong>Reverse Charge Mechanism (RCM)</strong> as per Notification No. 13/2017.
                </li>
                <li>We declare that this invoice shows the actual price of services described.</li>
              </ol>

              <div className={styles.signRow}>
                <div className={styles.signNote}>
                  <span>This is a computer generated invoice and does not require a physical seal.</span>
                </div>
                <div className={styles.signStampBox}>
                  <span>FOR WHEEL TRUCKERZ LOGISTICS</span>
                  <div className={styles.signLine} />
                  <span>Authorised Signatory</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TaxInvoiceModal;
