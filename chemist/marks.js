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
  /* not sold for so many months: from the last sale of that medicine, or the day it came if never sold; "keep" rests it for 3 months */
  const lastSale = x => Stock.list().filter(i => Stock.norm(i.name) === Stock.norm(x.name)).reduce((a, i) => (i.sold && i.sold > a ? i.sold : a), '');
  const moved = x => lastSale(x) || x.since || x.at || '';
  const ago = n => { const d = new Date(); d.setMonth(d.getMonth() - n); return d.toISOString(); };
  const slow = n => Stock.list().filter(x => has(x) && moved(x) <= ago(n) && !(x.keep && x.keep > ago(3))).sort((a, b) => (moved(a) < moved(b) ? -1 : 1));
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
  root.Marks = { worth, expiry, slow, moved, lastSale, mark, list, total: l => r2(l.reduce((a, x) => a + (x.value == null ? worth(x) : x.value), 0)) };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Marks;
})(typeof window !== 'undefined' ? window : globalThis);
