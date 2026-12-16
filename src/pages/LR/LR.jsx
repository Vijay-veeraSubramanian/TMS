import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import {
  FiPlus,
  FiFileText,
  FiPrinter,
  FiCheckCircle,
  FiUpload,
  FiEye,
  FiTruck,
  FiEdit2,
} from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import PageTitle from "../../components/PageTitle/PageTitle";
import Button from "../../components/Buttons/Button";
import Badge from "../../components/Badge/Badge";
import ReportTable from "../../reporttable/ReportTable";
import { getLRs } from "../../services/lrStore";
import BiltyModal from "./components/BiltyModal";
import PodModal from "./components/PodModal";
import styles from "./LR.module.css";

const STATUS_VARIANT = {
  Pending: "warning",
  Dispatched: "info",
  "In Transit": "info",
  "At Party Point": "purple",
  Delivered: "success",
  "Bill Raised": "default",
  Cancelled: "danger",
};

const LR = () => {
  const navigate = useNavigate();
  const [lrs, setLrs] = useState(getLRs());
  const [activeTab, setActiveTab] = useState("All");

  // Modals
  const [selectedLr, setSelectedLr] = useState(null);
  const [biltyModalOpen, setBiltyModalOpen] = useState(false);
  const [podModalOpen, setPodModalOpen] = useState(false);

  const refreshLrs = () => {
    setLrs(getLRs());
  };

  // Status Counts
  const counts = useMemo(() => {
    return {
      All: lrs.length,
      Pending: lrs.filter((l) => l.status === "Pending").length,
      "In Transit": lrs.filter((l) => l.status === "In Transit" || l.status === "Dispatched").length,
      "At Party Point": lrs.filter((l) => l.status === "At Party Point").length,
      Delivered: lrs.filter((l) => l.status === "Delivered").length,
      "Bill Raised": lrs.filter((l) => l.status === "Bill Raised").length,
      Cancelled: lrs.filter((l) => l.status === "Cancelled").length,
    };
  }, [lrs]);

  // Filtered rows
  const filteredLrs = useMemo(() => {
    if (activeTab === "All") return lrs;
    if (activeTab === "In Transit") {
      return lrs.filter((l) => l.status === "In Transit" || l.status === "Dispatched");
    }
    return lrs.filter((l) => l.status === activeTab);
  }, [lrs, activeTab]);

  const openBilty = (lr) => {
    setSelectedLr(lr);
    setBiltyModalOpen(true);
  };

  const openPod = (lr) => {
    setSelectedLr(lr);
    setPodModalOpen(true);
  };

  const sendWhatsAppAlert = (lr) => {
    const text = `*WHEEL TRUCKERZ LOGISTICS — Bilty Dispatch Update*%0A` +
      `LR Number: ${lr.lrNumber}%0A` +
      `Date: ${lr.lrDate}%0A` +
      `Consignor: ${lr.partyName}%0A` +
      `From: ${lr.fromStation} %0ATo: ${lr.toStation}%0A` +
      `Packages: ${lr.totalQty || 1} ${lr.qtyUnit || "Units"} (${lr.totalWeight || "—"} ${lr.weightUnit || "TON"})%0A` +
      `Vehicle: ${lr.vehicleNo || "Assigned at Gate"}%0A` +
      `Driver: ${lr.driverName || "—"} (${lr.driverPhone || "—"})%0A` +
      `Freight: ₹${(lr.freight || 0).toLocaleString("en-IN")}%0A` +
      `Thank you for shipping with Wheel Truckerz!`;
    const url = `https://wa.me/?text=${text}`;
    window.open(url, "_blank");
  };

  const columns = [
    {
      key: "lrNumber",
      label: "LR Number",
      render: (row) => (
        <button
          type="button"
          className={styles.lrNumberBtn}
          onClick={() => navigate(`/lr/${row.id}`)}
          title="Open LR Overview"
        >
          <FiFileText size={13} /> {row.lrNumber}
        </button>
      ),
    },
    {
      key: "lrDate",
      label: "LR Date",
      render: (row) => dayjs(row.lrDate).format("DD MMM YYYY"),
    },
    {
      key: "partyName",
      label: "Party (Consignor)",
      render: (row) => (
        <div>
          <strong className={styles.partyNameText}>{row.partyName}</strong>
          <span className={styles.subText}>{row.consigneeName ? `To: ${row.consigneeName}` : ""}</span>
        </div>
      ),
    },
    {
      key: "route",
      label: "Route",
      render: (row) => (
        <span className={styles.routeText}>
          {row.fromStation} &rarr; {row.toStation}
        </span>
      ),
    },
    {
      key: "tripId",
      label: "Trip No / Truck",
      render: (row) =>
        row.tripId ? (
          <div
            onClick={() => navigate(`/trips/${row.tripId}`)}
            style={{ cursor: "pointer" }}
            title="Open Trip Overview"
          >
            <span className={styles.tripIdTag}>{row.tripId}</span>
            <span className={styles.subText}>{row.vehicleNo || "Own Truck"}</span>
          </div>
        ) : (
          <button
            type="button"
            className={styles.unassignedBadge}
            style={{ border: "none", cursor: "pointer" }}
            onClick={() => navigate(`/trips/new?attachLr=${row.lrNumber}`)}
            title="Create Trip against this LR"
          >
            + Assign Trip
          </button>
        ),
    },
    {
      key: "freight",
      label: "Total Freight",
      render: (row) => `₹${(row.freight || 0).toLocaleString("en-IN")}`,
    },
    {
      key: "balanceAmount",
      label: "Balance Due",
      render: (row) => (
        <span className={row.balanceAmount > 0 ? styles.balanceDue : styles.balanceClear}>
          ₹{(row.balanceAmount || 0).toLocaleString("en-IN")}
        </span>
      ),
    },
    {
      key: "pod",
      label: "POD Status",
      render: (row) =>
        row.pod?.received ? (
          <button
            type="button"
            className={styles.podReceivedBtn}
            onClick={() => openPod(row)}
            title="View Received POD Proof"
          >
            <FiCheckCircle size={12} /> POD Received
          </button>
        ) : (
          <button
            type="button"
            className={styles.addPodBtn}
            onClick={() => openPod(row)}
            title="Upload Consignee POD Copy"
          >
            <FiUpload size={12} /> + Add POD
          </button>
        ),
    },
    {
      key: "status",
      label: "Status",
      render: (row) => (
        <Badge variant={STATUS_VARIANT[row.status] || "default"}>{row.status}</Badge>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      sortable: false,
      render: (row) => (
        <div className={styles.actionRow}>
          <button
            type="button"
            className={styles.actionBtn}
            onClick={() => navigate(`/lr/${row.id}`)}
            title="LR Overview"
          >
            <FiEye size={14} />
          </button>
          <button
            type="button"
            className={styles.actionBtn}
            onClick={() => navigate(`/lr/${row.id}/edit`)}
            title="Edit LR Details"
          >
            <FiEdit2 size={14} />
          </button>
          <button
            type="button"
            className={styles.actionBtn}
            onClick={() => openBilty(row)}
            title="Print Bilty"
          >
            <FiPrinter size={14} />
          </button>
          {!row.tripId && (
            <button
              type="button"
              className={styles.actionBtn}
              onClick={() => navigate(`/trips/new?attachLr=${row.lrNumber}`)}
              title="Create Trip against LR"
            >
              <FiTruck size={14} />
            </button>
          )}
          <button
            type="button"
            className={`${styles.actionBtn} ${styles.waBtn}`}
            onClick={() => sendWhatsAppAlert(row)}
            title="Send WhatsApp Bilty Copy"
          >
            <FaWhatsapp size={14} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className={styles.page}>
      <PageTitle
        title="Lorry Receipt (LR / Bilty)"
        subtitle={`${lrs.length} total consignments recorded`}
        actions={
          <Button
            variant="primary"
            icon={<FiPlus size={16} />}
            onClick={() => navigate("/lr/new")}
          >
            Add LR / Bilty
          </Button>
        }
      />

      {/* Status Filter Tab Pills */}
      <div className={styles.tabBar}>
        {Object.keys(counts).map((tab) => (
          <button
            key={tab}
            type="button"
            className={`${styles.tabBtn} ${activeTab === tab ? styles.tabBtnActive : ""}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
            <span className={styles.tabBadge} data-tab={tab}>{counts[tab]}</span>
          </button>
        ))}
      </div>

      {/* Main LR ReportTable */}
      <div className={styles.tableWrap}>
        <ReportTable columns={columns} rows={filteredLrs} title="lorry-receipts-bilty" />
      </div>

      {/* Printable Bilty Modal */}
      <BiltyModal
        open={biltyModalOpen}
        lr={selectedLr}
        onClose={() => setBiltyModalOpen(false)}
      />

      {/* POD Upload / View Modal */}
      <PodModal
        open={podModalOpen}
        lr={selectedLr}
        onClose={() => setPodModalOpen(false)}
        onPodUpdated={refreshLrs}
      />
    </div>
  );
};

export default LR;
