/* The whole stock list from a file (set item 3, 22 Dec 2026): Excel .xlsx, old Excel .xls, CSV or text, and the tables that some billing programs save as ".xls" though they are web pages or XML.
   All reading is done here on the phone; the file goes nowhere. Sheet.rows(bytes) gives the table; the rest finds the columns, understands every line and says which lines are not clear.
   Nothing touches the stock before Sheet.accept or Sheet.one. */
(function (root) {
  'use strict';
  const Stock = root.Stock, n = Stock.norm, u8 = (b, a, z) => b.subarray(a, z), txt = b => new TextDecoder('utf-8').decode(b), num = s => (s === '' || s == null ? NaN : +s);

  /* ---- unpacking (a zip holds the .xlsx) ---- */
  function inflate(src, size) {
    let out = new Uint8Array(size || src.length * 4), op = 0, ip = 0, bit = 0, val = 0; const more = k => { if (op + k > out.length) { const o = new Uint8Array(Math.max(out.length * 2, op + k)); o.set(out); out = o; } };
    const bits = k => { while (bit < k) { if (ip >= src.length) throw new Error('short'); val |= src[ip++] << bit; bit += 8; } const r = val & ((1 << k) - 1); val >>>= k; bit -= k; return r; };
    const tree = lens => { const count = new Uint16Array(16), next = new Uint16Array(16), sym = new Uint16Array(lens.length); lens.forEach(l => { count[l]++; }); count[0] = 0; for (let i = 1; i < 16; i++) next[i] = next[i - 1] + count[i - 1]; lens.forEach((l, i) => { if (l) sym[next[l]++] = i; }); return { count, sym }; };
    const read = t => { let code = 0, first = 0, index = 0; for (let l = 1; l < 16; l++) { code |= bits(1); const c = t.count[l]; if (code - c < first) return t.sym[index + code - first]; index += c; first = (first + c) << 1; code <<= 1; } throw new Error('bad'); };
    const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0], DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DE = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
    let last = 0, FL = null, FD = null;
    while (!last) {
      last = bits(1); const type = bits(2); let L, D;
      if (type === 0) { bit = 0; val = 0; const len = src[ip] | src[ip + 1] << 8; ip += 4; more(len); out.set(src.subarray(ip, ip + len), op); ip += len; op += len; continue; }
      if (type === 1) { if (!FL) { const l = new Uint8Array(288); l.fill(8, 0, 144); l.fill(9, 144, 256); l.fill(7, 256, 280); l.fill(8, 280, 288); FL = tree(l); FD = tree(new Uint8Array(30).fill(5)); } L = FL; D = FD; }
      else if (type === 2) { const hl = bits(5) + 257, hd = bits(5) + 1, hc = bits(4) + 4, cl = new Uint8Array(19), O = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]; for (let i = 0; i < hc; i++) cl[O[i]] = bits(3); const C = tree(cl), all = new Uint8Array(hl + hd); for (let i = 0; i < hl + hd;) { const s = read(C); if (s < 16) all[i++] = s; else { let v = 0, r; if (s === 16) { v = all[i - 1]; r = 3 + bits(2); } else r = s === 17 ? 3 + bits(3) : 11 + bits(7); while (r--) all[i++] = v; } } L = tree(all.subarray(0, hl)); D = tree(all.subarray(hl)); } else throw new Error('bad');
      for (;;) { const s = read(L); if (s < 256) { more(1); out[op++] = s; } else if (s === 256) break; else { const i = s - 257, len = LB[i] + bits(LE[i]), d = read(D), far = DB[d] + bits(DE[d]); more(len); for (let k = 0; k < len; k++, op++) out[op] = out[op - far]; } }
    }
    return out.subarray(0, op);
  }
  function unzip(b) {
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength); let e = b.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('part'); const files = {}; let p = v.getUint32(e + 16, true);
    for (let i = v.getUint16(e + 10, true); i > 0; i--) { const how = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), full = v.getUint32(p + 24, true), nl = v.getUint16(p + 28, true), at = v.getUint32(p + 42, true), name = txt(u8(b, p + 46, p + 46 + nl)); files[name.replace(/\\/g, '/').replace(/^\//, '')] = () => { const s = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), z = u8(b, s, s + size); return how === 8 ? inflate(z, Math.min(full, 3e8)) : z; }; p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true); }
    return files;
  }

  /* ---- dates: Excel keeps them as a number of days ---- */
  const p2 = x => ('0' + x).slice(-2), iso = d => { const t = new Date(Math.round((d - 25569) * 864e5)); return t.getUTCFullYear() + '-' + p2(t.getUTCMonth() + 1) + '-' + p2(t.getUTCDate()); }, MON = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
  /* 'date', 'dm' = the paper shows only day and month ("28-Jun"), so the year cannot be trusted, '' = a plain number */
  function kindOf(id, code) { if (id >= 14 && id <= 22) return id === 16 ? 'dm' : id >= 18 && id <= 21 ? '' : 'date'; if (!code) return ''; const c = code.replace(/"[^"]*"|\\.|\[[^\]]*\]|_./g, '').toLowerCase(); if (!/[dy]/.test(c) && !/mmm/.test(c)) return ''; return /y/.test(c) ? 'date' : /d/.test(c) && /m/.test(c) ? 'dm' : ''; }
  const cell = (v, kind) => { if (!kind || !(v > 1 && v < 110000)) return v; const s = iso(v); return kind === 'dm' ? s.slice(8) + '-' + MON[+s.slice(5, 7) - 1] : s; };
  const un = s => s.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (m, h, d, w) => (h ? String.fromCodePoint(parseInt(h, 16)) : d ? String.fromCodePoint(+d) : { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }[w.toLowerCase()] || m));

  /* ---- .xlsx ---- */
  function xlsx(b) {
    const F = unzip(b), xml = k => (F[k] ? txt(F[k]()).replace(/<(\/?)[A-Za-z]\w*:/g, '<$1') : ''), book = xml('xl/workbook.xml'); if (!book) throw new Error(F['xl/workbook.bin'] || F['content.xml'] ? 'other sheet' : 'not a sheet'); const at = (s, k) => { const m = new RegExp('(?:^|\\s)(?:\\w+:)?' + k + '="([^"]*)"').exec(s); return m ? un(m[1]) : ''; };
    const rel = {}; (xml('xl/_rels/workbook.xml.rels').match(/<Relationship\b[^>]*>/g) || []).forEach(r => { rel[at(r, 'Id')] = at(r, 'Target').replace(/^\/?xl\//, '').replace(/^\//, ''); });
    const T = (s => (s ? s.split(/<si\b[^>]*>/).slice(1).map(x => un((x.replace(/<rPh[\s\S]*?<\/rPh>/g, '').match(/<t\b[^>]*>[\s\S]*?<\/t>|<t\b[^>]*\/>/g) || []).map(q => q.replace(/<[^>]*>/g, '')).join(''))) : []))(xml('xl/sharedStrings.xml'));
    const st = xml('xl/styles.xml'), codes = {}; (st.match(/<numFmt\b[^>]*>/g) || []).forEach(x => { codes[+at(x, 'numFmtId')] = at(x, 'formatCode'); }); const kinds = (((/<cellXfs\b[\s\S]*?<\/cellXfs>/.exec(st) || [''])[0]).match(/<xf\b[^>]*>/g) || []).map(x => { const i = +at(x, 'numFmtId'); return kindOf(i, codes[i]); });
    return (book.match(/<sheet\b[^>]*>/g) || []).filter(s => !/hidden/i.test(at(s, 'state'))).map(s => {
      const id = at(s, 'r:id') || at(s, 'id'), x = xml('xl/' + (rel[id] || 'worksheets/sheet1.xml')), rows = []; let m; const R = /<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g;
      while ((m = R.exec(x))) { const row = [], no = +at(m[1], 'r') || rows.length + 1; let q, col = 0; const C = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g; while ((q = C.exec(m[2] || ''))) { const r = /([A-Z]+)\d/.exec(at(q[1], 'r')); if (r) col = [...r[1]].reduce((a, c) => a * 26 + c.charCodeAt(0) - 64, 0) - 1; const t = at(q[1], 't'), v = (/<v\b[^>]*>([\s\S]*?)<\/v>/.exec(q[2] || '') || [])[1]; let y = ''; if (t === 's') y = T[+v] || ''; else if (t === 'inlineStr') y = un((q[2].match(/<t\b[^>]*>[\s\S]*?<\/t>/g) || []).map(z => z.replace(/<[^>]*>/g, '')).join('')); else if (v != null) y = t === 'str' ? un(v) : t === 'd' ? v.slice(0, 10) : t === 'b' || t === 'e' ? '' : cell(+v, kinds[+at(q[1], 's')]); row[col++] = y; } while (rows.length < no - 1 && no < 2e5) rows.push([]); rows.push(row); }
      return { name: at(s, 'name'), rows };
    });
  }

  /* ---- old .xls: a small file system, in it a chain of records ---- */
  function xls(b) {
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength), ss = 1 << v.getUint16(30, true), ms = 1 << v.getUint16(32, true), sec = i => (i + 1) * ss, END = 0xFFFFFFFA, fat = [], per = ss / 4;
    const dif = []; for (let i = 0; i < 109; i++) dif.push(v.getUint32(76 + i * 4, true)); for (let d = v.getUint32(68, true), k = v.getUint32(72, true); k > 0 && d < END; k--) { for (let i = 0; i < per - 1; i++) dif.push(v.getUint32(sec(d) + i * 4, true)); d = v.getUint32(sec(d) + ss - 4, true); }
    dif.filter(x => x < END).forEach(s => { for (let i = 0; i < per && sec(s) + i * 4 + 4 <= b.length; i++) fat.push(v.getUint32(sec(s) + i * 4, true)); });
    const chain = (s, size) => { const l = []; for (let k = 0; s < END && k < 1e6; k++) { l.push(u8(b, sec(s), sec(s) + ss)); s = fat[s]; if (s === undefined) break; } const o = new Uint8Array(l.length * ss); l.forEach((x, i) => o.set(x, i * ss)); return size == null ? o : o.subarray(0, size); };
    const dir = chain(v.getUint32(48, true)), dv = new DataView(dir.buffer), ent = []; for (let p = 0; p + 128 <= dir.length; p += 128) { const l = dv.getUint16(p + 64, true); if (l > 1) ent.push({ name: new TextDecoder('utf-16le').decode(u8(dir, p, p + l - 2)), type: dir[p + 66], at: dv.getUint32(p + 116, true), size: dv.getUint32(p + 120, true) }); }
    const w = ent.filter(e => /^(workbook|book)$/i.test(e.name))[0]; if (!w) throw new Error(ent.some(e => /^EncryptedPackage$/i.test(e.name)) ? 'locked' : 'not a sheet'); let d;
    if (w.size < v.getUint32(56, true)) { const mini = chain(ent.filter(e => e.type === 5)[0].at), mf = new DataView(chain(v.getUint32(60, true)).buffer), o = new Uint8Array(Math.ceil(w.size / ms) * ms); let s = w.at; for (let i = 0; s < END && i * ms < w.size; i++) { o.set(mini.subarray(s * ms, s * ms + ms), i * ms); s = mf.getUint32(s * 4, true); } d = o.subarray(0, w.size); } else d = chain(w.at, w.size);
    const D = new DataView(d.buffer, d.byteOffset, d.byteLength), R = []; for (let p = 0; p + 4 <= d.length;) { const id = D.getUint16(p, true), l = D.getUint16(p + 2, true); R.push([id, p + 4, l]); p += 4 + l; }
    if (R.some(r => r[0] === 0x2F)) throw new Error('locked'); const old = D.getUint16(R[0][1], true) < 0x600, latin = new TextDecoder('windows-1252'), wide = new TextDecoder('utf-16le'), str = (p, len, big) => (big ? wide.decode(u8(d, p, p + len * 2)) : latin.decode(u8(d, p, p + len)));
    const strAt = (p, two) => { const len = two ? D.getUint16(p, true) : d[p]; p += two ? 2 : 1; if (old) return str(p, len, false); const f = d[p++]; if (f & 8) p += 2; if (f & 4) p += 4; return str(p, len, f & 1); };
    /* the shared words: one long list cut into pieces anywhere, also inside a word */
    const T = []; R.forEach((r, i) => {
      if (r[0] !== 0xFC) return; const parts = [r]; for (let k = i + 1; R[k] && R[k][0] === 0x3C; k++) parts.push(R[k]); let k = 0, p = r[1] + 8, end = r[1] + r[2]; const total = D.getUint32(r[1] + 4, true), step = () => { k++; if (!parts[k]) return false; p = parts[k][1]; end = p + parts[k][2]; return true; };
      while (T.length < total) { if (p >= end && !step()) break; const len = D.getUint16(p, true); let f = d[p + 2], rich = 0, ext = 0, s = '', left = len; p += 3; if (f & 8) { rich = D.getUint16(p, true); p += 2; } if (f & 4) { ext = D.getUint32(p, true); p += 4; } while (left > 0) { if (p >= end) { if (!step()) break; f = d[p++]; } const w2 = f & 1 ? 2 : 1, take = Math.min(left, Math.floor((end - p) / w2)); s += str(p, take, f & 1); p += take * w2; left -= take; if (left > 0 && take === 0) p = end; } T.push(s); let skip = rich * 4 + ext; while (skip > 0) { const q = Math.min(skip, end - p); p += q; skip -= q; if (skip > 0 && !step()) break; } }
    });
    const codes = {}, xf = []; R.forEach(([id, p]) => { if (id === 0x41E) codes[D.getUint16(p, true)] = strAt(p + 2, !old); if (id === 0xE0) { const f = D.getUint16(p + 2, true); xf.push(f); } }); const kinds = xf.map(f => kindOf(f, codes[f])), rk = x => { let q; if (x & 2) q = x >> 2; else { const t = new DataView(new ArrayBuffer(8)); t.setInt32(4, x & ~3, false); q = 0; const h = new DataView(new ArrayBuffer(8)); h.setUint32(0, (x & 0xFFFFFFFC) >>> 0, false); q = h.getFloat64(0, false); } return x & 1 ? q / 100 : q; };
    const out = []; R.forEach(([id, p]) => { if (id === 0x85) out.push({ name: strAt(p + 6, false), at: D.getUint32(p, true), hid: d[p + 4] & 3, kind: d[p + 5] }); });
    return out.filter(s => !s.hid && !s.kind).map(s => {
      const rows = [], put = (p, x) => { const r = D.getUint16(p, true), c = D.getUint16(p + 2, true); while (rows.length <= r) rows.push([]); rows[r][c] = x; }, K = p => kinds[D.getUint16(p + 4, true)]; let i = R.findIndex(r => r[1] === s.at + 4), deep = 0, wait = null;
      for (; i >= 0 && i < R.length; i++) { const [id, p, l] = R[i]; if (id === 0x809) deep++; else if (id === 0x0A) { if (!--deep) break; } else if (deep > 1) continue; else if (id === 0xFD) put(p, T[D.getUint32(p + 6, true)] || ''); else if (id === 0x204) put(p, strAt(p + 6, true)); else if (id === 0x203) put(p, cell(D.getFloat64(p + 6, true), K(p))); else if (id === 0x27E) put(p, cell(rk(D.getInt32(p + 6, true)), K(p))); else if (id === 0xBD) { const c = D.getUint16(p + 2, true), r = D.getUint16(p, true); for (let q = p + 4, j = 0; q + 6 <= p + l - 2; q += 6, j++) { while (rows.length <= r) rows.push([]); rows[r][c + j] = cell(rk(D.getInt32(q + 2, true)), kinds[D.getUint16(q, true)]); } } else if (id === 6) { if (D.getUint16(p + 12, true) === 0xFFFF) { if (d[p + 6] === 0) wait = p; } else put(p, cell(D.getFloat64(p + 6, true), K(p))); } else if (id === 0x207 && wait !== null) { put(wait, strAt(p, true)); wait = null; } }
      return { name: s.name, rows };
    });
  }

  /* ---- text, and tables saved as a web page or XML ---- */
  function words(b) { if (b[0] === 0xFF && b[1] === 0xFE) return new TextDecoder('utf-16le').decode(b); if (b[0] === 0xFE && b[1] === 0xFF) return new TextDecoder('utf-16be').decode(b); try { return new TextDecoder('utf-8', { fatal: true }).decode(b).replace(/^\uFEFF/, ''); } catch (e) { return new TextDecoder('windows-1252').decode(b); } }
  function csv(s) {
    const head = s.split(/\r?\n/).slice(0, 25), cut = ['\t', ',', ';', '|'].map(c => [c, head.map(l => l.split(c).length - 1).sort((a, b) => b - a).slice(0, 12).reduce((a, x) => a + x, 0)]).sort((a, b) => b[1] - a[1])[0][0], rows = []; let row = [], v = '', q = false;
    for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { if (c === '"') { if (s[i + 1] === '"') { v += '"'; i++; } else q = false; } else v += c; } else if (c === '"' && !v.trim()) { q = true; v = ''; } else if (c === cut) { row.push(v.trim()); v = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && s[i + 1] === '\n') i++; row.push(v.trim()); v = ''; rows.push(row); row = []; } else v += c; } if (v || row.length) { row.push(v.trim()); rows.push(row); } return [{ name: '', rows }];
  }
  const bare = s => un(s.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim();
  function page(s) { return [{ name: '', rows: (s.match(/<tr\b[\s\S]*?(?=<\/tr>|<tr\b|<\/table>|$)/gi) || []).map(r => { const row = []; (r.match(/<t[dh]\b[^>]*>[\s\S]*?(?=<\/t[dh]>|<t[dh]\b|$)/gi) || []).forEach(c => { row.push(bare(c)); const w = +(/colspan\s*=\s*["']?(\d+)/i.exec(c.slice(0, 200)) || [])[1] || 1; for (let i = 1; i < w && i < 50; i++) row.push(''); }); return row; }) }]; }
  function xmlBook(s) { return (s.match(/<(?:\w+:)?Worksheet\b[\s\S]*?<\/(?:\w+:)?Worksheet>/g) || []).map(w => ({ name: '', rows: (w.match(/<(?:\w+:)?Row\b[^>]*?(?:\/>|>[\s\S]*?<\/(?:\w+:)?Row>)/g) || []).map(r => { const row = []; let c = 0; (r.match(/<(?:\w+:)?Cell\b[^>]*?(?:\/>|>[\s\S]*?<\/(?:\w+:)?Cell>)/g) || []).forEach(x => { const i = /Index="(\d+)"/.exec(x.slice(0, 200)); if (i) c = +i[1] - 1; const d = /Type="DateTime"/.test(x), t = bare(x); row[c++] = d ? t.slice(0, 10) : t; }); return row; }) })); }
  /* why a file can't be read: the words he sees, and a short sign for a photo of the screen */
  const WHY = {
    locked: 'This file has a password. Save it without one', part: 'Only a part of this file is here. Save it again from Excel', 'other sheet': 'Save this file as Excel Workbook (.xlsx), then choose it again', big: 'This file is too big for this device. Keep only the stock columns and save it again',
    base: "This is the billing program's own file, not a list. Save the stock report as Excel or CSV", 'not a sheet': 'This is not an Excel or CSV file', open: 'The computer did not let me read this file. Close it in Excel, then choose it again', other: 'This file could not be read. Save the list as Excel or CSV'
  };
  const fault = e => { const m = String((e && e.message) || ''), k = WHY[m] ? m : /NotReadable|NotFound|NotAllowed|Security/.test((e && e.name) || '') ? 'open' : /allocation|invalid (string|array)( buffer)? length|out of memory|array length/i.test(m) ? 'big' : /^(short|bad)$|outside the bounds|out of bounds|offset/i.test(m) ? 'part' : 'other'; return { why: e && e.why ? e.why : WHY[k], sign: e && e.why ? '' : k === 'other' ? m.slice(0, 60) : k === 'open' ? e.name : k }; };
  const base = b => /^(Standard (Jet|ACE) DB|SQLite format)/.test(txt(b.subarray(4, 24)).replace(/^\u0000+/, '')) || /^SQLite format/.test(txt(b.subarray(0, 16))) || ([2, 3, 4, 5, 0x30, 0x31, 0x32, 0x43, 0x63, 0x83, 0x8B, 0xF5].includes(b[0]) && b[2] >= 1 && b[2] <= 12 && b[3] >= 1 && b[3] <= 31); /* Access, SQLite, dBase and FoxPro */
  /* any file -> [{ name, rows }]. why = the words he sees */
  function rows(b) {
    const bad = w => Object.assign(new Error(w), { why: w }); if (!b.length) throw bad('This file is empty');
    try {
      if (b[0] === 0x50 && b[1] === 0x4B) return xlsx(b); if (b[0] === 0xD0 && b[1] === 0xCF && b[2] === 0x11 && b[3] === 0xE0) return xls(b);
      if (b[0] === 0x25 && b[1] === 0x50) throw bad('This is a PDF. Save the list as Excel or CSV'); const s = words(b); if (/<(?:\w+:)?Workbook\b/.test(s.slice(0, 5000))) return xmlBook(s); if (/<(table|html|tr)\b/i.test(s.slice(0, 20000))) return page(s); if (/\u0000/.test(s.slice(0, 2000))) throw new Error(base(b) ? 'base' : 'not a sheet'); return csv(s);
    } catch (e) { const f = fault(e); throw Object.assign(bad(f.why), { sign: f.sign }); }
  }

  /* ---- which column is which ---- */
  const HEAD = {
    name: 'itemname productname medicinename drugname nameofitem itemdescription productdescription nameoftheitem nameofproduct brandname medicine item product description descriptionofgoods particulars itemdesc prodname name brand goods',
    qty: 'closingstock closingqty closingquantity clstock clqty closing currentstock currentqty stockinhand stockonhand qtyinhand qtyonhand quantityinhand balancestock balanceqty balanceqnty balqty availablestock availableqty netstock totalstock stockqty totalqty stock qty quantity qnty balance available onhand strips packs',
    loose: 'looseqty loosestock loosetablets loosetab loose', pack: 'packing pack packsize packingsize pkg conversion unitpack unit uom', batch: 'batchno batchnumber batch bno lotno lot btno', exp: 'expirydate expdate dateofexpiry expiry exp expdt expirydt expmmyy expirymmyy',
    mrp: 'mrp mrprs mrpperpack mrpinr itemmrp maximumretailprice', rate: 'purchaserate purchaseprice purrate prate costprice costrate cost landingcost lcost netrate buyingprice purprice ptr rate',
    value: 'totvalue totalvalue mrpvalue stockvalue totmrp totalmrp value totalamount amount'
  }, KEYS = Object.keys(HEAD), LOOK = {}; KEYS.forEach(k => HEAD[k].split(' ').forEach((w, i) => { LOOK[w] = [k, i]; }));
  const plain = s => String(s == null ? '' : s).toLowerCase().replace(/[^a-z]/g, '');
  function heads(row) { const cols = {}; (row || []).forEach((c, i) => { if (typeof c !== 'string' || c.length > 40) return; const h = LOOK[plain(c)] || LOOK[plain(c).replace(/(rs|inr|no)$/, '')]; if (h && (!cols[h[0]] || h[1] < cols[h[0]][1])) cols[h[0]] = [i, h[1]]; }); const o = {}; Object.keys(cols).forEach(k => { o[k] = cols[k][0]; }); return o; }
  /* the sheet and the line with the headings: the one with most known headings */
  function find(sheets) { const top = find1(sheets); sew(sheets, top); return top; }
  /* an old Excel sheet ends at 65,536 lines: a longer list goes on in the next sheet, with the same headings or with none */
  function sew(sheets, top) { const s = sheets[top.sheet]; if (!s || s.sewn) return; const same = c => KEYS.every(k => c[k] === top.cols[k]); let more = []; for (let i = top.sheet + 1; i < sheets.length; i++) { const r = sheets[i].rows; let at = -1; for (let k = 0; k < Math.min(60, r.length); k++) { const c = heads(r[k]); if (c.name != null && c.qty != null) { at = same(c) ? k : -2; break; } } if (at === -2 || (at === -1 && (sheets[i - 1].rows.length < 65000 || top.cols.qty == null))) break; more.push(r.slice(at + 1)); } if (more.length) s.rows = s.rows.concat(...more); s.sewn = true; }
  function find1(sheets) { let top = null; sheets.forEach((s, i) => { for (let r = 0; r < Math.min(60, s.rows.length); r++) { const c = heads(s.rows[r]), v = Object.keys(c).length + (c.name != null ? 1 : 0) + (c.qty != null ? 1 : 0) + Math.min(1, s.rows.length / 1e4); if (v >= 3 && (!top || v > top.v + .5)) top = { v, sheet: i, head: r, cols: c }; } }); if (!top) { const i = sheets.reduce((a, s, k) => (s.rows.length > sheets[a].rows.length ? k : a), 0); const r = sheets[i] ? sheets[i].rows.findIndex(x => x.filter(y => y !== '' && y != null).length > 1) : -1; const R = sheets[i] ? sheets[i].rows : [], first = R[Math.max(0, r)] || [], cols = heads(first); top = { sheet: i, head: Math.max(0, r), cols };
      if (!Object.keys(cols).length && first.some(v => typeof v === 'number' || /^\d+(\.\d+)?$/.test(String(v).trim()))) { /* no headings at all: the first line is a medicine too, and the column with the most letters is the names */
        top.head = Math.max(0, r) - 1; const w = {}; R.slice(0, 40).forEach(x => x.forEach((v, k) => { w[k] = (w[k] || 0) + (String(v == null ? '' : v).match(/[a-z]/gi) || []).length; })); const k = Object.keys(w).sort((a, b) => w[b] - w[a])[0]; if (k != null && w[k] > 2) cols.name = +k; } } return top; }

  /* ---- what each line says ---- */
  let mine = new Map(); const shop = () => { titles.clear(); mine = new Map(Stock.list('').map(x => [n(x.name), x])); }; /* the names already in his shop come first, so that the same medicine is not there twice */
  let names = null; const nice = () => { if (!names && Stock.ready()) { names = new Map(); Stock.brands().forEach(b => names.set(n(b), b)); } return names || new Map(); };
  const FORM = { tab: /^tab/i, cap: /^cap/i }, T1 = /[\s.\-]+(tab(?:let)?s?|cap(?:sule)?s?)\.?$/i, T2 = /[\s.\-]+(\d{1,3}\s?'?s|\d{1,3}(?:tab|cap)s?)\.?$/i, TAIL = { exec: x => T1.exec(x) || T2.exec(x) }; /* the word first: in "ZIFI 200 TAB" the 200 belongs to the name */
  /* the name as our medicine list writes it, only when it is surely the same: "DOLO 650MG TAB" is Dolo 650; "PAN 40 INJ" stays as it is */
  const titles = new Map(); function title(s) { let v = titles.get(s); if (!v) titles.set(s, v = title1(s)); return v; }
  function title1(s) { s = s.replace(/^[\s*.#-]+|[\s*]+$/g, '').replace(/\s+/g, ' '); for (let y = s, i = 0; i < 4 && mine.size; i++) { const own = mine.get(n(y)) || mine.get(n(y.replace(/(\d)\s?mg\b/i, '$1'))), z = TAIL.exec(y); if (own) return { name: own.name, strength: own.strength || '' }; if (!z) break; y = y.slice(0, z.index); }
    const m = nice(); let x = s, form = ''; for (let i = 0; i < 4; i++) { const v = [x, x.replace(/(\d)\s?mg\b/i, '$1')].map(y => m.get(n(y))).filter(Boolean)[0]; if (v) { const k = Stock.med(v); if (!form || (k && k.form && (FORM.tab.test(form) ? FORM.tab.test(k.form) : FORM.cap.test(form) ? FORM.cap.test(k.form) : true))) return { name: v, strength: (k && k.strength) || '' }; } const t = TAIL.exec(x); if (!t) break; if (/[a-z]{3}/i.test(t[1])) form = /cap/i.test(t[1]) ? 'cap' : 'tab'; x = x.slice(0, t.index); } return { name: s, strength: '' }; }
  const none = s => /^(|[-./0\s]+|n\.?\/?a\.?|nil|null)$/i.test(s);
  function month(c) {
    if (typeof c === 'number') return c > 30000 && c < 80000 ? iso(c).slice(0, 7) : Stock.readExp(('0' + c).slice(-4)); const s = String(c == null ? '' : c).trim().replace(/\\/g, '/'); /* Profit Maker writes 04\2027 */ if (none(s)) return ''; let m;
    if ((m = /^(\d{4})[-/.](\d{1,2})(?:[-/.]\d{1,2})?(?:[ T].*)?$/.exec(s))) return +m[2] >= 1 && +m[2] <= 12 ? Stock.readExp(m[2] + '/' + m[1]) : null;
    if ((m = /^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{4}|\d{2})(?: .*)?$/.exec(s))) { const a = +m[1], b = +m[2], mm = b <= 12 ? b : a <= 12 ? a : 0; return mm ? Stock.readExp(mm + '/' + m[3]) : null; }
    if ((m = /^(?:(\d{1,2})[-/. ]?)?([a-z]{3})[a-z]*[-/.' ]*(\d{4}|\d{2})$/i.exec(s))) { const k = MON.indexOf(m[2].toLowerCase()); return k >= 0 ? Stock.readExp(k + 1 + '/' + m[3]) : null; }
    return Stock.readExp(s);
  }
  const money = c => { if (typeof c === 'number') return Math.round(c * 100) / 100; const s = String(c == null ? '' : c).replace(/(rs\.?|inr|₹|,|\s)/gi, '').replace(/\/-$/, ''); if (s === '') return ''; return /^\d+(\.\d+)?$/.test(s) ? Math.round(+s * 100) / 100 : NaN; };
  const packs = new Map(); function packOf(c) { const s = String(c == null ? '' : c).trim(); if (none(s)) return ''; if (packs.has(s)) return packs.get(s); let m, v; if ((m = /^(?:1\s?[*xX×]\s?)?(\d{1,3})\s?'?\s?(s|t|tabs?|tablets?|strip)?\.?$/i.exec(s)) || (m = /^(?:strip of |1\s?[*xX×]\s?)(\d{1,3})\s?'?s?$/i.exec(s))) v = +m[1] > 1 ? +m[1] + ' tablets' : '1 pc'; else if ((m = /^(?:1\s?[*xX×]\s?)?(\d{1,3})\s?(c|caps?|capsules?)\.?$/i.exec(s))) v = +m[1] + ' capsules'; else v = Stock._.fields(s, true).pack || s.slice(0, 20); packs.set(s, v); return v; }
  /* A list with a total value (Profit Maker: Qty 210, Mrp 50, TotValue 1050): value / MRP = the packs he has, quantity / packs = how many are in one pack of that MRP. This is surer than the words of the packing column, which stay the same when a company changes its pack.
     how many single pieces one MRP is for; 0 = the three numbers do not fit together */
  const inOne = (q, m, v) => { if (!(q > 0) || !(m > 0) || !(v > 0)) return 0; const k = q * m / v, r = Math.round(k); return r >= 1 && r <= 1000 && Math.abs(k - r) <= Math.max(.02, r * .004) ? r : 0; };
  /* what does the quantity count? Told by the list itself when it has a value column: 'val' = single pieces, 'pack' = packs, '' = not known, he is asked */
  function counts(D) { const c = D.cols; if (c.value == null || c.mrp == null || c.qty == null) return ''; let all = 0, fit = 0, ones = 0, strips = 0, single = 0; const step = Math.max(1, Math.floor((D.rows.length - D.head) / 3000)); for (let i = D.head + 1; i < D.rows.length; i += step) { const r = D.rows[i], q = num(r[c.qty]), m = money(r[c.mrp]), v = money(r[c.value]); if (!(q > 0) || !(m > 0) || !(v > 0)) continue; all++; const k = inOne(q, m, v); if (!k) continue; fit++; if (k === 1) ones++; const p = c.pack == null ? 0 : Stock.per({ pack: packOf(r[c.pack]) }); if (p > 1) { strips++; if (k > 1) single++; } } if (!all || fit < all * .9) return ''; if (strips ? single >= strips * .5 : ones < fit * .5) return 'val'; return ones >= fit * .9 ? 'pack' : ''; }
  const now0 = () => { const d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2); };
  /* the pack and the packs of one line, by its value. false = not clear */
  function byValue(d, text, q, k) {
    let p = Stock.per(d); const x = /^\d+\s?[*xX\u00d7]\s?(\d+)$/.exec(text); if (!p && x && +x[1] === k && k > 1) { d.pack = k + ' tablets'; p = k; }
    if (p > 1 && k === 1) { if (/^\d+$/.test(text)) d.pack = '1 pc'; return [q, 0]; } /* "10 S", but one MRP for each: the quantity counts strips. A bare "75" is grams or ml */
    if (p > 1 || (k > 1 && /^1?$/.test(text))) { if (p !== k) d.pack = k + (/capsules$/.test(d.pack) ? ' capsules' : ' tablets'); return [Math.floor(q / k), q % k]; }
    return q % k ? false : [q / k, 0];
  }
  /* unit: 'pack' or 'tab' = what the quantity in the file counts, 'val' = see byValue. D.cols, D.head, D.rows */
  function line(D, i) {
    const row = D.rows[i], c = D.cols, at = k => (c[k] == null ? '' : row[c[k]] == null ? '' : row[c[k]]), raw = String(at('name')).trim(), why = []; const more = ['batch', 'exp', 'mrp', 'pack'].filter(k => c[k] != null && !none(String(at(k)).trim())).length; /* a medicine line says more than a name and a number */
    if (!(more > 1 ? /[a-z\u0900-\u0dff\u0600-\u06ff]/i : /[a-z\u0900-\u0dff\u0600-\u06ff]{2}/i).test(raw)) return null; /* "P-650" is a medicine when its line has a batch or a price */ if (LOOK[plain(raw)] && heads(row).name != null) return null; /* the headings again, on the next page of a print */
    const q0 = at('qty'), qs = String(q0).replace(/,/g, '').trim(), t = title(raw), d = { name: t.name, strength: t.strength, pack: packOf(at('pack')), qty: '', loose: 0, mrp: '', exp: '', batch: String(at('batch')).trim().slice(0, 24), rate: '' }; if (none(d.batch)) d.batch = ''; if ((more < 2 && /\b(sub|grand)?\s?total\b/i.test(raw)) || /^(sub|grand|page)?\s?total\b/i.test(raw) || (qs === '' && Object.keys(c).filter(k => k !== 'name' && String(at(k)).trim() !== '').length === 0)) return null; /* a company's name or a total */
    let per = Stock.per(d), m, q = NaN, l = num(String(at('loose')).trim()); if ((m = /^(\d+)\s*[:+]\s*(\d+)$/.exec(qs)) && per) { q = +m[1]; l = +m[2]; } else if (/^-?\d*\.?\d+$/.test(qs)) q = +qs; else if ((m = /^(\d+(?:\.\d+)?)\s*[a-z.]+$/i.exec(qs))) q = +m[1];
    if (Number.isNaN(l)) l = 0; if (qs === '' && c.loose != null && l) q = 0; const k = D.unit === 'val' && Number.isInteger(q) && q > 0 ? inOne(q, money(at('mrp')), money(at('value'))) : 0;
    if (k) { const y = byValue(d, String(at('pack')).trim(), q, k); per = Stock.per(d); if (y) { q = y[0]; l += y[1]; } else q = NaN; }
    else if ((D.unit === 'tab' || D.unit === 'val') && per && q > 0) { if (Number.isInteger(q)) { l += q % per; q = Math.floor(q / per); } }
    else if (q > 0 && !Number.isInteger(q)) { const x = (q - Math.floor(q)) * per; if (per && Math.abs(x - Math.round(x)) < .06) { l += Math.round(x); q = Math.floor(q); } else q = NaN; } if (per && l >= per) { q += Math.floor(l / per); l %= per; }
    if (qs === '' && !l || q === 0 && !l || q < 0) return { i, d, st: 'none', why: q < 0 ? ['Less than zero'] : [] };
    d.qty = Number.isNaN(q) ? '' : q; d.loose = per ? l : 0; if (d.qty === '' || q > 99999 || l < 0 || !Number.isInteger(l) || (l && !per)) { why.push('qty'); if (q > 99999) d.qty = ''; }
    const e = month(at('exp')); if (e === null) why.push('exp'); else { d.exp = e; if (!e && c.exp != null) why.push('noexp'); } const p = money(at('mrp')); if (Number.isNaN(p) || p > 200000 || (c.mrp != null && !p)) why.push('mrp'); else d.mrp = p || ''; const r = money(at('rate')); if (!Number.isNaN(r) && r > 0) d.rate = r; if (d.rate && d.mrp && d.rate > d.mrp) why.push('over'); return { i, d, st: d.exp && d.exp < now0() ? 'old' : why.length ? 'check' : 'ok', why }; /* old = the month of its expiry is over: never into the stock, never asked */
  }
  const key = d => [n(d.name), n(d.batch), d.exp, d.mrp, n(d.pack)].join('|');

  /* ---- the list he is bringing in, kept on this phone until it is done ---- */
  const KEEP = root.Keep && root.Keep.own ? 'sheet' : 'sheet-sample'; let D = null, L = null; const keep = () => (root.Keep && root.Keep.putAll ? root.Keep.putAll({ [KEEP]: D && JSON.stringify(D) }) : Promise.resolve());
  async function load() { if (D) return D; try { D = JSON.parse(await root.Keep.get(KEEP) || 'null'); if (D && !D.unit) { const f = find([{ rows: D.rows }]); if (f.head === D.head) D.cols = Object.assign({}, f.cols, D.cols); D.unit = counts(D); } /* a file kept by an older version, which did not know all columns */ } catch (e) { D = null; } L = null; return D; }
  function begin(sheets, file) { const f = find(sheets), s = sheets[f.sheet]; D = { id: Date.now().toString(36), file, at: new Date().toISOString(), rows: s ? s.rows : [], head: f.head, cols: f.cols, unit: '', how: '', left: [] }; D.unit = counts(D); L = null; return keep(); }
  const drop = () => { D = null; L = null; return keep(); }, set = o => { Object.assign(D, o); if (o.cols) D.unit = counts(D); if (!('noexp' in o)) L = null; return keep(); };
  const took = r => Stock.book('sheets').some(x => x.id === D.id + '-' + r), bulk = () => Stock.book('sheets').some(x => x.id === D.id);
  /* { ok, check, none, in, old, joined }: what is in the stock already is worked out from the shop itself, so Undo brings a line back here.
     The same medicine, pack, batch, expiry and MRP on two lines is one batch bought twice: one line with both quantities (joined = how many lines went into another). Without a batch number nobody can say that, so he is asked */
  function list() {
    if (!L) {
      const seen = new Map(); L = []; L.joined = 0; shop();
      for (let i = D.head + 1; i < D.rows.length; i++) {
        const r = line(D, i); if (!r) continue; if (r.st === 'ok' || r.st === 'check') {
          const k = key(r.d), f = seen.get(k); if (f && r.d.batch && !r.why.includes('qty') && r.why.join() === f.why.join()) { const p = Stock.per(f.d); let q = f.d.qty + r.d.qty, l = f.d.loose + r.d.loose; if (p) { q += Math.floor(l / p); l %= p; } if (q <= 99999) { f.d.qty = q; f.d.loose = l; f.n = (f.n || 1) + 1; L.joined++; continue; } }
          if (f) { r.st = 'check'; r.why.push('twice'); } else if (!r.why.includes('qty')) seen.set(k, r);
        } L.push(r);
      }
    }
    const o = { ok: [], check: [], none: [], in: [], old: [], gone: [], joined: L.joined }, b = bulk(), one = new Set(Stock.book('sheets').map(x => x.id)), left = new Set(D.left); L.forEach(r => { if (left.has(r.i)) return; if (D.noexp && r.st === 'check' && r.why.includes('noexp') && !one.has(D.id + '-' + r.i)) { o.gone.push(r); return; } if ((r.st === 'ok' && b) || one.has(D.id + '-' + r.i)) o.in.push(r); else o[r.st].push(r); }); return o;
  }
  const mark = (S, id, k) => { (S.sheets = S.sheets || []).push({ id, at: new Date().toISOString(), n: k }); }, into = (S, d) => { const x = Stock.receive(Object.assign(Stock.blank(), d, { how: D.how === 'set' ? 'set' : 'add' }), D.how === 'set' ? 'count' : 'add'); if (+d.rate > 0 && !(x.cost > 0)) x.cost = +d.rate; return x; };
  function accept() { const l = list().ok; const r = Stock.many(S => { l.forEach(x => into(S, x.d)); mark(S, D.id, l.length); }); return { n: l.length, kept: r.kept }; }
  function one(i, d) { const b = Stock.check(d); if (Object.keys(b).length) return { ok: false, bad: b }; const r = Stock.many(S => { into(S, d); mark(S, D.id + '-' + i, 1); }); return { ok: true, kept: r.kept }; }
  const leave = (i, on) => { D.left = D.left.filter(x => x !== i); if (on !== false) D.left.push(i); return keep(); };
  root.Sheet = { names: shop, rows, fault, find, heads, line, month, title, packOf, KEYS, load, begin, drop, set, list, accept, one, leave, took, get now() { return D; }, _: { inflate, put: d => { D = d; L = null; } } };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Sheet;
})(typeof window !== 'undefined' ? window : globalThis);
