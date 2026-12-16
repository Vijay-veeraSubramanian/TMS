// ==========================================================================
// Trip Share Utilities
// Builds the WhatsApp / Email links and the printable HTML summary used by
// the "Send trip details" card on the Trip Overview panel.
// ==========================================================================

/** Strips spaces from a phone number and defaults to the India country code. */
const toWhatsAppNumber = (phone) => {
  const digits = String(phone || "").replace(/\D/g, "");
  if (!digits) return "";
  return digits.startsWith("91") ? digits : `91${digits}`;
};

const buildTripMessage = (trip, invoice) => {
  const lines = [
    `Trip ${trip.id} — ${trip.category}`,
    `Route: ${trip.route}`,
    `Party: ${trip.customer}`,
    `Vehicle: ${trip.vehicle}`,
    `Driver/Vendor: ${trip.driverOrVendor}`,
    `Freight: ₹${trip.freight.toLocaleString("en-IN")}`,
  ];
  if (invoice) {
    lines.push(`LR No.: ${invoice.lrNumber}`, `Invoice No.: ${invoice.id}`);
  }
  return lines.join("\n");
};

/** Opens WhatsApp Web/App with the trip summary pre-filled for the given phone number. */
export const shareViaWhatsApp = (trip, invoice, phone) => {
  const number = toWhatsAppNumber(phone);
  const text = encodeURIComponent(buildTripMessage(trip, invoice));
  const url = number ? `https://wa.me/${number}?text=${text}` : `https://wa.me/?text=${text}`;
  window.open(url, "_blank", "noopener,noreferrer");
};

/** Opens the default mail client with the trip summary pre-filled. */
export const shareViaEmail = (trip, invoice, email) => {
  const subject = encodeURIComponent(`Trip details — ${trip.id}`);
  const body = encodeURIComponent(buildTripMessage(trip, invoice));
  window.location.href = `mailto:${email || ""}?subject=${subject}&body=${body}`;
};

/**
 * Opens a printable HTML page with the trip + LR/invoice summary and
 * triggers the browser print dialog (used as the "Download" action —
 * the person can choose "Save as PDF" from the print destination list).
 */
export const downloadTripSummary = (trip, invoices = []) => {
  const printWindow = window.open("", "_blank");
  if (!printWindow) return;

  const invoiceRows = invoices
    .map(
      (inv) => `
        <tr>
          <td>${inv.lrNumber}</td>
          <td>${inv.id}</td>
          <td>₹${inv.amount.toLocaleString("en-IN")}</td>
          <td>${inv.date}</td>
          <td>${inv.status}</td>
        </tr>`
    )
    .join("");

  printWindow.document.write(`
    <html>
      <head>
        <title>Trip ${trip.id} — Summary</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 32px; color: #1F2937; }
          h2 { margin-bottom: 4px; }
          .muted { color: #6B7280; margin-bottom: 24px; }
          table { width: 100%; border-collapse: collapse; margin-top: 8px; }
          th, td { border: 1px solid #E5E7EB; padding: 8px 10px; font-size: 13px; text-align: left; }
          th { background-color: #F5F7FA; }
          .detail-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 24px; margin-bottom: 24px; }
          .detail-grid div span { display: block; font-size: 11px; color: #6B7280; text-transform: uppercase; }
          .detail-grid div strong { font-size: 14px; }
        </style>
      </head>
      <body>
        <h2>Trip ${trip.id}</h2>
        <p class="muted">${trip.category} · ${trip.route}</p>

        <div class="detail-grid">
          <div><span>Party</span><strong>${trip.customer}</strong></div>
          <div><span>Vehicle</span><strong>${trip.vehicle}</strong></div>
          <div><span>Driver / Vendor</span><strong>${trip.driverOrVendor}</strong></div>
          <div><span>Freight</span><strong>₹${trip.freight.toLocaleString("en-IN")}</strong></div>
          <div><span>Status</span><strong>${trip.status}</strong></div>
          <div><span>Date</span><strong>${trip.date}</strong></div>
        </div>

        <h3>LR &amp; Invoices</h3>
        <table>
          <thead>
            <tr><th>LR Number</th><th>Invoice ID</th><th>Amount</th><th>Date</th><th>Status</th></tr>
          </thead>
          <tbody>${invoiceRows || '<tr><td colspan="5">No invoices yet</td></tr>'}</tbody>
        </table>
      </body>
    </html>
  `);
  printWindow.document.close();
  printWindow.focus();
  printWindow.print();
};
