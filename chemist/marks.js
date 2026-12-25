/* Marks on stock (functions 5 and 6): what he decided for a medicine. Same saved data, in the list named "marks".
   A mark: { id, item, name, strength, pack, batch, exp, qty, loose, value, kind: 'return'|'discount'|'discard'|'keep'|'clear'|'first'|'review'|'fill', pct, why: 'expiry'|'slow', at } */
(function (root) {
  'use strict';
  const Stock = root.Stock, r2 = v => Math.round(v * 100) / 100;
  const worth = x => (x.mrp === '' ? 0 : r2(Stock.units(x) * x.mrp / (Stock.per(x) || 1)));
  const has = x => Stock.units(x) > 0;
  const byDate = (a, b) => ((a.exp || '9') < (b.exp || '9') ? -1 : (a.exp || '9') > (b.exp || '9') ? 1 : a.name.localeCompare(b.name));
  /* expired | soon (this month and the next 3) | missing | all */
  const expiry = kind => Stock.list().filter(x => has(x) && (kind === 'all' || Stock.state(x.exp) === (kind === 'missing' ? 'none' : kind))).sort(byDate);
  /* still good, but over within n months; 0 = this month */
  const lastOf = n => { const d = new Date(root.Sale.today() + 'T12:00:00Z'); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); }, till = n => { const z = lastOf(n); return expiry('all').filter(x => x.exp && Stock.state(x.exp) !== 'expired' && x.exp <= z); };
  /* Non-moving = in stock, and that medicine (any batch, same name) was not purchased for so many months: the chemist has stopped ordering it (the owner's rule, 25 Dec 2026; before, it was counted from the last sale).
     The day of the last purchase comes from the purchase bills, or from `bought` on a line of stock (a purchase list brought in). The day a stock file was put in is never a purchase: without a purchase day the medicine is not counted, only told as not known. "keep" rests it for 3 months */
  const n = s => Stock.norm(s), lastSale = x => Stock.named(x.name).reduce((a, i) => (i.sold && i.sold > a ? i.sold : a), '');
  const ago = k => { const d = new Date(); d.setMonth(d.getMonth() - k); return d.toISOString(); };
  let days = null, from = null, many = -1, rows = null;
  const buys = () => { const B = Stock.book('buys'), l = Stock.list(); const now = (Stock.turn ? Stock.turn() : 0) + '|' + (root.Old ? root.Old.turn() : 0); if (from === B && many === B.length && rows === l.length && days && days.at === now) return days; const m = new Map(), put = (w, d) => { if (!d) return; const k = n(w); if (!(m.get(k) >= d)) m.set(k, d); }; B.forEach(b => b.lines.forEach(z => put(z.name, (b.date || b.at || '').slice(0, 10)))); l.forEach(x => put(x.name, (x.bought || (root.Keep && root.Keep.own ? '' : x.since) || '').slice(0, 10))); /* only in the sample shop the day it came stands for the purchase */ from = B; many = B.length; rows = l.length; if (root.Old) root.Old.each((x, k) => { if (x.b && !(m.get(k) >= x.b)) m.set(k, x.b); }); /* the old billing program's purchases */ m.at = now; return (days = m); };
  const bought = x => buys().get(n(x.name)) || '';
  const slow = k => { const a = ago(k).slice(0, 10), z = ago(3), D = buys(), day = x => D.get(n(x.name)) || ''; return Stock.list().filter(x => has(x) && day(x) && day(x) <= a && !(x.keep && x.keep > z)).sort((p, q) => (day(p) < day(q) ? -1 : day(p) > day(q) ? 1 : 0)); };
  const undated = () => { const D = buys(); return Stock.list().filter(x => has(x) && !D.has(n(x.name))); };
  /* return, discard and clear take it out of stock; discount and keep leave it there */
  /* units = how much of it (tablets, or packs when there are no tablets); left out = all of it. A part for discount becomes a row of its own */
  function mark(id, kind, why, pct, units, to) {
    const x = Stock.get(id); if (!x) return { ok: false }; const all = Stock.units(x), u = units == null ? all : +units, part = u !== all;
    if (part && (!['return', 'discard', 'clear', 'discount'].includes(kind) || !Number.isInteger(u) || u < 1 || u > all)) return { ok: false, why: 'Not more than what is there' };
    if (kind === 'discount' && (Stock.state(x.exp) === 'expired' || !(pct > 0 && pct < 100))) return { ok: false, why: 'Expired medicine cannot be sold' };
    if (kind === 'fill' && !/^20\d\d-(0[1-9]|1[0-2])$/.test(pct || '')) return { ok: false };
    if ((kind === 'first' || kind === 'keep') && why === 'expiry' && Stock.state(x.exp) === 'expired') return { ok: false, why: 'Expired medicine cannot be sold' };
    const { kept, r } = Stock.change(S => {
      let i = S.items.filter(q => q.id === id)[0]; const was = i.qty;
      if (part) { const own = i; i = Object.assign({}, own, { id: 'M' + S.next++ }); Stock.setUnits(i, u); Stock.setUnits(own, all - u); if (kind === 'discount') { S.items.push(i); Stock.note('split', own, was); } else Stock.note(kind, own, was); }
      const m = { id: 'K' + (S.nextMark = (S.nextMark || 0) + 1), item: part && kind === 'discount' ? i.id : id, name: i.name, strength: i.strength, pack: i.pack, batch: i.batch || '', exp: i.exp || '', qty: i.qty, loose: i.loose || 0, value: worth(i), kind, pct: kind === 'discount' ? pct : 0, why, at: new Date().toISOString() };
      (S.marks = S.marks || []).push(m);
      if (kind === 'return' && to && root.Dist) root.Dist.make(S, m, Object.assign({}, i, { id }), to); /* waits for that distributor's answer */
      if (why === 'expiry') i.mk = kind;
      if (kind === 'discount') i.off = pct; else if (kind === 'keep') { if (why === 'slow') i.keep = m.at; } else if (kind === 'first') i.first = true; else if (kind === 'fill') { i.exp = pct; m.exp = pct; delete i.mk; } else if (kind !== 'review') { if (!part) { Stock.setUnits(i, 0); Stock.note(kind, i, was); } if (!part) S.items = S.items.filter(q => q.id !== id); }
      return m.id;
    });
    return { ok: true, kept, ids: [r] };
  }
  const list = (why, kinds) => Stock.book('marks').filter(m => (!why || m.why === why) && (!kinds || kinds.includes(m.kind))).sort((a, b) => (a.at < b.at ? 1 : -1));
  root.Marks = { worth, expiry, till, lastOf, slow, undated, bought, lastSale, mark, list, total: l => r2(l.reduce((a, x) => a + (x.value == null ? worth(x) : x.value), 0)) };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Marks;
})(typeof window !== 'undefined' ? window : globalThis);
