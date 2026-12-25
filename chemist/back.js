/* Customer returns and cancelled bills (correction to functions 4, 7, 8, 9, 10 and 12). The saved bill is never changed: a return is a new record beside it, dated today.
   S.backs: { id, no: 'CN/26-27/0001' (a GST credit note) or 'R/26-27/0001', sale, bill, who, date, at, kind: 'return'|'cancel', why, fit, by: 'cash'|'upi'|'', total, cut, lines: [{ i, j, units, amount }] }
   tax = the GST taken back, made from the bill's own copy (gst.js), with at = line of the bill. i, j = line of the sale and batch of that line; cut = taken off what a credit customer owes, the rest (total - cut) is money given back */
(function (root) {
  'use strict';
  const Stock = root.Stock, Sale = root.Sale, n = Stock.norm, r2 = v => Math.round(v * 100) / 100, add = (l, f) => r2(l.reduce((a, x) => a + f(x), 0));
  const all = () => Stock.book('backs'), of = id => all().filter(b => b.sale === id), get = id => all().filter(b => b.id === id)[0];
  const per = f => Stock.per({ pack: f.pack }) || 1;
  /* every batch of every line, with what the customer still has */
  function rows(s) {
    const bs = of(s.id), o = [];
    s.lines.forEach((l, i) => {
      const w = f => f.units * (f.mrp === '' || f.mrp == null ? 1 : f.mrp / per(f)), tot = l.from.reduce((a, f) => a + w(f), 0) || 1;
      l.from.forEach((f, j) => { const back = bs.reduce((a, b) => a + b.lines.filter(x => x.i === i && x.j === j).reduce((c, x) => c + x.units, 0), 0); o.push({ i, j, hand: !!l.hand && !l.met, name: l.name, strength: l.strength, batch: f.batch, exp: f.exp, pack: f.pack, per: per(f), units: f.units, back, left: f.units - back, worth: l.amount * w(f) / tot }); });
    });
    return o;
  }
  const back = s => add(of(s.id), b => b.total), net = s => r2(s.total - back(s));
  /* '' | 'part' | 'return' | 'cancel' */
  function state(s) { const bs = of(s.id); if (!bs.length) return ''; if (rows(s).some(r => r.left > 0)) return 'part'; return bs.some(b => b.kind === 'cancel') ? 'cancel' : 'return'; }
  /* money for what comes back: its share of what he really paid. The last of it gives exactly what remains */
  function money(s, picks) {
    const rs = rows(s), base = rs.reduce((a, r) => a + r.worth, 0) || 1, P = picks.map(p => ({ r: rs.filter(r => r.i === p.i && r.j === p.j)[0], units: +p.units })), rest = net(s);
    if (!P.length || P.some(p => !p.r || !Number.isInteger(p.units) || p.units < 1 || p.units > p.r.left) || new Set(P.map(p => p.r)).size !== P.length) return null;
    const share = p => p.r.worth * p.units / p.r.units * s.total / base, whole = rs.every(r => r.left === ((P.filter(p => p.r === r)[0] || { units: 0 }).units)), raw = P.reduce((a, p) => a + share(p), 0);
    const total = whole ? rest : Math.min(rest, Math.round(raw) || r2(raw)), due = s.pay === 'credit' ? (root.Acc.due('in').filter(d => d.ref === s.id)[0] || { left: 0 }).left : 0, cut = r2(Math.min(total, due));
    let sum = 0; const lines = P.map((p, k) => { const a = k === P.length - 1 ? r2(total - sum) : r2(total * share(p) / (raw || 1)); sum = r2(sum + a); return { i: p.r.i, j: p.r.j, units: p.units, amount: a }; });
    return { total, cut, give: r2(total - cut), lines, whole };
  }
  /* the row the goods go back to: the same one, else the same batch, else that batch is opened again */
  function place(S, l, f) {
    let x = S.items.filter(i => i.id === f.item)[0]; if (x && (Stock.per(x) || 1) === per(f) && ((!l.real && !x.swap) || (n(x.batch) === n(f.batch) && (x.exp || '') === (f.exp || '')))) return x; /* a strip that was not the app's batch comes back as its own batch */
    const d = { name: l.name, strength: l.strength, pack: f.pack || '', batch: f.batch || '', exp: f.exp || '', mrp: f.mrp }; x = Stock.same(d); if (x) return x;
    x = Object.assign({ id: 'M' + S.next++, since: new Date().toISOString(), at: '', qty: 0 }, d); S.items.push(x); return x;
  }
  /* the GST that comes back: each line's share of what the bill had; the last of a line gives exactly what is left, so a bill returned in full comes to nothing */
  function taxOf(s, m) {
    if (!root.Gst) return null; const T = root.Gst.tax(s), rs = rows(s), had = of(s.id).filter(b => b.tax).reduce((a, b) => a.concat(b.tax.lines), []), KS = ['net', 'taxable', 'c', 's', 'i'];
    const lines = [...new Set(m.lines.map(q => q.i))].map(at => {
      const l = T.lines[at], P = m.lines.filter(q => q.i === at), R = rs.filter(r => r.i === at), left = {}; KS.forEach(k => { left[k] = r2(l[k] - had.filter(x => x.at === at).reduce((a, x) => a + x[k], 0)); });
      if (R.every(r => r.left === P.filter(q => q.j === r.j).reduce((a, q) => a + q.units, 0))) return Object.assign({ at, hsn: l.hsn, rate: l.rate }, left);
      const net = Math.min(left.net, r2(l.net * P.reduce((a, q) => { const r = R.filter(x => x.j === q.j)[0]; return a + r.worth * q.units / r.units; }, 0) / (s.lines[at].amount || 1))); return Object.assign({ at, hsn: l.hsn, rate: l.rate, net }, root.Gst.split(net, l.rate, T.inter), { fresh: true });
    });
    if (lines.every(l => l.fresh) && T.kind === 'regular') root.Gst.once(lines, T.inter); lines.forEach(l => { delete l.fresh; });
    return Object.assign({ kind: T.kind, pos: T.pos, inter: T.inter, gstin: T.gstin || '', lines, round: r2(m.total - lines.reduce((a, l) => a + l.net, 0)) }, root.Gst.total(lines));
  }
  function save(id, picks, o) {
    const s = Sale.get(id), m = s && money(s, picks); if (!m || (m.give > 0 && !['cash', 'upi'].includes(o.by)) || (o.kind === 'cancel' && !m.whole)) return { ok: false };
    const { kept, r } = Stock.change(S => {
      const at = new Date().toISOString(), k = S.nextBack = (S.nextBack || 0) + 1, b = { id: 'RT' + k, no: root.Gst ? root.Gst.number(S, root.Gst.tax(s).kind === 'regular' ? 'CN' : 'R', Sale.today()) : 'R-' + k, tax: taxOf(s, m), sale: id, bill: s.no || '', who: s.who || '', date: Sale.today(), at, kind: o.kind === 'cancel' ? 'cancel' : 'return', why: String(o.why || '').trim(), fit: o.fit !== false && m.lines.some(q => !s.lines[q.i].hand || s.lines[q.i].met), /* written by hand: it never came from the stock, so it does not go back to it */ by: m.give > 0 ? o.by : '', total: m.total, cut: m.cut, lines: m.lines };
      (S.backs = S.backs || []).push(b);
      if (b.fit) b.lines.filter(q => !s.lines[q.i].hand || s.lines[q.i].met).forEach(q => { const l = s.lines[q.i], f = l.from[q.j], x = place(S, l, f), was = x.qty, u = Stock.units(x); if (f.cost != null) x.cost = u > 0 && x.cost > 0 ? Math.round((x.cost * u + f.cost * per(f) * q.units) / (u + q.units) * 10000) / 10000 : r2(f.cost * per(f)); Stock.setUnits(x, u + q.units); Stock.note('back', x, was); });
      const left = rows(s), gone = s.lines.map((l, i) => left.every(r => r.i !== i || r.left === 0));
      /* the register line is not rubbed out: cancelled, or with the returned quantity beside it */
      const seen = {}; (S.reg || []).filter(g => g.sale === id).forEach(g => { const nm = n(g.name), nth = seen[nm] = (seen[nm] || 0) + 1, i = s.lines.map((l, z) => z).filter(z => n(s.lines[z].name) === nm)[nth - 1], u = b.lines.filter(q => q.i === i).reduce((a, q) => a + q.units, 0); if (!u) return; if (Stock.touch) Stock.touch(g); if (b.kind === 'cancel') g.off = at; else (g.back = g.back || []).push({ at, no: b.no, units: u, per: per(s.lines[i].from[0]) }); });
      /* last sold: as if the returned medicine was never sold */
      s.lines.forEach((l, i) => { if (!gone[i]) return; const nm = n(l.name), T = S.sales.filter(q => q.lines.some(z => n(z.name) === nm)), live = T.filter(q => rows(q).some(z => n(z.name) === nm && z.left > 0)).map(q => q.at).sort().pop(), first = T.slice().sort((a, c) => (a.at < c.at ? -1 : 1))[0].lines.filter(z => n(z.name) === nm)[0]; S.items.forEach(x => { if (n(x.name) === nm) x.sold = live || first.before || ''; }); });
      /* a refill this bill had closed is open again, unless a newer one is there */
      (S.refills || []).forEach(x => { if (x.bill !== id || x.state !== 'given') return; const i = s.lines.findIndex(l => n(l.name) === n(x.name)); if (i < 0 || !gone[i] || S.refills.some(y => y !== x && y.state === 'open' && root.Orders.one(y, x) && n(y.name) === n(x.name))) return; x.state = 'open'; delete x.done; delete x.bill; });
      return b.id;
    });
    return { ok: true, kept, ids: [r] };
  }
  const everything = s => rows(s).filter(r => r.left > 0).map(r => ({ i: r.i, j: r.j, units: r.left }));
  const cancel = (id, o) => { const s = Sale.get(id); return s ? save(id, everything(s), Object.assign({}, o, { kind: 'cancel', fit: true })) : { ok: false }; };
  root.Back = { all, of, get, rows, net, back, state, money, save, cancel, everything, gone: (s, i) => rows(s).every(r => r.i !== i || r.left === 0) };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Back;
})(typeof window !== 'undefined' ? window : globalThis);
