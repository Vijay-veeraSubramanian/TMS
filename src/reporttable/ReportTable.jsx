import React, { useEffect, useMemo, useState } from "react";
import {
  FiChevronUp,
  FiChevronDown,
  FiChevronLeft,
  FiChevronRight,
  FiDownload,
  FiPrinter,
  FiFileText,
  FiColumns,
} from "react-icons/fi";
import SearchBar from "../components/SearchBar/SearchBar";
import Loader from "../components/Loader/Loader";
import EmptyState from "../components/EmptyState/EmptyState";
import { exportToCsv, exportToExcel, exportToPdf, printTable } from "../utils/exportUtils";
import styles from "./ReportTable.module.css";

/**
 * ReportTable
 * Fully reusable data table used across every module (Trips, Vehicles,
 * Drivers, Invoices, Reports, etc.)
 *
 * Props:
 * - columns: [{ key, label, sortable?: bool, align?: "left"|"right"|"center", render?: fn(row), exportValue?: fn(row) }]
 * - rows: array of data objects
 * - loading: boolean — shows the Loader in place of table body
 * - pagination: boolean — enables client-side pagination (default true)
 * - pageSize: number of rows per page (default 10)
 * - searchable: boolean — shows the search box (default true)
 * - sortable: boolean — enables column sorting globally (default true)
 * - title: string — used as the export/print file name
 * - summaryRow: optional object mapping column keys to footer values (plus optional `exportValues`)
 * - onRowClick: optional fn(row) — enables clickable rows for drill-down drawers
 */
const ReportTable = ({
  columns = [],
  rows = [],
  loading = false,
  pagination = true,
  pageSize = 10,
  searchable = true,
  sortable = true,
  title = "report",
  summaryRow = null,
  onRowClick = null,
}) => {
  const [search, setSearch] = useState("");
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });
  const [currentPage, setCurrentPage] = useState(1);
  const [visibleColumns, setVisibleColumns] = useState(() => columns.map((c) => c.key));
  const [columnMenuOpen, setColumnMenuOpen] = useState(false);

  const columnKeysSignature = columns.map((c) => c.key).join("|");
  useEffect(() => {
    setVisibleColumns(columns.map((c) => c.key));
    setCurrentPage(1);
    setSortConfig({ key: null, direction: "asc" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [columnKeysSignature]);

  useEffect(() => {
    setCurrentPage(1);
  }, [rows.length]);

  const activeColumns = columns.filter((col) => visibleColumns.includes(col.key));

  // ---------- Search ----------
  const filteredRows = useMemo(() => {
    if (!search.trim()) return rows;
    const term = search.toLowerCase();
    return rows.filter((row) =>
      activeColumns.some((col) => {
        const val =
          typeof col.exportValue === "function" ? col.exportValue(row) : row[col.key];
        return String(val ?? "").toLowerCase().includes(term);
      })
    );
  }, [rows, search, activeColumns]);

  // ---------- Sort ----------
  const sortedRows = useMemo(() => {
    if (!sortConfig.key) return filteredRows;
    const sorted = [...filteredRows].sort((a, b) => {
      const aVal = a[sortConfig.key];
      const bVal = b[sortConfig.key];
      if (aVal == null) return 1;
      if (bVal == null) return -1;
      if (typeof aVal === "number" && typeof bVal === "number") {
        return sortConfig.direction === "asc" ? aVal - bVal : bVal - aVal;
      }
      return sortConfig.direction === "asc"
        ? String(aVal).localeCompare(String(bVal))
        : String(bVal).localeCompare(String(aVal));
    });
    return sorted;
  }, [filteredRows, sortConfig]);

  // ---------- Pagination ----------
  const totalPages = pagination ? Math.max(1, Math.ceil(sortedRows.length / pageSize)) : 1;
  const paginatedRows = pagination
    ? sortedRows.slice((currentPage - 1) * pageSize, currentPage * pageSize)
    : sortedRows;

  const handleSort = (key) => {
    if (!sortable) return;
    setSortConfig((prev) => {
      if (prev.key !== key) return { key, direction: "asc" };
      return { key, direction: prev.direction === "asc" ? "desc" : "asc" };
    });
  };

  const toggleColumn = (key) => {
    setVisibleColumns((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const goToPage = (page) => {
    setCurrentPage(Math.min(Math.max(1, page), totalPages));
  };

  return (
    <div className={styles.reportTable}>
      {/* ---------- Toolbar ---------- */}
      <div className={styles.toolbar}>
        {searchable ? (
          <SearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setCurrentPage(1);
            }}
            placeholder="Search records..."
          />
        ) : (
          <div />
        )}

        <div className={styles.toolbarActions}>
          <div className={styles.columnMenuWrap}>
            <button
              className={styles.toolbarBtn}
              onClick={() => setColumnMenuOpen((p) => !p)}
              title="Column Selection"
            >
              <FiColumns size={15} /> Columns
            </button>
            {columnMenuOpen && (
              <div className={styles.columnMenu}>
                {columns.map((col) => (
                  <label key={col.key} className={styles.columnMenuItem}>
                    <input
                      type="checkbox"
                      checked={visibleColumns.includes(col.key)}
                      onChange={() => toggleColumn(col.key)}
                    />
                    {col.label}
                  </label>
                ))}
              </div>
            )}
          </div>

          <button
            className={styles.toolbarBtn}
            title="Export Excel"
            onClick={() => exportToExcel(activeColumns, sortedRows, title, summaryRow)}
          >
            <FiDownload size={15} /> Excel
          </button>
          <button
            className={styles.toolbarBtn}
            title="Export CSV"
            onClick={() => exportToCsv(activeColumns, sortedRows, title, summaryRow)}
          >
            <FiDownload size={15} /> CSV
          </button>
          <button
            className={styles.toolbarBtn}
            title="Export PDF"
            onClick={() => exportToPdf(activeColumns, sortedRows, title, summaryRow)}
          >
            <FiFileText size={15} /> PDF
          </button>
          <button
            className={styles.toolbarBtn}
            title="Print"
            onClick={() => printTable(activeColumns, sortedRows, title, summaryRow)}
          >
            <FiPrinter size={15} /> Print
          </button>
        </div>
      </div>

      {/* ---------- Table ---------- */}
      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              {activeColumns.map((col) => (
                <th
                  key={col.key}
                  onClick={() => col.sortable !== false && handleSort(col.key)}
                  className={`${sortable && col.sortable !== false ? styles.sortableHeader : ""} ${
                    col.align === "right" ? styles.alignRight : ""
                  }`}
                >
                  <span className={styles.headerCell}>
                    {col.label}
                    {sortable && col.sortable !== false && (
                      <span className={styles.sortIcons}>
                        {sortConfig.key === col.key ? (
                          sortConfig.direction === "asc" ? (
                            <FiChevronUp size={13} />
                          ) : (
                            <FiChevronDown size={13} />
                          )
                        ) : (
                          <FiChevronDown size={13} className={styles.sortIconMuted} />
                        )}
                      </span>
                    )}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={activeColumns.length}>
                  <Loader label="Loading records..." />
                </td>
              </tr>
            ) : paginatedRows.length === 0 ? (
              <tr>
                <td colSpan={activeColumns.length}>
                  <EmptyState
                    title="No records found"
                    message="Try adjusting your search or filters."
                  />
                </td>
              </tr>
            ) : (
              paginatedRows.map((row, idx) => (
                <tr
                  key={row.id ?? idx}
                  className={onRowClick ? styles.clickableRow : ""}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                >
                  {activeColumns.map((col) => (
                    <td
                      key={col.key}
                      className={col.align === "right" ? styles.alignRight : ""}
                    >
                      {col.render ? col.render(row) : row[col.key]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
          {summaryRow && !loading && sortedRows.length > 0 && (
            <tfoot>
              <tr className={styles.summaryRow}>
                {activeColumns.map((col) => (
                  <td
                    key={col.key}
                    className={col.align === "right" ? styles.alignRight : ""}
                  >
                    {summaryRow[col.key] ?? ""}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {/* ---------- Pagination ---------- */}
      {pagination && !loading && sortedRows.length > 0 && (
        <div className={styles.pagination}>
          <span className={styles.pageInfo}>
            Showing {(currentPage - 1) * pageSize + 1}–
            {Math.min(currentPage * pageSize, sortedRows.length)} of {sortedRows.length}
          </span>
          <div className={styles.pageControls}>
            <button
              className={styles.pageBtn}
              onClick={() => goToPage(currentPage - 1)}
              disabled={currentPage === 1}
            >
              <FiChevronLeft size={15} />
            </button>
            <span className={styles.pageCurrent}>
              Page {currentPage} of {totalPages}
            </span>
            <button
              className={styles.pageBtn}
              onClick={() => goToPage(currentPage + 1)}
              disabled={currentPage === totalPages}
            >
              <FiChevronRight size={15} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReportTable;
