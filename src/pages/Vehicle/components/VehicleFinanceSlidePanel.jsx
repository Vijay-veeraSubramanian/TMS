import React, { useEffect, useState } from "react";
import Swal from "sweetalert2";
import { FiCheckCircle } from "react-icons/fi";
import SlidePanel from "../../../components/SlidePanel/SlidePanel";
import formStyles from "../../../components/SlidePanel/SlidePanelForm.module.css";
import { updateVehicle } from "../vehicleStore";

const buildLoanState = (vehicle) => ({
  status: vehicle?.loan?.status || "No Loan",
  financierName: vehicle?.loan?.financierName || "",
  loanAccountNo: vehicle?.loan?.loanAccountNo || "",
  loanAmount: vehicle?.loan?.loanAmount ?? "",
  emiAmount: vehicle?.loan?.emiAmount ?? "",
  nextEmiDate: vehicle?.loan?.nextEmiDate || "",
  totalEmis: vehicle?.loan?.totalEmis ?? "",
  paidEmis: vehicle?.loan?.paidEmis ?? "",
  interestRate: vehicle?.loan?.interestRate ?? "",
  remarks: vehicle?.loan?.remarks || "",
});

const buildOtherState = (vehicle) => ({
  ownerName: vehicle?.ownerName || "",
  chassisNumber: vehicle?.rc?.chassisNumber || "",
  engineNumber: vehicle?.rc?.engineNumber || "",
  bodyType: vehicle?.bodyType || "",
  capacityCubicFt: vehicle?.capacityCubicFt ?? "",
  odometerKm: vehicle?.odometerKm ?? "",
  fastagBalance: vehicle?.fastagBalance ?? "",
  hasGps: vehicle?.gps?.hasGps === false ? "No" : "Yes",
  gpsDeviceNumber: vehicle?.gps?.deviceNumber || "",
  gpsProvider: vehicle?.gps?.provider || "",
  notes: vehicle?.notes || "",
});

/**
 * VehicleFinanceSlidePanel
 * Slide-over panel on Vehicle Overview to manage Loan / Finance details
 * and Other technical details (Chassis, Engine, GPS, FASTag, Odometer, Notes).
 */
const VehicleFinanceSlidePanel = ({
  open,
  vehicle,
  initialTab = "loan",
  onClose,
  onSaved,
}) => {
  const [tab, setTab] = useState(initialTab);
  const [loan, setLoan] = useState(() => buildLoanState(vehicle));
  const [other, setOther] = useState(() => buildOtherState(vehicle));

  useEffect(() => {
    if (open && vehicle) {
      setTab(initialTab || "loan");
      setLoan(buildLoanState(vehicle));
      setOther(buildOtherState(vehicle));
    }
  }, [open, vehicle, initialTab]);

  if (!vehicle) return null;

  const setLoanField = (key, value) => setLoan((p) => ({ ...p, [key]: value }));
  const setOtherField = (key, value) => setOther((p) => ({ ...p, [key]: value }));

  const handleSubmit = (e) => {
    e.preventDefault();

    const updated = updateVehicle(vehicle.id, {
      ownerName: other.ownerName.trim(),
      bodyType: other.bodyType.trim() || vehicle.bodyType,
      capacityCubicFt: Number(other.capacityCubicFt) || vehicle.capacityCubicFt || 0,
      odometerKm: other.odometerKm !== "" ? Number(other.odometerKm) : vehicle.odometerKm,
      fastagBalance:
        other.fastagBalance !== "" ? Number(other.fastagBalance) : vehicle.fastagBalance,
      notes: other.notes.trim(),
      rc: {
        ...(vehicle.rc || {}),
        chassisNumber: other.chassisNumber.trim().toUpperCase(),
        engineNumber: other.engineNumber.trim().toUpperCase(),
      },
      gps: {
        hasGps: other.hasGps === "Yes",
        deviceNumber: other.hasGps === "Yes" ? other.gpsDeviceNumber.trim() : "",
        provider: other.hasGps === "Yes" ? other.gpsProvider.trim() : "",
      },
      loan: {
        status: loan.status,
        financierName: loan.financierName.trim(),
        loanAccountNo: loan.loanAccountNo.trim(),
        loanAmount: Number(loan.loanAmount) || 0,
        emiAmount: Number(loan.emiAmount) || 0,
        nextEmiDate: loan.nextEmiDate,
        totalEmis: Number(loan.totalEmis) || 0,
        paidEmis: Number(loan.paidEmis) || 0,
        interestRate: Number(loan.interestRate) || 0,
        remarks: loan.remarks.trim(),
      },
    });

    Swal.fire({
      icon: "success",
      title: "Vehicle Details Updated",
      text: `Saved loan & technical specifications for ${vehicle.regNo}.`,
      timer: 1500,
      showConfirmButton: false,
    });

    if (onSaved) onSaved(updated);
    onClose();
  };

  return (
    <SlidePanel
      open={open}
      title="Loan & Other Vehicle Details"
      subtitle={`${vehicle.truckNumber} · ${vehicle.regNo}`}
      onClose={onClose}
      onSubmit={handleSubmit}
      width="540px"
      footer={
        <>
          <button type="button" className={formStyles.cancelBtn} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={formStyles.submitBtn}>
            <FiCheckCircle size={14} /> Save Details
          </button>
        </>
      }
    >
      <div className={formStyles.panelTabs}>
        <button
          type="button"
          className={`${formStyles.panelTabBtn} ${
            tab === "loan" ? formStyles.panelTabBtnActive : ""
          }`}
          onClick={() => setTab("loan")}
        >
          Loan &amp; Finance
        </button>
        <button
          type="button"
          className={`${formStyles.panelTabBtn} ${
            tab === "other" ? formStyles.panelTabBtnActive : ""
          }`}
          onClick={() => setTab("other")}
        >
          Other Details &amp; GPS
        </button>
      </div>

      {tab === "loan" ? (
        <>
          <div className={formStyles.fieldRow}>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Loan Status</label>
              <select
                className={formStyles.select}
                value={loan.status}
                onChange={(e) => setLoanField("status", e.target.value)}
              >
                <option value="No Loan">No Loan (Owned Outright)</option>
                <option value="Active Loan">Active Loan / Hypothecated</option>
                <option value="Closed">Loan Closed / NOC Received</option>
              </select>
            </div>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Financier / Bank Name</label>
              <input
                type="text"
                className={formStyles.input}
                placeholder="e.g. Sundaram Finance / HDFC"
                value={loan.financierName}
                onChange={(e) => setLoanField("financierName", e.target.value)}
              />
            </div>
          </div>

          <div className={formStyles.fieldRow}>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Loan Account / Agreement No.</label>
              <input
                type="text"
                className={formStyles.input}
                placeholder="e.g. SF-88291034"
                value={loan.loanAccountNo}
                onChange={(e) => setLoanField("loanAccountNo", e.target.value)}
              />
            </div>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Total Loan Amount (₹)</label>
              <input
                type="number"
                min="0"
                className={formStyles.input}
                placeholder="e.g. 2400000"
                value={loan.loanAmount}
                onChange={(e) => setLoanField("loanAmount", e.target.value)}
              />
            </div>
          </div>

          <div className={formStyles.fieldRow}>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Monthly EMI (₹)</label>
              <input
                type="number"
                min="0"
                className={formStyles.input}
                placeholder="e.g. 52400"
                value={loan.emiAmount}
                onChange={(e) => setLoanField("emiAmount", e.target.value)}
              />
            </div>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Next EMI Due Date</label>
              <input
                type="date"
                className={formStyles.input}
                value={loan.nextEmiDate}
                onChange={(e) => setLoanField("nextEmiDate", e.target.value)}
              />
            </div>
          </div>

          <div className={formStyles.fieldRow3}>
            <div className={formStyles.field}>
              <label className={formStyles.label}>EMIs Paid</label>
              <input
                type="number"
                min="0"
                className={formStyles.input}
                placeholder="e.g. 14"
                value={loan.paidEmis}
                onChange={(e) => setLoanField("paidEmis", e.target.value)}
              />
            </div>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Total EMIs</label>
              <input
                type="number"
                min="0"
                className={formStyles.input}
                placeholder="e.g. 48"
                value={loan.totalEmis}
                onChange={(e) => setLoanField("totalEmis", e.target.value)}
              />
            </div>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Interest (% p.a.)</label>
              <input
                type="number"
                min="0"
                step="0.1"
                className={formStyles.input}
                placeholder="e.g. 9.5"
                value={loan.interestRate}
                onChange={(e) => setLoanField("interestRate", e.target.value)}
              />
            </div>
          </div>

          <div className={formStyles.field}>
            <label className={formStyles.label}>Hypothecation / Finance Notes</label>
            <textarea
              className={formStyles.textarea}
              rows={2}
              placeholder="Any NOC, guarantor, or payment schedule remarks..."
              value={loan.remarks}
              onChange={(e) => setLoanField("remarks", e.target.value)}
            />
          </div>
        </>
      ) : (
        <>
          <div className={formStyles.fieldRow}>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Owner Name</label>
              <input
                type="text"
                className={formStyles.input}
                placeholder="Registered owner"
                value={other.ownerName}
                onChange={(e) => setOtherField("ownerName", e.target.value)}
              />
            </div>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Body Type</label>
              <input
                type="text"
                className={formStyles.input}
                placeholder="e.g. Closed Container"
                value={other.bodyType}
                onChange={(e) => setOtherField("bodyType", e.target.value)}
              />
            </div>
          </div>

          <div className={formStyles.fieldRow}>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Chassis Number</label>
              <input
                type="text"
                className={`${formStyles.input} ${formStyles.inputUpper}`}
                placeholder="e.g. MAT448123456"
                value={other.chassisNumber}
                onChange={(e) => setOtherField("chassisNumber", e.target.value)}
              />
            </div>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Engine Number</label>
              <input
                type="text"
                className={`${formStyles.input} ${formStyles.inputUpper}`}
                placeholder="e.g. ENG7891234"
                value={other.engineNumber}
                onChange={(e) => setOtherField("engineNumber", e.target.value)}
              />
            </div>
          </div>

          <div className={formStyles.fieldRow3}>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Capacity (cu.ft)</label>
              <input
                type="number"
                min="0"
                className={formStyles.input}
                value={other.capacityCubicFt}
                onChange={(e) => setOtherField("capacityCubicFt", e.target.value)}
              />
            </div>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Odometer (km)</label>
              <input
                type="number"
                min="0"
                className={formStyles.input}
                value={other.odometerKm}
                onChange={(e) => setOtherField("odometerKm", e.target.value)}
              />
            </div>
            <div className={formStyles.field}>
              <label className={formStyles.label}>FASTag Balance (₹)</label>
              <input
                type="number"
                min="0"
                className={formStyles.input}
                value={other.fastagBalance}
                onChange={(e) => setOtherField("fastagBalance", e.target.value)}
              />
            </div>
          </div>

          <div className={formStyles.sectionDivider}>
            <span>GPS Tracking</span>
          </div>

          <div className={formStyles.fieldRow3}>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Has GPS</label>
              <select
                className={formStyles.select}
                value={other.hasGps}
                onChange={(e) => setOtherField("hasGps", e.target.value)}
              >
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </select>
            </div>
            {other.hasGps === "Yes" && (
              <>
                <div className={formStyles.field}>
                  <label className={formStyles.label}>GPS Device No.</label>
                  <input
                    type="text"
                    className={formStyles.input}
                    value={other.gpsDeviceNumber}
                    onChange={(e) => setOtherField("gpsDeviceNumber", e.target.value)}
                  />
                </div>
                <div className={formStyles.field}>
                  <label className={formStyles.label}>GPS Provider</label>
                  <input
                    type="text"
                    className={formStyles.input}
                    value={other.gpsProvider}
                    onChange={(e) => setOtherField("gpsProvider", e.target.value)}
                  />
                </div>
              </>
            )}
          </div>

          <div className={formStyles.field}>
            <label className={formStyles.label}>General Notes</label>
            <textarea
              className={formStyles.textarea}
              rows={2}
              placeholder="Tyre serials, spare wheel, or special permit remarks..."
              value={other.notes}
              onChange={(e) => setOtherField("notes", e.target.value)}
            />
          </div>
        </>
      )}
    </SlidePanel>
  );
};

export default VehicleFinanceSlidePanel;
