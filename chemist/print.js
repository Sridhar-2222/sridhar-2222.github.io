/* Printing rules (part of functions 7 and 11). One Print button for a saved bill or invoice; the bill itself is never touched, so nothing is lost when a printer is off.
   A web page cannot know if the paper came out. So the app asks, and keeps only what the person said.
   Kept apart from the stock (own key), so that Undo of a bill still works: { id, key, kind: 'bill'|'inv', ref, no, who, at, paper: 'a4'|'80'|'58', way: 'print'|'pdf', copy, state: 'asked'|'yes'|'no'|'pdf' } */
(function (root) {
  'use strict';
  const KEY = root.Keep ? root.Keep.key('chemist.prints') : 'chemist.prints', PAPER = 'chemist.paper', MAX = 1000;
  const store = { get: k => { try { return root.localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { root.localStorage.setItem(k, v); return true; } catch (e) { return false; } } };
  let mem = null; const read = () => { try { const l = JSON.parse(store.get(KEY) || 'null'); if (Array.isArray(l)) return l; } catch (e) { } return mem || []; }, write = l => { mem = l.slice(-MAX); return store.set(KEY, JSON.stringify(mem)); };
  /* rolls: width of the paper, of the part the head can reach (mm), and its dots (203 dpi) */
  const SIZES = { a4: { w: 210, name: 'A4' }, 80: { w: 80, in: 72, dots: 576, name: '80 mm' }, 58: { w: 58, in: 48, dots: 384, name: '58 mm' }, own: { name: 'Own size' } };
  const paper = v => { if (v && SIZES[v]) store.set(PAPER, v); const p = store.get(PAPER); return SIZES[p] ? p : ''; };
  /* ---- settings: kept on this phone ---- */
  const SETS = 'chemist.printset', DEF = { w: 100, h: 150, turn: 'up', edge: 'mid', size: 100, copies: 1, quality: 'mid', dark: 'mid', per: 1, fit: 'whole' }, EDGE = { low: 5, mid: 10, high: 20 };
  const PICK = { turn: ['up', 'side'], edge: ['low', 'mid', 'high'], size: [80, 100, 120, 140], quality: ['low', 'mid', 'high'], dark: ['low', 'mid', 'high'], per: [1, 2, 4, 6, 9], fit: ['whole', 'fill', 'real'] };
  const good = (k, v) => (PICK[k] ? PICK[k].includes(v) : Number.isFinite(v) && (k === 'copies' ? Number.isInteger(v) && v >= 1 && v <= 9 : k === 'w' ? v >= 30 && v <= 330 : k === 'h' ? v === 0 || (v >= 30 && v <= 500) : false));
  function settings(patch) {
    let o = {}; try { o = JSON.parse(store.get(SETS) || '{}') || {}; } catch (e) { } const s = Object.assign({}, DEF); Object.keys(DEF).forEach(k => { if (good(k, o[k])) s[k] = o[k]; });
    if (patch) { Object.keys(patch).forEach(k => { if (k in DEF && good(k, patch[k])) s[k] = patch[k]; }); store.set(SETS, JSON.stringify(s)); } s.paper = (patch && patch.paper ? paper(patch.paper) : paper()); return s;
  }
  /* the page these settings make, in mm. h = 0: a roll, as long as the bill. A direct printer always uses its own roll */
  function page(s, printer) {
    const p = printer && printer.paper ? printer.paper : s.paper || 'a4', z = SIZES[p]; if (z.dots) return { name: z.name, w: z.w, h: 0, in: z.in, side: (z.w - z.in) / 2, top: 4, dots: z.dots, narrow: true };
    let w = p === 'own' ? s.w : 210, h = p === 'own' ? s.h : 297; if (h && s.turn === 'side') [w, h] = [h, w]; const e = Math.min(EDGE[s.edge], Math.round(Math.min(w, h || w) / 10));
    return { name: p === 'own' ? w + ' x ' + (h || '…') + ' mm' : 'A4', w, h, in: w - 2 * e, side: e, top: e, dots: 0, narrow: w - 2 * e < 150 };
  }
  /* ---- printers the person added. Without one, the phone's own print screen is used ---- */
  const LIST = 'chemist.printers', USE = 'chemist.printer';
  const printers = () => { try { const l = JSON.parse(store.get(LIST) || '[]'); return Array.isArray(l) ? l.filter(x => x && x.id && SIZES[x.paper] && (SIZES[x.paper].dots || x.way === 'desk')) : []; } catch (e) { return []; } };
  const chosen = () => printers().filter(x => x.id === store.get(USE))[0] || null;
  const choose = id => { store.set(USE, id || ''); return chosen(); };
  function keep(p) { const l = printers(), old = l.filter(x => (p.id ? x.id === p.id : x.way === p.way && (p.addr ? x.addr === p.addr : x.name === p.name)))[0], n = Object.assign({ id: 'W' + (l.reduce((a, x) => Math.max(a, +x.id.slice(1)), 0) + 1) }, old, p, old ? { id: old.id } : {}); store.set(LIST, JSON.stringify(old ? l.map(x => (x === old ? n : x)) : l.concat(n))); choose(n.id); return n; }
  function drop(id) { store.set(LIST, JSON.stringify(printers().filter(x => x.id !== id))); if (store.get(USE) === id) choose(''); }
  const of = key => read().filter(x => x.key === key), last = l => l[l.length - 1];
  /* 'asked': no answer yet; 'yes': came out at least once; 'none': never, or it did not come out */
  const state = key => { const l = of(key).filter(x => x.way === 'print'), z = last(l); return z && z.state === 'asked' ? 'asked' : l.some(x => x.state === 'yes') ? 'yes' : 'none'; };
  const came = key => last(of(key).filter(x => x.state === 'yes')), open = key => last(of(key).filter(x => x.state === 'asked'));
  function log(doc, size, way, via) {
    const l = read(), at = new Date().toISOString(), r = { id: 'R' + ((last(l) ? +last(l).id.slice(1) : 0) + 1), key: doc.key, kind: doc.kind, ref: doc.ref, no: doc.no, who: doc.who || '', at, paper: size, way, copy: l.filter(x => x.key === doc.key && x.state === 'yes').length, state: way === 'pdf' ? 'pdf' : 'asked' }; if (via) r.via = via;
    write(l.concat(r)); return r;
  }
  function answer(id, s) { const l = read(), x = l.filter(y => y.id === id)[0]; if (!x || x.state !== 'asked' || !['yes', 'no'].includes(s)) return false; x.state = s; write(l); return true; }
  /* bills whose paper was asked for and is not known to have come; a PDF made afterwards settles it */
  const waiting = () => [...new Set(read().filter(x => x.kind === 'bill' || x.kind === 'quick').map(x => x.key))].map(k => last(of(k))).filter(z => z.way === 'print' && !z.left && state(z.key) !== 'yes').reverse();
  const leave = (ids, on) => { const l = read(); l.forEach(x => { if (ids.includes(x.id)) { if (on) x.left = true; else delete x.left; } }); write(l); };
  const list = kind => read().filter(x => !kind || x.kind === kind).reverse();
  /* where to cut a long bill: after a whole line, never through one. ends = where each line ends, all in one unit */
  function cuts(ends, total, page) { const o = [0]; let from = 0; while (total - from > page + 0.5) { const fit = ends.filter(e => e > from + 1 && e <= from + page), to = fit.length ? fit[fit.length - 1] : from + page; o.push(to); from = to; } o.push(total); return o; }
  /* the smallest PDF there is: one picture for each page. pages = [{ jpg: Uint8Array, px: [w, h], mm: [w, h], box: [x, y, w, h] in mm from the top left }] */
  function pdf(pages) {
    const enc = new TextEncoder(), parts = [], at = []; let n = 0; const put = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); n += b.length; }, pt = v => (v * 72 / 25.4).toFixed(2), obj = (i, ...b) => { at[i] = n; put(i + ' 0 obj\n'); b.forEach(put); put('\nendobj\n'); };
    put('%PDF-1.4\n'); put(new Uint8Array([37, 226, 227, 207, 211, 10])); obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, '<</Type/Pages/Count ' + pages.length + '/Kids[' + pages.map((p, i) => 3 + i * 3 + ' 0 R').join(' ') + ']>>');
    pages.forEach((p, i) => {
      const k = 3 + i * 3, [x, y, w, h] = p.box, c = 'q ' + pt(w) + ' 0 0 ' + pt(h) + ' ' + pt(x) + ' ' + pt(p.mm[1] - y - h) + ' cm /P Do Q';
      obj(k, '<</Type/Page/Parent 2 0 R/MediaBox[0 0 ' + pt(p.mm[0]) + ' ' + pt(p.mm[1]) + ']/Resources<</XObject<</P ' + (k + 2) + ' 0 R>>>>/Contents ' + (k + 1) + ' 0 R>>'); obj(k + 1, '<</Length ' + c.length + '>>stream\n' + c + '\nendstream');
      obj(k + 2, '<</Type/XObject/Subtype/Image/Width ' + p.px[0] + '/Height ' + p.px[1] + '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ' + p.jpg.length + '>>stream\n', p.jpg, '\nendstream');
    });
    const x = n, m = at.length; put('xref\n0 ' + m + '\n0000000000 65535 f \n' + at.slice(1).map(v => String(v).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer<</Size ' + m + '/Root 1 0 R>>\nstartxref\n' + x + '\n%%EOF\n');
    const out = new Uint8Array(n); let q = 0; parts.forEach(b => { out.set(b, q); q += b.length; }); return out;
  }
  /* ---- many files in one ZIP, as they are ---- */
  const TAB = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; } return t; })();
  const crc = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = TAB[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const join = l => { const o = new Uint8Array(l.reduce((a, b) => a + b.length, 0)); let q = 0; l.forEach(b => { o.set(b, q); q += b.length; }); return o; };
  function zip(files, when) {
    const d = when || new Date(), time = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, date = (d.getFullYear() - 1980) << 9 | (d.getMonth() + 1) << 5 | d.getDate(), enc = new TextEncoder(), out = [], dir = []; let at = 0;
    const num = l => { const b = new Uint8Array(l.reduce((a, x) => a + x[1], 0)), v = new DataView(b.buffer); let q = 0; l.forEach(([x, n]) => { n === 4 ? v.setUint32(q, x, true) : v.setUint16(q, x, true); q += n; }); return b; };
    files.forEach(f => { const nm = enc.encode(f.name), c = crc(f.bytes), n = f.bytes.length, core = [[20, 2], [0x800, 2], [0, 2], [time, 2], [date, 2], [c, 4], [n, 4], [n, 4], [nm.length, 2], [0, 2]], head = num([[0x04034b50, 4], ...core]); out.push(head, nm, f.bytes); dir.push(num([[0x02014b50, 4], [20, 2], ...core, [0, 2], [0, 2], [0, 2], [0, 4], [at, 4]]), nm); at += head.length + nm.length + n; });
    const size = dir.reduce((a, b) => a + b.length, 0); return join([...out, ...dir, num([[0x06054b50, 4], [0, 2], [0, 2], [files.length, 2], [files.length, 2], [size, 4], [at, 4], [0, 2]])]);
  }
  /* ---- thermal printers: the page as black dots, so that Telugu prints on every make ---- */
  const LIMIT = { low: 105, mid: 150, high: 200 }, LIFT = { low: 1.35, mid: 1, high: 0.75 };
  /* rgba picture -> one bit for each dot. A photo is made of scattered dots, a bill has clean edges */
  function dots(px, w, h, photo, dark) {
    const line = Math.ceil(w / 8), bits = new Uint8Array(line * h), g = new Float32Array(w * h); for (let i = 0, j = 0; i < g.length; i++, j += 4) { const a = px[j + 3] / 255; g[i] = 255 - a * (255 - (0.299 * px[j] + 0.587 * px[j + 1] + 0.114 * px[j + 2])); }
    if (photo) for (let i = 0; i < g.length; i++) g[i] = 255 * Math.pow(g[i] / 255, 1 / LIFT[dark || 'mid']);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, on = g[i] < (photo ? 128 : LIMIT[dark || 'mid']); if (on) bits[y * line + (x >> 3)] |= 128 >> (x & 7);
      if (photo) { const e = (g[i] - (on ? 0 : 255)) / 16; if (x + 1 < w) g[i + 1] += e * 7; if (y + 1 < h) { if (x) g[i + w - 1] += e * 3; g[i + w] += e * 5; if (x + 1 < w) g[i + w + 1] += e; } }
    } return { w, h, line, bits };
  }
  /* ESC/POS: start, the picture in bands (empty paper is only moved, not sent), feed, cut */
  /* three pairs of bytes inside a picture can be taken for a live command (state, start again, open the drawer): one dot more makes them harmless */
  const calm = b => { for (let i = 0; i + 1 < b.length; i++) if (b[i] === 16 && (b[i + 1] === 4 || b[i + 1] === 5 || b[i + 1] === 20)) b[i + 1] |= 2; return b; };
  function escpos(pages, copies, cut) {
    const out = []; for (let c = 0; c < (copies || 1); c++) {
      out.push(new Uint8Array([27, 64]));
      pages.forEach(p => {
        const blank = y => { for (let i = y * p.line; i < (y + 1) * p.line; i++) if (p.bits[i]) return false; return true; };
        let y = 0; while (y < p.h) { let e = y; if (blank(y)) { while (e < p.h && blank(e)) e++; if (e - y >= 24 || e === p.h) { let n = e - y; while (n > 0) { const k = Math.min(n, 255); out.push(new Uint8Array([27, 74, k])); n -= k; } y = e; continue; } } e = Math.min(p.h, y + 128); for (let k = y + 1; k + 24 < e; k++) { let z = 0; while (z < 24 && blank(k + z)) z++; if (z === 24) { e = k; break; } } const n = e - y; out.push(new Uint8Array([29, 118, 48, 0, p.line & 255, p.line >> 8, n & 255, n >> 8]), calm(p.bits.slice(y * p.line, e * p.line))); y = e; }
      }); out.push(new Uint8Array([27, 100, 4])); if (cut) out.push(new Uint8Array([29, 86, 66, 0]));
    } return join(out);
  }
  /* reads such bytes back as paper: the sample printer, and the tests. Anything it does not know is an error, never skipped */
  function paperOf(b) {
    const strips = []; let i = 0, line = 0, cuts = 0, starts = 0; const move = n => strips.push({ n }); while (i < b.length) {
      const a = b[i], c = b[i + 1]; if (a === 0) i++; else if (a === 27 && c === 64) { starts++; i += 2; } else if (a === 27 && c === 74) { move(b[i + 2]); i += 3; } else if (a === 27 && c === 100) { move(b[i + 2] * 30); i += 3; } else if (a === 29 && c === 86 && b[i + 2] === 66) { cuts++; i += 4; }
      else if (a === 29 && c === 118 && b[i + 2] === 48) { const l = b[i + 4] + b[i + 5] * 256, n = b[i + 6] + b[i + 7] * 256; if (i + 8 + l * n > b.length) throw new Error('short'); line = Math.max(line, l); strips.push({ n, l, d: b.subarray(i + 8, i + 8 + l * n) }); i += 8 + l * n; } else throw new Error('unknown ' + a + ' ' + c + ' at ' + i);
    } const h = strips.reduce((a, s) => a + s.n, 0), bits = new Uint8Array(line * h); let y = 0; strips.forEach(s => { if (s.d) for (let k = 0; k < s.n; k++) bits.set(s.d.subarray(k * s.l, (k + 1) * s.l), (y + k) * line); y += s.n; }); return { w: line * 8, h, line, bits, cuts, starts };
  }
  root.Print = { waiting, leave, DEF, PICK, good, settings, page, printers, chosen, choose, keep, drop, zip, crc, dots, escpos, paperOf, SIZES, store, paper, of, state, came, open, log, answer, list, cuts, pdf };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Print;
})(typeof window !== 'undefined' ? window : globalThis);
