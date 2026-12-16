import React, { useMemo, useState } from "react";
import {
  FiSearch,
  FiMapPin,
  FiNavigation,
  FiClock,
  FiPhone,
  FiTruck,
  FiCompass,
  FiRefreshCw,
} from "react-icons/fi";
import Card from "../../../components/Card/Card";
import Badge from "../../../components/Badge/Badge";
import { FLEET_GPS_DATA, MAJOR_LOGISTICS_HUBS } from "../fleetGpsData";
import styles from "../Dashboard.module.css";

const LiveGpsTab = ({ lrs = [], onNavigate }) => {
  const [fleetStatusFilter, setFleetStatusFilter] = useState("ALL");
  const [selectedVehicleId, setSelectedVehicleId] = useState("veh-1");
  const [searchTerm, setSearchTerm] = useState("");
  const [pingTick, setPingTick] = useState(0);

  const vehicles = useMemo(() => {
    if (pingTick === 0) return FLEET_GPS_DATA;
    return FLEET_GPS_DATA.map((v, idx) => {
      if (v.status !== "Moving") return v;
      const delta = ((pingTick + idx) % 5) - 2;
      return {
        ...v,
        speedKm: Math.max(38, Math.min(68, v.speedKm + delta)),
        telemetry: { ...v.telemetry, lastPing: "Just now" },
      };
    });
  }, [pingTick]);

  const filteredVehicles = useMemo(() => {
    return vehicles.filter((v) => {
      const matchesFilter =
        fleetStatusFilter === "ALL" || v.status.toLowerCase() === fleetStatusFilter.toLowerCase();
      const q = searchTerm.toLowerCase();
      const matchesSearch =
        v.regNo.toLowerCase().includes(q) ||
        v.driver.name.toLowerCase().includes(q) ||
        v.route.toLowerCase().includes(q);
      return matchesFilter && matchesSearch;
    });
  }, [vehicles, fleetStatusFilter, searchTerm]);

  const selectedVehicle = useMemo(
    () => vehicles.find((v) => v.id === selectedVehicleId) || vehicles[0],
    [vehicles, selectedVehicleId]
  );

  const matchedLr = useMemo(
    () => lrs.find((l) => l.lrNumber === selectedVehicle?.activeLr || l.tripId === selectedVehicle?.activeLr),
    [lrs, selectedVehicle]
  );

  return (
    <div className={styles.gpsMapTabContent}>
      {/* Top Map Control & Filter Strip */}
      <div className={styles.mapFilterStrip}>
        <div className={styles.statusFilterBtns}>
          <button
            type="button"
            className={`${styles.filterChip} ${fleetStatusFilter === "ALL" ? styles.filterChipActive : ""}`}
            onClick={() => setFleetStatusFilter("ALL")}
          >
            All Fleet ({vehicles.length})
          </button>

          <button
            type="button"
            className={`${styles.filterChip} ${fleetStatusFilter === "Moving" ? styles.filterChipActiveMoving : ""}`}
            onClick={() => setFleetStatusFilter("Moving")}
          >
            <span className={styles.chipDotGreen} />
            Moving ({vehicles.filter((v) => v.status === "Moving").length})
          </button>

          <button
            type="button"
            className={`${styles.filterChip} ${fleetStatusFilter === "Halted" ? styles.filterChipActiveHalted : ""}`}
            onClick={() => setFleetStatusFilter("Halted")}
          >
            <span className={styles.chipDotAmber} />
            Halted / Loading ({vehicles.filter((v) => v.status === "Halted").length})
          </button>

          <button
            type="button"
            className={`${styles.filterChip} ${fleetStatusFilter === "Maintenance" ? styles.filterChipActiveMaint : ""}`}
            onClick={() => setFleetStatusFilter("Maintenance")}
          >
            <span className={styles.chipDotRed} />
            In Workshop ({vehicles.filter((v) => v.status === "Maintenance").length})
          </button>
        </div>

        <div className={styles.searchAndPing}>
          <div className={styles.searchWrap}>
            <FiSearch size={14} className={styles.searchIcon} />
            <input
              type="text"
              placeholder="Filter by Truck No. or Driver..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={styles.searchInput}
            />
          </div>

          <button
            type="button"
            className={styles.telemetryStatusBadge}
            style={{ cursor: "pointer" }}
            onClick={() => setPingTick((t) => t + 1)}
            title="Poll latest GPS ping"
          >
            <span className={styles.telemetryPulse} />
            <span>AIS-140 Live Ping</span>
            <FiRefreshCw size={12} />
          </button>
        </div>
      </div>

      {/* Interactive Split Map & Telematics Workspace */}
      <div className={styles.mapWorkspaceGrid}>
        <div className={styles.mapCanvasCard}>
          <div className={styles.mapCanvasHeader}>
            <div className={styles.mapLegend}>
              <span className={styles.legendItem}>
                <span className={styles.corridorLine} /> National Freight Corridors (NH44 / NH48 / NH16)
              </span>
              <span className={styles.legendItem}>
                <span className={styles.hubDot} /> Logistics Hub Terminal
              </span>
            </div>
            <span className={styles.mapNotice}>Click any truck pin to inspect live telematics</span>
          </div>

          <div className={styles.svgContainer}>
            <svg viewBox="100 120 480 540" className={styles.indiaLogisticsSvg} preserveAspectRatio="xMidYMid meet">
              <defs>
                <linearGradient id="corridorGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="var(--fg-sky-400)" stopOpacity="0.8" />
                  <stop offset="100%" stopColor="var(--fg-sky-600)" stopOpacity="0.4" />
                </linearGradient>
                <linearGradient id="nh44Gradient" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="var(--fg-teal-600)" stopOpacity="0.7" />
                  <stop offset="100%" stopColor="var(--fg-emerald-600)" stopOpacity="0.7" />
                </linearGradient>
                <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
              </defs>

              <path
                d="M 290 170 L 315 195 L 340 345 L 360 430 L 355 485 L 320 540 L 345 580 L 350 645"
                fill="none"
                stroke="url(#nh44Gradient)"
                strokeWidth="3.5"
                strokeDasharray="6 3"
                className={styles.corridorPath}
              />
              <path
                d="M 290 170 L 245 215 L 185 300 L 200 405 L 235 430 L 260 490 L 320 540 L 380 540 L 415 545"
                fill="none"
                stroke="url(#corridorGradient)"
                strokeWidth="3"
              />
              <path
                d="M 520 310 L 480 380 L 420 450 L 418 505 L 415 545"
                fill="none"
                stroke="var(--line-indigo-300)"
                strokeWidth="3"
                strokeDasharray="4 2"
              />
              <path d="M 345 580 L 310 600 L 300 630" fill="none" stroke="#fbbf24" strokeWidth="3" />
              <path
                d="M 235 430 L 260 430 L 360 430 L 420 450"
                fill="none"
                stroke="#94a3b8"
                strokeWidth="2"
                strokeDasharray="3 3"
              />

              {MAJOR_LOGISTICS_HUBS.map((hub) => (
                <g key={hub.name} className={styles.hubNode}>
                  <circle cx={hub.x} cy={hub.y} r="5" fill="var(--fg-sky-400)" />
                  <circle cx={hub.x} cy={hub.y} r="8" fill="none" stroke="#38bdf8" strokeOpacity="0.4" />
                  <text x={hub.x + 8} y={hub.y + 4} fill="#cbd5e1" fontSize="9" fontWeight="600">
                    {hub.name}
                  </text>
                </g>
              ))}

              {filteredVehicles.map((v) => {
                const isSelected = v.id === selectedVehicleId;
                const isMoving = v.status === "Moving";
                const isHalted = v.status === "Halted";
                const pinColor = isMoving ? "var(--fg-green-500)" : isHalted ? "var(--fg-amber-500)" : "#ef4444";

                return (
                  <g
                    key={v.id}
                    className={styles.truckMarkerGroup}
                    onClick={() => setSelectedVehicleId(v.id)}
                    style={{ cursor: "pointer" }}
                  >
                    {isMoving && (
                      <circle
                        cx={v.coordinates.x}
                        cy={v.coordinates.y}
                        r={isSelected ? "18" : "12"}
                        fill="none"
                        stroke={pinColor}
                        strokeWidth="1.5"
                        className={styles.radarPulseRing}
                      />
                    )}
                    {isSelected && (
                      <circle
                        cx={v.coordinates.x}
                        cy={v.coordinates.y}
                        r="22"
                        fill="none"
                        stroke="var(--line-slate-50-2)"
                        strokeWidth="2"
                        strokeDasharray="4 2"
                        className={styles.selectedHalo}
                      />
                    )}
                    <circle
                      cx={v.coordinates.x}
                      cy={v.coordinates.y}
                      r={isSelected ? "8" : "6"}
                      fill={pinColor}
                      stroke="var(--line-slate-50-2)"
                      strokeWidth="2"
                      filter={isSelected ? "url(#glow)" : undefined}
                    />
                    <rect
                      x={v.coordinates.x - 34}
                      y={v.coordinates.y - (isSelected ? 26 : 22)}
                      width="68"
                      height="15"
                      rx="3"
                      fill={isSelected ? "var(--fg-sky-700)" : "var(--fg-slate-800)"}
                      stroke={isSelected ? "#38bdf8" : "#475569"}
                      strokeWidth="1"
                    />
                    <text
                      x={v.coordinates.x}
                      y={v.coordinates.y - (isSelected ? 16 : 12)}
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="7.5"
                      fontWeight="700"
                    >
                      {v.regNo.replace(/\s+/g, "")}
                    </text>
                    {isMoving && (
                      <text
                        x={v.coordinates.x}
                        y={v.coordinates.y + 16}
                        textAnchor="middle"
                        fill="#86efac"
                        fontSize="8"
                        fontWeight="700"
                      >
                        {v.speedKm} km/h
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          <div className={styles.bottomTruckCarousel}>
            {vehicles.map((v) => {
              const isSel = v.id === selectedVehicleId;
              return (
                <div
                  key={v.id}
                  className={`${styles.carouselItem} ${isSel ? styles.carouselItemActive : ""}`}
                  onClick={() => setSelectedVehicleId(v.id)}
                >
                  <span
                    className={
                      v.status === "Moving"
                        ? styles.dotGreen
                        : v.status === "Halted"
                        ? styles.dotAmber
                        : styles.dotRed
                    }
                  />
                  <strong>{v.regNo}</strong>
                  <span className={styles.carouselSub}>
                    {v.status === "Moving" ? `${v.speedKm} km/h` : v.status}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right 35%: Selected Vehicle Telemetry & Job Inspector */}
        <div className={styles.telemetryCol}>
          <Card className={styles.telemetryCard}>
            <div className={styles.telemetryCardHeader}>
              <div>
                <span className={styles.categoryPill}>{selectedVehicle.category}</span>
                <h3 className={styles.truckRegTitle}>{selectedVehicle.regNo}</h3>
                <p className={styles.truckModel}>{selectedVehicle.model}</p>
              </div>
              <Badge
                variant={
                  selectedVehicle.status === "Moving"
                    ? "success"
                    : selectedVehicle.status === "Halted"
                    ? "warning"
                    : "danger"
                }
              >
                {selectedVehicle.status === "Moving"
                  ? `Moving • ${selectedVehicle.speedKm} km/h`
                  : selectedVehicle.status}
              </Badge>
            </div>

            <div className={styles.geoRouteBlock}>
              <div className={styles.geoRow}>
                <FiMapPin size={16} className={styles.geoPinIcon} />
                <div>
                  <span className={styles.blockLabel}>Current Real-time Location</span>
                  <strong className={styles.locText}>{selectedVehicle.currentLocation}</strong>
                  <span className={styles.corridorTag}>{selectedVehicle.corridor}</span>
                </div>
              </div>

              <div className={styles.routeRow}>
                <FiNavigation size={16} className={styles.routeIcon} />
                <div>
                  <span className={styles.blockLabel}>Active Consignment Trip</span>
                  <div className={styles.routeEndpoints}>{selectedVehicle.route}</div>
                  <div className={styles.etaText}>
                    <FiClock size={12} /> ETA: {selectedVehicle.eta}
                  </div>
                </div>
              </div>
            </div>

            <div className={styles.sensorsGrid}>
              <div className={styles.sensorBox}>
                <span className={styles.sensorLabel}>Speed</span>
                <strong className={styles.sensorVal}>
                  {selectedVehicle.speedKm} <span className={styles.unit}>km/h</span>
                </strong>
                <span className={styles.sensorSub}>Limit: 65 km/h</span>
              </div>

              <div className={styles.sensorBox}>
                <span className={styles.sensorLabel}>Diesel Fuel</span>
                <strong className={styles.sensorVal}>{selectedVehicle.telemetry.fuelLevel}%</strong>
                <span className={styles.sensorSub}>{selectedVehicle.telemetry.fuelLiters} Liters Rem.</span>
              </div>

              <div className={styles.sensorBox}>
                <span className={styles.sensorLabel}>FASTag Float</span>
                <strong className={styles.sensorVal}>₹{selectedVehicle.telemetry.fastagBalance}</strong>
                <span className={styles.sensorSub}>Auto-recharge ON</span>
              </div>

              <div className={styles.sensorBox}>
                <span className={styles.sensorLabel}>Odometer</span>
                <strong className={styles.sensorVal}>{selectedVehicle.telemetry.odometer.toLocaleString()}</strong>
                <span className={styles.sensorSub}>Kms Run</span>
              </div>
            </div>

            <div className={styles.consignmentDetailsBox}>
              <div className={styles.consignmentRow}>
                <span>Active LR / Trip:</span>
                {matchedLr ? (
                  <button
                    type="button"
                    className={styles.lrNumberBtn}
                    onClick={() => onNavigate(`/lr/${matchedLr.id}`)}
                  >
                    {selectedVehicle.activeLr} &rarr;
                  </button>
                ) : (
                  <strong>{selectedVehicle.activeLr}</strong>
                )}
              </div>
              <div className={styles.consignmentRow}>
                <span>Consignor:</span>
                <span>{selectedVehicle.consignor}</span>
              </div>
              <div className={styles.consignmentRow}>
                <span>Consignee:</span>
                <span>{selectedVehicle.consignee}</span>
              </div>
              <div className={styles.consignmentRow}>
                <span>Goods Cargo:</span>
                <strong style={{ color: "var(--fg-sky-700)" }}>{selectedVehicle.cargo}</strong>
              </div>
            </div>

            <div className={styles.driverCommPanel}>
              <div className={styles.driverInfoLeft}>
                <span className={styles.driverRoleLabel}>Assigned Driver</span>
                <h5 className={styles.driverName}>{selectedVehicle.driver.name}</h5>
                <span className={styles.driverLicense}>Lic: {selectedVehicle.driver.license}</span>
              </div>

              <div className={styles.driverActions}>
                <a href={`tel:${selectedVehicle.driver.phone}`} className={styles.callDriverBtn}>
                  <FiPhone size={13} /> Call
                </a>
                <a
                  href={`https://wa.me/${selectedVehicle.driver.phone.replace(/[^0-9]/g, "")}?text=Hello%20${selectedVehicle.driver.name},%20fleet%20status%20check%20for%20${selectedVehicle.regNo}`}
                  target="_blank"
                  rel="noreferrer"
                  className={styles.waDriverBtn}
                >
                  WhatsApp
                </a>
              </div>
            </div>

            <div className={styles.deviceHealthFooter}>
              <div className={styles.deviceRow}>
                <span>AIS-140 GPS IMEI:</span>
                <code>{selectedVehicle.telemetry.imei}</code>
              </div>
              <div className={styles.deviceRow}>
                <span>Ignition &bull; Battery &bull; Satellites:</span>
                <span>
                  {selectedVehicle.telemetry.ignition} &bull; {selectedVehicle.telemetry.batteryVoltage} &bull;{" "}
                  {selectedVehicle.telemetry.satellites} Sats
                </span>
              </div>
              <div className={styles.deviceRow}>
                <span>Last Telematics Ping:</span>
                <span style={{ color: "var(--fg-green-600)", fontWeight: "600" }}>{selectedVehicle.telemetry.lastPing}</span>
              </div>
            </div>

            <button type="button" className={styles.openDriverJobCardBtn} onClick={() => onNavigate("/driver-app")}>
              <FiCompass size={15} /> Open Mobile Job Card for {selectedVehicle.regNo}
            </button>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default LiveGpsTab;
