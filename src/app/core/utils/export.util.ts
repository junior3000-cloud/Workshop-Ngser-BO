export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadCsv(filename: string, headers: string[], rows: string[][]): void {
  const escape = (v: string) => `"${String(v).replace(/"/g, '""')}"`;
  const lines = [headers.map(escape).join(';'), ...rows.map((r) => r.map(escape).join(';'))];
  downloadTextFile(filename, lines.join('\n'), 'text/csv;charset=utf-8');
}

export function downloadHtmlAsPrintable(filename: string, title: string, bodyHtml: string): void {
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title}</title>
<style>body{font-family:Inter,sans-serif;padding:2rem;color:#1e293b}h1{font-size:1.25rem}table{width:100%;border-collapse:collapse;margin-top:1rem}
th,td{border:1px solid #e2e8f0;padding:8px;text-align:left;font-size:12px}th{background:#f8fafc}</style></head>
<body><h1>${title}</h1>${bodyHtml}</body></html>`;
  downloadTextFile(filename, html, 'text/html;charset=utf-8');
}
