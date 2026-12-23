/* Many purchase bills in one go (owner, 22 Dec 2026, 6:13 PM: "if 50 bills are taken photos totally ... make sure no bill is missed ... adding another external number like 1 to 50").
   The paper bills carry a number, 1 to 50, by pen or by our printed numbers ("CB 12 Y"). The app reads every photo and says: which number did not come, which came twice, which do not add up, which lines are not clear.
   Nothing here touches the stock. A bill goes in only when he accepts it, through Purchase.save, the same door as a single bill. A bill with any doubt waits as a whole.
   Kept on this phone beside the shop, not inside it: the photos are large, and Undo must not take back the reading. */
(function (root) {
  'use strict';
  const Stock = root.Stock, n = Stock.norm, NAME = root.Keep && root.Keep.own ? 'pile' : 'pile-sample', STEPS = ['name', 'pack', 'qty', 'rate', 'mrp', 'exp', 'batch'], MOST = 100;
  let D = null, told = () => { };
  const empty = v => v === '' || v == null || Number.isNaN(v), keep = o => (root.Keep && root.Keep.putAll ? root.Keep.putAll(Object.assign({ [NAME]: D && JSON.stringify(D) }, o)) : Promise.resolve());
  async function load() { if (D) return D; try { D = JSON.parse(await root.Keep.get(NAME) || 'null'); } catch (e) { D = null; } return D; }
  const pic = async (k, small) => { try { const b = await root.Keep.get(NAME + (small ? '-t-' : '-p-') + k); return b && typeof b === 'object' ? b : null; } catch (e) { return null; } };
  const names = l => Object.assign({}, ...l.map(e => ({ [NAME + '-p-' + e.k]: null, [NAME + '-t-' + e.k]: null })));
  /* a new pile; the photos of the one before leave the phone */
  async function begin(want) { const old = D ? D.list : []; D = { id: Date.now().toString(36), want, at: new Date().toISOString(), next: 1, none: [], list: [] }; await keep(names(old)); return D; }
  async function end() { const old = D ? D.list : []; D = null; await keep(names(old)); }
  /* no: the number he was asked to photograph; without it the order of the photos tells, until something better is known */
  async function add(photo, small, no) { const e = { k: D.next++, no: no || 0, sure: !!no, st: 'new' }; D.list.push(e); if (no) D.none = D.none.filter(x => x !== no); number(); await keep({ [NAME + '-p-' + e.k]: photo, [NAME + '-t-' + e.k]: small }); return e; }
  const get = k => D && D.list.filter(e => e.k === k)[0], live = () => (D ? D.list.filter(e => !e.left && !e.of) : []);
  /* photos whose number is not known follow the one before them. So one correction moves all that come after it, and the gap shows */
  function number() { let cur = 0; D.list.forEach(e => { if (e.of || e.left) return; if (e.sure) cur = e.no; else e.no = ++cur; }); }
  /* unread numbers are settled when they fill the gap between two known ones exactly: 6, ?, 8 */
  function unsure() {
    if (D.numbers) return false; const l = live(); let last = 0, open = 0, known = 0; if (!l.some(e => !e.sure)) return false;
    for (const e of l) { if (!e.sure) { open++; continue; } if (open && e.no - last - 1 !== open) return true; last = e.no; open = 0; known++; } return !known || (open > 0 && last + open !== D.want);
  }
  /* our printed number on the paper: CB 12 T. The letter is worked out from the number, so a 3 read in place of an 8 is noticed and not believed */
  const letter = no => 'AEHKLMNPRTUXY'[no % 13], stamp = no => 'CB ' + no + ' ' + letter(no);
  function printed(page, want) {
    const like = s => { const m = /^C[B8E]\W*([\dOQIL|SBZ]{1,3})\W*([A-Z])(?![A-Z\d])/i.exec(s) || /^C[B8E]\W*([\dOQIL|SBZ]{1,3})([A-Z])(?![A-Z\d])/i.exec(s); if (!m) return 0; const no = +m[1].toUpperCase().replace(/[OQ]/g, '0').replace(/[IL|]/g, '1').replace(/S/g, '5').replace(/B/g, '8').replace(/Z/g, '2'); return no >= 1 && no <= want && letter(no) === m[2].toUpperCase() ? no : 0; };
    for (const l of (page.words && page.words[0] && Array.isArray(page.words[0]) ? page.words : (page.looks || [page]).map(q => [].concat(...(q.lines || []).map(x => x.words || []))))) for (const w of l) {
      if (!/^C[B8E]/i.test(w.t)) continue; const hh = w.y1 - w.y0 || w.h, mid = (w.y0 + w.y1) / 2, right = l.filter(x => x !== w && x.x0 >= w.x1 - hh * .3 && x.x0 < w.x1 + hh * 6 && Math.abs((x.y0 + x.y1) / 2 - mid) < hh * .6).sort((a, b) => a.x0 - b.x0).slice(0, 3), no = like([w, ...right].map(x => x.t).join(' ')); if (no) return no;
    }
    return 0;
  }
  /* what Reader gave: { pages } or one page. lines and the bill's own details, as for a single bill */
  async function took(k, got, small, no) {
    const e = get(k); if (!e) return; const list = got ? got.pages || [got] : []; let lines = [], meta = Object.assign({ ask: {} }, root.Purchase.HEAD);
    list.forEach(p => { const l = Stock.fromPhoto(p); if (!Stock.billish(p, l)) return; lines = lines.concat(l); meta = head(meta, root.Purchase.head(p)); });
    if (!e.sure) { const v = no || list.map(p => printed(p, D.want)).filter(Boolean)[0]; if (v) { e.no = v; e.sure = true; e.how = 'read'; } }
    lines.forEach(d => { d.photo = 0; }); e.lines = lines; e.meta = meta; e.st = lines.length ? 'read' : 'fail'; number(); await keep(small ? { [NAME + '-t-' + k]: small } : null); told();
  }
  function head(a, b) { const m = Object.assign({}, a, { ask: Object.assign({}, a.ask) }); Object.keys(root.Purchase.HEAD).forEach(k => { if (!empty(b[k]) && (empty(m[k]) || (k === 'total' && b[k] > m[k]))) { m[k] = b[k]; if (b.ask && b.ask[k]) m.ask[k] = true; else delete m.ask[k]; } }); if (b.far) m.far = true; return m; }
  /* a bill with its other pages */
  function whole(e) { let lines = (e.lines || []).slice(), meta = e.meta || Object.assign({ ask: {} }, root.Purchase.HEAD); D.list.filter(x => x.of === e.k).forEach((x, i) => { lines = lines.concat((x.lines || []).map(d => Object.assign({}, d, { photo: i + 1 }))); meta = head(meta, x.meta || {}); }); return { lines, meta, photos: [e, ...D.list.filter(x => x.of === e.k)] }; }
  const saved = e => { const b = e.buy && root.Purchase.get(e.buy); return b && b.at === e.at ? b : null; }; /* taken back with Undo: it waits here again */
  /* the distributor is known when his GST number, or his name as printed, is on a bill that was saved before */
  function seller(m) { const b = Stock.book('buys'), g = m.gstin && b.filter(x => x.tax && x.tax.gstin === m.gstin).pop(), w = g || (m.who && b.filter(x => n(x.who) === n(m.who)).pop()); return w ? w.who : ''; }
  const sign = l => l.map(d => (+d.qty || 0) + 'x' + (+d.rate || 0)).sort().join('|');
  function same(a, b) { const x = a.meta, y = b.meta, who = !n(x.who) || !n(y.who) || n(x.who) === n(y.who) || (x.gstin && x.gstin === y.gstin); if (n(x.no) && n(x.no) === n(y.no) && who) return true; return !!x.date && x.date === y.date && +x.total > 0 && +x.total === +y.total && a.lines.length > 0 && sign(a.lines) === sign(b.lines); }
  /* what is not clear in this bill: lines = [{ i, name, keys }], head = the names of the boxes above, odd = does not add up */
  function doubts(w) {
    const m = w.meta, lines = w.lines.map((d, i) => { const bad = root.Purchase.check(d); return { i: i + 1, name: d.name, keys: STEPS.filter(k => d.ask[k] || empty(d[k]) || bad[k]).concat(+d.rate > 0 && +d.mrp > 0 && +d.rate > +d.mrp ? ['over'] : []) }; }).filter(x => x.keys.length);
    const head = ['no', 'date', 'total', 'gst'].filter(k => m.ask[k] || (k !== 'gst' && empty(m[k]))); if (!seller(m)) head.push('who'); const odd = !!m.far || root.Purchase.odd(w.lines, m); return { lines, head: odd ? head.filter(k => k !== 'total') : head, odd };
  }
  /* wait, fail, left, in (in stock), twice, number (two papers with one number, or more than he said), check, ok */
  function judge() {
    const out = [], before = []; if (!D) return out;
    live().forEach(e => {
      const r = { e, k: e.k, no: e.no, st: 'ok', doubt: null }; out.push(r); if (saved(e)) { r.st = 'in'; before.push([e, whole(e)]); return; } if (e.st === 'new') { r.st = 'wait'; return; }
      const again = before.filter(b => b[0].no === e.no)[0]; if (e.st === 'fail') { r.st = 'fail'; if (again) r.no2 = again[0].k; return; }
      const w = whole(e), twin = before.filter(b => same(b[1], w))[0], old = !twin && root.Purchase.twice(w.meta, w.lines); before.push([e, w]); r.w = w; r.doubt = doubts(w);
      if (twin || old) { r.st = 'twice'; r.twin = twin ? twin[0].k : 0; r.old = old || null; } else if (!unsure() && (again || e.no > D.want)) { r.st = 'number'; r.no2 = again ? again[0].k : 0; }
      else if (r.doubt.lines.length || r.doubt.head.length || r.doubt.odd) r.st = 'check';
    }); return out;
  }
  function report() {
    const l = judge(), of = (...s) => l.filter(r => s.includes(r.st)), here = new Set(D.list.filter(e => !e.of).map(e => e.no)), miss = []; for (let i = 1; i <= D.want; i++) if (!here.has(i) && !D.none.includes(i)) miss.push(i);
    return { all: l, want: D.want, came: l.length, wait: of('wait'), ok: of('ok'), check: of('check', 'fail'), twice: of('twice', 'number'), in: of('in'), miss, unsure: unsure() };
  }
  const next = () => D && D.list.filter(e => e.st === 'new' && !e.left)[0];
  const set = (k, no) => { const e = get(k); e.no = no; e.sure = true; number(); return keep(); }, sure = () => { D.numbers = true; return keep(); };
  const leave = (k, on) => { const e = get(k); e.left = on !== false; D.list.forEach(x => { if (x.of === k) x.left = e.left; }); number(); return keep(); }, page = (k, of) => { get(k).of = of; number(); return keep(); };
  const none = no => { D.none.push(no); return keep(); };
  /* saved from the correction list */
  const done = (k, id) => { const e = get(k), b = root.Purchase.get(id); if (!e || !b) return Promise.resolve(); e.buy = id; e.at = b.at; e.left = false; return keep(); };
  /* only bills without any doubt, all of them one step for Undo */
  function accept() {
    const l = report().ok; let count = 0; const g = Stock.group(() => l.forEach(r => { const m = Object.assign({}, r.w.meta, { who: seller(r.w.meta) }), x = root.Purchase.save(r.w.lines, m); if (x.ok) { count++; r.e.buy = x.ids[0]; r.e.at = root.Purchase.get(x.ids[0]).at; } })); keep(); return { n: count, kept: g.kept };
  }
  /* 1, 2, 3, 7 -> 1-3, 7 */
  function short(l) { const o = []; [...new Set(l)].sort((a, b) => a - b).forEach(v => { const z = o[o.length - 1]; if (z && z[1] === v - 1) z[1] = v; else o.push([v, v]); }); return o.map(z => (z[0] === z[1] ? z[0] : z[0] + (z[1] === z[0] + 1 ? ', ' : '-') + z[1])).join(', '); }
  root.Pile = { MOST, load, begin, end, add, get, took, whole, judge, report, next, set, sure, leave, page, none, done, accept, short, pic, printed, stamp, seller, get now() { return D; }, on: f => { told = f; }, _: { put: d => { D = d; } } };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Pile;
})(typeof window !== 'undefined' ? window : globalThis);
