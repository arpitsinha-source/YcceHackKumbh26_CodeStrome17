/**
 * Safe CSV & Printable Report/PDF export helpers (uses native browser Print-to-PDF
 * so zero external binary/CDN dependencies are needed and layout stays crisp).
 */
export function downloadCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>
): void {
  const escape = (v: unknown) => {
    const s = String(v ?? '');
    if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function openPrintableReport(options: {
  title: string;
  subtitle?: string;
  meta?: Array<{ label: string; value: string }>;
  headers: string[];
  rows: Array<Array<string | number>>;
  footerNote?: string;
}): void {
  const win = window.open('', '_blank', 'width=960,height=720');
  if (!win) {
    window.print();
    return;
  }
  const esc = (s: unknown) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const metaHtml = (options.meta ?? [])
    .map(
      (m) =>
        `<div><span style="color:#64748b;font-size:11px;text-transform:uppercase">${esc(m.label)}</span><br/><strong>${esc(m.value)}</strong></div>`
    )
    .join('');

  const headHtml = options.headers.map((h) => `<th>${esc(h)}</th>`).join('');
  const bodyHtml = options.rows
    .map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`)
    .join('');

  win.document.write(`<!doctype html>
<html>
<head>
  <title>${esc(options.title)}</title>
  <style>
    body { font-family: 'Inter', system-ui, sans-serif; color: #0f172a; margin: 32px; }
    .header { border-bottom: 2px solid #0f2942; padding-bottom: 16px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: flex-end; }
    .brand { font-size: 11px; font-weight: 700; letter-spacing: 0.08em; color: #1b4f8a; text-transform: uppercase; }
    h1 { font-size: 22px; margin: 4px 0 2px; color: #0f2942; }
    .sub { color: #475569; font-size: 13px; margin: 0; }
    .meta { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px 16px; margin-bottom: 20px; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
    th { background: #0f2942; color: white; text-align: left; padding: 8px 10px; font-weight: 600; }
    td { border-bottom: 1px solid #e2e8f0; padding: 8px 10px; }
    tr:nth-child(even) td { background: #f8fafc; }
    .footer { margin-top: 28px; padding-top: 12px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #64748b; display: flex; justify-content: space-between; }
    @media print { button.print-btn { display: none; } }
    .print-btn { background: #1b4f8a; color: white; border: none; padding: 8px 14px; border-radius: 8px; cursor: pointer; font-weight: 600; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">Yeshwantrao Chavan College of Engineering, Nagpur • CampusFlow ERP</div>
      <h1>${esc(options.title)}</h1>
      ${options.subtitle ? `<p class="sub">${esc(options.subtitle)}</p>` : ''}
    </div>
    <button class="print-btn" onclick="window.print()">Print / Save PDF</button>
  </div>
  ${metaHtml ? `<div class="meta">${metaHtml}</div>` : ''}
  <table>
    <thead><tr>${headHtml}</tr></thead>
    <tbody>${bodyHtml || `<tr><td colspan="${options.headers.length}" style="text-align:center;color:#64748b;padding:20px;">No records available.</td></tr>`}</tbody>
  </table>
  <div class="footer">
    <span>${esc(options.footerNote ?? 'Generated from authorized CampusFlow records. Verify official seals for legal use.')}</span>
    <span>Printed: ${esc(new Date().toLocaleString('en-IN'))}</span>
  </div>
</body>
</html>`);
  win.document.close();
}
