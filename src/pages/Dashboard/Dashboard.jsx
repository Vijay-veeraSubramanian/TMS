import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiTruck, FiMap, FiDollarSign, FiTrendingUp, FiCheckCircle, FiArrowLeft } from "react-icons/fi";
import { getLRs } from "../../services/lrStore";
import { getEnhancedInvoices } from "../../services/invoiceService";
import { getTrips } from "../Trip/data/tripStore";
import { getPendingDriverSubmissions } from "../../services/expenseStore";
import { getVehicles, getVehicleStats } from "../Vehicle/vehicleStore";
import DashboardDetailed from "./DashboardDetailed";
import styles from "./SimpleDashboard.module.css";

const num = (v) => Number(v) || 0;
const rupees = (v) => `₹${Math.round(v).toLocaleString("en-IN")}`;
const sum = (list, pick) => list.reduce((total, item) => total + pick(item), 0);

const Dashboard = () => {
  const navigate = useNavigate();
  const [detailed, setDetailed] = useState(false);

  if (detailed) {
    return (
      <>
        <button type="button" className={styles.link} onClick={() => setDetailed(false)}>
          <FiArrowLeft /> Back to simple view
        </button>
        <DashboardDetailed />
      </>
    );
  }

  const lrs = getLRs();
  const trips = getTrips();
  const inbox = getPendingDriverSubmissions();
  const trucks = getVehicleStats(getVehicles());

  const toCollect = sum(getEnhancedInvoices(), (i) => num(i.balanceDue));
  const earned = sum(trips, (t) => num(t.freight));
  const profit = sum(trips, (t) => num(t.profit ?? num(t.freight) - num(t.totalExpense)));
  const spent = Math.max(earned - profit, 0);
  const keptPer100 = earned > 0 ? Math.round((profit / earned) * 100) : 0;

  const count = (...statuses) => lrs.filter((l) => statuses.includes(l.status)).length;
  const waiting = count("Pending", "Booked");
  const toBill = lrs.filter((l) => l.status === "Delivered" && l.pod?.received).length;
  const driverBills = inbox.fuelLogs.length + inbox.claims.length;

  const cards = [
    { label: "Trucks free now", value: `${trucks.available} of ${trucks.total}`, help: "Ready to take a new load", Icon: FiTruck, tone: styles.blue, to: "/vehicles" },
    { label: "Total trips", value: trips.length, help: "Journeys our trucks are assigned to", Icon: FiMap, tone: styles.purple, to: "/trips/fleet" },
    { label: "Money to collect", value: rupees(toCollect), help: "Customers still have to pay us", Icon: FiDollarSign, tone: styles.orange, to: "/invoices" },
    { label: profit < 0 ? "Loss" : "Profit", value: rupees(Math.abs(profit)), help: "Trip money minus trip costs", Icon: FiTrendingUp, tone: profit < 0 ? styles.red : styles.green, to: "/reports" },
  ];

  const tasks = [
    { n: waiting, text: "load(s) are waiting for a truck", button: "Give a truck", to: "/trips/new" },
    { n: toBill, text: "delivery(s) are done. Send the bill", button: "Make bill", to: "/invoices" },
    { n: driverBills, text: "driver expense(s) need your OK", button: "Check now", to: "/expenses" },
  ].filter((t) => t.n > 0);

  const steps = [
    { title: "1. Booked", help: "Waiting for truck", n: waiting },
    { title: "2. On the way", help: "Truck is moving", n: count("In Transit", "At Party Point") },
    { title: "3. Delivered", help: "Goods reached", n: count("Delivered") },
    { title: "4. Billed", help: "Bill sent", n: count("Bill Raised") },
  ];

  const bars = [
    { label: "Money earned", value: earned, tone: styles.blue },
    { label: "Money spent", value: spent, tone: styles.orange },
    { label: profit < 0 ? "Loss" : "Money left (profit)", value: Math.abs(profit), tone: profit < 0 ? styles.red : styles.green },
  ];
  const biggest = Math.max(...bars.map((b) => b.value), 1);

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <div>
          <h1>Today at a glance</h1>
          <p>See your trucks, deliveries and money in one place.</p>
        </div>
        <div className={styles.actions}>
          <button type="button" className={styles.primary} onClick={() => navigate("/lr/new")}>+ New booking</button>
          <button type="button" className={styles.secondary} onClick={() => setDetailed(true)}>Detailed view</button>
        </div>
      </header>

      <div className={styles.cards}>
        {cards.map(({ label, value, help, Icon, tone, to }) => (
          <button type="button" key={label} className={`${styles.card} ${tone}`} onClick={() => navigate(to)}>
            <span className={styles.icon}><Icon size={26} /></span>
            <span className={styles.label}>{label}</span>
            <strong>{value}</strong>
            <small>{help}</small>
          </button>
        ))}
      </div>

      <section className={styles.panel}>
        <h2>What should I do now?</h2>
        {tasks.length === 0 && (
          <p className={styles.done}><FiCheckCircle /> All done. Nothing is waiting.</p>
        )}
        {tasks.map((t) => (
          <div key={t.button} className={styles.task}>
            <b>{t.n}</b>
            <span>{t.text}</span>
            <button type="button" className={styles.primary} onClick={() => navigate(t.to)}>{t.button}</button>
          </div>
        ))}
      </section>

      <section className={styles.panel}>
        <h2>Where are our loads?</h2>
        <div className={styles.steps}>
          {steps.map((s) => (
            <button type="button" key={s.title} className={styles.step} onClick={() => navigate("/lr")}>
              <strong>{s.n}</strong>
              <span>{s.title}</span>
              <small>{s.help}</small>
            </button>
          ))}
        </div>
      </section>

      <section className={styles.panel}>
        <h2>Money from our trips</h2>
        {bars.map((b) => (
          <div key={b.label} className={`${styles.barRow} ${b.tone}`}>
            <span>{b.label}</span>
            <div className={styles.track}>
              <div className={styles.fill} style={{ width: `${(b.value / biggest) * 100}%` }} />
            </div>
            <b>{rupees(b.value)}</b>
          </div>
        ))}
        {earned > 0 && profit >= 0 && (
          <p>In simple words: from every ₹100 we earn, we keep about ₹{keptPer100}.</p>
        )}
      </section>
    </div>
  );
};

export default Dashboard;
