// ==========================================================================
// Export Utilities
// Lightweight helpers for exporting tabular data without extra dependencies.
// Supports computed column values via `col.exportValue(row)` and optional
// footer summary rows via `summaryRow`.
// ==========================================================================

/**
 * Resolves a plain-text / numeric cell value for export & print.
 */
const resolveCellValue = (col, row) => {
  if (typeof col.exportValue === "function") {
    return col.exportValue(row) ?? "";
  }
  const raw = row[col.key];
  return raw ?? "";
};

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

/**
 * Escapes a value for safe inclusion in a CSV cell.
 */
const escapeCsvValue = (value) => {
  const str = String(value ?? "");
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

/**
 * Resolves summary cell text if a summaryRow is provided.
 */
const resolveSummaryValue = (col, summaryRow) => {
  if (!summaryRow) return "";
  if (summaryRow.exportValues && summaryRow.exportValues[col.key] !== undefined) {
    return summaryRow.exportValues[col.key];
  }
  const val = summaryRow[col.key];
  if (typeof val === "string" || typeof val === "number") return val;
  return "";
};

/**
 * Exports rows to an Excel-compatible file (.xls via HTML table markup).
 * Works without a bundled xlsx library and opens natively in Excel.
 *
 * @param {Array<{key: string, label: string, exportValue?: Function}>} columns
 * @param {Array<Object>} rows
 * @param {string} fileName
 * @param {Object} [summaryRow]
 */
export const exportToExcel = (columns, rows, fileName = "export", summaryRow = null) => {
  // Defensive fallback if an older caller passed (rows, fileName)
  let resolvedCols = columns;
  let resolvedRows = rows;
  let resolvedName = fileName;
  if (Array.isArray(columns) && typeof rows === "string" && columns.length > 0 && !columns[0].key) {
    resolvedRows = columns;
    resolvedName = rows;
    resolvedCols = Object.keys(columns[0]).map((k) => ({ key: k, label: k }));
  }

  const headerRow = resolvedCols.map((col) => `<th>${escapeHtml(col.label)}</th>`).join("");
  const bodyRows = (resolvedRows || [])
    .map((row) => {
      const cells = resolvedCols
        .map((col) => `<td>${escapeHtml(resolveCellValue(col, row))}</td>`)
        .join("");
      return `<tr>${cells}</tr>`;
    })
    .join("");

  const footerRow = summaryRow
    ? `<tfoot><tr style="font-weight:bold;background:#f1f5f9;">${resolvedCols
        .map((col) => `<td>${escapeHtml(resolveSummaryValue(col, summaryRow))}</td>`)
        .join("")}</tr></tfoot>`
    : "";

  const table = `
    <table>
      <thead><tr>${headerRow}</tr></thead>
      <tbody>${bodyRows}</tbody>
      ${footerRow}
    </table>
  `;

  const blob = new Blob(
    [
      `<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head>
        <meta charset="UTF-8" />
        <!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet>
        <x:Name>Sheet1</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions>
        </x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->
      </head><body>${table}</body></html>`,
    ],
    { type: "application/vnd.ms-excel" }
  );

  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${resolvedName}.xls`;
  link.click();
  URL.revokeObjectURL(link.href);
};

/**
 * Exports rows to a plain CSV file (with UTF-8 BOM for clean Excel opening).
 */
export const exportToCsv = (columns, rows, fileName = "export", summaryRow = null) => {
  const header = columns.map((col) => escapeCsvValue(col.label)).join(",");
  const body = (rows || [])
    .map((row) => columns.map((col) => escapeCsvValue(resolveCellValue(col, row))).join(","))
    .join("\n");

  const footer = summaryRow
    ? `\n${columns.map((col) => escapeCsvValue(resolveSummaryValue(col, summaryRow))).join(",")}`
    : "";

  const csvContent = `\uFEFF${header}\n${body}${footer}`;
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });

  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${fileName}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
};

/**
 * Opens a printable version of the table in a new window and triggers print.
 * Used as a lightweight stand-in for a full PDF export.
 */
export const printTable = (columns, rows, title = "Report", summaryRow = null) => {
  const headerRow = columns.map((col) => `<th>${escapeHtml(col.label)}</th>`).join("");
  const bodyRows = (rows || [])
    .map((row) => {
      const cells = columns.map((col) => `<td>${escapeHtml(resolveCellValue(col, row))}</td>`).join("");
      return `<tr>${cells}</tr>`;
    })
    .join("");

  const footerRow = summaryRow
    ? `<tfoot><tr class="summary-row">${columns
        .map((col) => `<td>${escapeHtml(resolveSummaryValue(col, summaryRow))}</td>`)
        .join("")}</tr></tfoot>`
    : "";

  const printWindow = window.open("", "_blank");
  if (!printWindow) return;

  printWindow.document.write(`
    <html>
      <head>
        <title>${escapeHtml(title)}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 24px; color: #1F2937; }
          .print-head { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 16px; border-bottom: 2px solid #0f4c81; padding-bottom: 8px; }
          h2 { margin: 0; color: #0f4c81; font-size: 18px; }
          .meta { font-size: 12px; color: #6B7280; }
          table { width: 100%; border-collapse: collapse; }
          th, td { border: 1px solid #E5E7EB; padding: 7px 9px; font-size: 12px; text-align: left; }
          th { background-color: #F5F7FA; font-weight: 700; text-transform: uppercase; font-size: 11px; }
          .summary-row td { background-color: #EFF6FF; font-weight: 700; border-top: 2px solid #0f4c81; }
        </style>
      </head>
      <body>
        <div class="print-head">
          <h2>${escapeHtml(title)}</h2>
          <span class="meta">Generated: ${new Date().toLocaleDateString("en-IN")} &bull; ${rows.length} record(s)</span>
        </div>
        <table>
          <thead><tr>${headerRow}</tr></thead>
          <tbody>${bodyRows}</tbody>
          ${footerRow}
        </table>
      </body>
    </html>
  `);
  printWindow.document.close();
  printWindow.focus();
  printWindow.print();
};

/**
 * Swappable PDF hook (currently routes to structured Print-to-PDF).
 */
export const exportToPdf = (columns, rows, title = "Report", summaryRow = null) => {
  printTable(columns, rows, title, summaryRow);
};
