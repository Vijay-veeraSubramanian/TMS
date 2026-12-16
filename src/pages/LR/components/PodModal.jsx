import React, { useEffect, useState } from "react";
import Swal from "sweetalert2";
import { FiX, FiUploadCloud, FiCheckCircle, FiFileText, FiDownload, FiEdit2 } from "react-icons/fi";
import { updateLR } from "../../../services/lrStore";
import { parseDocumentWithAI } from "../../../services/aiAssistantService";
import styles from "./PodModal.module.css";

const PodModal = ({ open, lr, onClose, onPodUpdated }) => {
  const [editingPod, setEditingPod] = useState(false);
  const isViewMode = Boolean(lr?.pod?.received) && !editingPod;

  const [podNumber, setPodNumber] = useState(lr?.pod?.podNumber || "");
  const [receivedAt, setReceivedAt] = useState(
    lr?.pod?.receivedAt || new Date().toISOString().slice(0, 16)
  );
  const [notes, setNotes] = useState(lr?.pod?.notes || "");
  const [fileName, setFileName] = useState(lr?.pod?.fileName || "");
  const [fileUrl, setFileUrl] = useState(
    lr?.pod?.fileUrl || "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=800&auto=format&fit=crop&q=80"
  );
  const [dragOver, setDragOver] = useState(false);
  const [aiScanning, setAiScanning] = useState(false);

  useEffect(() => {
    if (open && lr) {
      setEditingPod(false);
      setPodNumber(lr.pod?.podNumber || "");
      setReceivedAt(lr.pod?.receivedAt || new Date().toISOString().slice(0, 16));
      setNotes(lr.pod?.notes || "");
      setFileName(lr.pod?.fileName || "");
      setFileUrl(
        lr.pod?.fileUrl ||
          "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=800&auto=format&fit=crop&q=80"
      );
    }
  }, [open, lr]);

  if (!open || !lr) return null;

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setFileName(file.name);
      // Create local object URL for preview
      const objectUrl = URL.createObjectURL(file);
      setFileUrl(objectUrl);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      setFileName(file.name);
      const objectUrl = URL.createObjectURL(file);
      setFileUrl(objectUrl);
    }
  };

  const handleSubmit = () => {
    if (!podNumber.trim()) {
      Swal.fire({
        icon: "warning",
        title: "POD Number Required",
        text: "Please enter the physical POD / Consignee acknowledgement number.",
        confirmButtonColor: "var(--fg-sky-700)",
      });
      return;
    }

    const podData = {
      received: true,
      podNumber: podNumber.trim(),
      receivedAt: receivedAt || new Date().toLocaleString(),
      notes: notes.trim(),
      fileUrl: fileUrl || "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=800&auto=format&fit=crop&q=80",
      fileName: fileName || "signed_consignee_copy.jpg",
    };

    updateLR(lr.id, {
      pod: podData,
      status: lr.status === "Bill Raised" ? "Bill Raised" : "Delivered",
    });

    setEditingPod(false);

    Swal.fire({
      icon: "success",
      title: "POD Recorded Successfully",
      text: `LR ${lr.lrNumber} is now marked Delivered and ready to raise bill.`,
      confirmButtonColor: "var(--fg-sky-700)",
      timer: 1800,
      showConfirmButton: false,
    });

    if (onPodUpdated) onPodUpdated();
    onClose();
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <div>
            <h3>{isViewMode ? "Proof of Delivery (POD)" : "Record POD Receipt"}</h3>
            <span className={styles.sub}>
              LR: <strong>{lr.lrNumber}</strong> &bull; Party: {lr.partyName}
            </span>
          </div>
          <button className={styles.closeBtn} onClick={onClose} aria-label="Close">
            <FiX size={18} />
          </button>
        </div>

        <div className={styles.body}>
          {isViewMode ? (
            /* VIEW MODE */
            <div className={styles.viewLayout}>
              <div className={styles.statusBanner}>
                <FiCheckCircle size={18} />
                <div>
                  <strong>POD Verified &amp; Received</strong>
                  <p>Consignment delivered and acknowledged by consignee</p>
                </div>
              </div>

              <div className={styles.metaGrid}>
                <div className={styles.metaItem}>
                  <span>POD Number</span>
                  <strong>{lr.pod?.podNumber || "—"}</strong>
                </div>
                <div className={styles.metaItem}>
                  <span>Received Date &amp; Time</span>
                  <strong>{lr.pod?.receivedAt || "—"}</strong>
                </div>
                <div className={styles.metaItemFull}>
                  <span>Remarks / Receiver Notes</span>
                  <p>{lr.pod?.notes || "No shortage or damage reported."}</p>
                </div>
              </div>

              {lr.pod?.fileUrl && (
                <div className={styles.previewBox}>
                  <div className={styles.previewHeader}>
                    <span>Signed LR Acknowledgement Document</span>
                    <a
                      href={lr.pod.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.downloadLink}
                    >
                      <FiDownload size={13} /> View Full
                    </a>
                  </div>
                  <img
                    src={lr.pod.fileUrl}
                    alt="POD Copy"
                    className={styles.podImage}
                  />
                </div>
              )}
            </div>
          ) : (
            /* UPLOAD / EDIT MODE */
            <div className={styles.formLayout}>
              <div className={styles.fieldRow}>
                <div className={styles.field}>
                  <label className={styles.label}>
                    POD Received Date &amp; Time <span className={styles.required}>*</span>
                  </label>
                  <input
                    type="datetime-local"
                    className={styles.input}
                    value={receivedAt}
                    onChange={(e) => setReceivedAt(e.target.value)}
                  />
                </div>
                <div className={styles.field}>
                  <label className={styles.label}>
                    POD Number / Seal No <span className={styles.required}>*</span>
                  </label>
                  <input
                    type="text"
                    className={styles.input}
                    placeholder="e.g. POD-6666, ACK-102"
                    value={podNumber}
                    onChange={(e) => setPodNumber(e.target.value)}
                  />
                </div>
              </div>

              <div className={styles.field}>
                <label className={styles.label}>Receiver Notes / Shortage Remarks</label>
                <textarea
                  className={styles.textarea}
                  rows={2}
                  placeholder="e.g. Goods received intact with seal. Unloaded 200 bags."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              {/* Drag & Drop Upload Zone */}
              <div
                className={`${styles.dropZone} ${dragOver ? styles.dropZoneActive : ""}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
              >
                <FiUploadCloud size={32} className={styles.uploadIcon} />
                <p className={styles.dropMainText}>
                  Drag and drop signed POD copy here, or <span>browse</span>
                </p>
                <span className={styles.dropSubText}>
                  Supports PDF, JPG, PNG up to 10MB (Consignee stamp &amp; signature must be legible)
                </span>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  className={styles.fileInput}
                  onChange={handleFileUpload}
                />
              </div>

              {fileName && (
                <div className={styles.fileChip}>
                  <FiFileText size={15} />
                  <span>{fileName}</span>
                </div>
              )}

              <button
                type="button"
                className={styles.cancelBtn}
                style={{ width: "100%", justifyContent: "center", background: "var(--bg-slate-50-6)", color: "var(--fg-indigo-500)", borderColor: "var(--line-blue-100)" }}
                disabled={aiScanning}
                onClick={async () => {
                  setAiScanning(true);
                  const res = await parseDocumentWithAI("pod", fileName || "SIGNED_POD");
                  setAiScanning(false);
                  setPodNumber(res.extracted.podNumber);
                  setReceivedAt(res.extracted.receivedAt);
                  setNotes(res.extracted.notes);
                  Swal.fire({
                    icon: "success",
                    title: `AI POD Reader (${res.confidence}% match)`,
                    text: `Extracted ${res.extracted.podNumber} and consignee remarks.`,
                    timer: 1400,
                    showConfirmButton: false,
                  });
                }}
              >
                {aiScanning ? "Scanning Signed POD..." : "AI Auto-Read Signed POD Slip"}
              </button>
            </div>
          )}
        </div>

        <div className={styles.footer}>
          <button
            type="button"
            className={styles.cancelBtn}
            onClick={() => {
              if (editingPod) {
                setEditingPod(false);
              } else {
                onClose();
              }
            }}
          >
            {isViewMode ? "Close" : "Cancel"}
          </button>
          {isViewMode && lr.status !== "Bill Raised" && (
            <button
              type="button"
              className={styles.submitBtn}
              onClick={() => setEditingPod(true)}
            >
              <FiEdit2 size={14} /> Edit POD
            </button>
          )}
          {!isViewMode && (
            <button type="button" className={styles.submitBtn} onClick={handleSubmit}>
              <FiCheckCircle size={14} /> Confirm POD Received
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default PodModal;
