import React, { useState } from "react";
import { FiCheck, FiRefreshCw } from "react-icons/fi";
import styles from "./VehicleCreatedModal.module.css";

const DOC_CHECK_ROWS = [
  { key: "puc", label: "Pollution PUC" },
  { key: "insurance", label: "Insurance" },
  { key: "nationalPermit", label: "National Permit" },
  { key: "statePermit", label: "State Permit" },
  { key: "roadTax", label: "Road Tax" },
  { key: "rc", label: "Registration Certificate (RC)" },
  { key: "fitness", label: "Fitness" },
];

/**
 * VehicleCreatedModal
 * Post-creation confirmation popup matching the reference design:
 * displays registration success, document status table, and Update / Continue actions.
 */
const VehicleCreatedModal = ({ open, vehicle, onUpdate, onContinue }) => {
  const [refreshing, setRefreshing] = useState(false);
  const [lastChecked, setLastChecked] = useState(null);

  if (!open || !vehicle) return null;

  const getDocStatus = (key) => {
    const doc = vehicle.documents?.[key];
    if (doc?.number || doc?.expiryDate || doc?.fileName) {
      return { text: doc.expiryDate ? `Valid till ${doc.expiryDate}` : "Uploaded", fetched: true };
    }
    return { text: "Not Fetched", fetched: false };
  };

  const anyFetched = DOC_CHECK_ROWS.some((row) => getDocStatus(row.key).fetched);

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
      setLastChecked(new Date().toLocaleTimeString());
    }, 500);
  };

  return (
    <div className={styles.overlay} onClick={onContinue} role="dialog" aria-modal="true">
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.checkWrap}>
          <span className={styles.checkCircle}>
            <FiCheck size={24} />
          </span>
        </div>

        <h3 className={styles.title}>{vehicle.regNo} Added Successfully</h3>
        <p className={anyFetched ? styles.subOk : styles.subWarn}>
          {anyFetched ? "Documents Partially Updated" : "Document Not Fetched"}
        </p>

        <button
          type="button"
          className={styles.refreshBtn}
          onClick={handleRefresh}
          disabled={refreshing}
        >
          <FiRefreshCw size={12} className={refreshing ? styles.spin : ""} />{" "}
          {refreshing ? "Refreshing..." : lastChecked ? `Refreshed (${lastChecked})` : "Refresh"}
        </button>

        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <tbody>
              <tr>
                <td className={styles.labelCell}>Owner Name</td>
                <td className={styles.valCell}>{vehicle.ownerName || "—"}</td>
              </tr>
              {DOC_CHECK_ROWS.map((row) => {
                const st = getDocStatus(row.key);
                return (
                  <tr key={row.key}>
                    <td className={styles.labelCellRed}>{row.label}</td>
                    <td className={st.fetched ? styles.valCellOk : styles.valCellMissing}>
                      {st.text}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.updateBtn}
            onClick={() => onUpdate && onUpdate(vehicle)}
          >
            Update
          </button>
          <button
            type="button"
            className={styles.continueBtn}
            onClick={onContinue}
          >
            Continue
          </button>
        </div>
      </div>
    </div>
  );
};

export default VehicleCreatedModal;
