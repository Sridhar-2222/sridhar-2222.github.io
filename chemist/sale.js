/* Sale rules (function 4, and the bills of function 7). Same saved data as stock, in the list named "sales".
   A sale: { id, date, at, total, lines: [{ name, strength, qty, unit: 'loose'|'pack', amount, from: [{ item, units, batch, exp, mrp, pack }] }] } */
(function (root) {
  'use strict';
  const Stock = root.Stock, n = Stock.norm, r2 = v => Math.round(v * 100) / 100, pad = v => ('0' + v).slice(-2);
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const alike = (a, b) => !a || !b || n(a) === n(b);
  /* batches he may sell, first to expire first; expired ones never; no expiry written goes last */
  /* pick = the batch he chose himself on Make bill: then only that one, never another in its place */
  const picked = d => { const x = d.pick && Stock.get(d.pick); return !d.pick || (x && n(x.name) !== n(d.name)) ? '' : d.pick; };
  const batches = (d, pick = picked(d)) => Stock.list().filter(x => (!pick || x.id === pick) && n(x.name) === n(d.name) && alike(x.strength, d.strength) && Stock.state(x.exp) !== 'expired' && Stock.units(x) > 0).sort((a, b) => (!!a.first !== !!b.first ? (a.first ? -1 : 1) : (a.exp || '9') !== (b.exp || '9') ? ((a.exp || '9') < (b.exp || '9') ? -1 : 1) : !!b.off - !!a.off)); /* one he marked "Sell first" goes before the others */
  const loose = d => batches(d).some(x => Stock.per(x));
  /* where each line comes from, counting the lines above it too: {from, amount, short, left} */
  function plan(list) {
    const used = {};
    return list.map(d => {
      /* written by hand on Make bill (owner, 23 Dec 2026, 9:13 AM: "without grabbing it from purchase invoice"): the bill has his own words, and no stock is touched */
      if (d.hand) { const w = d.hand, p = Stock.per(w) || 1, u = (+d.qty || 0) * (d.unit === 'loose' ? 1 : p), full = r2((+w.mrp || 0) / p * u), a = r2(full * (1 - (+w.disc || 0) / 100)); /* the discount is this product's own */ return { from: u > 0 ? [{ item: 'H:' + n(d.name), units: u, batch: w.batch || '', exp: w.exp || '', mrp: w.mrp, pack: w.pack || '' }] : [], amount: a, cap: +w.mrp > 0 ? full : null, short: 0, left: { qty: 0, loose: 0 }, none: false }; }
      /* another strip in his hand than the app's batch (batch.js): the bill has that strip's batch, expiry and MRP, the quantity goes out of the app's batch */
      if (d.real) { const x = Stock.get(d.pick), R = d.real, p = x ? Stock.per(x) || 1 : 1, unit = d.unit === 'loose' ? 1 : p, want = +d.qty || 0, free = x && n(x.name) === n(d.name) ? Math.max(0, Stock.units(x) - (used[x.id] || 0)) : 0, can = Math.min(want, Math.floor(free / unit)), u = can * unit, full = r2((+R.mrp || 0) / p * u); if (x) used[x.id] = (used[x.id] || 0) + u; return { from: u > 0 ? [{ item: x.id, units: u, batch: R.batch, exp: R.exp, mrp: +R.mrp, pack: x.pack }] : [], amount: r2(full * (1 - (+d.disc || 0) / 100)), cap: full, short: want - can, left: { qty: Math.floor((free - u) / p), loose: (free - u) % p }, none: !x }; }
      const bs = batches(d), want = +d.qty || 0, from = []; let need = want, amount = 0, cap = 0, priced = true;
      bs.forEach(x => {
        const p = Stock.per(x) || 1, unit = d.unit === 'loose' ? 1 : p, free = Stock.units(x) - (used[x.id] || 0), can = Math.min(need, Math.floor(free / unit));
        if (need > 0 && can > 0) { const u = can * unit; used[x.id] = (used[x.id] || 0) + u; need -= can; if (x.mrp === '') priced = false; else cap += (x.mrp / p) * u; amount += x.mrp === '' ? 0 : (x.mrp / p) * u * (1 - (d.disc === '' || d.disc == null ? x.off || 0 : +d.disc) / 100); /* a marked discount applies by itself, unless he chose one for this product */ from.push({ item: x.id, units: u, batch: x.batch || '', exp: x.exp || '', mrp: x.mrp, pack: x.pack }); }
      });
      const left = bs.reduce((a, x) => { const u = Stock.units(x) - (used[x.id] || 0), p = Stock.per(x); return { qty: a.qty + (p ? Math.floor(u / p) : u), loose: a.loose + (p ? u % p : 0) }; }, { qty: 0, loose: 0 });
      return { from, amount: r2(amount), cap: priced ? r2(cap) : null, short: need, left, none: !bs.length };
    });
  }
  /* the name as it is in stock, when only one medicine fits what was typed or read */
  function settle(d, typedIn) {
    const all = Stock.list(), m = /^(.*\D)\s(\d{1,4})$/.exec(d.name);
    /* "dolo 10" is ten Dolo, not a medicine called Dolo 10. But "levipil 500" is a medicine of our list: 500 is its strength, never a quantity */
    if (typedIn && m && d.qty === '' && !Stock.known(d.name) && !all.some(x => n(x.name) === n(d.name))) { d.name = m[1]; d.qty = +m[2]; }
    const exact = all.some(x => n(x.name) === n(d.name));
    if (!exact && n(d.name).length >= 3) { const f = [...new Set(all.filter(x => n(x.name).startsWith(n(d.name))).map(x => x.name))]; if (f.length === 1) { d.name = f[0]; delete d.ask.name; d.strength = ''; } }
    if (exact || all.some(x => x.name === d.name)) { const x = all.filter(x => n(x.name) === n(d.name))[0]; d.name = x.name; d.strength = x.strength; delete d.ask.strength; }
    if (d.qty === '' && typedIn && /^\d+ (tablets|capsules)$/.test(d.pack)) { d.qty = parseInt(d.pack, 10); d.unit = 'loose'; }
    if (!d.unit) d.unit = d.qty !== '' && loose(d) ? 'loose' : 'pack';
    if (d.unit === 'loose' && !loose(d)) d.unit = 'pack';
    const x = Stock.blank(); ['name', 'strength', 'qty', 'unit'].forEach(k => { x[k] = d[k]; }); ['name', 'qty'].forEach(k => { if (d.ask[k]) x.ask[k] = true; }); x.amount = ''; return x;
  }
  /* fills the amount from MRP until he types his own */
  function auto(d, k, list) {
    if (k === 'amount') { d.own = d.amount !== ''; if (d.own) return false; }
    if (d.own) return false; const p = plan(list)[list.indexOf(d)], a = p && +d.qty > 0 && !p.short ? p.amount : ''; if (d.amount === a) return false; d.amount = a; return true;
  }
  function check(d, edit, list) {
    const b = {}, q = +d.qty; if (!/[a-z]{2}/i.test(d.name || '')) b.name = true; if (d.qty === '' || !Number.isInteger(q) || q < 1) b.qty = true;
    const p = plan(list || [d])[(list || [d]).indexOf(d)]; if (p.none) b.name = true; else if (p.short || (d.hand && Stock.state(d.hand.exp) === 'expired') || (d.real && Stock.state(d.real.exp) === 'expired')) b.qty = true;
    if (!(+d.amount > 0) || (p.cap !== null && !p.short && +d.amount > p.cap + 0.01)) b.amount = true; /* never above MRP */ return b;
  }
  /* patient and doctor, asked when a medicine is a special drug; kept on the first line of the list */
  const rxOf = (list, h) => { const x = Object.assign({}, (list.filter(d => d.rx)[0] || {}).rx); if (!x.patient && h && h.who) x.patient = h.who; return x; };
  /* put a checked sale into S; extra = customer details for a bill */
  function post(S, list, extra) {
    const p = plan(list), s = Object.assign({ id: 'B' + (S.nextSale = (S.nextSale || 0) + 1), date: today(), at: new Date().toISOString() }, extra);
    s.lines = list.map((d, i) => ({ before: S.items.filter(x => n(x.name) === n(d.name)).reduce((a, x) => (x.sold && x.sold > a ? x.sold : a), ''), name: d.name.trim(), strength: d.strength || '', co: Stock.maker(d.name), qty: +d.qty, unit: d.unit, amount: r2(+d.amount), ...(d.mk ? { mk: true } : {}), ...(d.real ? { real: { why: d.real.why, was: (Stock.get(d.pick) || {}).batch || '' } } : {}), ...(d.hand ? Object.assign({ hand: true }, +d.hand.disc > 0 ? { disc: +d.hand.disc } : {}) : Object.assign(picked(d) ? { pick: true } : {}, +d.disc > 0 && !d.own ? { disc: +d.disc } : {})), from: p[i].from.map(f => { const x = S.items.filter(q => q.id === f.item)[0]; return Object.assign({}, f, { cost: x && x.cost > 0 ? x.cost / (Stock.per(x) || 1) : null }); }) }));
    if (!s.tax && root.Gst) s.tax = root.Gst.sum(s.lines, { date: s.date });
    s.total = s.total == null ? r2(s.lines.reduce((a, l) => a + l.amount, 0)) : s.total;
    p.forEach((l, i) => !list[i].hand && l.from.forEach(f => { const x = S.items.filter(i => i.id === f.item)[0], was = x.qty; Stock.setUnits(x, Stock.units(x) - f.units); Stock.note('sale', x, was); if (list[i].real) root.Batch.swapped(S, s, list[i], x, f.units); S.items.forEach(i => { if (n(i.name) === n(x.name)) i.sold = s.at; }); }));
    (S.sales = S.sales || []).push(s); if (root.Reg) root.Reg.write(S, s, rxOf(list, s)); if (root.Orders) root.Orders.onBill(S, s); return s.id;
  }
  function save(list) {
    const bad = list.map(d => check(d, false, list)); if (!list.length || bad.some(b => Object.keys(b).length)) { const w = plan(list); return { ok: false, bad, why: w.some(x => x.none) ? 'Not in stock' : w.some(x => x.short) ? 'Not enough in stock' : bad.some(b => b.amount) && list.every(d => +d.amount > 0) ? 'More than MRP' : '' }; }
    const g = root.Reg && root.Reg.gate(list, rxOf(list)); if (g) return g;
    const { kept, r } = Stock.change(S => post(S, list)); return { ok: true, kept, ids: [r] };
  }
  const all = () => Stock.book('sales');
  const list = q => { q = n(q); return all().filter(s => !q || s.lines.some(l => n(l.name).includes(q)) || n((s.who || '') + (s.no || '')).includes(q) || (s.code && n(s.code) === q)).sort((a, b) => (a.at < b.at ? 1 : -1)); };
  root.Sale = { rxOf, batches, plan, auto, check, post, save, list, loose, settle, today, get: id => all().filter(s => s.id === id)[0], day: d => r2(all().filter(s => s.date === d).reduce((a, s) => a + s.total, 0) - Stock.book('backs').filter(b => b.date === d).reduce((a, b) => a + b.total, 0)),
    fromText: s => Stock.fromText(s).map(d => settle(d, true)), fromPhoto: p => Stock.fromPhoto(p).map(d => settle(d, false)) };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Sale;
})(typeof window !== 'undefined' ? window : globalThis);
