/* A distributor's printed bill: from the words on the paper to rows and columns.
   Every maker prints the columns in another order, so the headings on the bill itself say which column is which.
   Trade.table(looks) -> { rows, texts } or null.  looks = the same paper read more than once: [[{t, x0, x1, y0, y1, c}]], all in one frame.
   A number counts as sure when two looks agree, or when quantity x rate gives the amount on the paper. */
(function (root) {
  'use strict';
  const HEADS = { sn: 'sn sno srno slno', qty: 'qty quantity qy oty ory gty', free: 'free', mfg: 'mfg mfr mfd company comp make', pack: 'pack packing', name: 'product productname item description particulars medicine name', batch: 'batch batchno bno lot', exp: 'exp expiry expdt', hsn: 'hsn hsncode hsnsac', mrp: 'mrp', pts: 'pts', rate: 'rate price ptr prate', dis: 'dis disc discount', sgst: 'sgst', cgst: 'cgst', igst: 'igst', gst: 'gst', amt: 'amount amt value taxable', net: 'netamount netamt nettotal' };
  const WORDS = []; Object.keys(HEADS).forEach(k => HEADS[k].split(' ').forEach(w => WORDS.push([w, k])));
  const mid = (l, f) => l.map(f).sort((a, b) => a - b)[l.length >> 1], cx = w => (w.x0 + w.x1) / 2, cy = w => (w.y0 + w.y1) / 2, r2 = v => Math.round(v * 100) / 100;
  function off(a, b) { const m = a.length, n = b.length; if (Math.abs(m - n) > 2) return 9; let p = Array.from({ length: n + 1 }, (_, i) => i); for (let i = 1; i <= m; i++) { const q = [i]; for (let j = 1; j <= n; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } return p[n]; }
  /* which heading a word is; one wrong letter in a short word and two in a long one are allowed */
  function kind(t) { const s = t.toLowerCase().replace(/[^a-z]/g, ''); if (s.length < 2) return ''; if (s === 'qy') return 'qty'; let top = 9, k = ''; WORDS.forEach(([w, x]) => { const d = s === w ? 0 : w.length < 3 || s.length < 3 ? 9 : off(s, w) / (w.length > 5 ? 2 : 1); if (d < top) { top = d; k = x; } }); return top <= 1 && !(top && s.length < 3) ? (top ? k + '?' : k) : ''; }

  /* how the lines of this part still lean (s) and bend (q): the lean at which most words stand level with each other. y of a word on a straight line = cy - s * u - q * u * u, u = x from the middle in widths */
  function level(ws) {
    if (ws.length < 8) return { s: 0, q: 0, x: 0, w: 1 }; const h = mid(ws, w => w.y1 - w.y0), a = Math.min.apply(null, ws.map(w => w.x0)), b = Math.max.apply(null, ws.map(w => w.x1)), x = (a + b) / 2, w = (b - a) || 1; let top = null;
    const score = (s, q) => { const v = ws.map(z => { const u = (cx(z) - x) / w; return cy(z) - s * u - q * u * u; }).sort((m, n) => m - n), g = h * .3; let n = 0; for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length && v[j] - v[i] < g; j++) n += 1 - (v[j] - v[i]) / g; return n * (1 - (Math.abs(s) + Math.abs(q)) / h * .01); };
    for (let i = -16; i <= 16; i++) for (let j = -6; j <= 6; j++) { const s = i * h * .25, q = j * h * .5, n = score(s, q); if (!top || n > top.n) top = { n, s, q }; } return { s: top.s, q: top.q, x, w };
  }
  const flatten = (ws, L) => ws.map(z => { const u = (cx(z) - L.x) / L.w, d = L.s * u + L.q * u * u; return Object.assign({}, z, { y0: z.y0 - d, y1: z.y1 - d }); });
  /* words that stand on one line, followed from word to word, so a line may climb or fall a little */
  function follow(ws) {
    if (!ws.length) return []; const h = mid(ws, w => w.y1 - w.y0), use = ws.filter(w => w.y1 - w.y0 > h * .35 && w.y1 - w.y0 < h * 2.6).sort((a, b) => a.x0 - b.x0), rows = [];
    use.forEach(w => { let best = null, gap = h * .55; rows.forEach(r => { const near = r.filter(q => cx(q) > cx(w) - h * 26).slice(-4), l = near.length ? near : r.slice(-2), d = Math.abs(l.reduce((a, q) => a + cy(q), 0) / l.length - cy(w)); if (d < gap) { gap = d; best = r; } }); if (best) best.push(w); else rows.push([w]); });
    const y = r => mid(r, cy); rows.sort((a, b) => y(a) - y(b));
    for (let i = rows.length - 1; i > 0; i--) { const a = rows[i - 1], b = rows[i], near = a.concat(b).sort((p, q) => p.x0 - q.x0); if (Math.abs(y(a) - y(b)) < h * .4) { rows[i - 1] = near; rows.splice(i, 1); } }
    return rows.map(r => r.sort((a, b) => a.x0 - b.x0));
  }
  /* one line of text from several looks: where words lie over each other the clearest one stays */
  function clearest(row) { const out = []; row.slice().sort((a, b) => b.c - a.c).forEach(w => { if (!out.some(o => Math.min(o.x1, w.x1) - Math.max(o.x0, w.x0) > .3 * Math.min(o.x1 - o.x0, w.x1 - w.x0))) out.push(w); }); return out.sort((a, b) => a.x0 - b.x0); }
  const text = row => clearest(row).map(w => w.t).join(' ');

  /* the heading line and where each column stands */
  function heading(rows) {
    let best = null; const seen = []; rows.forEach((r, i) => { const by = seen[i] = {}; r.forEach(w => String(w.t).split(/[|\[\]]/).forEach((t, j, a) => { let k = kind(t); if (!k) return; const sure = !k.endsWith('?'); k = k.replace('?', ''); const step = (w.x1 - w.x0) / a.length, o = { x0: w.x0 + step * j, x1: w.x0 + step * (j + 1), sure, y: cy(w), h: w.y1 - w.y0, k }; (by[k] = by[k] || []).push(o); })); const n = Object.keys(by).filter(k => by[k].some(o => o.sure)).length, all = Object.keys(by).length; if (n >= 4 && (by.name || by.batch) && (by.rate || by.amt || by.mrp) && (!best || all > best.all)) best = { i, by, all }; });
    if (!best) return null; const h = mid(rows[best.i], w => w.y1 - w.y0), cols = [], y0 = mid(rows[best.i], cy);
    [best.i - 1, best.i + 1].forEach(j => { const q = seen[j]; if (q && Math.abs(mid(rows[j], cy) - y0) < h * 1.6) Object.keys(q).forEach(k => { const l = q[k].filter(o => o.sure); if (!best.by[k] && l.length) best.by[k] = l; }); });
    Object.keys(best.by).forEach(k => { const l = best.by[k], sure = l.filter(o => o.sure), use = sure.length ? sure : l, g = []; use.sort((a, b) => a.x0 - b.x0).forEach(o => { const q = g.filter(z => Math.abs(cx(z[0]) - cx(o)) < h * 2)[0]; if (q) q.push(o); else g.push([o]); }); g.forEach(q => cols.push({ k, n: q.length, sure: sure.length > 0, x0: mid(q, o => o.x0), x1: mid(q, o => o.x1) })); });
    /* two headings in one place: the one that more looks saw. "Net Amount" and "Product Name" are one heading of two words */
    cols.sort((a, b) => (b.sure - a.sure) || b.n - a.n); let keep = []; cols.forEach(c => { if (!keep.some(o => Math.min(o.x1, c.x1) - Math.max(o.x0, c.x0) > h * .3)) keep.push(c); }); keep.sort((a, b) => a.x0 - b.x0);
    keep = keep.filter((c, i) => { const p = keep[i - 1]; if (p && p.k === 'name' && c.k === 'name') { p.x1 = c.x1; return false; } return true; });
    const amts = keep.filter(c => c.k === 'amt'); if (amts.length > 1 && !keep.some(c => c.k === 'net')) amts[amts.length - 1].k = 'net';
    /* the same heading twice: keep the first (the rest are read by what is in them) */
    keep = keep.filter((c, i) => keep.findIndex(o => o.k === c.k) === i);
    return { row: rows[best.i], i: best.i, cols: keep, h, y: mid(rows[best.i], cy) };
  }

  /* what a printed piece looks like */
  const bare = t => String(t).replace(/^[^\w.\d]+|[^\w%)]+$/g, '').replace(/^\((?!.*\))/, '');
  const digit = t => t.replace(/[oOQ]/g, '0').replace(/(?<=\d|^)[lI](?=\d|\.|$)/g, '1').replace(/[dq](?=$)/g, '0');
  const isMoney = t => /^\d{1,6}[.,]\d{2}$/.test(digit(bare(t))), isHsn = t => /^(\d{4}|\d{6}|\d{8})$/.test(digit(bare(t))), isExp = t => /^\W*(0?[1-9]|1[0-2])[17]20[2-4]\d\W*$/.test(t) || /^\W*(0?[1-9]|1[0-2])\s?[\/\-]\s?(20\d?|(20)?\d\d)\W*$/.test(t), isBatch = t => /\d/.test(t) && bare(t).length >= 4 && !isMoney(t) && !isExp(t);
  const LIKE = { mrp: isMoney, rate: isMoney, amt: isMoney, net: isMoney, pts: isMoney, sgst: t => isMoney(t) && parseFloat(digit(bare(t))) <= 28, cgst: t => isMoney(t) && parseFloat(digit(bare(t))) <= 28, dis: isMoney, hsn: t => /^\d{3,8}$/.test(digit(bare(t))), exp: isExp, qty: t => /^\d{1,4}(\.0+)?$/.test(digit(bare(t))), free: t => /^\d{1,4}(\.0+)?$/.test(digit(bare(t))), batch: isBatch, name: t => /[a-z]{2}/i.test(t), mfg: t => /^\W*[a-z]{2,8}\W*$/i.test(t), pack: t => (/\d/.test(t) && t.length < 9) || /^\W*(ml|gms?|gm|s|tabs?|caps?|pcs?|x)\W*$/i.test(t), gst: t => /^\d{1,2}(\.\d+)?$/.test(digit(bare(t))), sn: t => /^\W*\d{1,2}\W*$/.test(t) };
  const PACK = /^\W*\d{1,3}\s?(?:[°º*×x']\s?\d*(?:[°º*×x']\d)?|s|ml|gm?)\W*$/i;
  /* each word goes to the column it stands under; a word that does not look like that column may move to the next one that fits */
  function place(row, H) {
    const C = H.cols, cell = {}, rest = cell.rest = [], has = k => C.some(c => c.k === k); C.forEach(c => { cell[c.k] = []; });
    row.forEach(w => {
      const parts = String(w.t).split(/[|\[\]{}]+/).filter(t => /[a-z0-9]/i.test(t)), step = (w.x1 - w.x0) / Math.max(1, parts.length);
      parts.forEach((t, j) => {
        const x0 = w.x0 + step * j, x1 = x0 + step, x = (x0 + x1) / 2; let top = 1e9, at = null;
        if (!has('exp') && isExp(t) || !has('hsn') && /^\d{8}$/.test(digit(bare(t)))) { const k = isExp(t) ? 'exp' : 'hsn'; (cell[k] = cell[k] || []).push({ t, x0, x1, c: w.c, look: w.look }); return; }
        C.forEach((c, i) => { const a = C[i - 1], b = C[i + 1]; const L = a ? (a.k === 'name' ? c.x0 - H.h * .6 : (a.x1 + c.x0) / 2) : c.x0 - H.h * 1.5, R = b ? (c.k === 'name' ? b.x0 - H.h * .6 : (c.x1 + b.x0) / 2) : c.x1 + H.h * 1.5; if (c.k === 'name' && x < L - H.h) return; const d = x < L ? L - x : x > R ? x - R : 0; const s = d / H.h + (LIKE[c.k] && !LIKE[c.k](t) ? 3.2 : 0) + (c.k === 'name' && !d ? -2 : 0); if (s < top) { top = s; at = c; } });
        if (!at || top >= 5) rest.push({ t, x0, x1, c: w.c, look: w.look }); else cell[at.k].push({ t, x0, x1, c: w.c, look: w.look });
      });
    });
    /* a column whose heading could not be read: known by what is in it */
    if (!cell.pack) cell.pack = rest.filter(w => PACK.test(w.t));
    return cell;
  }
  /* the number in a cell, as each look saw it: [[value, looks, clear]] */
  function values(cell, how) {
    const by = new Map(); cell.forEach(w => { let v = null, ok = w.c > 70; const s = digit(bare(w.t)); let m;
      if (how === 'money') { if ((m = /^(\d{1,6})[.,](\d{2})$/.exec(s))) v = +(m[1] + '.' + m[2]); else if ((m = /^(\d{1,3}),(\d{3})[.,](\d{2})$/.exec(s))) v = +(m[1] + m[2] + '.' + m[3]); else if ((m = /^(\d{1,5})(\d\d)$/.exec(s))) { v = +(m[1] + '.' + m[2]); ok = false; } }
      else if (how === 'count') { if ((m = /^(\d{1,4})(?:[.,]0{1,2})?$/.exec(s))) v = +m[1]; }
      else if (how === 'percent') { if ((m = /^(\d{1,2})(?:[.,](\d{1,2}))?$/.exec(s))) v = +(m[1] + '.' + (m[2] || 0)); else if ((m = /^(\d)(\d\d)$/.exec(s))) { v = +(m[1] + '.' + m[2]); ok = false; } }
      if (v === null || Number.isNaN(v)) return; const o = by.get(v) || { v, looks: new Set(), ok: false }; o.looks.add(w.look); o.ok = o.ok || ok; by.set(v, o); });
    return [...by.values()].sort((a, b) => b.looks.size - a.looks.size || b.ok - a.ok);
  }
  const RATES = [0, 5, 12, 18, 28, 40];
  function expiry(cell) {
    const by = new Map(); cell.forEach(w => { const s = String(w.t).replace(/[^\d\/\-]/g, ''); let m, v = null, ok = true;
      if ((m = /^(0?[1-9]|1[0-2])[\/\-](?:20)?(2[1-9]|[34]\d)$/.exec(s))) v = [m[1], m[2]]; else if ((m = /^(0?[1-9]|1[0-2])[17]?(?:20)?(2[1-9]|[34]\d)$/.exec(s)) && s.length > 3) { v = [m[1], m[2]]; ok = false; } if (!v) return; const e = '20' + v[1] + '-' + ('0' + v[0]).slice(-2), o = by.get(e) || { v: e, looks: new Set(), ok: false }; o.looks.add(w.look); o.ok = o.ok || (ok && w.c > 60); by.set(e, o); });
    const l = [...by.values()].sort((a, b) => b.ok - a.ok || b.looks.size - a.looks.size), a = l[0]; return a ? { v: a.v, sure: a.ok && a.looks.size > 1 && l.length < 2 } : { v: '', sure: false };
  }
  /* letters and numbers of one cell: the reading most looks gave */
  function words(cell, join) { const by = new Map(), looks = {}; cell.forEach(w => { (looks[w.look] = looks[w.look] || []).push(w); }); Object.keys(looks).forEach(k => { const l = looks[k].sort((a, b) => a.x0 - b.x0), s = l.map(w => w.t).join(join), key = s.toLowerCase().replace(/[^a-z0-9]/g, ''), o = by.get(key) || { v: s, n: 0, c: 0 }; o.n++; o.c = Math.max(o.c, Math.min.apply(null, l.map(w => w.c)) + l.length * 4); by.set(key, o); }); const l = [...by.values()].sort((a, b) => b.n - a.n || b.c - a.c); return l.length ? { v: l[0].v, n: l[0].n, all: l.map(x => x.v) } : { v: '', n: 0, all: [] }; }

  const END = /class\b|taxable|sub\s*tota|bank\b|grand|no\.?\s*of\s*items|a\/c|in\s*words|rupees|terms|sgst%|net\s*pay|total\s*(items|qty)/i;
  function line(row, H) {
    const c = place(row, H), get = (k, how) => (c[k] ? values(c[k], how) : []), ask = {}, o = { ask };
    const name = words(c.name || [], ' '); o.name = name.v.replace(/^[^a-z0-9]+|[^a-z0-9)+%]+$/gi, '').replace(/\s*[—_=]+["']*\s*/g, ' ').trim(); o.names = name.all; if (name.n < 2) ask.name = true; const caps = (o.name.match(/[A-Z]/g) || []).length; if (caps > 3 && caps > (o.name.match(/[a-z]/g) || []).length) o.name = o.name.toUpperCase();
    const q = get('qty', 'count'), r = get('rate', 'money'), a = get('amt', 'money'), n = get('net', 'money'), d = get('dis', 'percent'), tax = ['sgst', 'cgst', 'igst'].map(k => get(k, 'percent')[0]), g = get('gst', 'percent').sort((x, y) => (y.v > 0) - (x.v > 0))[0];
    let rate = g ? g.v : tax[2] && tax[2].v ? tax[2].v : tax[0] || tax[1] ? 2 * (tax[0] || tax[1]).v : null; if (!RATES.includes(rate)) rate = null; o.gst = rate;
    const two = l => !!l[0] && l[0].looks.size > 1 && l[0].ok && (l.length < 2 || l[1].looks.size < l[0].looks.size);
    /* quantity x rate, less discount, must be the amount. Of all readings, the three that agree win */
    let hit = null; const off = [0].concat(d.map(x => x.v)); q.forEach((Q, i) => r.forEach((R, j) => a.forEach((A, k) => off.forEach(D => { if (Q.v > 0 && R.v > 0 && Math.abs(Q.v * R.v * (1 - D / 100) - A.v) < Math.max(.06, Q.v * .006)) { const s = i + j + k; if (!hit || s < hit.s) hit = { s, q: Q.v, r: R.v, a: A.v, d: D }; } }))));
    if (!hit && rate !== null && n.length) q.forEach((Q, i) => r.forEach((R, j) => n.forEach((N, k) => off.forEach(D => { const A = Q.v * R.v * (1 - D / 100); if (A > 0 && Math.abs(A * (1 + rate / 100) - N.v) < .06 + A * .0002) { const s = i + j + k; if (!hit || s < hit.s) hit = { s, q: Q.v, r: R.v, a: r2(A), d: D }; } }))));
    if (!hit) { const whole = values(row, 'count'); r.forEach((R, j) => a.forEach((A, k) => { const v = R.v > 0 ? A.v / R.v : 0, w = Math.round(v); if (w < 1 || Math.abs(v - w) > .004) return; const z = whole.some(x => (x.v === w && (w > 1 || !c.sn)) || x.v === w * 10); /* "2.0" is easily read as 20 */ if ((z || (R.looks.size > 1 && A.looks.size > 1 && w < 1000)) && (!hit || j + k < hit.s)) hit = { s: j + k, q: w, r: R.v, a: A.v, d: 0 }; })); }
    if (hit) Object.assign(o, { qty: hit.q, rate: hit.r, amt: hit.a, dis: hit.d });
    else {
      o.qty = q[0] ? q[0].v : ''; o.rate = r[0] ? r[0].v : ''; o.amt = a[0] ? a[0].v : ''; o.dis = d[0] ? d[0].v : 0;
      /* one of the three could not be read: the other two give it, but he is asked */
      if (!q.length && two(r) && two(a) && r[0].v > 0) { const v = a[0].v / r[0].v / (1 - o.dis / 100); if (v >= 1 && Math.abs(v - Math.round(v)) < .004) o.qty = Math.round(v); } else if (!r.length && two(q) && two(a) && q[0].v > 0) o.rate = r2(a[0].v / q[0].v / (1 - o.dis / 100));
      if (!hit && q[0] && (q[0].v === 0 ? o.rate > 0 : q[0].looks.size < 2 && a.length && r.length)) o.qty = ''; /* a number seen once that does not fit: better empty than wrong */
      ask.qty = true; ask.rate = true;
      if (o.qty === 0 && !(o.rate > 0)) { o.none = true; o.qty = ''; o.rate = ''; }
    }
    if (o.rate === 0) o.rate = '';
    const m = get('mrp', 'money'), M = m[0]; o.mrp = M && M.v > 0 ? M.v : ''; if (o.mrp !== '' && (!two(m) || (o.rate && o.mrp < o.rate))) ask.mrp = true; /* 0.00 on the bill means not printed */
    const f = get('free', 'count'); o.free = f[0] && f[0].v && !(f[0].v === o.mrp || (f[0].v === o.qty && !q.some(x => x.v === o.qty)) || f[0].v > 99 && f[0].v > o.qty * 2) ? f[0].v : ''; if (o.free && !two(f)) ask.free = true;
    const pt = get('pts', 'money'); if (pt[0] && pt[0].v > 0) o.pts = pt[0].v;
    const e = expiry(c.exp || []); o.exp = e.v; if (e.v && !e.sure) ask.exp = true;
    const b = words((c.batch || []).filter(w => /[a-z0-9]/i.test(w.t)), ''); o.batch = b.v.toUpperCase().replace(/[^A-Z0-9\-\/]/g, ''); if (!/\d/.test(o.batch) || o.batch.length < 3) o.batch = ''; else if (b.n < 2 || b.all.length > 1) ask.batch = true;
    const p = words(c.pack || [], ' '); o.pack = p.v.replace(/[°º*×](?=\d)/g, ' x ').replace(/[°º*×]/g, ''); o.pack = o.pack.replace(/§/g, '').trim(); if (/^1\s?s$/i.test(o.pack)) o.pack = '1 pc'; const S = /^(\d{1,2})[58]$/.exec(o.pack); if (S && +o.pack > 100) { o.pack = S[1] + 's'; ask.pack = true; } /* 15S read as 158 */ if (p.n < 2 && o.pack) ask.pack = true;
    const mf = words(c.mfg || [], ''); o.mfg = mf.n > 1 ? mf.v.toUpperCase().replace(/[^A-Z]/g, '') : '';
    const hs = words(c.hsn || [], ''), code = digit(hs.v).replace(/\D/g, ''); o.hsn = ''; if (/^(2[1-9]|3\d|4[08]|5[26]|6[1-4]|7[03]|8[457]|9[046])(\d\d|\d{4}|\d{6})$/.test(code) && hs.n > 1) o.hsn = code; else if (/^\d{3}$/.test(code)) o.oddHsn = code;
    o.y = mid(row, cy); return o;
  }
  /* expiry and HSN printed so close that they were read as one */
  const apart = l => [].concat.apply([], l.map(w => { const m = /^\W*((?:0?[1-9]|1[0-2])[\/17]?[2-4]\d)((?:30|38|90|33|34|21|39|40|22)\d{6})\W*$/.exec(w.t) || /^\W*((?:0?[1-9]|1[0-2])\/20[2-4]\d)\W?([A-Z0-9][A-Z0-9\-\/]{3,})\W*$/i.exec(w.t); if (!m) return [w]; m[1] = m[1].replace(/^(0?[1-9]|1[0-2])[17](20[2-4]\d)$/, '$1/$2'); const x = w.x0 + (w.x1 - w.x0) * m[1].length / (m[1].length + 8); return [Object.assign({}, w, { t: m[1], x1: x }), Object.assign({}, w, { t: m[2], x0: x })]; }));
  /* "1250 00": the point between rupees and paise was not seen */
  function paise(l) { const h = mid(l, w => w.y1 - w.y0), out = [], gone = new Set(); l.forEach(w => { if (gone.has(w)) return; const s = digit(bare(w.t)); if (/^\d{1,6}$/.test(s)) { const n = l.filter(q => q !== w && q.x0 > w.x0 && q.x0 - w.x1 < h * .9 && Math.abs(cy(q) - cy(w)) < h * .4 && /^\W*\d\d\W*$/.test(digit(q.t)))[0]; if (n && !gone.has(n)) { gone.add(n); out.push(Object.assign({}, w, { t: s + '.' + digit(bare(n.t)), x1: n.x1, c: Math.min(w.c, n.c, 65) })); return; } } out.push(w); }); return out.filter(w => !gone.has(w)); }
  /* the words from the headings down to the line under the table */
  function part(rows, H) { let e = rows.findIndex((r, i) => i > H.i && END.test(text(r))); const y0 = H.y - H.h * 2.2, y1 = e < 0 ? 1e9 : mid(rows[e], cy) - H.h * .5; return [].concat.apply([], rows).filter(w => cy(w) > y0 && cy(w) < y1); }
  function table(looks) {
    const pool = []; looks.map(l => paise(apart(l))).forEach((l, i) => l.forEach(w => pool.push(Object.assign({}, w, { look: i })))); if (pool.length < 12) return null;
    let rows = follow(pool), H = heading(rows); if (!H) return null; const out = [], texts = rows.map(text), base = rows.map(clearest), band = part(rows, H), L = level(band); if (L.s || L.q) { const r = follow(flatten(band, L)), g = heading(r); if (g) { rows = r; H = g; } }
    for (let i = H.i + 1; i < rows.length; i++) {
      const s = text(rows[i]); if (END.test(s)) break; if (rows[i].length < 3 || !/\d/.test(s)) continue;
      const o = line(rows[i], H), seen = ['qty', 'rate', 'amt', 'exp', 'batch', 'hsn', 'mrp'].filter(k => o[k] !== '' && o[k] != null).length; if (/[a-z]{3}/i.test(o.name) ? seen >= 2 || o.none || o.oddHsn : seen >= 4 && o.amt > 0) { if (!/[a-z]{3}/i.test(o.name)) o.name = ''; out.push(o); } /* a line whose name could not be read is kept, and the name is asked */
    }
    return { rows: out, texts, lines: base, cols: H.cols.map(c => c.k) };
  }
  root.Trade = { table, kind, follow, level, flatten, heading, part, RATES };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Trade;
})(typeof window !== 'undefined' ? window : globalThis);
