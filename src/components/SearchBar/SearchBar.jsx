import React from "react";
import { FiSearch, FiX } from "react-icons/fi";
import styles from "./SearchBar.module.css";

/**
 * SearchBar
 * Standalone reusable search input, used inside ReportTable and
 * anywhere else a filter/search box is needed (page toolbars, modals).
 *
 * Props:
 * - value: string
 * - onChange: fn(value)
 * - placeholder: string
 */
const SearchBar = ({ value = "", onChange, placeholder = "Search..." }) => {
  return (
    <div className={styles.searchBar}>
      <FiSearch size={15} className={styles.icon} />
      <input
        type="text"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange && onChange(e.target.value)}
        className={styles.input}
      />
      {value && (
        <button
          className={styles.clearBtn}
          onClick={() => onChange && onChange("")}
          aria-label="Clear search"
        >
          <FiX size={14} />
        </button>
      )}
    </div>
  );
};

export default SearchBar;
