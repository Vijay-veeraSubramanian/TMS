import React, { useMemo } from "react";
import { FiX, FiPrinter } from "react-icons/fi";
import { getEnhancedInvoices } from "../../../services/invoiceService";
import { getVouchers } from "../../../services/voucherStore";
import styles from "./TripSheetModal.module.css";

const TripSheetModal = ({ open, trip, lrs = [], expenses = [], vendorPayments = [], onClose }) => {
  const sheetCalc = useMemo(() => {
    if (!trip) return null;
    const vouchers = getVouchers().filter((v) => v.status !== "Reversed" && v.tripId === trip.id);
    const invoices = getEnhancedInvoices().filter((inv) => inv.status !== "Cancelled");

    const lrFreight = lrs.length
      ? lrs.reduce((s, l) => s + (Number(l.freight) || 0), 0)
      : Number(trip.freight) || 0;
    const lrAdvance = lrs.length
      ? lrs.reduce((s, l) => s + (Number(l.advanceAmount) || 0), 0)
      : Number(trip.advanceReceived) || 0;
    const lrClaimRec = lrs.reduce((s, l) => s + (Number(l.claimReceivable) || 0), 0);
    const lrClaimPay = lrs.reduce((s, l) => s + (Number(l.claimPayable) || 0), 0);

    // Check billed invoices linked to this trip's LRs
    const lrIdsSet = new Set(lrs.map((l) => l.id));
    const lrNumSet = new Set(lrs.map((l) => l.lrNumber));
    const linkedInvoices = invoices.filter(
      (inv) =>
        (inv.lrIds || []).some((id) => lrIdsSet.has(id)) ||
        (inv.lrs || []).some((l) => lrNumSet.has(l.lrNumber))
    );

    const invBalanceReceived = linkedInvoices.reduce((s, inv) => {
      const nonAdv = (inv.vouchers || [])
        .filter((v) => (v.type === "Freight Received" || v.type === "Payment") && v.category !== "Booking Advance")
        .reduce((vs, v) => vs + (Number(v.amount) || 0), 0);
      return s + nonAdv;
    }, 0);
    const invTds = linkedInvoices.reduce((s, inv) => s + (Number(inv.tdsAmount) || 0), 0);

    // Party claims affecting P&L (Charge Party +, Pay Party -)
    const partyClaimsCharged = vouchers
      .filter((v) => v.type === "Charge Party (Claim)")
      .reduce((s, v) => s + (Number(v.amount) || 0), 0);
    const partyClaimsPaid = vouchers
      .filter((v) => v.type === "Pay Party (Claim)")
      .reduce((s, v) => s + (Number(v.amount) || 0), 0);

    const totalClaimsRec = Math.max(lrClaimRec, partyClaimsCharged);
    const totalClaimsPay = Math.max(lrClaimPay, partyClaimsPaid);

    // Note: Driver Claim (Recoverable) is included in lrClaimRec, and is P&L neutral
    const recoverableDriverClaims = vouchers
      .filter((v) => v.type === "Driver Claim (Recoverable)")
      .reduce((s, v) => s + (Number(v.amount) || 0), 0);

    const partyDue = Math.max(
      lrFreight + totalClaimsRec - lrAdvance - invBalanceReceived - invTds - totalClaimsPay,
      0
    );

    // Section C: Trip Charges
    const isOwn = trip.category === "Own Truck";
    const brokerHire = !isOwn ? Number(trip.vendorHire?.vendorFreight ?? trip.totalExpense) || 0 : 0;
    const directTripExp = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const totalTripCharges = isOwn
      ? directTripExp > 0
        ? directTripExp
        : Number(trip.totalExpense) || 0
      : brokerHire + directTripExp;

    // Section D: Driver Account (Khata)
    const driverAdvanceGiven = vouchers
      .filter((v) => v.type === "Pay Driver")
      .reduce((s, v) => s + (Number(v.amount) || 0), 0);
    const driverPaidExpenses = expenses
      .filter((e) => e.paymentMode === "Driver Khata")
      .reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const driverCharged = vouchers
      .filter((v) => v.type === "Charge Driver")
      .reduce((s, v) => s + (Number(v.amount) || 0), 0);
    const driverNetOwesCompany = driverAdvanceGiven + driverCharged - driverPaidExpenses - recoverableDriverClaims;
    // Company owes driver = -driverNetOwesCompany
    const companyOwesDriver = -driverNetOwesCompany;

    // Section F: Other Charges & Profit
    const tripReceipts = vouchers
      .filter((v) => v.type === "Trip Receipt")
      .reduce((s, v) => s + (Number(v.amount) || 0), 0);
    const otherChargesNet = tripReceipts + driverCharged;
    const plClaimsNet = (totalClaimsRec - recoverableDriverClaims) - totalClaimsPay;
    const netProfit = lrFreight + plClaimsNet - totalTripCharges + otherChargesNet;
    const marginPct = lrFreight > 0 ? ((netProfit / lrFreight) * 100).toFixed(1) : "0.0";

    return {
      isOwn,
      lrFreight,
      lrAdvance,
      invBalanceReceived,
      invTds,
      totalClaimsRec,
      totalClaimsPay,
      recoverableDriverClaims,
      partyDue,
      brokerHire,
      totalTripCharges,
      driverAdvanceGiven,
      driverPaidExpenses,
      driverCharged,
      companyOwesDriver,
      tripReceipts,
      otherChargesNet,
      plClaimsNet,
      netProfit,
      marginPct,
    };
  }, [trip, lrs, expenses]);

  if (!open || !trip || !sheetCalc) return null;

  const { isOwn } = sheetCalc;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.topBar}>
          <div className={styles.topLeft}>
            <strong>Verified Trip Sheet / Trip Challan</strong>
            <span>{trip.id} &bull; {trip.category}</span>
          </div>
          <div className={styles.topActions}>
            <button type="button" className={styles.printBtn} onClick={() => window.print()}>
              <FiPrinter size={15} /> Print / Save PDF
            </button>
            <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close">
              <FiX size={18} />
            </button>
          </div>
        </div>

        <div className={styles.sheetWrap}>
          <div className={styles.sheet} data-keep-light>
            {/* HEADER */}
            <div className={styles.sheetHeader}>
              <div>
                <h2>WHEEL TRUCKERZ LOGISTICS</h2>
                <p>Fleet Owners, Transport Contractors &amp; Brokerage Operations</p>
                <p>48, Transport Nagar, NH-44, Chennai — 600032 | GSTIN: 33ABOCS3852N1ZQ</p>
              </div>
              <div className={styles.metaBox}>
                <div className={styles.docTag}>TRIP MEMO / CHALLAN</div>
                <div><span>Trip ID:</span> <strong>{trip.id}</strong></div>
                <div><span>Dispatch Date:</span> <strong>{trip.date}</strong></div>
                <div><span>Mode:</span> <strong>{trip.category}</strong></div>
                <div><span>Status:</span> <strong>{trip.status}</strong></div>
                {(trip.startKms || trip.endKms) && (
                  <div>
                    <span>Odo KMS:</span>
                    <strong>{trip.startKms || 0} → {trip.endKms || "—"}</strong>
                  </div>
                )}
              </div>
            </div>

            {/* Vehicle / Driver / Route Grid */}
            <div className={styles.infoGrid}>
              <div className={styles.infoCard}>
                <h4>{isOwn ? "OWN FLEET & DRIVER DETAILS" : "BROKERAGE VENDOR & LORRY DETAILS"}</h4>
                <div className={styles.infoRow}><span>Vehicle Reg No:</span><strong>{trip.vehicle}</strong></div>
                <div className={styles.infoRow}>
                  <span>{isOwn ? "Driver Name:" : "Broker / Supplier:"}</span>
                  <strong>{trip.driverOrVendor}</strong>
                </div>
                <div className={styles.infoRow}><span>Contact Phone:</span><strong>{trip.driverPhone || trip.vendorPhone || "—"}</strong></div>
                <div className={styles.infoRow}><span>Primary Party:</span><strong>{trip.customer}</strong></div>
              </div>

              <div className={styles.infoCard}>
                <h4>ROUTE &amp; CARGO SUMMARY</h4>
                <div className={styles.infoRow}><span>Corridor:</span><strong>{trip.route}</strong></div>
                <div className={styles.infoRow}><span>Distance:</span><strong>{trip.distanceKm ? `${trip.distanceKm} km` : "—"}</strong></div>
                <div className={styles.infoRow}><span>Total Weight:</span><strong>{trip.totalWeightTon || 0} TON</strong></div>
                <div className={styles.infoRow}><span>Total Packages:</span><strong>{trip.totalPackages || 0} Units</strong></div>
              </div>
            </div>

            {/* A. REVENUE (LR) */}
            <div className={styles.sectionTitle}>A. REVENUE — ATTACHED CONSIGNMENTS (LR LEVEL)</div>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>LR No.</th>
                  <th>Date</th>
                  <th>Party</th>
                  <th>From &rarr; To</th>
                  <th>POD Status</th>
                  <th style={{ textAlign: "right" }}>Claims Rec. (₹)</th>
                  <th style={{ textAlign: "right" }}>Freight (₹)</th>
                </tr>
              </thead>
              <tbody>
                {lrs.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: "center", color: "var(--fg-slate-500)" }}>
                      Direct Trip Freight: ₹{sheetCalc.lrFreight.toLocaleString("en-IN")}
                    </td>
                  </tr>
                ) : (
                  lrs.map((lr) => (
                    <tr key={lr.id}>
                      <td><strong>{lr.lrNumber}</strong></td>
                      <td>{lr.lrDate}</td>
                      <td>{lr.partyName}</td>
                      <td>{lr.fromStation?.split(",")[0]} &rarr; {lr.toStation?.split(",")[0]}</td>
                      <td>{lr.pod?.received ? `Verified (${lr.pod.podNumber})` : "Pending"}</td>
                      <td style={{ textAlign: "right" }}>₹{(lr.claimReceivable || 0).toLocaleString("en-IN")}</td>
                      <td style={{ textAlign: "right", fontWeight: 700 }}>
                        ₹{(lr.freight || 0).toLocaleString("en-IN")}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>

            {/* B. PARTY SIDE & C. TRIP CHARGES */}
            <div className={styles.financeGrid}>
              <div className={styles.financeBox}>
                <div className={styles.sectionTitle}>B. PARTY SIDE (RECEIVABLE DUE)</div>
                <div className={styles.pnlBox}>
                  <div className={styles.pnlRow}>
                    <span>Gross Freight (LR):</span>
                    <strong>₹{sheetCalc.lrFreight.toLocaleString("en-IN")}</strong>
                  </div>
                  <div className={styles.pnlRow}>
                    <span>+ Claims / Recoveries Receivable:</span>
                    <span>+₹{sheetCalc.totalClaimsRec.toLocaleString("en-IN")}</span>
                  </div>
                  <div className={styles.pnlRow}>
                    <span>− Advance Received:</span>
                    <span>-₹{sheetCalc.lrAdvance.toLocaleString("en-IN")}</span>
                  </div>
                  <div className={styles.pnlRow}>
                    <span>− Balance Received (Invoice):</span>
                    <span>-₹{sheetCalc.invBalanceReceived.toLocaleString("en-IN")}</span>
                  </div>
                  <div className={styles.pnlRow}>
                    <span>− TDS Deducted:</span>
                    <span>-₹{sheetCalc.invTds.toLocaleString("en-IN")}</span>
                  </div>
                  <div className={styles.pnlRow}>
                    <span>− Claims Paid / Deducted:</span>
                    <span>-₹{sheetCalc.totalClaimsPay.toLocaleString("en-IN")}</span>
                  </div>
                  <div className={styles.pnlTotal}>
                    <span>Party Due (This Trip):</span>
                    <strong>₹{sheetCalc.partyDue.toLocaleString("en-IN")}</strong>
                  </div>
                </div>
              </div>

              <div className={styles.financeBox}>
                <div className={styles.sectionTitle}>C. TRIP CHARGES (VEHICLE / ROUTE COSTS)</div>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Category</th>
                      <th>Paid To / Mode</th>
                      <th style={{ textAlign: "right" }}>Amount (₹)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {!isOwn && (
                      <tr>
                        <td><strong>Broker Lorry Hire</strong></td>
                        <td>{trip.vendorName || trip.driverOrVendor}</td>
                        <td style={{ textAlign: "right" }}>₹{sheetCalc.brokerHire.toLocaleString("en-IN")}</td>
                      </tr>
                    )}
                    {expenses.length === 0 && isOwn ? (
                      <tr>
                        <td colSpan={3}>Total Trip Charges: ₹{sheetCalc.totalTripCharges.toLocaleString("en-IN")}</td>
                      </tr>
                    ) : (
                      expenses.map((e) => (
                        <tr key={e.id}>
                          <td>{e.category}</td>
                          <td>{e.paidTo || e.paymentMode} ({e.paymentMode})</td>
                          <td style={{ textAlign: "right" }}>₹{(e.amount || 0).toLocaleString("en-IN")}</td>
                        </tr>
                      ))
                    )}
                    <tr>
                      <td colSpan={2}><strong>Total Trip Charges</strong></td>
                      <td style={{ textAlign: "right" }}><strong>₹{sheetCalc.totalTripCharges.toLocaleString("en-IN")}</strong></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* D. DRIVER ACCOUNT / E. BROKER ACCOUNT & F. PROFIT */}
            <div className={styles.financeGrid}>
              <div className={styles.financeBox}>
                <div className={styles.sectionTitle}>
                  {isOwn ? "D. DRIVER ACCOUNT (KHATA)" : "E. BROKER ACCOUNT (PAYABLE)"}
                </div>
                {isOwn ? (
                  <div className={styles.pnlBox}>
                    <div className={styles.pnlRow}>
                      <span>Paid by Driver (Khata Expenses):</span>
                      <span>+₹{sheetCalc.driverPaidExpenses.toLocaleString("en-IN")}</span>
                    </div>
                    <div className={styles.pnlRow}>
                      <span>+ Driver Claims (Recoverable):</span>
                      <span>+₹{sheetCalc.recoverableDriverClaims.toLocaleString("en-IN")}</span>
                    </div>
                    <div className={styles.pnlRow}>
                      <span>− Advance / Pay Driver:</span>
                      <span>-₹{sheetCalc.driverAdvanceGiven.toLocaleString("en-IN")}</span>
                    </div>
                    <div className={styles.pnlRow}>
                      <span>− Charged to Driver (Fines):</span>
                      <span>-₹{sheetCalc.driverCharged.toLocaleString("en-IN")}</span>
                    </div>
                    <div className={styles.pnlTotal}>
                      <span>
                        {sheetCalc.companyOwesDriver >= 0 ? "Company Owes Driver:" : "Driver Owes Company:"}
                      </span>
                      <strong>₹{Math.abs(sheetCalc.companyOwesDriver).toLocaleString("en-IN")}</strong>
                    </div>
                  </div>
                ) : (
                  <div className={styles.pnlBox}>
                    <div className={styles.pnlRow}>
                      <span>Agreed Broker Lorry Hire:</span>
                      <strong>₹{(trip.vendorHire?.vendorFreight || sheetCalc.brokerHire).toLocaleString("en-IN")}</strong>
                    </div>
                    <div className={styles.pnlRow}>
                      <span>TDS Deducted ({trip.vendorHire?.tdsRate || 1}% u/s 194C):</span>
                      <span>-₹{(trip.vendorHire?.tdsAmount || 0).toLocaleString("en-IN")}</span>
                    </div>
                    <div className={styles.pnlRow}>
                      <span>Total Advance / Paid ({vendorPayments.length} txns):</span>
                      <span>-₹{(trip.vendorHire?.vendorPaid || 0).toLocaleString("en-IN")}</span>
                    </div>
                    <div className={styles.pnlTotal}>
                      <span>Broker Payable:</span>
                      <strong>₹{(trip.vendorHire?.vendorBalance || 0).toLocaleString("en-IN")}</strong>
                    </div>
                  </div>
                )}
              </div>

              <div className={styles.financeBox}>
                <div className={styles.sectionTitle}>F. TRIP-WISE PROFIT &amp; LOSS</div>
                <div className={styles.pnlBox}>
                  <div className={styles.pnlRow}>
                    <span>A. Gross Freight Revenue:</span>
                    <strong>₹{sheetCalc.lrFreight.toLocaleString("en-IN")}</strong>
                  </div>
                  <div className={styles.pnlRow}>
                    <span>+ Net Party Claims (Charged − Paid):</span>
                    <span>{sheetCalc.plClaimsNet >= 0 ? "+" : ""}₹{sheetCalc.plClaimsNet.toLocaleString("en-IN")}</span>
                  </div>
                  <div className={styles.pnlRow}>
                    <span>− C. Total Trip Charges:</span>
                    <span>-₹{sheetCalc.totalTripCharges.toLocaleString("en-IN")}</span>
                  </div>
                  <div className={styles.pnlRow}>
                    <span>+ Other Charges (Trip Receipts / Driver Fines):</span>
                    <span>+₹{sheetCalc.otherChargesNet.toLocaleString("en-IN")}</span>
                  </div>
                  <div className={styles.pnlTotal}>
                    <span>Net Trip Profit ({sheetCalc.marginPct}%):</span>
                    <strong>₹{sheetCalc.netProfit.toLocaleString("en-IN")}</strong>
                  </div>
                </div>
                {trip.notes && (
                  <p className={styles.notesText}><strong>Remarks:</strong> {trip.notes}</p>
                )}
              </div>
            </div>

            {/* Signatures */}
            <div className={styles.signGrid}>
              <div className={styles.signCell}>
                <div className={styles.signLine} />
                <span>{isOwn ? "Driver Signature" : "Broker / Lorry Driver"}</span>
              </div>
              <div className={styles.signCell}>
                <div className={styles.signLine} />
                <span>Accounts Verification</span>
              </div>
              <div className={styles.signCell}>
                <div className={styles.signLine} />
                <span>Authorized Dispatch Manager</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TripSheetModal;
