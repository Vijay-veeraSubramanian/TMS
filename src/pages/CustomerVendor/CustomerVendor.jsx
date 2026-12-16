import { StatCard } from "../../components/Card/Card";
import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  FiPlus,
  FiUsers,
  FiTruck,
  FiMapPin,
  FiLock,
  FiEdit2,
  FiEye,
} from "react-icons/fi";
import PageTitle from "../../components/PageTitle/PageTitle";
import Button from "../../components/Buttons/Button";
import Badge from "../../components/Badge/Badge";
import ReportTable from "../../reporttable/ReportTable";
import CustomerSlidePanel from "./components/CustomerSlidePanel";
import VendorSlidePanel from "./components/VendorSlidePanel";
import PartyVendorOverviewSlidePanel from "./components/PartyVendorOverviewSlidePanel";
import { getCustomers } from "./customerStore";
import { getVendors } from "./vendorStore";
import { canWrite } from "./permissions";
import styles from "./CustomerVendor.module.css";

/**
 * CustomerVendor
 * Combined "Parties & Vendors" page — ReportTable-backed list with Parties
 * and Vendors tabs. Create and Edit use reusable SlidePanel drawers, and View
 * opens an Overview SlidePanel where balance details can be inspected or edited.
 */
const CustomerVendor = ({ initialCreateTab = null }) => {
  const [customers, setCustomers] = useState(() => getCustomers());
  const [vendors, setVendors] = useState(() => getVendors());
  const location = useLocation();

  const [activeTab, setActiveTab] = useState(
    initialCreateTab || (location.pathname.includes("vendor") ? "vendor" : "customer")
  );
  const [partyPanelState, setPartyPanelState] = useState({
    open: initialCreateTab === "customer",
    mode: "create",
    record: null,
  });
  const [vendorPanelState, setVendorPanelState] = useState({
    open: initialCreateTab === "vendor",
    mode: "create",
    record: null,
  });
  const [overviewState, setOverviewState] = useState({
    open: false,
    type: "party",
    record: null,
  });

  useEffect(() => {
    if (initialCreateTab === "customer") {
      setActiveTab("customer");
      setPartyPanelState({ open: true, mode: "create", record: null });
    } else if (initialCreateTab === "vendor") {
      setActiveTab("vendor");
      setVendorPanelState({ open: true, mode: "create", record: null });
    }
  }, [initialCreateTab]);

  const hasWriteAccess = canWrite("customerVendor");

  const partyColumns = [
    { key: "companyName", label: "Party Name", render: (row) => (
      <span className={styles.nameCell}>
        <span className={styles.avatar}>{(row.companyName || "?").charAt(0).toUpperCase()}</span>
        {row.companyName}
      </span>
    ) },
    { key: "contactPerson", label: "Contact Person" },
    { key: "phone", label: "Phone" },
    { key: "email", label: "Email" },
    { key: "pan", label: "PAN" },
    { key: "gst", label: "GST" },
    {
      key: "mapAction",
      label: "",
      sortable: false,
      render: (row) =>
        row.googleMapsUrl ? (
          <a
            className={styles.mapBtn}
            href={row.googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Open in Google Maps"
          >
            <FiMapPin size={14} /> Map
          </a>
        ) : (
          "—"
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
            className={styles.editBtn}
            onClick={() => setOverviewState({ open: true, type: "party", record: row })}
          >
            <FiEye size={13} /> View
          </button>
          {hasWriteAccess && (
            <button
              type="button"
              className={styles.editBtn}
              onClick={() =>
                setPartyPanelState({ open: true, mode: "edit", record: row })
              }
            >
              <FiEdit2 size={13} /> Edit
            </button>
          )}
        </div>
      ),
    },
  ];

  const getVendorVehicles = (row) =>
    row.vehicles && row.vehicles.length
      ? row.vehicles
      : [{ vehicleNo: row.vehicleNo, capacityTons: row.capacityTons }];

  const vendorColumns = [
    { key: "companyName", label: "Vendor Name", render: (row) => (
      <span className={styles.nameCell}>
        <span className={styles.avatar}>{(row.companyName || "?").charAt(0).toUpperCase()}</span>
        {row.companyName}
      </span>
    ) },
    {
      key: "vendorType",
      label: "Type",
      render: (row) => (
        <Badge variant={row.vendorType === "Broker" || !row.vendorType ? "warning" : "info"}>
          {row.vendorType || "Broker"}
        </Badge>
      ),
    },
    { key: "contactPerson", label: "Contact Person" },
    { key: "phone", label: "Phone" },
    {
      key: "vehicles",
      label: "Vehicles",
      render: (row) => {
        const vehicles = getVendorVehicles(row).filter((v) => v.vehicleNo);
        if (vehicles.length === 0) return "—";
        const [primary, ...rest] = vehicles;
        return (
          <span className={styles.vehiclesCell}>
            {primary.vehicleNo} ({primary.capacityTons || 0}t)
            {rest.length > 0 && (
              <span className={styles.moreVehiclesTag}>+{rest.length} more</span>
            )}
          </span>
        );
      },
    },
    { key: "pan", label: "PAN" },
    { key: "gst", label: "GST" },
    {
      key: "actions",
      label: "Actions",
      sortable: false,
      render: (row) => (
        <div className={styles.actionGroup}>
          <button
            type="button"
            className={styles.editBtn}
            onClick={() => setOverviewState({ open: true, type: "vendor", record: row })}
          >
            <FiEye size={13} /> View
          </button>
          {hasWriteAccess && (
            <button
              type="button"
              className={styles.editBtn}
              onClick={() =>
                setVendorPanelState({ open: true, mode: "edit", record: row })
              }
            >
              <FiEdit2 size={13} /> Edit
            </button>
          )}
        </div>
      ),
    },
  ];

  const addLabel = activeTab === "customer" ? "Add Party" : "Add Vendor";
  const handleAddClick = () => {
    if (activeTab === "customer") {
      setPartyPanelState({ open: true, mode: "create", record: null });
    } else {
      setVendorPanelState({ open: true, mode: "create", record: null });
    }
  };

  return (
    <div>
      <PageTitle
        title="Parties &amp; Vendors"
        subtitle={
          <span className={styles.subtitleRow}>
            {customers.length} parties · {vendors.length} vendors
            {!hasWriteAccess && (
              <Badge variant="warning">
                <FiLock size={11} style={{ marginRight: 4, verticalAlign: "-1px" }} />
                Read-only (Office)
              </Badge>
            )}
          </span>
        }
        actions={
          hasWriteAccess ? (
            <Button variant="primary" icon={<FiPlus size={16} />} onClick={handleAddClick}>
              {addLabel}
            </Button>
          ) : null
        }
      />

      <div className={styles.summary}>
        <StatCard label="Parties" value={customers.length} hint="Customers we bill" icon={<FiUsers size={16} />} onClick={() => setActiveTab("customer")} />
        <StatCard label="Vendors" value={vendors.length} hint="Lorry owners we hire" icon={<FiTruck size={16} />} tone="success" onClick={() => setActiveTab("vendor")} />
      </div>

      <div className={styles.tabBar}>
        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === "customer" ? styles.tabBtnActive : ""}`}
          onClick={() => setActiveTab("customer")}
        >
          <FiUsers size={15} />
          Parties
          <span className={styles.tabCount}>{customers.length}</span>
        </button>
        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === "vendor" ? styles.tabBtnActive : ""}`}
          onClick={() => setActiveTab("vendor")}
        >
          <FiTruck size={15} />
          Vendors (Lorry Owners)
          <span className={styles.tabCount}>{vendors.length}</span>
        </button>
      </div>

      <div className={styles.tableWrap}>
        {activeTab === "customer" ? (
          <ReportTable columns={partyColumns} rows={customers} title="parties" />
        ) : (
          <ReportTable columns={vendorColumns} rows={vendors} title="vendors" />
        )}
      </div>

      <CustomerSlidePanel
        open={partyPanelState.open}
        mode={partyPanelState.mode}
        initialParty={partyPanelState.record}
        onClose={() => setPartyPanelState({ open: false, mode: "create", record: null })}
        onSaved={(savedParty) => {
          setCustomers(getCustomers());
          if (overviewState.open && overviewState.type === "party") {
            setOverviewState((prev) => ({ ...prev, record: savedParty }));
          }
        }}
      />

      <VendorSlidePanel
        open={vendorPanelState.open}
        mode={vendorPanelState.mode}
        initialVendor={vendorPanelState.record}
        onClose={() => setVendorPanelState({ open: false, mode: "create", record: null })}
        onSaved={(savedVendor) => {
          setVendors(getVendors());
          if (overviewState.open && overviewState.type === "vendor") {
            setOverviewState((prev) => ({ ...prev, record: savedVendor }));
          }
        }}
      />

      <PartyVendorOverviewSlidePanel
        open={overviewState.open}
        type={overviewState.type}
        record={overviewState.record}
        canEdit={hasWriteAccess}
        onClose={() => setOverviewState({ open: false, type: "party", record: null })}
        onEdit={(rec) => {
          const isParty = overviewState.type === "party";
          setOverviewState({ open: false, type: overviewState.type, record: null });
          if (isParty) {
            setPartyPanelState({ open: true, mode: "edit", record: rec });
          } else {
            setVendorPanelState({ open: true, mode: "edit", record: rec });
          }
        }}
      />
    </div>
  );
};

export default CustomerVendor;
