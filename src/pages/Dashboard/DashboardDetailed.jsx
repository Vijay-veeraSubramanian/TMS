import { StatCard } from "../../components/Card/Card";
import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import {
  FiTruck,
  FiDollarSign,
  FiFileText,
  FiAlertTriangle,
  FiCheckCircle,
  FiRadio,
  FiActivity,
  FiTrendingUp,
  FiExternalLink,
  FiRefreshCw,
  FiPlus,
  FiFile,
  FiUploadCloud,
  FiCompass,
  FiLayers,
  FiCreditCard,
  FiBarChart2,
  FiSmartphone,
  FiMapPin,
} from "react-icons/fi";
import PageTitle from "../../components/PageTitle/PageTitle";
import Card from "../../components/Card/Card";
import Badge from "../../components/Badge/Badge";
import ReportTable from "../../reporttable/ReportTable";
import BiltyModal from "../LR/components/BiltyModal";
import PodModal from "../LR/components/PodModal";
import RaiseBillWizardModal from "../Invoice/components/RaiseBillWizardModal";
import AppFlowStepper from "./components/AppFlowStepper";
import AnalyticsTab from "./components/AnalyticsTab";
import LiveGpsTab from "./components/LiveGpsTab";
import { getLRs } from "../../services/lrStore";
import { getEnhancedInvoices } from "../../services/invoiceService";
import { getTrips } from "../Trip/data/tripStore";
import {
  getExpenses,
  getPendingDriverSubmissions,
  approveDriverFuelLog,
  approveDriverClaim,
} from "../../services/expenseStore";
import { getVehicles, getVehicleStats } from "../Vehicle/vehicleStore";
import {
  getBankSummaries,
  getCustomerReceivables,
  getVendorPayables,
} from "../../services/accountingStore";
import { getFinancialAlerts, getExecutiveInsights } from "../../services/aiAssistantService";
import { buildGoogleMapsUrl } from "../../utils/locationUtils";
import { FLEET_GPS_DATA } from "./fleetGpsData";
import styles from "./Dashboard.module.css";

const Dashboard = () => {
  const navigate = useNavigate();

  // Active top tab: "operations" | "analytics" | "fleetMap"
  const [activeDashboardTab, setActiveDashboardTab] = useState("operations");

  // Live Stores State
  const [lrs, setLrs] = useState([]);
  const [trips, setTrips] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [bankSummaries, setBankSummaries] = useState([]);
  const [receivables, setReceivables] = useState([]);
  const [payables, setPayables] = useState([]);
  const [driverInbox, setDriverInbox] = useState({ fuelLogs: [], claims: [] });
  const [aiAlerts, setAiAlerts] = useState([]);
  const [executiveInsights, setExecutiveInsights] = useState([]);

  // Inline Interactive Modals & Table Filter
  const [selectedLrForBilty, setSelectedLrForBilty] = useState(null);
  const [selectedLrForPod, setSelectedLrForPod] = useState(null);
  const [billWizardOpen, setBillWizardOpen] = useState(false);
  const [pipelineFilter, setPipelineFilter] = useState("ALL");

  const loadData = useCallback(() => {
    setLrs(getLRs());
    setTrips(getTrips());
    setInvoices(getEnhancedInvoices());
    setExpenses(getExpenses());
    setVehicles(getVehicles());
    setBankSummaries(getBankSummaries());
    setReceivables(getCustomerReceivables());
    setPayables(getVendorPayables());
    setDriverInbox(getPendingDriverSubmissions());
    setAiAlerts(getFinancialAlerts());
    setExecutiveInsights(getExecutiveInsights());
  }, []);

  useEffect(() => {
    loadData();
    const handleSync = () => loadData();
    window.addEventListener("focus", handleSync);
    window.addEventListener("storage", handleSync);
    return () => {
      window.removeEventListener("focus", handleSync);
      window.removeEventListener("storage", handleSync);
    };
  }, [loadData]);

  // Derived KPI metrics
  const vehicleStats = useMemo(() => getVehicleStats(vehicles), [vehicles]);

  const pipelineCounts = useMemo(() => {
    const booked = lrs.filter((l) => l.status === "Pending" || l.status === "Booked").length;
    const inTransit = lrs.filter((l) => l.status === "In Transit").length;
    const atParty = lrs.filter((l) => l.status === "At Party Point").length;
    const delivered = lrs.filter((l) => l.status === "Delivered" && !l.pod?.received).length;
    const readyToBill = lrs.filter((l) => l.status === "Delivered" && l.pod?.received).length;
    const billRaised = lrs.filter((l) => l.status === "Bill Raised").length;
    return { booked, inTransit, atParty, delivered, readyToBill, billRaised };
  }, [lrs]);

  const totalLrFreight = useMemo(() => lrs.reduce((s, l) => s + (Number(l.freight) || 0), 0), [lrs]);
  const totalTripProfit = useMemo(
    () => trips.reduce((s, t) => s + (Number(t.profit ?? ((Number(t.freight) || 0) - (Number(t.totalExpense) || 0)))), 0),
    [trips]
  );
  const profitMarginPct = totalLrFreight > 0 ? ((totalTripProfit / totalLrFreight) * 100).toFixed(1) : "0.0";

  const receivablesDue = useMemo(
    () => invoices.reduce((s, i) => s + (Number(i.balanceDue) || 0), 0),
    [invoices]
  );
  const readyToBillValue = useMemo(
    () =>
      lrs
        .filter((l) => l.pod?.received && l.status !== "Bill Raised")
        .reduce((s, l) => s + (Number(l.freight) || 0), 0),
    [lrs]
  );

  const totalExpenseAmt = useMemo(
    () => expenses.filter((e) => e.status !== "Rejected").reduce((s, e) => s + (Number(e.amount) || 0), 0),
    [expenses]
  );
  const pendingInboxCount = driverInbox.fuelLogs.length + driverInbox.claims.length;

  const totalBankBalance = useMemo(
    () => bankSummaries.reduce((s, b) => s + (Number(b.closingBalance) || 0), 0),
    [bankSummaries]
  );
  const totalVendorPayable = useMemo(
    () => payables.reduce((s, p) => s + (Number(p.amountPayable) || 0), 0),
    [payables]
  );

  // Filtered LRs for recent operations table
  const displayedLrs = useMemo(() => {
    if (pipelineFilter === "ALL") return lrs;
    if (pipelineFilter === "READY_BILL") return lrs.filter((l) => l.pod?.received && l.status !== "Bill Raised");
    return lrs.filter((l) => (l.status || "").toLowerCase() === pipelineFilter.toLowerCase());
  }, [lrs, pipelineFilter]);

  const handleApproveDriverFuel = (fuel) => {
    const activeTrip = trips.find((t) => (t.vehicle || "").replace(/\s+/g, "") === (fuel.vehicleNo || "").replace(/\s+/g, ""));
    approveDriverFuelLog(fuel.id, activeTrip?.id || null);
    loadData();
    Swal.fire({
      icon: "success",
      title: "Driver Fuel Approved",
      text: `₹${Number(fuel.totalAmount || 0).toLocaleString("en-IN")} posted to Expense Ledger.`,
      timer: 1400,
      showConfirmButton: false,
    });
  };

  const handleApproveDriverClaim = (claim) => {
    approveDriverClaim(claim.id, claim.tripId && claim.tripId !== "TRP-CURRENT" ? claim.tripId : null);
    loadData();
    Swal.fire({
      icon: "success",
      title: "Driver Claim Approved",
      text: `₹${Number(claim.amount || 0).toLocaleString("en-IN")} (${claim.category}) posted to Expenses.`,
      timer: 1400,
      showConfirmButton: false,
    });
  };

  const columns = [
    {
      key: "lrNumber",
      label: "LR / Bilty No.",
      render: (r) => (
        <button
          type="button"
          className={styles.lrNumberBtn}
          onClick={() => navigate(`/lr/${r.id}`)}
          title="Open LR Overview"
        >
          <FiFileText size={13} /> {r.lrNumber}
        </button>
      ),
    },
    { key: "lrDate", label: "Date" },
    {
      key: "vehicleNo",
      label: "Dispatch & Truck",
      render: (r) =>
        r.tripId ? (
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
              <strong style={{ color: "var(--fg-slate-900)" }}>{r.vehicleNo || "Assigned"}</strong>
              <button
                type="button"
                className={styles.tripLinkPill}
                onClick={() => navigate(`/trips/${r.tripId}`)}
                title="Open Trip P&L Overview"
              >
                {r.tripId}
              </button>
            </div>
            <div style={{ fontSize: "0.74rem", color: "var(--fg-slate-500)" }}>{r.driverName || r.vendorName || "—"}</div>
          </div>
        ) : (
          <button
            type="button"
            className={styles.dispatchNowBtn}
            onClick={() => navigate(`/trips/new?attachLr=${r.lrNumber}`)}
          >
            <FiTruck size={12} /> Dispatch Now &rarr;
          </button>
        ),
    },
    {
      key: "route",
      label: "From → To Route",
      render: (r) => {
        const hasPin = Boolean(r.toLocation?.lat && r.toLocation?.lng);
        return (
          <div style={{ display: "flex", alignItems: "center", gap: "0.35rem", flexWrap: "wrap" }}>
            <span style={{ fontSize: "0.82rem" }}>
              {r.fromStation?.split(",")[0]} → {r.toStation?.split(",")[0]}
            </span>
            {hasPin && (
              <a
                href={buildGoogleMapsUrl({
                  lat: r.toLocation.lat,
                  lng: r.toLocation.lng,
                  address: r.toAddress || r.consigneeAddress,
                  station: r.toStation,
                })}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.gpsMiniTag}
                title="Open Unloading Gate on Google Maps"
              >
                <FiMapPin size={10} /> GPS
              </a>
            )}
          </div>
        );
      },
    },
    {
      key: "freight",
      label: "Freight (₹)",
      render: (r) => `₹${(r.freight || 0).toLocaleString("en-IN")}`,
    },
    {
      key: "status",
      label: "Status",
      render: (r) => {
        let variant = "default";
        if (r.status === "Delivered") variant = "success";
        if (r.status === "In Transit") variant = "info";
        if (r.status === "At Party Point" || r.status === "Pending") variant = "warning";
        if (r.status === "Bill Raised") variant = "neutral";
        return <Badge variant={variant}>{r.status}</Badge>;
      },
    },
    {
      key: "pod",
      label: "POD Status",
      render: (r) =>
        r.pod?.received ? (
          <span className={styles.podDoneBadge} onClick={() => setSelectedLrForPod(r)}>
            <FiCheckCircle size={12} /> POD #{r.pod.podNumber}
          </span>
        ) : (
          <button
            type="button"
            className={styles.uploadPodBtn}
            onClick={() => setSelectedLrForPod(r)}
          >
            <FiUploadCloud size={12} /> Upload POD
          </button>
        ),
    },
    {
      key: "actions",
      label: "Action",
      render: (r) => (
        <div className={styles.rowActions}>
          <button
            type="button"
            className={styles.iconBtn}
            title="View Indian Bilty (4 Copies)"
            onClick={() => setSelectedLrForBilty(r)}
          >
            <FiFile size={14} />
          </button>
          {r.pod?.received && r.status !== "Bill Raised" && (
            <button
              type="button"
              className={styles.billNowIconBtn}
              title="Raise Party Bill Now"
              onClick={() => setBillWizardOpen(true)}
            >
              Bill
            </button>
          )}
          <a
            href={`https://wa.me/91${r.driverPhone || "9876543210"}?text=Trip%20Update%20LR%20${r.lrNumber}%20Vehicle%20${r.vehicleNo || "Pending"}`}
            target="_blank"
            rel="noreferrer"
            className={styles.whatsappIconBtn}
            title="WhatsApp Driver Update"
          >
            WA
          </a>
        </div>
      ),
    },
  ];

  return (
    <div className={styles.dashboardPage}>
      {/* Page Title & Quick Navigation Bar */}
      <div className={styles.topControlArea}>
        <PageTitle
          title="Logistics Operations &amp; Telematics Hub"
          subtitle="Interactive command center linking LR booking, trip P&amp;L dispatch, driver app, PODs, billing &amp; accounts"
        />

        <div className={styles.quickActionPills}>
          <button type="button" className={styles.actionPillBtn} onClick={() => navigate("/lr/new")}>
            <FiPlus size={14} /> Book LR (Bilty)
          </button>

          <button type="button" className={styles.actionPillBtn} onClick={() => navigate("/trips/new")}>
            <FiTruck size={14} /> Dispatch Trip
          </button>

          <button type="button" className={styles.actionPillBtn} onClick={() => setBillWizardOpen(true)}>
            <FiDollarSign size={14} /> Raise Party Bill
          </button>

          <button
            type="button"
            className={`${styles.actionPillBtn} ${styles.driverAppPill}`}
            onClick={() => navigate("/driver-app")}
          >
            <FiCompass size={14} /> Driver Mobile App
          </button>

          <button
            type="button"
            className={styles.actionPillBtn}
            onClick={loadData}
            title="Sync latest data across all modules"
          >
            <FiRefreshCw size={14} />
          </button>
        </div>
      </div>

      {/* Main 3-Tab Switcher */}
      <div className={styles.mainTabSwitcher}>
        <button
          type="button"
          className={`${styles.mainTabBtn} ${activeDashboardTab === "operations" ? styles.mainTabBtnActive : ""}`}
          onClick={() => setActiveDashboardTab("operations")}
        >
          <FiLayers size={17} />
          <span>Operations &amp; App Flow</span>
          <span className={styles.tabCountPill}>{lrs.length} LRs</span>
        </button>

        <button
          type="button"
          className={`${styles.mainTabBtn} ${activeDashboardTab === "analytics" ? styles.mainTabBtnActive : ""}`}
          onClick={() => setActiveDashboardTab("analytics")}
        >
          <FiBarChart2 size={17} />
          <span>Financial &amp; Fleet Analytics</span>
          <span className={styles.tabCountPill}>₹{totalTripProfit.toLocaleString("en-IN")} Profit</span>
        </button>

        <button
          type="button"
          className={`${styles.mainTabBtn} ${activeDashboardTab === "fleetMap" ? styles.mainTabBtnActive : ""}`}
          onClick={() => setActiveDashboardTab("fleetMap")}
        >
          <FiRadio size={17} className={styles.radarIcon} />
          <span>Live Fleet GPS Tracking</span>
          <span className={styles.livePulsePill}>
            <span className={styles.livePulseDot} />
            {FLEET_GPS_DATA.filter((v) => v.status === "Moving").length} Moving
          </span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: OPERATIONS & APPLICATION FLOW                                      */}
      {/* ========================================================================= */}
      {activeDashboardTab === "operations" && (
        <div className={styles.operationsTabContent}>
          {/* Interactive 5-Stage TMS Application Flow */}
          <AppFlowStepper
            lrs={lrs}
            trips={trips}
            invoices={invoices}
            activePipelineFilter={pipelineFilter}
            onFilterPipeline={setPipelineFilter}
            onNavigate={navigate}
            onOpenRaiseBill={() => setBillWizardOpen(true)}
            onSwitchToMap={() => setActiveDashboardTab("fleetMap")}
          />

          {/* Urgent Action & AI Alerts Bar */}
          {aiAlerts.length > 0 && (
            <div className={styles.alertsContainer}>
              {aiAlerts.slice(0, 3).map((al) => {
                const cardCls =
                  al.severity === "danger"
                    ? styles.alertCardRed
                    : al.severity === "info"
                    ? styles.alertCardBlue
                    : styles.alertCardAmber;
                const iconWrapCls =
                  al.severity === "danger"
                    ? styles.alertIconWrapRed
                    : al.severity === "info"
                    ? styles.alertIconWrapBlue
                    : styles.alertIconWrapAmber;
                const btnCls =
                  al.severity === "danger"
                    ? styles.alertActionRed
                    : al.severity === "info"
                    ? styles.alertActionBlue
                    : styles.alertActionAmber;
                return (
                  <div key={al.id} className={cardCls}>
                    <div className={iconWrapCls}>
                      <FiAlertTriangle size={18} />
                    </div>
                    <div className={styles.alertBody}>
                      <strong>{al.title}</strong>
                      <p>{al.detail}</p>
                    </div>
                    <button type="button" className={btnCls} onClick={() => navigate(al.actionPath)}>
                      {al.actionLabel}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Top Live KPI Stat Cards */}
          <div className={styles.kpiCardsRow}>
            <StatCard label={<>Fleet Utilization &amp; Trips</>} value={<>{trips.length} Trips / {vehicleStats.available} Free</>} hint={<>{trips.filter((t) => t.category === "Own Truck").length} Own &bull;{" "} {trips.filter((t) => t.category === "Brokerage").length} Brokerage &bull; {vehicleStats.total} Trucks</>} icon={<FiTruck size={22} />} tone="info" />

            <StatCard label={<>Freight Volume &amp; Net Profit</>} value={<>₹{totalLrFreight.toLocaleString("en-IN")}</>} hint={<>Net Profit: ₹{totalTripProfit.toLocaleString("en-IN")} ({profitMarginPct}% margin)</>} icon={<FiActivity size={22} />} tone="success" />

            <StatCard label={<>Party Receivables &amp; Unbilled</>} value={<>₹{receivablesDue.toLocaleString("en-IN")}</>} hint={<>{invoices.filter((i) => (i.balanceDue || 0) > 0).length} Unpaid Inv &bull; ₹ {readyToBillValue.toLocaleString("en-IN")} Ready to Bill</>} icon={<FiDollarSign size={22} />} tone="warning" />

            <StatCard label={<>Expenses &amp; Driver Inbox</>} value={<>₹{totalExpenseAmt.toLocaleString("en-IN")}</>} hint={pendingInboxCount > 0 ? `${pendingInboxCount} Driver fuel/claim awaiting approval` : "All driver submissions reconciled"} icon={<FiFileText size={22} />} tone="info" />
          </div>

          {/* Consignment Lifecycle Status Pipeline (Funnel) */}
          <div className={styles.pipelineCard}>
            <div className={styles.pipelineHeader}>
              <div>
                <h4>LR Consignment Lifecycle Pipeline</h4>
                <p>Click any stage to filter active consignments below</p>
              </div>
              {pipelineFilter !== "ALL" && (
                <button
                  type="button"
                  className={styles.resetFilterBtn}
                  onClick={() => setPipelineFilter("ALL")}
                >
                  Clear Filter (Showing {pipelineFilter})
                </button>
              )}
            </div>

            <div className={styles.funnelSteps}>
              <div
                className={`${styles.funnelStep} ${pipelineFilter === "Pending" ? styles.funnelStepActive : ""}`}
                onClick={() => setPipelineFilter(pipelineFilter === "Pending" ? "ALL" : "Pending")}
              >
                <div className={styles.stepNum}>1</div>
                <div className={styles.stepInfo}>
                  <span className={styles.stepLabel}>Booked / Pending</span>
                  <span className={styles.stepVal}>{pipelineCounts.booked} LRs</span>
                </div>
              </div>

              <div
                className={`${styles.funnelStep} ${pipelineFilter === "In Transit" ? styles.funnelStepActive : ""}`}
                onClick={() => setPipelineFilter(pipelineFilter === "In Transit" ? "ALL" : "In Transit")}
              >
                <div className={styles.stepNum}>2</div>
                <div className={styles.stepInfo}>
                  <span className={styles.stepLabel}>In Transit</span>
                  <span className={styles.stepVal}>{pipelineCounts.inTransit} LRs</span>
                </div>
              </div>

              <div
                className={`${styles.funnelStep} ${pipelineFilter === "At Party Point" ? styles.funnelStepActive : ""}`}
                onClick={() =>
                  setPipelineFilter(pipelineFilter === "At Party Point" ? "ALL" : "At Party Point")
                }
              >
                <div className={styles.stepNum}>3</div>
                <div className={styles.stepInfo}>
                  <span className={styles.stepLabel}>At Party Point</span>
                  <span className={styles.stepVal}>{pipelineCounts.atParty} LRs</span>
                </div>
              </div>

              <div
                className={`${styles.funnelStep} ${pipelineFilter === "Delivered" ? styles.funnelStepActive : ""}`}
                onClick={() => setPipelineFilter(pipelineFilter === "Delivered" ? "ALL" : "Delivered")}
              >
                <div className={styles.stepNum}>4</div>
                <div className={styles.stepInfo}>
                  <span className={styles.stepLabel}>Delivered (POD Awaited)</span>
                  <span className={styles.stepVal}>{pipelineCounts.delivered} LRs</span>
                </div>
              </div>

              <div
                className={`${styles.funnelStep} ${pipelineFilter === "READY_BILL" ? styles.funnelStepActive : ""}`}
                onClick={() => setPipelineFilter(pipelineFilter === "READY_BILL" ? "ALL" : "READY_BILL")}
              >
                <div className={styles.stepNum}>5</div>
                <div className={styles.stepInfo}>
                  <span className={styles.stepLabel}>Ready to Bill</span>
                  <span className={styles.stepVal}>{pipelineCounts.readyToBill} LRs</span>
                </div>
              </div>

              <div
                className={`${styles.funnelStep} ${pipelineFilter === "Bill Raised" ? styles.funnelStepActive : ""}`}
                onClick={() => setPipelineFilter(pipelineFilter === "Bill Raised" ? "ALL" : "Bill Raised")}
              >
                <div className={styles.stepNum}>6</div>
                <div className={styles.stepInfo}>
                  <span className={styles.stepLabel}>Invoiced / Settled</span>
                  <span className={styles.stepVal}>{pipelineCounts.billRaised} LRs</span>
                </div>
              </div>
            </div>
          </div>

          {/* Two-Column Bottom Operations Section */}
          <div className={styles.twoColSection}>
            {/* Left 65%: Live Consignments Table */}
            <div className={styles.tableCol}>
              <div className={styles.sectionHeaderRow}>
                <div>
                  <h4 className={styles.sectionTitle}>Live Consignment Operations</h4>
                  <span className={styles.sectionSub}>
                    Showing {displayedLrs.length} LR(s) &bull; Instant dispatch, Bilty view &amp; POD receipt
                  </span>
                </div>
                <button type="button" className={styles.viewAllBtn} onClick={() => navigate("/lr")}>
                  View All LRs <FiExternalLink size={13} />
                </button>
              </div>

              <div className={styles.tableWrapper}>
                <ReportTable columns={columns} rows={displayedLrs} title="operations-lr-feed" />
              </div>
            </div>

            {/* Right 35%: Driver App Inbox, Live Bank/Payables & Driver App Promo */}
            <div className={styles.sideCol}>
              {/* Driver App Live Approval Inbox */}
              <Card className={styles.accountCard}>
                <div className={styles.accountCardHeaderBetween}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <FiSmartphone size={17} className={styles.accIcon} />
                    <h4>Driver App Inbox ({pendingInboxCount})</h4>
                  </div>
                  <button type="button" className={styles.miniActionBtn} onClick={() => navigate("/tripexpenses")}>
                    All Expenses
                  </button>
                </div>

                {pendingInboxCount === 0 ? (
                  <div className={styles.inboxEmptyBox}>
                    <FiCheckCircle size={16} color="var(--fg-green-600)" />
                    <span>No pending driver fuel logs or claims.</span>
                  </div>
                ) : (
                  <div className={styles.accItemsList}>
                    {driverInbox.fuelLogs.slice(0, 3).map((f) => (
                      <div key={f.id} className={styles.accItem}>
                        <div className={styles.accItemLeft}>
                          <span className={styles.accItemName}>
                            Fuel: {f.vehicleNo} ({f.litres}L)
                          </span>
                          <span className={styles.accItemSub}>
                            {f.driverName} • ₹{Number(f.totalAmount || 0).toLocaleString("en-IN")}
                          </span>
                        </div>
                        <button
                          type="button"
                          className={styles.approveMiniBtn}
                          onClick={() => handleApproveDriverFuel(f)}
                        >
                          Approve
                        </button>
                      </div>
                    ))}
                    {driverInbox.claims.slice(0, 3).map((c) => (
                      <div key={c.id} className={styles.accItem}>
                        <div className={styles.accItemLeft}>
                          <span className={styles.accItemName}>
                            {c.category} ({c.vehicleNo})
                          </span>
                          <span className={styles.accItemSub}>
                            {c.driverName} • ₹{Number(c.amount || 0).toLocaleString("en-IN")}
                          </span>
                        </div>
                        <button
                          type="button"
                          className={styles.approveMiniBtn}
                          onClick={() => handleApproveDriverClaim(c)}
                        >
                          Approve
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              {/* Live Bank & Payables Summary (Derived from accountingStore) */}
              <Card className={styles.accountCard}>
                <div className={styles.accountCardHeader}>
                  <FiCreditCard size={17} className={styles.accIcon} />
                  <h4>Live Treasury &amp; Payables</h4>
                </div>

                <div className={styles.accItemsList}>
                  {bankSummaries.map((bank) => (
                    <div key={bank.id} className={styles.accItem}>
                      <div className={styles.accItemLeft}>
                        <span className={styles.accItemName}>{bank.bankName}</span>
                        <span className={styles.accItemSub}>
                          {bank.accountType} • {bank.transactionCount} txn(s)
                        </span>
                      </div>
                      <span className={styles.accItemAmount}>
                        ₹{Number(bank.closingBalance || 0).toLocaleString("en-IN")}
                      </span>
                    </div>
                  ))}

                  <div className={styles.accItem}>
                    <div className={styles.accItemLeft}>
                      <span className={styles.accItemName}>Total Bank Liquidity</span>
                      <span className={styles.accItemSub}>{bankSummaries.length} Active Company Accounts</span>
                    </div>
                    <span className={styles.accItemAmount}>₹{totalBankBalance.toLocaleString("en-IN")}</span>
                  </div>

                  <div className={styles.accItem}>
                    <div className={styles.accItemLeft}>
                      <span className={styles.accItemName}>Brokerage Vendor Payables</span>
                      <span className={styles.accItemSub}>Net payable after advance &amp; TDS</span>
                    </div>
                    <span className={`${styles.accItemAmount} ${styles.amberText}`}>
                      ₹{totalVendorPayable.toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>

                <div className={styles.accountCardFooter}>
                  <button type="button" className={styles.pnlReportBtn} onClick={() => navigate("/accounting")}>
                    <FiTrendingUp size={15} /> Open Bank Ledgers &amp; Settlements
                  </button>
                </div>
              </Card>

              {/* Driver Mobile App Quick Launch */}
              <Card className={styles.driverAppBannerCard}>
                <div className={styles.driverCardHeader}>
                  <FiCompass size={20} className={styles.driverBannerIcon} />
                  <div>
                    <h5>Driver Companion Mobile App</h5>
                    <p>Vehicle Reg No + PIN login synced live with this desk</p>
                  </div>
                </div>
                <ul className={styles.driverFeaturesList}>
                  <li>Exact Gate GPS Navigation &amp; Driver Gate Pinning</li>
                  <li>5-Stage Trip Progression (Loaded &rarr; Delivered)</li>
                  <li>Diesel &amp; Toll Claims synced to Inbox above</li>
                  <li>Instant Camera POD upload to unlock Billing</li>
                </ul>
                <button
                  type="button"
                  className={styles.openMobileSimBtn}
                  onClick={() => navigate("/driver-app")}
                >
                  Open Driver Mobile Simulator &rarr;
                </button>
              </Card>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: FINANCIAL & FLEET ANALYTICS                                        */}
      {/* ========================================================================= */}
      {activeDashboardTab === "analytics" && (
        <AnalyticsTab
          trips={trips}
          expenses={expenses}
          vehicles={vehicles}
          receivables={receivables}
          payables={payables}
          executiveInsights={executiveInsights}
          onNavigate={navigate}
        />
      )}

      {/* ========================================================================= */}
      {/* TAB 3: LIVE FLEET GPS TRACKING MAP                                        */}
      {/* ========================================================================= */}
      {activeDashboardTab === "fleetMap" && <LiveGpsTab lrs={lrs} onNavigate={navigate} />}

      {/* Modals for 1-Click Dashboard Actions */}
      <BiltyModal
        open={Boolean(selectedLrForBilty)}
        lr={selectedLrForBilty}
        onClose={() => setSelectedLrForBilty(null)}
      />

      <PodModal
        open={Boolean(selectedLrForPod)}
        lr={selectedLrForPod}
        onClose={() => setSelectedLrForPod(null)}
        onPodUpdated={() => {
          loadData();
          setSelectedLrForPod(null);
        }}
      />

      <RaiseBillWizardModal
        open={billWizardOpen}
        onClose={() => setBillWizardOpen(false)}
        onBillCreated={() => {
          loadData();
          setBillWizardOpen(false);
        }}
      />
    </div>
  );
};

export default Dashboard;
