import React, { useMemo, useState } from "react";
import Swal from "sweetalert2";
import {
  FiX,
  FiCheck,
  FiArrowRight,
  FiArrowLeft,
  FiFileText,
  FiCheckCircle,
  FiDollarSign,
  FiShield,
  FiTruck,
} from "react-icons/fi";
import { getCustomers } from "../../CustomerVendor/customerStore";
import { getLRs } from "../../../services/lrStore";
import { createBillRaise } from "../../../services/invoiceService";
import styles from "./RaiseBillWizardModal.module.css";

const STEPS = [
  { id: 1, label: "Bill Details" },
  { id: 2, label: "Select LR" },
  { id: 3, label: "Deductions & TDS" },
  { id: 4, label: "Summary" },
];

const RaiseBillWizardModal = ({ open, onClose, onBillCreated }) => {
  const [currentStep, setCurrentStep] = useState(1);
  const customers = getCustomers();
  const allLRs = getLRs();

  // Step 1: Bill Details
  const [partyId, setPartyId] = useState("");
  const [transportType, setTransportType] = useState("Regular Transport");
  const [billingMode, setBillingMode] = useState("Against LR");
  const [billingBranch, setBillingBranch] = useState("Wheel Truckerz — Chennai");
  const [invoiceNumber, setInvoiceNumber] = useState(`INV-${Date.now().toString().slice(-4)}`);
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split("T")[0]);
  const [dueDays, setDueDays] = useState(15);

  // Step 2: Selected LRs
  const [selectedLrIds, setSelectedLrIds] = useState([]);

  // Step 3: Deductions & Claims
  const [claimsReceivable, setClaimsReceivable] = useState(0); // Detention / recoverable driver claims
  const [claimsPayable, setClaimsPayable] = useState(0); // Shortage/damage claim
  const [claimReason, setClaimReason] = useState("Shortage / Goods Damage");
  const [tdsRate, setTdsRate] = useState(1); // 1% or 2%
  const [advanceAdjusted, setAdvanceAdjusted] = useState(0);

  const selectedParty = customers.find((c) => c.id === partyId);

  // Available delivered LRs for this party that haven't been billed yet
  const eligibleLRs = useMemo(() => {
    if (!partyId) return [];
    return allLRs.filter(
      (lr) =>
        lr.partyId === partyId &&
        lr.status !== "Bill Raised" &&
        (lr.status === "Delivered" || lr.pod?.received || lr.status === "In Transit")
    );
  }, [allLRs, partyId]);

  // Selected LR objects
  const selectedLRsList = useMemo(() => {
    return allLRs.filter((lr) => selectedLrIds.includes(lr.id));
  }, [allLRs, selectedLrIds]);

  // Calculations
  const grossFreight = selectedLRsList.reduce((sum, lr) => sum + (lr.freight || 0), 0);
  const tdsAmount = Math.round((grossFreight * Number(tdsRate)) / 100);
  const totalDeductions = Number(claimsPayable || 0) + Number(advanceAdjusted || 0) + tdsAmount;
  const balanceDue = Math.max(grossFreight + Number(claimsReceivable || 0) - totalDeductions, 0);

  if (!open) return null;

  const toggleSelectLr = (id) => {
    setSelectedLrIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleNextFromStep1 = () => {
    if (!partyId) {
      Swal.fire({
        icon: "warning",
        title: "Party Required",
        text: "Please select the party to bill.",
        confirmButtonColor: "var(--fg-sky-700)",
      });
      return;
    }
    setCurrentStep(2);
  };

  const handleNextFromStep2 = () => {
    if (selectedLrIds.length === 0) {
      Swal.fire({
        icon: "warning",
        title: "No LRs Selected",
        text: "Please select at least one delivered LR to raise bill.",
        confirmButtonColor: "var(--fg-sky-700)",
      });
      return;
    }
    // Auto populate advance & LR-level claims from selected LRs
    const totalAdv = selectedLRsList.reduce((s, lr) => s + (lr.advanceAmount || 0), 0);
    const totalClaimRec = selectedLRsList.reduce((s, lr) => s + (Number(lr.claimReceivable) || 0), 0);
    const totalClaimPay = selectedLRsList.reduce((s, lr) => s + (Number(lr.claimPayable) || 0), 0);
    setAdvanceAdjusted(totalAdv);
    setClaimsReceivable(totalClaimRec);
    setClaimsPayable(totalClaimPay);
    setCurrentStep(3);
  };

  const handleCreateBill = () => {
    const billRecord = {
      invoiceNumber,
      invoiceDate,
      dueDate: new Date(Date.now() + dueDays * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
      partyId,
      partyName: selectedParty?.companyName || "Party",
      partyGst: selectedParty?.gst || "Unregistered",
      partyAddress: selectedParty?.address || "—",
      branch: billingBranch,
      transportType,
      billingMode,
      category: selectedLRsList[0]?.category || "Own Truck",
      vehicleNo: selectedLRsList[0]?.vehicleNo || "TN55J5542",
      lrIds: selectedLrIds,
      lrs: selectedLRsList.map((lr) => ({
        lrNumber: lr.lrNumber,
        lrDate: lr.lrDate,
        route: `${lr.fromStation} → ${lr.toStation}`,
        podNumber: lr.pod?.podNumber || "Verified",
        items: `${lr.totalQty || 1} ${lr.qtyUnit || "Units"} (${lr.totalWeight || 0} TON)`,
        freight: lr.freight,
        advance: lr.advanceAmount || 0,
      })),
      totalFreight: grossFreight,
      claimsReceivable: Number(claimsReceivable || 0),
      claimsPayable: Number(claimsPayable || 0),
      tdsRate: Number(tdsRate),
      tdsAmount,
      freightReceivedAdvance: Number(advanceAdjusted || 0),
      invoiceAmount: grossFreight,
      balanceDue,
    };

    createBillRaise(billRecord);

    Swal.fire({
      icon: "success",
      title: "Invoice Raised Successfully",
      text: `${invoiceNumber} created against ${selectedLrIds.length} LRs.`,
      confirmButtonColor: "var(--fg-emerald-600)",
      timer: 1800,
      showConfirmButton: false,
    });

    if (onBillCreated) onBillCreated();
    onClose();
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        {/* Modal Header & Stepper */}
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <h3>Create Bill Raise</h3>
            <span className={styles.headerSub}>Indian Freight Tax Invoicing Wizard</span>
          </div>
          <button className={styles.closeBtn} onClick={onClose} aria-label="Close">
            <FiX size={18} />
          </button>
        </div>

        {/* Stepper Strip */}
        <div className={styles.stepperWrap}>
          {STEPS.map((s, idx) => (
            <div
              key={s.id}
              className={`${styles.stepItem} ${currentStep === s.id ? styles.stepActive : ""} ${currentStep > s.id ? styles.stepDone : ""}`}
            >
              <span className={styles.stepCircle}>
                {currentStep > s.id ? <FiCheck size={12} /> : s.id}
              </span>
              <span className={styles.stepTitle}>{s.label}</span>
              {idx < STEPS.length - 1 && <span className={styles.stepDivider} />}
            </div>
          ))}
        </div>

        {/* Body Pages */}
        <div className={styles.body}>
          {/* STEP 1: BILL DETAILS */}
          {currentStep === 1 && (
            <div className={styles.stepSection}>
              <div className={styles.fieldRow}>
                <div className={styles.field}>
                  <label className={styles.label}>
                    Select Party <span className={styles.req}>*</span>
                  </label>
                  <select
                    className={styles.select}
                    value={partyId}
                    onChange={(e) => setPartyId(e.target.value)}
                  >
                    <option value="">Select Billed Party</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.companyName} {c.gst ? `(${c.gst})` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div className={styles.field}>
                  <label className={styles.label}>Billing Location &amp; GSTIN</label>
                  <input
                    type="text"
                    className={styles.inputReadOnly}
                    value={
                      selectedParty
                        ? `${selectedParty.companyName} (${selectedParty.gst || "Unregistered"})`
                        : "Select party above"
                    }
                    readOnly
                  />
                </div>
              </div>

              <div className={styles.fieldRow}>
                <div className={styles.field}>
                  <label className={styles.label}>Transport Type</label>
                  <select
                    className={styles.select}
                    value={transportType}
                    onChange={(e) => setTransportType(e.target.value)}
                  >
                    <option value="Regular Transport">Regular Transport (Goods Carriage)</option>
                    <option value="Container Trailer">Container Trailer (32ft / 40ft)</option>
                    <option value="Full Truck Load (FTL)">Full Truck Load (FTL)</option>
                  </select>
                </div>

                <div className={styles.field}>
                  <label className={styles.label}>Bill Raise Type</label>
                  <div className={styles.radioGroup}>
                    <label className={styles.radioLabel}>
                      <input
                        type="radio"
                        checked={billingMode === "Against LR"}
                        onChange={() => setBillingMode("Against LR")}
                      />
                      <span>Against Delivered LR (Bilty)</span>
                    </label>
                    <label className={styles.radioLabel}>
                      <input
                        type="radio"
                        checked={billingMode === "Direct Invoice"}
                        onChange={() => setBillingMode("Direct Invoice")}
                      />
                      <span>Direct Tax Invoice</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className={styles.fieldGrid3}>
                <div className={styles.field}>
                  <label className={styles.label}>Branch for Billing</label>
                  <input
                    type="text"
                    className={styles.input}
                    value={billingBranch}
                    onChange={(e) => setBillingBranch(e.target.value)}
                  />
                </div>

                <div className={styles.field}>
                  <label className={styles.label}>Invoice Number</label>
                  <input
                    type="text"
                    className={styles.inputBold}
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                  />
                </div>

                <div className={styles.field}>
                  <label className={styles.label}>Credit Terms / Due In</label>
                  <select
                    className={styles.select}
                    value={dueDays}
                    onChange={(e) => setDueDays(Number(e.target.value))}
                  >
                    <option value={7}>7 Days</option>
                    <option value={15}>15 Days (Standard)</option>
                    <option value={30}>30 Days</option>
                    <option value={45}>45 Days</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: SELECT LR */}
          {currentStep === 2 && (
            <div className={styles.stepSection}>
              <div className={styles.stepHeaderBetween}>
                <div>
                  <h4 className={styles.stepHeading}>
                    Delivered LRs for {selectedParty?.companyName}
                  </h4>
                  <span className={styles.stepSub}>
                    Select the consignments to bundle into this GST tax invoice
                  </span>
                </div>
                <div className={styles.selectionCounter}>
                  <span>Selected: <strong>{selectedLrIds.length}</strong> LRs</span>
                  <span>Total Freight: <strong>₹{grossFreight.toLocaleString("en-IN")}</strong></span>
                </div>
              </div>

              {eligibleLRs.length === 0 ? (
                <div className={styles.emptyLrBox}>
                  <FiTruck size={32} />
                  <p>No unbilled LRs found for this party.</p>
                  <span>Ensure LRs are marked Delivered with POD received first.</span>
                </div>
              ) : (
                <div className={styles.lrTableWrap}>
                  <table className={styles.lrTable}>
                    <thead>
                      <tr>
                        <th style={{ width: "6%" }}>Select</th>
                        <th style={{ width: "15%" }}>LR Number</th>
                        <th style={{ width: "12%" }}>LR Date</th>
                        <th style={{ width: "22%" }}>Route</th>
                        <th style={{ width: "15%" }}>POD Status</th>
                        <th style={{ width: "15%" }}>Cargo / Tons</th>
                        <th style={{ width: "15%", textAlign: "right" }}>Freight (₹)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {eligibleLRs.map((lr) => {
                        const isSelected = selectedLrIds.includes(lr.id);
                        return (
                          <tr
                            key={lr.id}
                            className={isSelected ? styles.lrRowSelected : styles.lrRow}
                            onClick={() => toggleSelectLr(lr.id)}
                          >
                            <td style={{ textAlign: "center" }}>
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => {}}
                              />
                            </td>
                            <td>
                              <strong>{lr.lrNumber}</strong>
                              <span className={styles.tableSubText}>{lr.tripId || "Trip"}</span>
                            </td>
                            <td>{lr.lrDate}</td>
                            <td>
                              <span>{lr.fromStation.split(",")[0]} &rarr; {lr.toStation.split(",")[0]}</span>
                            </td>
                            <td>
                              {lr.pod?.received ? (
                                <span className={styles.podTagGreen}>
                                  <FiCheckCircle size={11} /> {lr.pod.podNumber || "Received"}
                                </span>
                              ) : (
                                <span className={styles.podTagYellow}>POD Pending</span>
                              )}
                            </td>
                            <td>
                              <span>{lr.totalWeight || 0} TON ({lr.totalQty || 1} {lr.qtyUnit || "Units"})</span>
                            </td>
                            <td style={{ textAlign: "right", fontWeight: 700 }}>
                              ₹{(lr.freight || 0).toLocaleString("en-IN")}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* STEP 3: DEDUCTIONS & CLAIMS */}
          {currentStep === 3 && (
            <div className={styles.stepSection}>
              <div className={styles.grossFreightBanner}>
                <span>Gross Consignment Freight ({selectedLrIds.length} LRs):</span>
                <strong>₹{grossFreight.toLocaleString("en-IN")}</strong>
              </div>

              <div className={styles.cardBox}>
                <h4 className={styles.cardBoxHeading}>
                  <FiDollarSign size={16} /> 1. Advance Freight Deductions
                </h4>
                <div className={styles.fieldRow}>
                  <div className={styles.field}>
                    <label className={styles.label}>Advance Already Received (₹)</label>
                    <input
                      type="number"
                      min="0"
                      className={styles.input}
                      value={advanceAdjusted}
                      onChange={(e) => setAdvanceAdjusted(Number(e.target.value))}
                    />
                    <span className={styles.hint}>Advance taken by driver / office at time of booking</span>
                  </div>
                  <div className={styles.field}>
                    <label className={styles.label}>Net Remaining Before Claims</label>
                    <input
                      type="text"
                      className={styles.inputReadOnly}
                      value={`₹${Math.max(grossFreight - advanceAdjusted, 0).toLocaleString("en-IN")}`}
                      readOnly
                    />
                  </div>
                </div>
              </div>

              <div className={styles.cardBox}>
                <h4 className={styles.cardBoxHeading}>
                  <FiShield size={16} /> 2. Consignment Claims / Shortage Deductions
                </h4>
                <div className={styles.fieldRow}>
                  <div className={styles.field}>
                    <label className={styles.label}>Deduction Reason</label>
                    <select
                      className={styles.select}
                      value={claimReason}
                      onChange={(e) => setClaimReason(e.target.value)}
                    >
                      <option value="Shortage / Goods Damage">Shortage / Goods Damage</option>
                      <option value="Dented / Torn Packaging Value">Dented / Torn Packaging Value</option>
                      <option value="Late Delivery Penalty">Late Delivery Penalty</option>
                      <option value="Demurrage / Detaining Adjustment">Demurrage / Detaining Adjustment</option>
                      <option value="Other Deductions">Other Deductions</option>
                    </select>
                  </div>

                  <div className={styles.field}>
                    <label className={styles.label}>Claim / Penalty Amount to Deduct (₹)</label>
                    <input
                      type="number"
                      min="0"
                      className={styles.input}
                      value={claimsPayable}
                      onChange={(e) => setClaimsPayable(Number(e.target.value))}
                    />
                  </div>
                </div>
                <div className={styles.field} style={{ marginTop: "0.65rem" }}>
                  <label className={styles.label}>Claims Receivable / Detention &amp; Driver Recoveries (₹)</label>
                  <input
                    type="number"
                    min="0"
                    className={styles.input}
                    value={claimsReceivable}
                    onChange={(e) => setClaimsReceivable(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className={styles.cardBox}>
                <h4 className={styles.cardBoxHeading}>
                  <FiFileText size={16} /> 3. TDS Deduction u/s 194C
                </h4>
                <div className={styles.fieldRow}>
                  <div className={styles.field}>
                    <label className={styles.label}>TDS Rate</label>
                    <select
                      className={styles.select}
                      value={tdsRate}
                      onChange={(e) => setTdsRate(Number(e.target.value))}
                    >
                      <option value={1}>1% — Individual / Sole Proprietor Transporter</option>
                      <option value={2}>2% — Company / Firm / Pvt Ltd</option>
                      <option value={0}>0% — Form 194C Declaration (Nil TDS)</option>
                    </select>
                  </div>

                  <div className={styles.field}>
                    <label className={styles.label}>Calculated TDS Amount (₹)</label>
                    <input
                      type="text"
                      className={styles.inputReadOnly}
                      value={`₹${tdsAmount.toLocaleString("en-IN")}`}
                      readOnly
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: SUMMARY */}
          {currentStep === 4 && (
            <div className={styles.stepSection}>
              <div className={styles.summaryGrid}>
                {/* Invoice Metadata */}
                <div className={styles.summaryMetaCard}>
                  <h4>{invoiceNumber}</h4>
                  <div className={styles.metaRow}>
                    <span>Party:</span>
                    <strong>{selectedParty?.companyName}</strong>
                  </div>
                  <div className={styles.metaRow}>
                    <span>GSTIN:</span>
                    <strong>{selectedParty?.gst || "Unregistered"}</strong>
                  </div>
                  <div className={styles.metaRow}>
                    <span>Invoice Date:</span>
                    <span>{invoiceDate}</span>
                  </div>
                  <div className={styles.metaRow}>
                    <span>Payment Mode:</span>
                    <span>Against LR &bull; Freight + Claims</span>
                  </div>
                  <div className={styles.metaRow}>
                    <span>Bundled Consignments:</span>
                    <strong>{selectedLrIds.length} LRs</strong>
                  </div>
                </div>

                {/* Financial Statement */}
                <div className={styles.summaryStatementCard}>
                  <h4>Invoice Calculation Statement</h4>

                  <div className={styles.stmtRow}>
                    <span>Total Consignment Freight:</span>
                    <strong>₹{grossFreight.toLocaleString("en-IN")}</strong>
                  </div>

                  <div className={styles.stmtRow}>
                    <span>Freight Received Advance (-):</span>
                    <span className={styles.deductText}>
                      -₹{Number(advanceAdjusted || 0).toLocaleString("en-IN")}
                    </span>
                  </div>

                  <div className={styles.stmtRow}>
                    <span>Claims / Shortage Deduction (-):</span>
                    <span className={styles.deductText}>
                      -₹{Number(claimsPayable || 0).toLocaleString("en-IN")}
                    </span>
                  </div>

                  <div className={styles.stmtRow}>
                    <span>TDS Receivable ({tdsRate}% u/s 194C) (-):</span>
                    <span className={styles.deductText}>
                      -₹{tdsAmount.toLocaleString("en-IN")}
                    </span>
                  </div>

                  <div className={styles.stmtDivider} />

                  <div className={styles.stmtTotalRow}>
                    <span>Net Balance Payable by Party:</span>
                    <strong>₹{balanceDue.toLocaleString("en-IN")}</strong>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Navigation */}
        <div className={styles.footer}>
          <div className={styles.footerLeft}>
            {currentStep > 1 && (
              <button
                type="button"
                className={styles.prevBtn}
                onClick={() => setCurrentStep((p) => p - 1)}
              >
                <FiArrowLeft size={14} /> Back
              </button>
            )}
          </div>

          <div className={styles.footerRight}>
            <button type="button" className={styles.cancelBtn} onClick={onClose}>
              Cancel
            </button>

            {currentStep === 1 && (
              <button
                type="button"
                className={styles.nextBtn}
                onClick={handleNextFromStep1}
              >
                Next: Select LR <FiArrowRight size={14} />
              </button>
            )}

            {currentStep === 2 && (
              <button
                type="button"
                className={styles.nextBtn}
                onClick={handleNextFromStep2}
              >
                Next: Deductions &amp; TDS <FiArrowRight size={14} />
              </button>
            )}

            {currentStep === 3 && (
              <button
                type="button"
                className={styles.nextBtn}
                onClick={() => setCurrentStep(4)}
              >
                Next: Invoice Summary <FiArrowRight size={14} />
              </button>
            )}

            {currentStep === 4 && (
              <button
                type="button"
                className={styles.finishBtn}
                onClick={handleCreateBill}
              >
                <FiCheckCircle size={15} /> Create Bill Raise
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RaiseBillWizardModal;
