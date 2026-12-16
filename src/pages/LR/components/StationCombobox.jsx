import React, { useEffect, useMemo, useRef, useState } from "react";
import { FiChevronDown, FiMapPin } from "react-icons/fi";
import { STATION_CATALOG } from "../../../utils/locationUtils";
import styles from "../LRCreate.module.css";

/**
 * Searchable Station / Logistics Hub Combobox
 * Allows selecting from standardized cities/industrial hubs (with pincodes & GPS)
 * or entering any custom station name freely.
 */
const StationCombobox = ({
  value = "",
  onChange,
  onSelectMeta,
  placeholder = "Search city, industrial hub or pincode...",
  disabled = false,
  extraOptions = [],
}) => {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const mergedOptions = useMemo(() => {
    const seen = new Set(STATION_CATALOG.map((s) => s.station.toLowerCase()));
    const extras = (extraOptions || [])
      .filter((s) => s && !seen.has(String(s).toLowerCase()))
      .map((s) => ({ station: s, key: s.toLowerCase(), pincode: "", hub: "Saved Station", lat: null, lng: null }));
    return [...STATION_CATALOG, ...extras];
  }, [extraOptions]);

  const filtered = useMemo(() => {
    const q = String(value || "").trim().toLowerCase();
    if (!q) return mergedOptions;
    return mergedOptions.filter(
      (item) =>
        item.station.toLowerCase().includes(q) ||
        (item.hub || "").toLowerCase().includes(q) ||
        (item.pincode || "").includes(q)
    );
  }, [mergedOptions, value]);

  const handlePick = (item) => {
    onChange(item.station);
    if (onSelectMeta) onSelectMeta(item);
    setOpen(false);
  };

  return (
    <div className={styles.comboWrap} ref={wrapRef}>
      <input
        type="text"
        className={styles.comboInput}
        placeholder={placeholder}
        value={value}
        disabled={disabled}
        onFocus={() => !disabled && setOpen(true)}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
      />
      <button
        type="button"
        className={styles.comboToggleBtn}
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Toggle station list"
      >
        <FiChevronDown size={15} />
      </button>

      {open && !disabled && (
        <div className={styles.comboMenu}>
          {filtered.length === 0 ? (
            <div className={styles.comboEmpty}>
              Using custom station: <strong>&ldquo;{value}&rdquo;</strong>
            </div>
          ) : (
            filtered.map((item) => (
              <button
                key={`${item.station}-${item.pincode}`}
                type="button"
                className={styles.comboItem}
                onClick={() => handlePick(item)}
              >
                <div className={styles.comboItemTop}>
                  <strong style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
                    <FiMapPin size={12} color="var(--fg-blue-500-2)" />
                    {item.station}
                  </strong>
                  {item.pincode && <span>PIN {item.pincode}</span>}
                </div>
                {item.hub && <div className={styles.comboItemSub}>{item.hub}</div>}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default StationCombobox;
