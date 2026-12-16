import React, { useEffect, useState } from "react";
import Swal from "sweetalert2";
import {
  FiTruck,
  FiMapPin,
  FiPhone,
  FiCheckCircle,
  FiClock,
  FiDollarSign,
  FiCamera,
  FiUpload,
  FiLogOut,
  FiNavigation,
  FiFileText,
  FiAlertCircle,
  FiDroplet,
  FiShield,
  FiLayers,
  FiCrosshair,
} from "react-icons/fi";
import {
  driverLogin,
  getLoggedInDriver,
  driverLogout,
  getActiveJobForVehicle,
  updateDriverJobStatus,
  saveVerifiedGateLocation,
  addDriverFuelEntry,
  addDriverClaim,
  VEHICLE_CREDENTIALS,
} from "../../services/driverAppService";
import { updateLR } from "../../services/lrStore";
import styles from "./DriverApp.module.css";

const TRIP_STATUSES = [
  { key: "Loaded", label: "1. Loaded at Consignor", color: "var(--fg-blue-400)" },
  { key: "In Transit", label: "2. In Transit En Route", color: "var(--fg-sky-500-2)" },
  { key: "Reached Point", label: "3. Reached Delivery Point", color: "var(--fg-amber-500)" },
  { key: "Unloaded", label: "4. Unloaded at Consignee", color: "#8b5cf6" },
  { key: "Delivered", label: "5. Delivered & Closed", color: "var(--fg-emerald-600)" },
];

const CLAIM_CATEGORIES = [
  "Toll Plaza Cash",
  "Loading / Hamali Expense",
  "Unloading Charges",
  "Dharam Kanta (Weighbridge)",
  "Tyre Puncture / Repair",
  "RTO / Police Expense",
  "Other Incidental Expense",
];

const DriverApp = () => {
  // Mobile Frame vs Full Screen View Toggle for desktop preview
  const [deviceFrame, setDeviceFrame] = useState(true);

  // Auth State
  const [driverUser, setDriverUser] = useState(getLoggedInDriver());
  const [vehicleNoInput, setVehicleNoInput] = useState("TN55J5542");
  const [pinInput, setPinInput] = useState("1234");

  // Navigation Tabs in Mobile App
  const [activeTab, setActiveTab] = useState("tasks"); // "tasks" | "fuel" | "claims" | "pod"

  // Active Job Card State
  const [job, setJob] = useState(null);
  const [currentStatus, setCurrentStatus] = useState("In Transit");

  // Fuel Form
  const [fuelKms, setFuelKms] = useState("45000");
  const [fuelLtrs, setFuelLtrs] = useState("65");
  const [fuelRate, setFuelRate] = useState("94.5");
  const [fuelPaymentMode, setFuelPaymentMode] = useState("Fuel Card (BPCL)");

  // Reimbursement Form
  const [claimCategory, setClaimCategory] = useState("Toll Plaza Cash");
  const [claimAmount, setClaimAmount] = useState("");
  const [claimNotes, setClaimNotes] = useState("");

  // POD Form
  const [podNumber, setPodNumber] = useState("");
  const [podNotes, setPodNotes] = useState("");

  useEffect(() => {
    if (driverUser) {
      const activeJob = getActiveJobForVehicle(driverUser.vehicleNo);
      setJob(activeJob);
      if (activeJob) {
        setCurrentStatus(activeJob.status || "In Transit");
      }
    }
  }, [driverUser]);

  const handleLogin = (e) => {
    e.preventDefault();
    const res = driverLogin(vehicleNoInput, pinInput);
    if (res.success) {
      setDriverUser(res.user);
      Swal.fire({
        icon: "success",
        title: `Welcome, ${res.user.driverName}!`,
        text: `Logged into Vehicle ${res.user.vehicleNo}`,
        timer: 1500,
        showConfirmButton: false,
      });
    } else {
      Swal.fire({
        icon: "error",
        title: "Login Failed",
        text: res.message,
        confirmButtonColor: "var(--fg-sky-700)",
      });
    }
  };

  const handleLogout = () => {
    driverLogout();
    setDriverUser(null);
    setJob(null);
  };

  const handleStatusChange = (newStatus) => {
    setCurrentStatus(newStatus);
    if (job?.lrId) {
      updateDriverJobStatus(job.lrId, newStatus);
    }
    Swal.fire({
      icon: "success",
      title: `Status Updated: ${newStatus}`,
      text: "Real-time trip status synced with Web TMS office dashboard.",
      timer: 1400,
      showConfirmButton: false,
    });
  };

  const handlePinGateLocation = (side) => {
    if (!job) return;
    const target = side === "from" ? job.consignor : job.consignee;

    const persistCoords = (lat, lng) => {
      saveVerifiedGateLocation({
        lrId: job.lrId,
        side,
        partyId: target.partyId,
        partyName: target.name,
        lat,
        lng,
        address: target.address,
        station: target.station,
        pincode: target.pincode,
      });
      if (driverUser) {
        setJob(getActiveJobForVehicle(driverUser.vehicleNo));
      }
      Swal.fire({
        icon: "success",
        title: `${side === "from" ? "Loading" : "Unloading"} Gate GPS Saved`,
        text: `Pinned (${Number(lat).toFixed(4)}, ${Number(lng).toFixed(4)}) to LR & Party Master for future trips.`,
        timer: 1800,
        showConfirmButton: false,
      });
    };

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          persistCoords(pos.coords.latitude, pos.coords.longitude);
        },
        async () => {
          const fallbackLat = target.lat || (side === "from" ? 13.0067 : 11.0018);
          const fallbackLng = target.lng || (side === "from" ? 80.2206 : 76.9628);
          const result = await Swal.fire({
            title: `Verify ${side === "from" ? "Loading" : "Unloading"} Gate GPS`,
            text: "Device GPS unavailable in browser preview. Save current gate coordinates?",
            input: "text",
            inputValue: `${fallbackLat}, ${fallbackLng}`,
            showCancelButton: true,
            confirmButtonText: "Save Gate Pin",
            confirmButtonColor: "var(--fg-sky-700)",
          });
          if (result.isConfirmed && result.value) {
            const parts = String(result.value).split(",").map((n) => Number(n.trim()));
            if (parts.length === 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
              persistCoords(parts[0], parts[1]);
            }
          }
        },
        { enableHighAccuracy: true, timeout: 6000 }
      );
    }
  };

  const handleSaveFuel = (e) => {
    e.preventDefault();
    const totalAmount = Math.round(Number(fuelLtrs) * Number(fuelRate));
    addDriverFuelEntry({
      vehicleNo: driverUser.vehicleNo,
      driverName: driverUser.driverName,
      kms: Number(fuelKms),
      litres: Number(fuelLtrs),
      rate: Number(fuelRate),
      totalAmount,
      mode: fuelPaymentMode,
    });

    Swal.fire({
      icon: "success",
      title: "Fuel Expense Logged",
      text: `₹${totalAmount.toLocaleString("en-IN")} saved for Vehicle ${driverUser.vehicleNo}.`,
      timer: 1600,
      showConfirmButton: false,
    });
    setActiveTab("tasks");
  };

  const handleSaveClaim = (e) => {
    e.preventDefault();
    if (!claimAmount || Number(claimAmount) <= 0) {
      Swal.fire({ icon: "warning", title: "Amount Required", text: "Please enter a valid claim amount." });
      return;
    }

    addDriverClaim({
      vehicleNo: driverUser.vehicleNo,
      driverName: driverUser.driverName,
      category: claimCategory,
      amount: Number(claimAmount),
      notes: claimNotes,
      tripId: job?.tripId || "TRP-CURRENT",
    });

    Swal.fire({
      icon: "success",
      title: "Claim Submitted to Admin",
      text: `Claim of ₹${Number(claimAmount).toLocaleString("en-IN")} submitted for approval.`,
      timer: 1600,
      showConfirmButton: false,
    });
    setClaimAmount("");
    setClaimNotes("");
    setActiveTab("tasks");
  };

  const handleUploadPod = (e) => {
    e.preventDefault();
    if (!podNumber.trim()) {
      Swal.fire({ icon: "warning", title: "POD Number Required", text: "Please enter the signed POD / Challan number." });
      return;
    }

    if (job?.lrId) {
      updateLR(job.lrId, {
        status: "Delivered",
        pod: {
          received: true,
          podNumber: podNumber.trim(),
          receivedAt: new Date().toLocaleString(),
          notes: podNotes.trim() || "Uploaded from Driver Mobile App.",
          fileUrl: "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=800&auto=format&fit=crop&q=80",
        },
      });
    }

    setCurrentStatus("Delivered");

    Swal.fire({
      icon: "success",
      title: "POD Submitted Successfully",
      text: "Consignee signed copy sent to Web TMS billing desk.",
      confirmButtonColor: "var(--fg-emerald-600)",
    });
    setActiveTab("tasks");
  };

  return (
    <div className={styles.appContainer}>
      {/* Top Bar for Desktop Preview */}
      <header className={styles.simulatorTopBar}>
        <div className={styles.simBranding}>
          <FiTruck size={20} />
          <strong>TransLogix &bull; Driver Mobile App</strong>
          <span className={styles.simPill}>Own Fleet Only</span>
        </div>
        <div className={styles.viewToggleGroup}>
          <button
            type="button"
            className={`${styles.toggleBtn} ${deviceFrame ? styles.toggleBtnActive : ""}`}
            onClick={() => setDeviceFrame(true)}
          >
            📱 Mobile Frame
          </button>
          <button
            type="button"
            className={`${styles.toggleBtn} ${!deviceFrame ? styles.toggleBtnActive : ""}`}
            onClick={() => setDeviceFrame(false)}
          >
            💻 Full Screen View
          </button>
        </div>
      </header>

      {/* Main View Wrapper */}
      <div className={deviceFrame ? styles.deviceWrap : styles.fullWrap}>
        <div className={styles.phoneScreen}>
          {/* PHONE STATUS BAR */}
          <div className={styles.phoneStatusBar}>
            <span>09:41</span>
            <div className={styles.phoneIcons}>
              <span>5G</span>
              <span>100%</span>
            </div>
          </div>

          {!driverUser ? (
            /* ================= LOGIN SCREEN ================= */
            <div className={styles.loginScreen}>
              <div className={styles.loginHeader}>
                <div className={styles.appIconCircle}>
                  <FiTruck size={36} />
                </div>
                <h2>TransLogix Driver</h2>
                <p>Own Vehicle Trip Management System</p>
              </div>

              <form className={styles.loginForm} onSubmit={handleLogin}>
                <div className={styles.formGroup}>
                  <label>Vehicle Registration Number</label>
                  <input
                    type="text"
                    className={styles.mobileInput}
                    placeholder="e.g. TN55J5542"
                    value={vehicleNoInput}
                    onChange={(e) => setVehicleNoInput(e.target.value.toUpperCase())}
                    required
                  />
                  <span className={styles.inputHint}>Admin-registered own truck number</span>
                </div>

                <div className={styles.formGroup}>
                  <label>4-Digit Vehicle Access PIN</label>
                  <input
                    type="password"
                    maxLength={4}
                    className={styles.mobileInput}
                    placeholder="****"
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value)}
                    required
                  />
                  <span className={styles.inputHint}>Default Demo PIN: <code>1234</code></span>
                </div>

                <button type="submit" className={styles.mobilePrimaryBtn}>
                  Login to Vehicle
                </button>

                <div className={styles.demoAccountsBox}>
                  <span>Select Registered Own Truck:</span>
                  <div className={styles.demoTruckPills}>
                    {VEHICLE_CREDENTIALS.slice(0, 3).map((v) => (
                      <button
                        key={v.vehicleNo}
                        type="button"
                        className={styles.demoTruckPill}
                        onClick={() => {
                          setVehicleNoInput(v.vehicleNo);
                          setPinInput("1234");
                        }}
                      >
                        {v.vehicleNo} ({v.driverName.split(" ")[0]})
                      </button>
                    ))}
                  </div>
                </div>
              </form>
            </div>
          ) : (
            /* ================= AUTHENTICATED DRIVER PORTAL ================= */
            <div className={styles.portalScreen}>
              {/* Top Navigation Strip */}
              <div className={styles.portalHeader}>
                <div>
                  <div className={styles.portalTruckRow}>
                    <h3>{driverUser.vehicleNo}</h3>
                    <span className={styles.liveSyncBadge}>🟢 Online</span>
                  </div>
                  <span className={styles.portalDriverName}>Driver: {driverUser.driverName}</span>
                </div>
                <button
                  type="button"
                  className={styles.logoutBtn}
                  onClick={handleLogout}
                  title="Logout"
                >
                  <FiLogOut size={16} />
                </button>
              </div>

              {/* Mobile Tab Navigation */}
              <div className={styles.mobileNavTabs}>
                <button
                  type="button"
                  className={`${styles.navTab} ${activeTab === "tasks" ? styles.navTabActive : ""}`}
                  onClick={() => setActiveTab("tasks")}
                >
                  <FiLayers size={15} />
                  <span>Job Card</span>
                </button>
                <button
                  type="button"
                  className={`${styles.navTab} ${activeTab === "fuel" ? styles.navTabActive : ""}`}
                  onClick={() => setActiveTab("fuel")}
                >
                  <FiDroplet size={15} />
                  <span>Log Fuel</span>
                </button>
                <button
                  type="button"
                  className={`${styles.navTab} ${activeTab === "claims" ? styles.navTabActive : ""}`}
                  onClick={() => setActiveTab("claims")}
                >
                  <FiDollarSign size={15} />
                  <span>Claims</span>
                </button>
                <button
                  type="button"
                  className={`${styles.navTab} ${activeTab === "pod" ? styles.navTabActive : ""}`}
                  onClick={() => setActiveTab("pod")}
                >
                  <FiCamera size={15} />
                  <span>POD</span>
                </button>
              </div>

              {/* Scrollable Content Body */}
              <div className={styles.mobileBody}>
                {/* 1. TASKS / JOB CARD TAB */}
                {activeTab === "tasks" && (
                  <div className={styles.tabSection}>
                    {/* Active Job Card */}
                    {job ? (
                      <div className={styles.jobCard}>
                        {/* Job Card Header */}
                        <div className={styles.jobCardTop}>
                          <div>
                            <span className={styles.tripBadge}>{job.tripId}</span>
                            <span className={styles.lrNumberText}>LR: {job.lrNumber}</span>
                          </div>
                          <span className={styles.currentStatusChip}>{currentStatus}</span>
                        </div>

                        {/* Lifecycle Progress Buttons */}
                        <div className={styles.statusStepper}>
                          <span className={styles.stepperHeading}>Update Trip Lifecycle:</span>
                          <div className={styles.stepperGrid}>
                            {TRIP_STATUSES.map((s) => (
                              <button
                                key={s.key}
                                type="button"
                                className={`${styles.statusStepBtn} ${currentStatus === s.key ? styles.statusStepBtnActive : ""}`}
                                onClick={() => handleStatusChange(s.key)}
                              >
                                {s.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Consignor Pickup Details */}
                        <div className={styles.locationCard}>
                          <div className={styles.locationHeaderBetween}>
                            <div className={styles.locationHeader}>
                              <span className={styles.pointDotFrom} />
                              <strong>1. Pickup (Loading Gate)</strong>
                            </div>
                            <span className={job.consignor.hasExactGps ? styles.gpsBadgeExact : styles.gpsBadgeHub}>
                              {job.consignor.hasExactGps ? "Exact Gate GPS" : job.consignor.lat ? "Hub Pin" : "Address"}
                            </span>
                          </div>
                          <p className={styles.partyNameBold}>{job.consignor.name}</p>
                          <p className={styles.partyAddressText}>
                            {job.consignor.address}
                            {job.consignor.pincode ? ` (${job.consignor.pincode})` : ""}
                          </p>
                          <div className={styles.actionButtonsRow}>
                            <a
                              href={`https://www.google.com/maps/search/?api=1&query=${job.consignor.mapQuery}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={styles.mapActionBtn}
                            >
                              <FiNavigation size={14} /> Maps
                            </a>
                            <button
                              type="button"
                              className={styles.pinGateBtn}
                              onClick={() => handlePinGateLocation("from")}
                              title="Capture current GPS as loading gate"
                            >
                              <FiCrosshair size={13} /> Pin Gate
                            </button>
                            <a href={`tel:${job.consignor.phone}`} className={styles.callActionBtn}>
                              <FiPhone size={14} /> Call
                            </a>
                          </div>
                        </div>

                        {/* Consignee Delivery Details */}
                        <div className={styles.locationCard}>
                          <div className={styles.locationHeaderBetween}>
                            <div className={styles.locationHeader}>
                              <span className={styles.pointDotTo} />
                              <strong>2. Delivery (Unloading Point)</strong>
                            </div>
                            <span className={job.consignee.hasExactGps ? styles.gpsBadgeExact : styles.gpsBadgeHub}>
                              {job.consignee.hasExactGps ? "Exact Gate GPS" : job.consignee.lat ? "Hub Pin" : "Address"}
                            </span>
                          </div>
                          <p className={styles.partyNameBold}>{job.consignee.name}</p>
                          <p className={styles.partyAddressText}>
                            {job.consignee.address}
                            {job.consignee.pincode ? ` (${job.consignee.pincode})` : ""}
                          </p>
                          {job.consignee.unloadingPointDifferent && (
                            <p className={styles.altDropNote}>
                              Consignee Office: {job.consignee.deliveryAddress}
                            </p>
                          )}
                          <div className={styles.actionButtonsRow}>
                            <a
                              href={`https://www.google.com/maps/search/?api=1&query=${job.consignee.mapQuery}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={styles.mapActionBtn}
                            >
                              <FiNavigation size={14} /> Navigate
                            </a>
                            <button
                              type="button"
                              className={styles.pinGateBtn}
                              onClick={() => handlePinGateLocation("to")}
                              title="Capture current GPS as unloading gate"
                            >
                              <FiCrosshair size={13} /> Pin Gate
                            </button>
                            <a href={`tel:${job.consignee.phone}`} className={styles.callActionBtn}>
                              <FiPhone size={14} /> Call
                            </a>
                          </div>
                        </div>

                        {/* Cargo / Consignment Info */}
                        <div className={styles.cargoSummaryBox}>
                          <div className={styles.cargoRow}>
                            <span>Goods:</span>
                            <strong>{job.material}</strong>
                          </div>
                          {job.ewayBillNumber && (
                            <div className={styles.cargoRow}>
                              <span>E-Way Bill:</span>
                              <strong>{job.ewayBillNumber}</strong>
                            </div>
                          )}
                          <div className={styles.cargoRow}>
                            <span>Balance to Collect:</span>
                            <strong className={styles.balanceCollectAmount}>
                              ₹{job.balanceToCollect.toLocaleString("en-IN")}
                            </strong>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className={styles.noJobBox}>
                        <FiCheckCircle size={36} color="var(--fg-emerald-600)" />
                        <h4>No Active Trips</h4>
                        <p>Vehicle {driverUser.vehicleNo} is currently free and available for booking.</p>
                      </div>
                    )}
                  </div>
                )}

                {/* 2. FUEL LOG TAB */}
                {activeTab === "fuel" && (
                  <form className={styles.tabSection} onSubmit={handleSaveFuel}>
                    <div className={styles.formCard}>
                      <h4>
                        <FiDroplet size={18} /> Add Diesel / Fuel Expense
                      </h4>

                      <div className={styles.formField}>
                        <label>Current Odometer (KMS)</label>
                        <input
                          type="number"
                          className={styles.mobileInput}
                          value={fuelKms}
                          onChange={(e) => setFuelKms(e.target.value)}
                          required
                        />
                      </div>

                      <div className={styles.formRow2}>
                        <div className={styles.formField}>
                          <label>Diesel (Litres)</label>
                          <input
                            type="number"
                            step="0.1"
                            className={styles.mobileInput}
                            value={fuelLtrs}
                            onChange={(e) => setFuelLtrs(e.target.value)}
                            required
                          />
                        </div>
                        <div className={styles.formField}>
                          <label>Rate / Litre (₹)</label>
                          <input
                            type="number"
                            step="0.1"
                            className={styles.mobileInput}
                            value={fuelRate}
                            onChange={(e) => setFuelRate(e.target.value)}
                            required
                          />
                        </div>
                      </div>

                      <div className={styles.calculatedTotalBanner}>
                        <span>Estimated Fuel Cost:</span>
                        <strong>₹{Math.round(Number(fuelLtrs || 0) * Number(fuelRate || 0)).toLocaleString("en-IN")}</strong>
                      </div>

                      <div className={styles.formField}>
                        <label>Payment Method</label>
                        <select
                          className={styles.mobileInput}
                          value={fuelPaymentMode}
                          onChange={(e) => setFuelPaymentMode(e.target.value)}
                        >
                          <option value="Fuel Card (BPCL)">Fuel Card (BPCL)</option>
                          <option value="Fuel Card (HPCL)">Fuel Card (HPCL)</option>
                          <option value="Cash from Trip Advance">Cash from Trip Advance</option>
                          <option value="Fuel Station Credit">Fuel Station Credit Pump</option>
                        </select>
                      </div>

                      <div className={styles.slipUploadBox}>
                        <FiCamera size={24} />
                        <span>Snap / Upload Fuel Dispenser Slip</span>
                        <input type="file" accept="image/*" />
                      </div>

                      <button type="submit" className={styles.mobilePrimaryBtn}>
                        Submit Fuel Entry
                      </button>
                    </div>
                  </form>
                )}

                {/* 3. CLAIMS TAB */}
                {activeTab === "claims" && (
                  <form className={styles.tabSection} onSubmit={handleSaveClaim}>
                    <div className={styles.formCard}>
                      <h4>
                        <FiDollarSign size={18} /> Driver Reimbursement Claim
                      </h4>

                      <div className={styles.formField}>
                        <label>Claim Category</label>
                        <select
                          className={styles.mobileInput}
                          value={claimCategory}
                          onChange={(e) => setClaimCategory(e.target.value)}
                        >
                          {CLAIM_CATEGORIES.map((c) => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      </div>

                      <div className={styles.formField}>
                        <label>Claim Amount (₹)</label>
                        <input
                          type="number"
                          className={styles.mobileInput}
                          placeholder="e.g. 450"
                          value={claimAmount}
                          onChange={(e) => setClaimAmount(e.target.value)}
                          required
                        />
                      </div>

                      <div className={styles.formField}>
                        <label>Purpose / Bill Notes</label>
                        <textarea
                          className={styles.mobileInput}
                          rows={2}
                          placeholder="e.g. Cash toll payment at Krishnagiri plaza"
                          value={claimNotes}
                          onChange={(e) => setClaimNotes(e.target.value)}
                        />
                      </div>

                      <div className={styles.slipUploadBox}>
                        <FiCamera size={24} />
                        <span>Attach Receipt / Toll Slip / Voucher</span>
                        <input type="file" accept="image/*" />
                      </div>

                      <button type="submit" className={styles.mobilePrimaryBtn}>
                        Send Claim for Approval
                      </button>
                    </div>
                  </form>
                )}

                {/* 4. POD TAB */}
                {activeTab === "pod" && (
                  <form className={styles.tabSection} onSubmit={handleUploadPod}>
                    <div className={styles.formCard}>
                      <h4>
                        <FiCamera size={18} /> Upload Proof of Delivery (POD)
                      </h4>
                      <p className={styles.podInstructions}>
                        Snap the physical Lorry Receipt (Consignee Copy) stamped and signed by the receiver upon unloading.
                      </p>

                      <div className={styles.formField}>
                        <label>POD / Delivery Challan Number</label>
                        <input
                          type="text"
                          className={styles.mobileInput}
                          placeholder="e.g. 6666, ACK-102"
                          value={podNumber}
                          onChange={(e) => setPodNumber(e.target.value)}
                          required
                        />
                      </div>

                      <div className={styles.formField}>
                        <label>Receiver Stamp / Shortage Remarks</label>
                        <textarea
                          className={styles.mobileInput}
                          rows={2}
                          placeholder="e.g. Received 200 bags in sound condition. Seal intact."
                          value={podNotes}
                          onChange={(e) => setPodNotes(e.target.value)}
                        />
                      </div>

                      <div className={styles.cameraBoxLarge}>
                        <FiCamera size={38} />
                        <strong>Take Photo of Signed LR</strong>
                        <span>Ensure consignee signature and stamp are clearly visible</span>
                        <input type="file" accept="image/*" capture="environment" />
                      </div>

                      <button type="submit" className={styles.mobileSuccessBtn}>
                        Confirm Delivery &amp; Send POD
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DriverApp;
