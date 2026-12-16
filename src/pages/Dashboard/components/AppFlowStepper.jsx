import React from "react";
import {
  FiFileText,
  FiTruck,
  FiCompass,
  FiCheckCircle,
  FiDollarSign,
  FiArrowRight,
} from "react-icons/fi";
import styles from "../Dashboard.module.css";

/**
 * Interactive 5-Stage End-to-End TMS Application Flow Stepper
 * Connects LR Booking -> Trip Dispatch -> Driver App / Transit -> POD Verification -> Billing & Settlement
 */
const AppFlowStepper = ({
  lrs = [],
  trips = [],
  invoices = [],
  activePipelineFilter = "ALL",
  onFilterPipeline,
  onNavigate,
  onOpenRaiseBill,
  onSwitchToMap,
}) => {
  const pendingDispatchLrs = lrs.filter((l) => !l.tripId && l.status !== "Cancelled");
  const inTransitLrs = lrs.filter((l) => l.status === "In Transit" || l.status === "At Party Point");
  const podAwaitedLrs = lrs.filter((l) => l.status === "Delivered" && !l.pod?.received);
  const readyToBillLrs = lrs.filter((l) => l.pod?.received && l.status !== "Bill Raised");
  const unpaidInvoices = invoices.filter((i) => (i.balanceDue || 0) > 0);
  const receivablesDue = unpaidInvoices.reduce((s, i) => s + (i.balanceDue || 0), 0);

  const stages = [
    {
      id: "book-lr",
      step: "01",
      title: "Book LR / Bilty",
      metric: `${lrs.length} Total`,
      sub: pendingDispatchLrs.length > 0 ? `${pendingDispatchLrs.length} awaiting dispatch` : "All LRs dispatched",
      alert: pendingDispatchLrs.length > 0,
      icon: FiFileText,
      actionLabel: "+ New LR",
      onCardClick: () => onFilterPipeline(activePipelineFilter === "Pending" ? "ALL" : "Pending"),
      onActionClick: (e) => {
        e.stopPropagation();
        onNavigate("/lr/new");
      },
    },
    {
      id: "dispatch-trip",
      step: "02",
      title: "Dispatch Trip",
      metric: `${trips.length} Trips`,
      sub: `${trips.filter((t) => t.category === "Own Truck").length} Own • ${trips.filter((t) => t.category === "Brokerage").length} Brok.`,
      alert: false,
      icon: FiTruck,
      actionLabel: pendingDispatchLrs[0] ? `Assign ${pendingDispatchLrs[0].lrNumber}` : "+ New Trip",
      onCardClick: () => onNavigate("/trips/fleet"),
      onActionClick: (e) => {
        e.stopPropagation();
        onNavigate(
          pendingDispatchLrs[0]
            ? `/trips/new?attachLr=${pendingDispatchLrs[0].lrNumber}`
            : "/trips/new"
        );
      },
    },
    {
      id: "driver-transit",
      step: "03",
      title: "Transit & Driver App",
      metric: `${inTransitLrs.length} Live`,
      sub: "GPS tracking & fuel/claims",
      alert: false,
      icon: FiCompass,
      actionLabel: "Driver App",
      onCardClick: onSwitchToMap,
      onActionClick: (e) => {
        e.stopPropagation();
        onNavigate("/driver-app");
      },
    },
    {
      id: "pod-verify",
      step: "04",
      title: "POD Verification",
      metric: `${podAwaitedLrs.length} Awaited`,
      sub: podAwaitedLrs.length > 0 ? "Upload signed POD to bill" : "All deliveries verified",
      alert: podAwaitedLrs.length > 0,
      icon: FiCheckCircle,
      actionLabel: "Filter POD",
      onCardClick: () => onFilterPipeline(activePipelineFilter === "Delivered" ? "ALL" : "Delivered"),
      onActionClick: (e) => {
        e.stopPropagation();
        onFilterPipeline("Delivered");
      },
    },
    {
      id: "bill-settle",
      step: "05",
      title: "Raise Bill & Settle",
      metric: `${readyToBillLrs.length} Ready`,
      sub: `₹${receivablesDue.toLocaleString("en-IN")} due (${unpaidInvoices.length} inv)`,
      alert: readyToBillLrs.length > 0,
      icon: FiDollarSign,
      actionLabel: "Raise Bill",
      onCardClick: () => onFilterPipeline(activePipelineFilter === "READY_BILL" ? "ALL" : "READY_BILL"),
      onActionClick: (e) => {
        e.stopPropagation();
        onOpenRaiseBill();
      },
    },
  ];

  return (
    <div className={styles.flowCard}>
      <div className={styles.flowHeader}>
        <div>
          <h4>End-to-End TMS Application Flow</h4>
          <p>Interactive operational workflow — click a stage to filter or jump straight to the next action</p>
        </div>
        <button type="button" className={styles.flowSecondaryBtn} onClick={() => onNavigate("/accounting")}>
          Accounts &amp; Ledger <FiArrowRight size={13} />
        </button>
      </div>

      <div className={styles.flowGrid}>
        {stages.map((st, idx) => {
          const Icon = st.icon;
          return (
            <React.Fragment key={st.id}>
              <div
                className={`${styles.flowStage} ${st.alert ? styles.flowStageAlert : ""}`}
                onClick={st.onCardClick}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === "Enter" && st.onCardClick()}
              >
                <div className={styles.flowStageTop}>
                  <span className={styles.flowStepNum}>STEP {st.step}</span>
                  <Icon size={15} className={styles.flowStageIcon} />
                </div>
                <div className={styles.flowStageTitle}>{st.title}</div>
                <div className={styles.flowStageMetric}>{st.metric}</div>
                <div className={styles.flowStageSub}>{st.sub}</div>
                <button
                  type="button"
                  className={styles.flowStageBtn}
                  onClick={st.onActionClick}
                >
                  {st.actionLabel} &rarr;
                </button>
              </div>
              {idx < stages.length - 1 && (
                <div className={styles.flowConnector} aria-hidden="true">
                  <FiArrowRight size={14} />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

export default AppFlowStepper;
