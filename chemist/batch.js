/* The batch plan (owner, 23 Dec 2026, 10:19 to 10:28 AM: "batch number, expiry date, MRP, and brand name, quantity. These 5 factors decide our entire future stock projection"; "despite of batch number discrepancies, the quantity is shown in right"; "Yes, build this").
   1. what each batch did: came, sold, left. Counted from every change of stock, so came - sold - other = left, always.
   2. a different strip in hand than the app's batch: the bill has the real strip, the total goes down once, and a note is kept with the reason.
      why: 'bill' the distributor's bill was wrong (what is left of that batch is this batch too), 'early' it was sold earlier without a bill (only this quantity is exchanged), 'check' not sure.
   3. the weekly count: his shelf number beside the app's. A difference is a note to check; stock changes only when he says so.
   S.counts: { id, at, date, item, name, batch, app, shelf, state: 'right'|'check'|'done', to } */
(function (root) {
  'use strict';
  const Stock = root.Stock, n = Stock.norm, IN = { buy: 1, fix: 1, add: 1 };
  function rows(name) {
    const F = Stock.flow(), S = Stock.book('sales');
    return Stock.list().filter(x => n(x.name) === n(name)).map(x => {
      const f = F.filter(q => q.id === x.id), sum = p => f.filter(p).reduce((a, q) => a + q.d, 0), left = Stock.units(x), open = left - sum(() => true), came = open + sum(q => IN[q.k]), sold = -sum(q => q.k === 'sale' || q.k === 'back');
      const as = {}; S.forEach(s => s.lines.forEach(l => { if (l.real) l.from.filter(q => q.item === x.id && n(q.batch) !== n(x.batch)).forEach(q => { as[q.batch] = (as[q.batch] || 0) + q.units; }); }));
      return { id: x.id, name: x.name, strength: x.strength, batch: x.batch || '', exp: x.exp || '', mrp: x.mrp, per: Stock.per(x) || 1, came, sold, other: came - sold - left, left, as };
    }).sort((a, b) => (a.left > 0 ? 0 : 1) - (b.left > 0 ? 0 : 1) || ((a.exp || '9') < (b.exp || '9') ? -1 : 1));
  }
  const products = q => [...Stock.list(q).reduce((m, x) => { const k = n(x.name), o = m.get(k) || { name: x.name, strength: x.strength, left: 0, per: Stock.per(x) || 1, batches: 0, mixed: false }, p = Stock.per(x) || 1; if (p !== o.per) o.mixed = true; o.left += Stock.units(x); if (Stock.units(x) > 0) o.batches++; return m.set(k, o); }, new Map()).values()];

  /* the note of a different strip; called inside the saving of the bill */
  function swapped(S, s, d, x, units) {
    const w = { batch: x.batch || '', exp: x.exp || '', mrp: x.mrp }, buy = S.buys && S.buys.filter(b => b.lines.some(l => l.item === x.id)).pop(), R = d.real;
    if (R.why === 'bill') { x.swap = true; x.batch = R.batch; x.exp = R.exp; if (+R.mrp > 0) x.mrp = +R.mrp; }
    root.Rand.put(S, { kind: 'batch', text: d.name, fix: { why: R.why, item: x.id, units, per: Stock.per(x) || 1, was: w, now: { batch: R.batch, exp: R.exp, mrp: R.mrp }, bill: s.no || s.id, buy: buy ? { id: buy.id, who: buy.who, no: buy.no } : null } });
  }

  /* ---- the weekly count ---- */
  const all = () => Stock.book('counts'), days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5), last = () => all().map(c => c.date).sort().pop() || '';
  const began = () => String(Stock.flowFrom() || '').slice(0, 10);
  const due = () => { const l = last() || (root.Keep && root.Keep.own ? began() : ''); return !!l && Stock.list().some(x => Stock.units(x) > 0) && days(l, root.Sale.today()) >= 7; };
  /* not counted for the longest time first, then what sells most */
  function pick(k) { const at = {}, sold = {}; all().forEach(c => { at[c.item] = c.at; }); Stock.flow().forEach(f => { if (f.k === 'sale') sold[f.id] = (sold[f.id] || 0) - f.d; }); return Stock.list().filter(x => Stock.units(x) > 0).sort((a, b) => ((at[a.id] || '') < (at[b.id] || '') ? -1 : (at[a.id] || '') > (at[b.id] || '') ? 1 : 0) || (sold[b.id] || 0) - (sold[a.id] || 0)).slice(0, k || 5).map(x => x.id); }
  function count(id, packs, loose) {
    const x = Stock.get(id), p = x && (Stock.per(x) || 1), shelf = x ? packs * p + (loose || 0) : 0; if (!x || !Number.isInteger(packs) || packs < 0 || !Number.isInteger(loose || 0) || (loose || 0) < 0) return { ok: false }; const app = Stock.units(x), right = shelf === app;
    const { kept, r } = Stock.change(S => { const c = { id: 'K' + (S.nextCount = (S.nextCount || 0) + 1), at: new Date().toISOString(), date: root.Sale.today(), item: id, name: x.name, batch: x.batch || '', app, shelf, per: p, state: right ? 'right' : 'check' }; (S.counts = S.counts || []).push(c); if (S.counts.length > 2000) S.counts.shift(); if (!right) c.note = root.Rand.put(S, { kind: 'count', text: x.name, fix: { count: c.id, item: id, batch: x.batch || '', app, shelf, per: p } }).id; return c.id; }); return { ok: true, kept, ids: [r], right };
  }
  /* only when he says so: the stock is made what he counted. What was sold or came after the count stays counted */
  function correct(note) {
    const e = root.Rand.get(note); if (!e || e.kind !== 'count' || e.state !== 'check') return { ok: false }; const x = Stock.get(e.fix.item), to = x ? Stock.units(x) + e.fix.shelf - e.fix.app : -1; if (to < 0) return { ok: false };
    const { kept } = Stock.change(S => { const y = S.items.filter(q => q.id === e.fix.item)[0], was = y.qty; Stock.setUnits(y, to); Stock.note('count', y, was); S.rand.filter(q => q.id === note).forEach(q => { q.state = 'done'; q.to = 'stock'; if (Stock.touch) Stock.touch(q); }); S.counts.filter(c => c.id === e.fix.count).forEach(c => { c.state = 'done'; c.to = to; }); }); return { ok: true, kept, ids: [e.fix.item] };
  }
  root.Batch = { rows, products, swapped, due, pick, count, correct, last, counts: all }; if (typeof module !== 'undefined' && module.exports) module.exports = root.Batch;
})(typeof window !== 'undefined' ? window : globalThis);
