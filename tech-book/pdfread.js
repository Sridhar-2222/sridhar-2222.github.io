
(function (root) {
  'use strict';
  const script = src => new Promise((ok, no) => { const e = document.createElement('script'); e.src = src; e.onload = ok; e.onerror = () => no(new Error('load')); document.head.appendChild(e); });
  /* a worker from another folder is refused in some frames, so it goes in as the page's own blob */
  async function engine() {
    if (!root.pdfjsLib) await script('lib/pdf.min.js');
    if (!root.pdfjsLib.GlobalWorkerOptions.workerSrc) root.pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('lib/pdf.worker.min.js', document.baseURI).href;
    return root.pdfjsLib;
  }
  const letters = s => String(s).toLowerCase().replace(/[^a-z]/g, '');
  /* words on one line, joined into cells where the gap is small */
  function lines(items) {
    const W = items.filter(i => i.str.trim()).map(i => ({ t: i.str.trim(), x: i.transform[4], y: i.transform[5], w: i.width, h: Math.abs(i.transform[3]) || Math.abs(i.transform[0]) || 8 })).sort((a, b) => b.y - a.y || a.x - b.x), L = [], mono = W.length > 5 && W.filter(w => Math.abs(w.w / w.t.length / w.h - .6) < .02).length > W.length * .8, near = mono ? .75 : .42; /* typewriter letters have wide spaces */
    for (const w of W) { const l = L.find(q => Math.abs(q.y - w.y) < Math.max(2, Math.min(q.h, w.h) * .45)); if (l) l.w.push(w); else L.push({ y: w.y, h: w.h, w: [w] }); }
    return L.sort((a, b) => b.y - a.y).map(l => { const c = []; l.w.sort((a, b) => a.x - b.x).forEach(w => { const p = c[c.length - 1]; if (p && w.x - (p.x + p.w) < w.h * near) { p.t += (w.x - (p.x + p.w) < w.h * .12 ? '' : ' ') + w.t; p.w = w.x + w.w - p.x; } else c.push({ t: w.t, x: w.x, w: w.w }); }); return { y: l.y, c }; });
  }
  /* some programs give a whole line as one text: cut it where there are two or more spaces */
  const wide = l => l.c.length === 1 && / {2,}/.test(l.c[0].t) ? { y: l.y, c: (() => { const c = l.c[0], k = c.w / c.t.length, o = []; c.t.replace(/\S+(?: \S+)*/g, (t, i) => { o.push({ t, x: c.x + i * k, w: t.length * k }); }); return o; })() } : l;
  function table(L, known) {
    let head = null;
    L.forEach((l, i) => { const n = known(l.c.map(c => c.t)); if (n >= 3 && (!head || n > head.n)) head = { i, n }; }); if (!head) return null;
    /* headings on two lines ("Batch" over "No"): the part above or below that stands over the same place is added */
    const H = L[head.i].c.map(c => ({ t: c.t, x: c.x, z: c.x + c.w })), near = [L[head.i - 1], L[head.i + 1]].filter(l => l && Math.abs(l.y - L[head.i].y) < 14 && l.c.every(c => !/\d/.test(c.t)));
    near.forEach(l => l.c.forEach(c => { const h = H.find(q => c.x < q.z && c.x + c.w > q.x); if (h) { const k = known([h.t]), j = l.y > L[head.i].y ? c.t + ' ' + h.t : h.t + ' ' + c.t; if (!k) h.t = j; } }));
    const rows = [H.map(h => h.t)], last = near.length && L.indexOf(near[near.length - 1]) > head.i ? head.i + 1 : head.i;
    /* each cell goes under the heading it covers most; without one, the nearest */
    for (const l of L.slice(last + 1)) { const r = H.map(() => ''); let used = 0; for (const c of l.c) { let b = -1, v = 0; H.forEach((h, k) => { const o = Math.min(h.z, c.x + c.w) - Math.max(h.x, c.x); if (o > v) { v = o; b = k; } }); if (b < 0) { let m = 1e9; H.forEach((h, k) => { const g = Math.max(h.x - (c.x + c.w), c.x - h.z); if (g < m) { m = g; b = k; } }); if (m > 60) continue; } r[b] = r[b] ? r[b] + ' ' + c.t : c.t; used++; } if (used) rows.push(r); }
    return rows;
  }
  /* what stands around the table: who, number, date, total, GST numbers */
  function around(L) {
    const T = L.map(l => l.c.map(c => c.t).join('  ')), text = T.join('\n'), o = { text };
    const no = /(?:invoice|bill|inv|doc)\s*(?:no|num|number|#)\b\.?\s*[:\-#]*\s*([A-Z0-9][A-Z0-9\/-]*\d[A-Z0-9\/-]*)/i.exec(text); if (no) o.no = no[1];
    const dt = /(?:invoice|bill|inv)?\s*(?:date|dt|dated)\.?\s*[:\-]*\s*(\d{1,2}[-\/. ](?:\d{1,2}|[A-Za-z]{3,9})[-\/. ]\d{2,4})/i.exec(text) || /(\d{1,2}[-\/.](?:\d{1,2}|[A-Za-z]{3})[-\/.]\d{4})/.exec(text); if (dt) o.date = dt[1];
    const all = [...text.matchAll(/(?:grand\s*total|net\s*(?:amount|amt|payable|total)|bill\s*(?:amount|total|value)|invoice\s*(?:amount|total|value)|amount\s*payable|total\s*amount)[^\d\n]{0,25}([\d,]+(?:\.\d{1,2})?)/gi)].map(m => +m[1].replace(/,/g, '')).filter(v => v > 0); if (all.length) o.total = Math.max(...all);
    /* the seller stands on top: the first line that looks like a firm */
    const top = L.slice(0, 12).flatMap(l => l.c.map(c => c.t)); o.party = (top.find(t => /\b(agenc|distribut|pharma|medical|enterpris|traders|drug|associates|sons|surgical|life|health|co\b|ltd|llp)/i.test(t) && !/invoice|gst|licen|bill|address|road|phone|to\s*:/i.test(t)) || '').slice(0, 80); return o;
  }
  async function rows(bytes, known) {
    const lib = await engine(), doc = await lib.getDocument({ data: bytes, isEvalSupported: false }).promise, out = [], every = [];
    for (let i = 1; i <= Math.min(doc.numPages, 40); i++) { const pg = await doc.getPage(i), L = lines((await pg.getTextContent()).items).map(wide); every.push(...L); const t = table(L, known); if (t) out.push(...(out.length && letters(out[0].join()) === letters(t[0].join()) ? t.slice(1) : t)); }
    const letters0 = every.reduce((a, l) => a + l.c.reduce((b, c) => b + c.t.length, 0), 0); return { rows: out, scan: letters0 < 40, ...around(every) };
  }
  /* a kept PDF, shown as pictures of its pages */
  async function pages(bytes, width) {
    const lib = await engine(), doc = await lib.getDocument({ data: bytes, isEvalSupported: false }).promise, out = [];
    for (let i = 1; i <= Math.min(doc.numPages, 12); i++) { const pg = await doc.getPage(i), v = pg.getViewport({ scale: width / pg.getViewport({ scale: 1 }).width }), c = document.createElement('canvas'); c.width = Math.round(v.width); c.height = Math.round(v.height); await pg.render({ canvasContext: c.getContext('2d'), viewport: v }).promise; out.push(c); } return out;
  }
  root.PdfRead = { rows, pages, _: { lines, table, around } };
})(window);
