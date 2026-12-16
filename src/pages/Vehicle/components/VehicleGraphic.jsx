import React, { useEffect, useRef, useState } from "react";
import styles from "./VehicleGraphic.module.css";

/**
 * VehicleGraphic
 * Flat-style container truck (white cab + red container, tandem trailer axles).
 * Same props as before. Behaviour by status:
 *  - In Transit  : wheels roll, headlights flash, road + speed lines move, driver sits in cab
 *  - Available   : truck stopped (wheel chocks), driver steps out and waits with a chai
 *  - Maintenance : cab tilts up, hazards blink, driver walks over and works on the engine
 */
const MODES = [
  { key: "all", label: "Overview" },
  { key: "load", label: "Load" },
  { key: "fuel", label: "Fuel" },
  { key: "tyres", label: "Tyres" },
];

const RIBS = Array.from({ length: 27 }, (_, i) => 26 + i * 12.2);
const SPOKES = [0, 72, 144, 216, 288];
const GROUND = 156;

const cls = (...c) => c.filter(Boolean).join(" ");

/* ---------- Driver character (feet at 0,0, faces right) ---------- */
const Driver = ({ kind }) => {
  const working = kind === "work";
  return (
    <g className={working ? styles.walkIn : styles.walkOut}>
      <g className={!working ? styles.idle : undefined}>
        {/* back arm */}
        <g transform="translate(-2 -35)">
          <rect x="-2.3" y="0" width="4.6" height="14" rx="2.3" fill="#c2410c" />
        </g>
        {/* legs */}
        <g transform="translate(0 -19)">
          <g className={styles.legB}>
            <rect x="-2.6" y="0" width="5.2" height="17" rx="2" fill="#172f4d" />
            <rect x="-2.6" y="15" width="9" height="4" rx="2" fill="#18181b" />
          </g>
          <g className={cls(styles.legA, !working && styles.tap)}>
            <rect x="-2.6" y="0" width="5.2" height="17" rx="2" fill="#1e3a5f" />
            <rect x="-2.6" y="15" width="9" height="4" rx="2" fill="#18181b" />
          </g>
        </g>
        {/* torso (hi-vis vest) */}
        <rect x="-7.5" y="-38" width="15" height="21" rx="4" fill="#f97316" />
        <rect x="-7.5" y="-30" width="15" height="2.4" fill="#fde047" />
        {/* head + helmet */}
        <circle cx="0.5" cy="-45" r="6" fill="#e0ac69" />
        <circle cx="3" cy="-44.5" r="0.9" fill="#1f2937" />
        <path d="M-6,-46 A6.5 6.5 0 0 1 7,-46 L10,-46 L10,-44.3 L-6,-44.3 Z" fill="#facc15" />
        {/* front arm */}
        <g transform="translate(2 -35)">
          <g className={working ? styles.armWork : styles.armChai}>
            <rect x="-2.4" y="0" width="4.8" height="14" rx="2.4" fill="#f97316" />
            <circle cx="0" cy="15" r="2.7" fill="#e0ac69" />
            {working ? (
              <g>
                <rect x="-1.4" y="16" width="2.8" height="11" rx="1" fill="#94a3b8" />
                <circle cx="0" cy="29" r="3.4" fill="none" stroke="#94a3b8" strokeWidth="2" />
              </g>
            ) : (
              <g>
                <rect x="-2.6" y="15" width="5.2" height="7" rx="1" fill="#d97706" stroke="#fef3c7" strokeWidth="0.8" />
                <path className={styles.steam} d="M-1,13 q-2,-3 0,-5 q2,-2 0,-5" fill="none" stroke="#94a3b8" strokeWidth="1" strokeLinecap="round" />
              </g>
            )}
          </g>
        </g>
      </g>
    </g>
  );
};

const VehicleGraphic = ({
  status = "Available",
  fuelPercent = 80,
  tyrePressurePercent = 90,
  loadPercent = 0,
  speedKmh = 0,
  truckNumber = "TRK-0000",
}) => {
  const isMoving = status === "In Transit";
  const isShop = status === "Maintenance";
  const isWaiting = !isMoving && !isShop;

  const [selectedAxle, setSelectedAxle] = useState(null);
  const [mode, setMode] = useState("all");
  const [lightsOn, setLightsOn] = useState(isMoving);
  const [hornBlast, setHornBlast] = useState(false);
  const audioRef = useRef(null);
  const hornTimer = useRef(null);

  // Headlights follow status automatically (they flash while moving)
  useEffect(() => {
    setLightsOn(isMoving);
    setSelectedAxle(null);
  }, [isMoving, status]);

  useEffect(() => () => clearTimeout(hornTimer.current), []);

  const clampedFuel = Math.max(0, Math.min(100, Number(fuelPercent) || 0));
  const clampedTyre = Math.max(0, Math.min(100, Number(tyrePressurePercent) || 0));
  const clampedLoad = Math.max(0, Math.min(100, Number(loadPercent) || 0));

  const statusTone = isMoving
    ? { accent: "#1d9bf0", bg: "rgba(29, 155, 240, 0.10)", label: "LIVE ON ROAD" }
    : isShop
    ? { accent: "#dc2626", bg: "rgba(220, 38, 38, 0.10)", label: "IN WORKSHOP" }
    : { accent: "#16a34a", bg: "rgba(22, 163, 74, 0.10)", label: "READY TO DISPATCH" };

  const tyreColor =
    clampedTyre >= 80 ? "#16a34a" : clampedTyre >= 65 ? "#f59e0b" : "#dc2626";
  const fuelColor =
    clampedFuel >= 50 ? "#16a34a" : clampedFuel >= 25 ? "#f59e0b" : "#dc2626";

  const axles = [
    { id: "steer", cx: 392, label: "Steer Axle", psi: Math.round(95 + (clampedTyre - 80) * 0.4) },
    { id: "drive1", cx: 311, label: "Drive Axle", psi: Math.round(98 + (clampedTyre - 80) * 0.35) },
    { id: "drive2", cx: 139, label: "Trailer Axle 1", psi: Math.round(96 + (clampedTyre - 80) * 0.35) },
    { id: "rear", cx: 96, label: "Trailer Axle 2", psi: Math.round(94 + (clampedTyre - 80) * 0.45) },
  ];

  const loadBarWidth = Math.round((clampedLoad / 100) * 296);
  const fuelWidth = Math.round((clampedFuel / 100) * 38);

  const dimCargo = mode === "fuel" || mode === "tyres";
  const dimFuel = mode === "load" || mode === "tyres";
  const dimTyres = mode === "load" || mode === "fuel";
  const dimCab = mode !== "all";

  const playHorn = () => {
    setHornBlast(true);
    clearTimeout(hornTimer.current);
    hornTimer.current = setTimeout(() => setHornBlast(false), 1000);
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioRef.current) audioRef.current = new Ctx();
      const ctx = audioRef.current;
      if (ctx.state === "suspended") ctx.resume();
      const t0 = ctx.currentTime;
      [0, 0.32].forEach((offset) => {
        [392, 494].forEach((freq) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sawtooth";
          osc.frequency.value = freq;
          gain.gain.setValueAtTime(0.0001, t0 + offset);
          gain.gain.exponentialRampToValueAtTime(0.07, t0 + offset + 0.03);
          gain.gain.exponentialRampToValueAtTime(0.0001, t0 + offset + 0.24);
          osc.connect(gain).connect(ctx.destination);
          osc.start(t0 + offset);
          osc.stop(t0 + offset + 0.26);
        });
      });
    } catch (e) {
      /* audio is optional */
    }
  };

  const selected = selectedAxle ? axles.find((a) => a.id === selectedAxle.id) : null;

  return (
    <div className={styles.wrapper} style={{ "--status-accent": statusTone.accent }}>
      <div className={styles.topStrip}>
        <span className={styles.statusChip} style={{ backgroundColor: statusTone.bg, color: statusTone.accent }}>
          <span className={cls(styles.pulseDot, isMoving && styles.pulseLive)} />
          {statusTone.label}
        </span>
        <span className={styles.speedPill}>
          {isMoving ? `${speedKmh} km/h` : isShop ? "Service Bay" : "Parked"}
        </span>
      </div>

      <div className={styles.svgStage}>
        <svg
          viewBox="0 0 510 175"
          className={styles.truckSvg}
          role="img"
          aria-label={`Graphic for ${truckNumber} - ${status}`}
        >
          <defs>
            <linearGradient id="vg-glass" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#8aa4bd" />
              <stop offset="100%" stopColor="#4b6178" />
            </linearGradient>
            <linearGradient id="vg-beam" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="rgba(253, 224, 71, 0.75)" />
              <stop offset="100%" stopColor="rgba(253, 224, 71, 0)" />
            </linearGradient>
          </defs>

          {/* Backdrop hills */}
          <path d="M0,128 C70,104 130,124 200,110 C280,94 350,124 420,108 C460,100 490,110 510,106 L510,156 L0,156 Z" fill="#dde9f6" opacity="0.8" />

          {/* Road */}
          <rect x="0" y={GROUND} width="510" height="19" fill="#3f4651" />
          <line x1="0" y1="166" x2="510" y2="166" stroke="#e2e8f0" strokeWidth="2" strokeDasharray="18 14" className={isMoving ? styles.roadDash : undefined} />

          {/* Speed lines */}
          {isMoving && (
            <g className={styles.speedLines} stroke="#93c5fd" strokeLinecap="round">
              <line x1="0" y1="60" x2="10" y2="60" strokeWidth="2" />
              <line x1="2" y1="96" x2="12" y2="96" strokeWidth="2.5" />
              <line x1="0" y1="132" x2="9" y2="132" strokeWidth="2" />
            </g>
          )}

          {/* Wheel chocks when stopped */}
          {!isMoving && (
            <g fill="#facc15" stroke="#a16207" strokeWidth="0.8">
              <polygon points={`407,${GROUND} 421,${GROUND} 407,${GROUND - 8}`} />
              <polygon points={`81,${GROUND} 67,${GROUND} 81,${GROUND - 8}`} />
            </g>
          )}

          {/* Warning triangle (maintenance) */}
          {isShop && (
            <g>
              <polygon points={`478,${GROUND} 498,${GROUND} 488,${GROUND - 20}`} fill="none" stroke="#dc2626" strokeWidth="3.5" strokeLinejoin="round" />
              <polygon points={`484,${GROUND - 3} 492,${GROUND - 3} 488,${GROUND - 12}`} fill="#fecaca" />
            </g>
          )}

          {/* Headlight beam */}
          {lightsOn && (
            <polygon
              points="430,106 510,84 510,146 430,120"
              fill="url(#vg-beam)"
              className={isMoving ? styles.flash : undefined}
            />
          )}

          {/* ===== Truck body ===== */}
          <g className={isMoving ? styles.bodyBob : undefined}>
            {/* Container */}
            <g
              className={cls(styles.part, dimCargo && styles.dim, mode === "load" && styles.spot)}
              onClick={() => setMode(mode === "load" ? "all" : "load")}
            >
              <rect x="14" y="30" width="336" height="91" rx="2" fill="#ef3b47" />
              {RIBS.map((x) => (
                <line key={x} x1={x} y1="32" x2={x} y2="119" stroke="#d92d3a" strokeWidth="1.4" />
              ))}
              <rect x="14" y="30" width="336" height="4" fill="#d92d3a" />
              <rect x="14" y="117" width="336" height="4" fill="#c42532" />

              <text x="30" y="62" fill="#fff" fontSize="18" fontWeight="800" letterSpacing="0.06em">
                {truckNumber}
              </text>
              <text x="30" y="78" fill="#ffe4e6" fontSize="9.5" fontWeight="700">
                {clampedLoad > 0 ? `PAYLOAD ${clampedLoad}% LOADED` : "EMPTY / READY BAY"}
              </text>

              {/* Load gauge */}
              <rect x="30" y="92" width="296" height="9" rx="4.5" fill="rgba(0,0,0,0.25)" />
              {clampedLoad > 0 && (
                <rect x="30" y="92" width={loadBarWidth} height="9" rx="4.5" fill="rgba(255,255,255,0.92)" className={styles.fillAnim} />
              )}
            </g>

            {/* Trailer deck + tractor chassis */}
            <rect x="26" y="121" width="322" height="12" fill="#3a3a3f" />
            <rect x="26" y="131" width="322" height="3" fill="#2a2a2e" />
            <rect x="326" y="129" width="68" height="10" fill="#2f2f34" />
            <rect x="346" y="116" width="12" height="14" fill="#2f2f34" />
            <rect x="24" y="124" width="4" height="8" fill="#ef4444" />
            {/* ladder */}
            <g stroke="#52525b" strokeWidth="1.4">
              <line x1="270" y1="134" x2="270" y2="152" />
              <line x1="282" y1="134" x2="282" y2="152" />
              <line x1="270" y1="140" x2="282" y2="140" />
              <line x1="270" y1="146" x2="282" y2="146" />
            </g>

            {/* Fuel tank */}
            <g
              className={cls(styles.part, dimFuel && styles.dim, mode === "fuel" && styles.spot)}
              onClick={() => setMode(mode === "fuel" ? "all" : "fuel")}
            >
              <rect x="186" y="134" width="46" height="17" rx="3" fill="#3f3f46" stroke="#27272a" strokeWidth="1" />
              <rect x="190" y="138" width="38" height="9" rx="2" fill="#18181b" />
              <rect x="190" y="138" width={fuelWidth} height="9" rx="2" fill={fuelColor} className={styles.fillAnim} />
              <text x="209" y="145.3" textAnchor="middle" fill="#fff" fontSize="7" fontWeight="800">
                {clampedFuel}%
              </text>
              <rect x="238" y="134" width="22" height="17" rx="3" fill="#2f2f34" />
            </g>

            {/* Engine bay (revealed when the cab tilts) */}
            <g>
              <rect x="362" y="104" width="58" height="26" rx="3" fill="#3f3f46" />
              <rect x="368" y="108" width="18" height="14" rx="2" fill="#71717a" />
              <circle cx="400" cy="116" r="7" fill="#52525b" />
              <circle cx="400" cy="116" r="3" fill="#a1a1aa" />
              <rect x="410" y="108" width="6" height="18" rx="2" fill="#ef4444" opacity="0.85" />
            </g>

            {/* Cab */}
            <g className={cls(styles.cab, isShop && styles.cabTilted, dimCab && styles.dimSoft)}>
              <path d="M359,129 L359,52 L386,52 Q413,54 421,80 L427,108 L428,129 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.2" />
              <rect x="359" y="124" width="69" height="5" fill="#cbd5e1" />
              <g stroke="#cbd5e1" strokeWidth="1.2">
                <line x1="362" y1="58" x2="370" y2="58" />
                <line x1="362" y1="62" x2="370" y2="62" />
                <line x1="362" y1="66" x2="370" y2="66" />
              </g>
              {/* Driver inside cab while driving */}
              {isMoving && (
                <g>
                  <circle cx="405" cy="84" r="5.5" fill="#e0ac69" />
                  <path d="M399,83 A6 6 0 0 1 411,83 L413,83 L413,84.5 L399,84.5 Z" fill="#facc15" />
                </g>
              )}
              {/* Windows */}
              <rect x="372" y="71" width="13" height="20" rx="2" fill="#e5e7eb" stroke="#cbd5e1" strokeWidth="1" />
              <path d="M391,72 L411,72 Q417,72 418,78 L419,92 L391,92 Z" fill="url(#vg-glass)" opacity="0.88" stroke="#64748b" strokeWidth="1" />
              <path d="M395,72 L402,72 L396,92 L391,92 Z" fill="#fff" opacity="0.25" />
              <line x1="388" y1="64" x2="388" y2="123" stroke="#e2e8f0" strokeWidth="1.2" />
              <rect x="392" y="103" width="8" height="2.6" rx="1.3" fill="#94a3b8" />
              <rect x="420" y="84" width="4" height="13" rx="1.5" fill="#e5e7eb" stroke="#94a3b8" strokeWidth="0.8" />
              {/* Headlight + hazard */}
              <rect
                x="422"
                y="108"
                width="7"
                height="11"
                rx="2"
                fill={lightsOn ? "#fde047" : "#facc15"}
                className={isMoving && lightsOn ? styles.flash : undefined}
              />
              {isShop && <circle cx="425" cy="98" r="2.6" fill="#f59e0b" className={styles.hazard} />}
              <rect x="418" y="121" width="14" height="9" rx="2" fill="#a1a1aa" />
            </g>
            {isShop && <circle cx="21" cy="128" r="2.6" fill="#f59e0b" className={styles.hazard} />}
          </g>

          {/* Wheels */}
          {axles.map((axle) => {
            const isSelected = selectedAxle?.id === axle.id;
            return (
              <g
                key={axle.id}
                className={cls(styles.wheelGroup, dimTyres && styles.dim, mode === "tyres" && styles.spot)}
                tabIndex={0}
                role="button"
                aria-label={`${axle.label}: ${axle.psi} PSI`}
                onClick={() => setSelectedAxle(isSelected ? null : axle)}
                onMouseEnter={() => setSelectedAxle(axle)}
                onMouseLeave={() => setSelectedAxle(null)}
                onFocus={() => setSelectedAxle(axle)}
                onBlur={() => setSelectedAxle(null)}
              >
                <circle cx={axle.cx} cy="141" r="19" fill="#26262a" />
                <circle cx={axle.cx} cy="141" r="15" fill="#111113" stroke={isSelected ? "#1d9bf0" : tyreColor} strokeWidth={isSelected ? 3.5 : 2.5} />
                <g className={isMoving ? styles.spin : undefined}>
                  <circle cx={axle.cx} cy="141" r="9" fill="#d4d4d8" stroke="#a1a1aa" strokeWidth="1" />
                  {SPOKES.map((a) => (
                    <line
                      key={a}
                      x1={axle.cx}
                      y1="141"
                      x2={axle.cx + 8 * Math.cos((a * Math.PI) / 180)}
                      y2={141 + 8 * Math.sin((a * Math.PI) / 180)}
                      stroke="#71717a"
                      strokeWidth="1.6"
                    />
                  ))}
                  <circle cx={axle.cx + 6} cy="141" r="1.5" fill="#ef4444" />
                  <circle cx={axle.cx} cy="141" r="3" fill="#52525b" />
                </g>
              </g>
            );
          })}

          {/* ===== Driver (foreground) ===== */}
          {isWaiting && (
            <g key={`wait-${status}`} transform={`translate(462 ${GROUND})`}>
              <Driver kind="wait" />
              <g className={styles.bubble}>
                <rect x="-38" y="-82" width="78" height="22" rx="8" fill="#fff" stroke="#cbd5e1" />
                <polygon points="-4,-60 4,-60 0,-55" fill="#fff" stroke="#cbd5e1" strokeWidth="1" />
                <rect x="-3" y="-61.5" width="7" height="3" fill="#fff" />
                <text x="1" y="-67" textAnchor="middle" fill="#334155" fontSize="8" fontWeight="700">
                  Waiting for load
                </text>
              </g>
            </g>
          )}

          {isShop && (
            <g key={`shop-${status}`}>
              <g transform={`translate(348 ${GROUND})`}>
                <Driver kind="work" />
              </g>
              {/* Toolbox */}
              <g transform={`translate(436 ${GROUND - 11})`}>
                <rect width="22" height="11" rx="2" fill="#dc2626" />
                <rect x="8" y="-3" width="6" height="3" rx="1" fill="#7f1d1d" />
                <rect y="4" width="22" height="1.5" fill="#991b1b" />
              </g>
              {/* Sparks at the work point */}
              <g className={styles.spark} fill="#fde047">
                <circle cx="381" cy="113" r="1.8" />
                <circle cx="386" cy="108" r="1.3" />
                <circle cx="378" cy="106" r="1.2" />
              </g>
            </g>
          )}

          {/* Wheel tooltip */}
          {selected && (
            <g className={styles.tip} pointerEvents="none">
              <rect x={selected.cx - 44} y="98" width="88" height="20" rx="6" fill="#0f172a" />
              <polygon points={`${selected.cx - 5},118 ${selected.cx + 5},118 ${selected.cx},124`} fill="#0f172a" />
              <text x={selected.cx} y="111.5" textAnchor="middle" fill="#fff" fontSize="9.5" fontWeight="700">
                {selected.psi} PSI · {selected.label.replace(" Axle", "")}
              </text>
            </g>
          )}

          {/* Horn blast */}
          {hornBlast && (
            <g className={styles.blast} pointerEvents="none">
              <path d="M436,86 Q456,66 476,78" fill="none" stroke="#dc2626" strokeWidth="3" strokeLinecap="round" />
              <path d="M440,98 Q466,84 482,100" fill="none" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
              <text x="438" y="60" fill="#dc2626" fontSize="13" fontWeight="900">POO-POO!</text>
            </g>
          )}
        </svg>
      </div>

      {/* Controls */}
      <div className={styles.controls}>
        <div className={styles.chips} role="group" aria-label="Spotlight">
          {MODES.map((m) => (
            <button
              key={m.key}
              type="button"
              aria-pressed={mode === m.key}
              className={cls(styles.chip, mode === m.key && styles.chipActive)}
              onClick={() => setMode(m.key)}
            >
              {m.label}
            </button>
          ))}
        </div>
        <div className={styles.toggles}>
          <button
            type="button"
            aria-pressed={lightsOn}
            className={cls(styles.toggleBtn, lightsOn && styles.toggleOn)}
            onClick={() => setLightsOn((v) => !v)}
          >
            Lights {lightsOn ? "On" : "Off"}
          </button>
          <button type="button" className={styles.hornBtn} onClick={playHorn}>
            Horn
          </button>
        </div>
      </div>

      {/* Diagnostic Footer Strip */}
      <div className={styles.diagStrip}>
        <div className={styles.diagItem}>
          <span className={styles.diagDot} style={{ backgroundColor: fuelColor }} />
          <span>Fuel: <strong>{clampedFuel}%</strong></span>
        </div>
        <div className={styles.diagItem}>
          <span className={styles.diagDot} style={{ backgroundColor: tyreColor }} />
          <span>
            {selectedAxle
              ? `${selectedAxle.label}: ${selectedAxle.psi} PSI`
              : `Tyres: ${clampedTyre}% Optimal`}
          </span>
        </div>
        <div className={styles.diagItem}>
          <span className={styles.diagDot} style={{ backgroundColor: statusTone.accent }} />
          <span>Load: <strong>{clampedLoad}%</strong></span>
        </div>
      </div>
    </div>
  );
};

export default VehicleGraphic;