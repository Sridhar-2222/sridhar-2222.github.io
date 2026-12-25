/* Accounts rules (function 9). Totals always come from the saved sales, bills and purchases.
   He adds only: S.pays: { id, date, at, kind: 'expense'|'in'|'out', what, ref, amount, by: 'cash'|'upi' } and S.closes: { date, at, open, should, count, diff, sign } */
(function (root) {
  'use strict';
  const Stock = root.Stock, r2 = v => Math.round(v * 100) / 100, add = (l, f) => r2(l.reduce((a, x) => a + f(x), 0));
  const pays = () => Stock.book('pays'), sales = () => Stock.book('sales'), buys = () => Stock.book('buys'), closes = () => Stock.book('closes'), backs = () => Stock.book('backs');
  const money = v => { v = String(v == null ? '' : v).replace(/[,₹\s]/g, ''); return /^\d+(\.\d{1,2})?$/.test(v) ? +v : null; };
  /* what the sold medicines cost; null for one whose buying price is not known */
  const cost = s => { let c = 0; const gone = []; s.lines.forEach(l => l.from.forEach(f => { if (f.cost == null) gone.push({ item: f.item, name: l.name, pack: f.pack }); else c += f.cost * f.units; })); return { cost: r2(c), gone }; };
  const paidBy = s => s.pay || 'cash';
  /* everything between two dates, both included */
  function sums(a, b) {
    b = b || a; const inside = x => x.date >= a && x.date <= b, S = sales().filter(inside), B = buys().filter(x => { const d = x.at ? local(x.at) : x.date; return d >= a && d <= b; }), P = pays().filter(inside), R = backs().filter(inside), gave = by => add(R.filter(x => x.by === by), x => x.total - x.cut), k = (kind, by) => add(P.filter(p => p.kind === kind && (!by || p.by === by)), p => p.amount), by = w => add(S.filter(s => paidBy(s) === w), s => s.total);
    /* medicines put back in stock are not a cost any more; ones thrown away stay a cost */
    const c = S.map(cost), gone = [], home = [], bk = R.filter(x => x.fit).reduce((a, x) => a + x.lines.reduce((v, q) => { const s = sales().filter(z => z.id === x.sale)[0], f = s.lines[q.i].from[q.j]; if (f.cost == null) home.push({ item: f.item, name: s.lines[q.i].name, pack: f.pack, u: q.units, s: s.id }); return v + (f.cost || 0) * q.units; }, 0), 0);
    /* price not known: asked only when some of it is really sold in these days */
    const open = {}; S.forEach(s => s.lines.forEach(l => l.from.forEach(f => { if (f.cost == null) { const o = open[f.item] = open[f.item] || { item: f.item, name: l.name, pack: f.pack, u: 0 }; o.u += f.units; } }))); home.forEach(g => { const o = open[g.item] = open[g.item] || { item: g.item, name: g.name, pack: g.pack, u: 0 }; o.u -= g.u; }); Object.values(open).forEach(o => { if (o.u !== 0) gone.push({ item: o.item, name: o.name, pack: o.pack }); });
    const o = { sales: add(S, s => s.total), buys: add(B, x => x.total), expense: k('expense'), got: k('in'), paid: k('out'), cash: by('cash'), upi: by('upi'), credit: by('credit'), nSales: S.length, nBuys: B.length, back: add(R, x => x.total), taken: add(credits().filter(inside), u => u.amount), list: { taken: credits().filter(inside), back: R, sales: S, buys: B, expense: P.filter(p => p.kind === 'expense'), got: P.filter(p => p.kind === 'in'), paid: P.filter(p => p.kind === 'out') }, gone };
    o.net = r2(o.sales - o.back); o.cost = r2(add(c, x => x.cost) - bk); o.profit = gone.length ? null : r2(o.net - o.cost - o.expense);
    o.list.quick = root.Rand ? root.Rand.open(a, b) : []; o.quick = add(o.list.quick, x => x.amount); /* quick bills without their proper bill yet: cash in the box, not in the sales */
    o.cashIn = r2(o.cash + o.quick + k('in', 'cash')); o.cashOut = r2(k('expense', 'cash') + k('out', 'cash') + gave('cash')); o.upiNet = r2(o.upi - gave('upi') + k('in', 'upi') - k('expense', 'upi') - k('out', 'upi'));
    o.wrong = S.filter(s => Math.abs(add(s.lines, l => l.amount) - (s.off || 0) + (s.round || 0) - s.total) > 0.01); return o;
  }
  /* money the distributors took off for returned goods */
  const credits = () => Stock.book('drets').reduce((a, g) => a.concat((g.used || []).map(u => Object.assign({ who: g.who, no: g.no, name: g.name }, u))), []);
  const local = iso => { const d = new Date(iso), p = v => ('0' + v).slice(-2); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
  function pay(kind, what, amount, by, ref) {
    const m = money(amount); if (!(m > 0) || !['cash', 'upi'].includes(by) || (kind === 'expense' ? !/[^\s\d]{2}/.test(what || '') : !due(kind).some(d => d.ref === ref && m <= d.left + 0.001))) return { ok: false };
    const { kept, r } = Stock.change(S => { const x = { id: 'E' + (S.nextPay = (S.nextPay || 0) + 1), date: root.Sale.today(), at: new Date().toISOString(), kind, what: String(what || '').trim(), ref: ref || '', amount: m, by }; (S.pays = S.pays || []).push(x); return x.id; }); return { ok: true, kept, ids: [r] };
  }
  /* 'in' = customers who still owe, 'out' = distributors still to be paid; oldest first */
  function due(kind) {
    const src = kind === 'in' ? sales().filter(s => s.pay === 'credit').concat(root.Rand ? root.Rand.credits().map(x => ({ id: x.id, who: x.who, no: '', date: x.date, total: x.amount })) : []) : buys(), /* a credit he wrote in Random bills is due like one of a bill */ paid = new Map(), cut = new Map(), put = (m, k, v) => m.set(k, (m.get(k) || 0) + v); pays().forEach(p => { if (p.kind === kind) put(paid, p.ref, p.amount); }); if (kind === 'in') backs().forEach(b => put(cut, b.sale, b.cut));
    return src.map(x => ({ ref: x.id, who: x.who || '', no: x.no || '', date: x.date, total: x.total, left: r2(x.total - (paid.get(x.id) || 0) - (kind === 'in' ? cut.get(x.id) || 0 : root.Dist ? root.Dist.creditOn(x.id) : 0)) })).filter(d => d.left > 0.004).sort((a, b) => (a.date < b.date ? -1 : 1));
  }
  /* when a distributor must be paid: the days he gives (S.terms: { who, days }), or a day of its own for one bill (S.payby: { ref, date }). Nothing is guessed: with neither, payby is '' */
  const plus = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }, gap = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);
  const term = who => { const x = Stock.book('terms').filter(q => Stock.norm(q.who) === Stock.norm(who))[0]; return x ? x.days : null; };
  function toPay() {
    const now = root.Sale.today();
    return due('out').map(d => { const own = Stock.book('payby').filter(q => q.ref === d.ref)[0], n = d.who ? term(d.who) : null, by = own ? own.date : n === null ? '' : plus(d.date, n); return Object.assign(d, { payby: by, left_days: by ? gap(now, by) : null }); }).sort((a, b) => (!a.payby - !b.payby) || (a.payby < b.payby ? -1 : a.payby > b.payby ? 1 : 0));
  }
  function setTerm(who, days) { if (!/^\d{1,3}$/.test(String(days)) || !String(who || '').trim()) return { ok: false }; const { kept } = Stock.change(S => { S.terms = (S.terms || []).filter(q => Stock.norm(q.who) !== Stock.norm(who)).concat({ who, days: +days }); }); return { ok: true, kept }; }
  function setPayBy(ref, date) { if (!/^\d{4}-\d\d-\d\d$/.test(date || '')) return { ok: false }; const { kept } = Stock.change(S => { S.payby = (S.payby || []).filter(q => q.ref !== ref).concat({ ref, date }); }); return { ok: true, kept }; }
  const paidOn = (kind, ref) => add(pays().filter(p => p.kind === kind && p.ref === ref), p => p.amount);
  /* a wrong expense or payment is corrected, never rubbed out: the old value stays with it. amount 0 = cancelled */
  function fix(id, v) {
    const x = pays().filter(p => p.id === id)[0]; if (!x || x.off || !/[^\s\d]{2}/.test(v.why || '')) return { ok: false };
    const drop = v.drop === true, m = drop ? 0 : money(v.amount), what = x.kind === 'expense' && !drop ? String(v.what || '').trim() : x.what, by = drop ? x.by : v.by; if (!drop && (!(m > 0) || !['cash', 'upi'].includes(by) || !/[^\s\d]{2}/.test(what))) return { ok: false };
    if (x.kind !== 'expense' && !drop) { const d = due(x.kind).filter(q => q.ref === x.ref)[0]; if (m > (d ? d.left : 0) + x.amount + 0.001) return { ok: false, why: 'This is more than what is due' }; }
    if (!drop && m === x.amount && by === x.by && what === x.what) return { ok: true, same: true, ids: [id] };
    const { kept } = Stock.change(S => { const y = S.pays.filter(p => p.id === id)[0], at = new Date().toISOString(); if (Stock.touch) Stock.touch(y); (y.was = y.was || []).push({ at, why: v.why.trim(), what: y.what, amount: y.amount, by: y.by }); Object.assign(y, { what, amount: m, by }); if (drop) y.off = at; }); return { ok: true, kept, ids: [id] };
  }
  const owed = kind => add(due(kind), d => d.left);
  /* the price of one pack, for stock that came before the app knew it; also fills the sales already made from it */
  function setCost(item, price) {
    const m = money(price); if (!(m > 0)) return { ok: false };
    const { kept } = Stock.change(S => { const x = S.items.filter(i => i.id === item)[0]; if (x) x.cost = m; (S.sales || []).forEach(s => s.lines.forEach(l => l.from.forEach(f => { if (f.item === item && f.cost == null) { f.cost = m / (Stock.per({ pack: f.pack }) || 1); if (Stock.touch) Stock.touch(s); } }))); }); return { ok: true, kept };
  }
  /* a salary is an expense with a mark of its own, so it is counted once */
  const isPay = p => p.kind === 'expense' && (p.ref === 'salary' || /salar|\bwages?\b|జీతం|जीत|वेतन|तनख|تنخواہ/i.test(p.what)), paidTo = p => (p.ref === 'salary' ? p.what.replace(/^Salary: /, '') : p.what);
  function salary(who, amount, by) { who = String(who || '').trim(); return /[^\s\d]{2}/.test(who) ? pay('expense', 'Salary: ' + who, amount, by, 'salary') : { ok: false }; }
  const staff = () => [...new Map(pays().filter(p => p.ref === 'salary' && !p.off).reverse().map(p => [Stock.norm(paidTo(p)), paidTo(p)])).values()];
  /* what is really left: sales less returns, less what the sold medicines cost, less expenses, less salaries */
  function real(a, b) { const s = sums(a, b), sal = add(s.list.expense.filter(isPay), p => p.amount); return { net: s.net, back: s.back, sales: s.sales, nSales: s.nSales, cost: s.cost, salary: sal, expense: r2(s.expense - sal), left: s.profit, gone: s.gone, quick: s.quick, pays: s.list.expense.filter(isPay), other: s.list.expense.filter(p => !isPay(p)) }; }
  const sign = d => { const s = sums(d); return [s.sales, s.nSales, s.cashIn, s.cashOut, s.upiNet].concat(s.back ? [s.back] : []).join('|'); };
  const last = d => closes().filter(c => c.date < d).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
  /* cash that should be in the drawer */
  function should(d, open) { const s = sums(d); return r2((+open || 0) + s.cashIn - s.cashOut); }
  function close(d, open, count) {
    const o = money(open), c = money(count); if (o === null || c === null) return { ok: false }; const w = should(d, o);
    const { kept } = Stock.change(S => { S.closes = (S.closes || []).filter(x => x.date !== d).concat({ date: d, at: new Date().toISOString(), open: o, should: w, count: c, diff: r2(c - w), sign: sign(d) }); }); return { ok: true, kept, ids: [d] };
  }
  const closed = d => { const c = closes().filter(x => x.date === d)[0]; return c ? Object.assign({ changed: c.sign !== sign(d) }, c) : null; };
  /* the days of a month that have anything in them, newest first */
  function days(month) { const o = new Set(); [...sales(), ...pays(), ...backs(), ...credits(), ...closes()].forEach(x => { if (x.date.startsWith(month)) o.add(x.date); }); buys().forEach(b => { const d = local(b.at); if (d.startsWith(month)) o.add(d); }); return [...o].sort().reverse(); }
  root.Acc = { isPay, paidTo, salary, staff, real, term, toPay, setTerm, setPayBy, credits, paidOn, fix, get: id => pays().filter(p => p.id === id)[0], money, sums, pay, due, owed, setCost, last, should, close, closed, days, local, cost };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Acc;
})(typeof window !== 'undefined' ? window : globalThis);
