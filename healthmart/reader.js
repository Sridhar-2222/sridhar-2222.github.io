/* Runs in a worker, after xlsx.js. Reads Excel or CSV bytes, returns plain text cells only. */
onmessage = e => {
  try {
    const wb = XLSX.read(new Uint8Array(e.data), { type: 'array', cellDates: false, cellFormula: true, cellHTML: false, sheetRows: 6000 });
    const out = [];
    for (const n of wb.SheetNames) {
      const ws = wb.Sheets[n]; if (!ws || !ws['!ref']) continue;
      const R = XLSX.utils.decode_range(ws['!ref']), rows = [];
      const cols = Math.min(R.e.c, R.s.c + 39);
      for (let r = R.s.r; r <= R.e.r; r++) { const row = [];
        for (let c = R.s.c; c <= cols; c++) { const x = ws[XLSX.utils.encode_cell({ r, c })];
          row.push(x && x.v == null && x.f ? ('=' + x.f).slice(0, 600) : !x || x.v == null || x.t === 'e' ? '' : x.t === 'n' && !XLSX.SSF.is_date(x.z || '') ? String(+x.v.toFixed(4)) : String(x.w != null ? x.w : x.v).slice(0, 600)); }
        if (row.some(Boolean)) rows.push(row); }
      if (rows.length) out.push({ name: n, rows, cut: !!ws['!fullref'] && ws['!fullref'] !== ws['!ref'], wide: R.e.c > cols });
    }
    postMessage(JSON.stringify({ ok: 1, sheets: out }));
  } catch (err) { postMessage(JSON.stringify({ ok: 0 })); }
};
