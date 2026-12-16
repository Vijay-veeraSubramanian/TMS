import React, { useState } from "react";
import Swal from "sweetalert2";
import { FiX, FiCheckCircle, FiSearch, FiLoader, FiMapPin, FiFileText } from "react-icons/fi";
import { fetchGstDetails } from "../../../utils/gstUtils";
import { addCustomer, generateCustomerId } from "../../CustomerVendor/customerStore";
import styles from "./AddPartyModal.module.css";

const AddPartyModal = ({ open, onClose, onPartyAdded }) => {
  const [activeTab, setActiveTab] = useState("taxInfo"); // "address" | "taxInfo" | "other"
  
  // Basic Info
  const [partyName, setPartyName] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [openingBalance, setOpeningBalance] = useState("");
  const [balanceType, setBalanceType] = useState("receive"); // "pay" | "receive"
  const [asOfDate, setAsOfDate] = useState(new Date().toISOString().split("T")[0]);

  // Tax Info
  const [gstType, setGstType] = useState("Registered Regular");
  const [gstin, setGstin] = useState("");
  const [gstState, setGstState] = useState("Tamil Nadu");
  const [chargeGst, setChargeGst] = useState(true);
  const [gstMechanism, setGstMechanism] = useState("RCM"); // "FCM" | "RCM"

  // Address
  const [addressLine1, setAddressLine1] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("Tamil Nadu");
  const [pincode, setPincode] = useState("");
  const [pan, setPan] = useState("");

  // GST Fetch State
  const [fetchingGst, setFetchingGst] = useState(false);
  const [fetchedGstData, setFetchedGstData] = useState(null);
  const [showGstDetailsCard, setShowGstDetailsCard] = useState(false);

  if (!open) return null;

  const handleFetchGst = async () => {
    if (!gstin.trim()) {
      Swal.fire({
        icon: "warning",
        title: "GSTIN Required",
        text: "Please enter a 15-character GSTIN number to fetch details.",
        confirmButtonColor: "var(--fg-sky-700)",
      });
      return;
    }

    setFetchingGst(true);
    try {
      const res = await fetchGstDetails(gstin);
      if (res.success) {
        setFetchedGstData(res.data);
        setShowGstDetailsCard(true);
      }
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "GST Fetch Failed",
        text: err.message || "Could not retrieve GST records for this number.",
        confirmButtonColor: "var(--fg-sky-700)",
      });
    } finally {
      setFetchingGst(false);
    }
  };

  const applyGstData = () => {
    if (!fetchedGstData) return;
    setPartyName(fetchedGstData.tradeName || fetchedGstData.legalName);
    setAddressLine1(fetchedGstData.address);
    setCity(fetchedGstData.city);
    setState(fetchedGstData.state);
    setPincode(fetchedGstData.pincode);
    setGstState(fetchedGstData.state);
    setPan(fetchedGstData.pan);
    setShowGstDetailsCard(false);

    Swal.fire({
      icon: "success",
      title: "Data Auto-Filled",
      text: "Party details and address populated from GSTIN.",
      timer: 1500,
      showConfirmButton: false,
    });
  };

  const handleSave = () => {
    if (!partyName.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Party Name Required",
        text: "Please provide a company or party name.",
        confirmButtonColor: "var(--fg-sky-700)",
      });
      return;
    }

    const newCustomer = {
      id: generateCustomerId(),
      companyName: partyName.trim(),
      contactPerson: partyName.trim(),
      phone: mobileNumber.trim() || "—",
      address: addressLine1 ? `${addressLine1}, ${city}, ${state} ${pincode}`.trim() : "—",
      gst: gstin.trim().toUpperCase(),
      pan: pan || (gstin.length === 15 ? gstin.slice(2, 12) : ""),
      openingBalance: Number(openingBalance) || 0,
      balanceType,
      asOfDate,
      gstType,
      gstMechanism,
      chargeGst,
      city: city || "Chennai",
      state: state || "Tamil Nadu",
    };

    addCustomer(newCustomer);

    if (onPartyAdded) {
      onPartyAdded(newCustomer);
    }

    Swal.fire({
      icon: "success",
      title: "Party Added",
      text: `${partyName} has been saved to parties master.`,
      timer: 1600,
      showConfirmButton: false,
    });

    onClose();
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.drawer} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.header}>
          <div>
            <h3>Add Party</h3>
            <span className={styles.subtitle}>Wheel Truckerz &bull; Consignor / Party Setup</span>
          </div>
          <button className={styles.closeBtn} onClick={onClose} aria-label="Close">
            <FiX size={18} />
          </button>
        </div>

        <div className={styles.body}>
          {/* Top Form */}
          <div className={styles.field}>
            <label className={styles.label}>
              Party Name <span className={styles.required}>*</span>
            </label>
            <input
              type="text"
              className={styles.input}
              placeholder="e.g. KK Transport, Everest Textiles Pvt Ltd"
              value={partyName}
              onChange={(e) => setPartyName(e.target.value)}
            />
          </div>

          <div className={styles.fieldRow}>
            <div className={styles.field}>
              <label className={styles.label}>Mobile Number</label>
              <input
                type="tel"
                className={styles.input}
                placeholder="10-digit mobile number"
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
              />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Opening Balance (₹)</label>
              <input
                type="number"
                className={styles.input}
                placeholder="0.00"
                value={openingBalance}
                onChange={(e) => setOpeningBalance(e.target.value)}
              />
            </div>
          </div>

          <div className={styles.radioRow}>
            <label className={styles.radioOption}>
              <input
                type="radio"
                name="balanceType"
                checked={balanceType === "pay"}
                onChange={() => setBalanceType("pay")}
              />
              <span>To Pay (Vendor liability)</span>
            </label>
            <label className={styles.radioOption}>
              <input
                type="radio"
                name="balanceType"
                checked={balanceType === "receive"}
                onChange={() => setBalanceType("receive")}
              />
              <span>To Receive (Party balance)</span>
            </label>
          </div>

          {/* Tab Navigation */}
          <div className={styles.tabs}>
            <button
              type="button"
              className={`${styles.tabBtn} ${activeTab === "taxInfo" ? styles.tabBtnActive : ""}`}
              onClick={() => setActiveTab("taxInfo")}
            >
              Tax Info (GSTIN)
            </button>
            <button
              type="button"
              className={`${styles.tabBtn} ${activeTab === "address" ? styles.tabBtnActive : ""}`}
              onClick={() => setActiveTab("address")}
            >
              Address
            </button>
            <button
              type="button"
              className={`${styles.tabBtn} ${activeTab === "other" ? styles.tabBtnActive : ""}`}
              onClick={() => setActiveTab("other")}
            >
              Other Details
            </button>
          </div>

          {/* Tab Content */}
          {activeTab === "taxInfo" && (
            <div className={styles.tabContent}>
              <div className={styles.field}>
                <label className={styles.label}>GST Type</label>
                <select
                  className={styles.select}
                  value={gstType}
                  onChange={(e) => setGstType(e.target.value)}
                >
                  <option value="Registered Regular">Registered Regular</option>
                  <option value="Composition">Composition</option>
                  <option value="Unregistered Business">Unregistered Business</option>
                </select>
              </div>

              {gstType !== "Unregistered Business" && (
                <>
                  <div className={styles.field}>
                    <label className={styles.label}>GST Number</label>
                    <div className={styles.inputWithAction}>
                      <input
                        type="text"
                        className={styles.input}
                        placeholder="e.g. 33ABOCS3852N1ZQ"
                        value={gstin}
                        onChange={(e) => setGstin(e.target.value.toUpperCase())}
                        maxLength={15}
                      />
                      <button
                        type="button"
                        className={styles.fetchBtn}
                        onClick={handleFetchGst}
                        disabled={fetchingGst}
                      >
                        {fetchingGst ? <FiLoader className={styles.spin} size={14} /> : <FiSearch size={14} />}
                        Fetch
                      </button>
                    </div>
                    <span className={styles.hint}>
                      Try test GSTIN: <code>33ABOCS3852N1ZQ</code> or <code>33AAECE1234F1Z5</code>
                    </span>
                  </div>

                  <div className={styles.field}>
                    <label className={styles.label}>GST State</label>
                    <input
                      type="text"
                      className={styles.input}
                      value={gstState}
                      onChange={(e) => setGstState(e.target.value)}
                    />
                  </div>

                  <div className={styles.switchBox}>
                    <label className={styles.switchRow}>
                      <input
                        type="checkbox"
                        checked={chargeGst}
                        onChange={(e) => setChargeGst(e.target.checked)}
                      />
                      <strong>Charge GST on LR</strong>
                    </label>

                    {chargeGst && (
                      <div className={styles.mechanismGroup}>
                        <label className={styles.mechanismOption}>
                          <input
                            type="radio"
                            name="mechanism"
                            checked={gstMechanism === "RCM"}
                            onChange={() => setGstMechanism("RCM")}
                          />
                          <div>
                            <strong>Reverse Charge Mechanism (RCM)</strong>
                            <p>GST will be paid by consignor/consignee (Party)</p>
                          </div>
                        </label>

                        <label className={styles.mechanismOption}>
                          <input
                            type="radio"
                            name="mechanism"
                            checked={gstMechanism === "FCM"}
                            onChange={() => setGstMechanism("FCM")}
                          />
                          <div>
                            <strong>Forward Charge Mechanism (FCM)</strong>
                            <p>Transporter charges and deposits GST (5% / 12%)</p>
                          </div>
                        </label>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === "address" && (
            <div className={styles.tabContent}>
              <div className={styles.field}>
                <label className={styles.label}>Address Line 1</label>
                <textarea
                  className={styles.textarea}
                  rows={2}
                  placeholder="Plot/Street/Industrial Zone address"
                  value={addressLine1}
                  onChange={(e) => setAddressLine1(e.target.value)}
                />
              </div>

              <div className={styles.fieldRow}>
                <div className={styles.field}>
                  <label className={styles.label}>City</label>
                  <input
                    type="text"
                    className={styles.input}
                    placeholder="e.g. Chennai"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                </div>
                <div className={styles.field}>
                  <label className={styles.label}>State</label>
                  <input
                    type="text"
                    className={styles.input}
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                  />
                </div>
              </div>

              <div className={styles.fieldRow}>
                <div className={styles.field}>
                  <label className={styles.label}>PIN Code</label>
                  <input
                    type="text"
                    className={styles.input}
                    placeholder="600001"
                    value={pincode}
                    maxLength={6}
                    onChange={(e) => setPincode(e.target.value)}
                  />
                </div>
                <div className={styles.field}>
                  <label className={styles.label}>PAN Number</label>
                  <input
                    type="text"
                    className={styles.input}
                    placeholder="ABCDE1234F"
                    value={pan}
                    maxLength={10}
                    onChange={(e) => setPan(e.target.value.toUpperCase())}
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === "other" && (
            <div className={styles.tabContent}>
              <div className={styles.field}>
                <label className={styles.label}>Party Group</label>
                <select className={styles.select}>
                  <option value="Default">Default</option>
                  <option value="Wholesale">Wholesale Direct</option>
                  <option value="Broker">Broker Referral</option>
                </select>
              </div>
              <div className={styles.field}>
                <label className={styles.label}>Invoice Format Preference</label>
                <select className={styles.select}>
                  <option value="Standard">Standard Goods Consignment</option>
                  <option value="Detailed">Detailed with Weight Slip</option>
                </select>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className={styles.footer}>
          <button type="button" className={styles.cancelBtn} onClick={onClose}>
            Cancel
          </button>
          <button type="button" className={styles.submitBtn} onClick={handleSave}>
            Add Party
          </button>
        </div>

        {/* GST Verified Details Slide-Over Popover */}
        {showGstDetailsCard && fetchedGstData && (
          <div className={styles.gstModalOverlay} onClick={() => setShowGstDetailsCard(false)}>
            <div className={styles.gstModalCard} onClick={(e) => e.stopPropagation()}>
              <div className={styles.gstHeader}>
                <div>
                  <h4>GST Verification Result</h4>
                  <span className={styles.gstBadgeActive}>
                    <FiCheckCircle size={13} /> {fetchedGstData.status}
                  </span>
                </div>
                <button
                  type="button"
                  className={styles.gstCloseBtn}
                  onClick={() => setShowGstDetailsCard(false)}
                >
                  <FiX size={16} />
                </button>
              </div>

              <div className={styles.gstGrid}>
                <div className={styles.gstItem}>
                  <span>GSTIN</span>
                  <strong>{fetchedGstData.gstin}</strong>
                </div>
                <div className={styles.gstItem}>
                  <span>Registration Date</span>
                  <strong>{fetchedGstData.registrationDate}</strong>
                </div>
                <div className={styles.gstItemFull}>
                  <span>Legal Name</span>
                  <strong>{fetchedGstData.legalName}</strong>
                </div>
                <div className={styles.gstItemFull}>
                  <span>Trade Name</span>
                  <strong>{fetchedGstData.tradeName}</strong>
                </div>
                <div className={styles.gstItem}>
                  <span>Business Type</span>
                  <strong>{fetchedGstData.businessType}</strong>
                </div>
                <div className={styles.gstItem}>
                  <span>Taxpayer Type</span>
                  <strong>{fetchedGstData.taxpayerType}</strong>
                </div>
                <div className={styles.gstItemFull}>
                  <span>Registered Address</span>
                  <p>{fetchedGstData.address}</p>
                </div>
              </div>

              <div className={styles.gstActions}>
                <button
                  type="button"
                  className={styles.gstCancelBtn}
                  onClick={() => setShowGstDetailsCard(false)}
                >
                  Close
                </button>
                <button
                  type="button"
                  className={styles.gstInsertBtn}
                  onClick={applyGstData}
                >
                  <FiCheckCircle size={14} /> Insert Details into Form
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AddPartyModal;
