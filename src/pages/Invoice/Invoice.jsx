import { StatCard } from "../../components/Card/Card";
import React, { useMemo, useState } from "react";
import dayjs from "dayjs";
import {
  FiPlus,
  FiFileText,
  FiPrinter,
  FiEdit2,
} from "react-icons/fi";
import PageTitle from "../../components/PageTitle/PageTitle";
import Button from "../../components/Buttons/Button";
import Badge from "../../components/Badge/Badge";
import Card from "../../components/Card/Card";
import ReportTable from "../../reporttable/ReportTable";
import { getEnhancedInvoices } from "../../services/invoiceService";
import RaiseBillWizardModal from "./components/RaiseBillWizardModal";
import TaxInvoiceModal from "./components/TaxInvoiceModal";
import AddPaymentVoucherModal from "./components/AddPaymentVoucherModal";
import EditInvoiceModal from "./components/EditInvoiceModal";
import styles from "./Invoice.module.css";

const STATUS_VARIANT = {
  Pending: "danger",
  Partial: "warning",
  Paid: "success",
  Cancelled: "default",
};

const Invoice = () => {
  const [invoices, setInvoices] = useState(getEnhancedInvoices());
  const [activeTab, setActiveTab] = useState("All");

  // Modals
  const [wizardOpen, setWizardOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [taxModalOpen, setTaxModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [voucherModalOpen, setVoucherModalOpen] = useState(false);
  const [voucherType, setVoucherType] = useState("payment"); // "payment" | "claim"

  const refreshInvoices = () => {
    setInvoices(getEnhancedInvoices());
  };

  // Financial KPI totals (excluding Cancelled)
  const stats = useMemo(() => {
    const active = invoices.filter((i) => i.status !== "Cancelled");
    const totalBilled = active.reduce((s, i) => s + (i.totalFreight || 0), 0);
    const totalReceived = active.reduce((s, i) => s + (i.freightReceivedAdvance || 0), 0);
    const totalOutstanding = active.reduce((s, i) => s + (i.balanceDue || 0), 0);
    const pendingCount = active.filter((i) => i.status !== "Paid").length;
    return { totalBilled, totalReceived, totalOutstanding, pendingCount };
  }, [invoices]);

  // Tab filter
  const filteredInvoices = useMemo(() => {
    if (activeTab === "All") return invoices.filter((i) => i.status !== "Cancelled");
    if (activeTab === "Pending") return invoices.filter((i) => i.status === "Pending" || i.status === "Partial");
    if (activeTab === "Paid") return invoices.filter((i) => i.status === "Paid");
    if (activeTab === "Cancelled") return invoices.filter((i) => i.status === "Cancelled");
    return invoices;
  }, [invoices, activeTab]);

  const openTaxInvoice = (inv) => {
    setSelectedInvoice(inv);
    setTaxModalOpen(true);
  };

  const openEditInvoice = (inv) => {
    setSelectedInvoice(inv);
    setEditModalOpen(true);
  };

  const openAddPayment = (inv) => {
    setSelectedInvoice(inv);
    setVoucherType("payment");
    setVoucherModalOpen(true);
  };

  const openAddClaim = (inv) => {
    setSelectedInvoice(inv);
    setVoucherType("claim");
    setVoucherModalOpen(true);
  };

  const columns = [
    {
      key: "invoiceNumber",
      label: "Invoice No.",
      render: (row) => (
        <button
          type="button"
          className={styles.invNumberBtn}
          onClick={() => openTaxInvoice(row)}
          title="View & Print Tax Invoice"
        >
          <FiFileText size={13} /> {row.invoiceNumber}
        </button>
      ),
    },
    {
      key: "partyName",
      label: "Party / Consignor",
      render: (row) => (
        <div>
          <strong className={styles.partyName}>{row.partyName}</strong>
          <span className={styles.subText}>{row.branch || "Chennai"}</span>
        </div>
      ),
    },
    {
      key: "invoiceDate",
      label: "Invoice Date",
      render: (row) => dayjs(row.invoiceDate).format("DD MMM YYYY"),
    },
    {
      key: "dueDate",
      label: "Due Date",
      render: (row) => (
        <span className={styles.dueDateText}>
          {dayjs(row.dueDate).format("DD MMM YYYY")}
        </span>
      ),
    },
    {
      key: "totalFreight",
      label: "Invoice Amount",
      render: (row) => `₹${(row.totalFreight || 0).toLocaleString("en-IN")}`,
    },
    {
      key: "freightReceivedAdvance",
      label: "Received",
      render: (row) => (
        <span className={styles.receivedAmt}>
          ₹{(row.freightReceivedAdvance || 0).toLocaleString("en-IN")}
        </span>
      ),
    },
    {
      key: "balanceDue",
      label: "Balance Due",
      render: (row) => (
        <span className={row.balanceDue > 0 ? styles.balanceDueRed : styles.balanceDueGreen}>
          ₹{(row.balanceDue || 0).toLocaleString("en-IN")}
        </span>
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
        <div className={styles.actionGroup}>
          <button
            type="button"
            className={styles.printActionBtn}
            onClick={() => openTaxInvoice(row)}
            title="Print Tax Invoice"
          >
            <FiPrinter size={13} />
          </button>
          {row.status !== "Cancelled" && (
            <button
              type="button"
              className={styles.printActionBtn}
              onClick={() => openEditInvoice(row)}
              title="Edit / Cancel Invoice"
            >
              <FiEdit2 size={13} />
            </button>
          )}
          {row.status !== "Cancelled" && row.balanceDue > 0 && (
            <>
              <button
                type="button"
                className={styles.payActionBtn}
                onClick={() => openAddPayment(row)}
                title="Record Payment Voucher"
              >
                + Payment
              </button>
              <button
                type="button"
                className={styles.claimActionBtn}
                onClick={() => openAddClaim(row)}
                title="Record Shortage / Claim Deduction"
              >
                + Claim
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className={styles.page}>
      <PageTitle
        title="Freight Invoicing &amp; Billing"
        subtitle="4-step bill raise wizard against delivered LRs with claim &amp; TDS deductions"
        actions={
          <Button
            variant="primary"
            icon={<FiPlus size={16} />}
            onClick={() => setWizardOpen(true)}
          >
            Raise Bill (Select LR)
          </Button>
        }
      />

      {/* Financial Summary Cards */}
      <div className={styles.statsGrid}>
        <StatCard label="Total Freight Invoiced" value={<>₹{stats.totalBilled.toLocaleString("en-IN")}</>} tone="info" />
        <StatCard label="Total Freight Collected" value={<>₹{stats.totalReceived.toLocaleString("en-IN")}</>} tone="success" />
        <StatCard label="Outstanding Party Balance" value={<>₹{stats.totalOutstanding.toLocaleString("en-IN")}</>} tone="danger" />
        <StatCard label="Pending Bills" value={<>{stats.pendingCount} Bills</>} tone="info" />
      </div>

      {/* Tabs */}
      <div className={styles.tabBar}>
        {["All", "Pending", "Paid", "Cancelled"].map((tab) => (
          <button
            key={tab}
            type="button"
            className={`${styles.tabBtn} ${activeTab === tab ? styles.tabBtnActive : ""}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab} Invoices
          </button>
        ))}
      </div>

      {/* Table */}
      <div className={styles.tableWrap}>
        <ReportTable
          columns={columns}
          rows={filteredInvoices}
          title="freight-tax-invoices"
        />
      </div>

      {/* 4-Step Raise Bill Wizard */}
      <RaiseBillWizardModal
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        onBillCreated={refreshInvoices}
      />

      {/* Printable Tax Invoice Modal */}
      <TaxInvoiceModal
        open={taxModalOpen}
        invoice={selectedInvoice}
        onClose={() => setTaxModalOpen(false)}
      />

      {/* Add Payment / Claim Voucher Slide-out */}
      <AddPaymentVoucherModal
        open={voucherModalOpen}
        invoice={selectedInvoice}
        type={voucherType}
        onClose={() => setVoucherModalOpen(false)}
        onVoucherAdded={refreshInvoices}
      />

      {/* Edit / Cancel Invoice Modal */}
      <EditInvoiceModal
        open={editModalOpen}
        invoice={selectedInvoice}
        onClose={() => setEditModalOpen(false)}
        onUpdated={refreshInvoices}
      />
    </div>
  );
};

export default Invoice;
