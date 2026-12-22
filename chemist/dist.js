/* The distributor's side, and what it changes at the chemist's. Same saved data.
   Everything the distributor's page shows comes from the functions that take "me" (his agency name). They give copies with only his own things.
   S.dbills: { id, no, who, date, total, order, lines, at, state: 'sent'|'accepted'|'refused'|'back', why, buy }   bill he sent; enters stock only by the chemist's own Accept
   S.drets:  { id, no, who, date, at, name, strength, pack, batch, exp, mrp, cost, units, value, item, bill, state: 'sent'|'agreed'|'refused'|'done'|'stock'|'thrown', amount, why, used: [{ id, ref, amount, date }] } */
(function (root) {
  'use strict';
  const Stock = root.Stock, n = Stock.norm, r2 = v => Math.round(v * 100) / 100, add = (l, f) => r2(l.reduce((a, x) => a + f(x), 0)), now = () => new Date().toISOString(), today = () => root.Sale.today();
  const okText = v => /[^\s\d]{2}/.test(v || ''), mine = (me, x) => !!n(me) && n(x.who) === n(me), copy = x => JSON.parse(JSON.stringify(x)), pick = (x, ks) => { const o = {}; ks.forEach(k => { if (x[k] !== undefined) o[k] = copy(x[k]); }); return o; };
  const orders = () => Stock.book('orders'), sent = () => Stock.book('dbills'), rets = () => Stock.book('drets'), buys = () => Stock.book('buys');
  const newest = (a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0), one = (l, id) => l.filter(x => x.id === id)[0];

  /* ---- 1. orders ---- */
  const seeOrder = o => Object.assign(pick(o, ['id', 'no', 'date', 'state']), { lines: o.lines.map(l => pick(l, ['name', 'strength', 'qty', 'got'])), billed: sent().some(b => b.order === o.id && (b.state === 'sent' || b.state === 'accepted')) });
  const myOrders = me => orders().filter(o => mine(me, o)).sort(newest).map(seeOrder);
  const myOrder = (me, id) => myOrders(me).filter(o => o.id === id)[0];
  function answer(me, id, got) { const o = myOrder(me, id); return !o || o.billed ? { ok: false } : root.Orders.answer(id, got); }

  /* ---- 2. bills ---- */
  /* what the shop accepted may differ from what he sent; he sees both */
  function seeBill(b) {
    const o = pick(b, ['id', 'no', 'date', 'total', 'state', 'why', 'lines', 'order', 'at']), p = b.buy && one(buys(), b.buy), key = l => JSON.stringify(l.map(x => [n(x.name), x.qty, +x.free || 0]));
    if (p) { o.took = { total: p.total, lines: p.lines.map(l => pick(l, ['name', 'qty', 'free'])) }; o.differs = Math.abs(p.total - b.total) > 0.004 || key(p.lines) !== key(b.lines); } return o;
  }
  const myBills = (me, q) => sent().filter(b => mine(me, b) && (!n(q || '') || n(b.no + b.lines.map(l => l.name).join(' ')).includes(n(q)))).sort(newest).map(seeBill);
  const myBill = (me, id) => myBills(me).filter(b => b.id === id)[0];
  /* the same checks as a purchase bill, and his own number only once */
  function checkHead(h, list) { const b = root.Purchase.checkHead(h, list); if (!String(h.no || '').trim()) b.no = true; return b; }
  const again = (me, h) => !!n(h.no) && (sent().some(b => mine(me, b) && ['sent', 'accepted'].includes(b.state) && n(b.no) === n(h.no)) || buys().some(b => mine(me, b) && n(b.no) === n(h.no)));
  function sendBill(me, list, h) {
    const bad = list.map(root.Purchase.check), hb = checkHead(h, list); if (!okText(me) || !list.length || Object.keys(hb).length || bad.some(b => Object.keys(b).length)) return { ok: false, bad, head: hb };
    if (again(me, h)) return { ok: false, bad, head: { no: true }, why: 'This bill number is already sent' };
    const v = x => (x === '' || x == null ? '' : +x);
    const { kept, r } = Stock.change(S => {
      const k = S.nextDbill = (S.nextDbill || 0) + 1, o = h.order && one(S.orders || [], h.order);
      (S.dbills = S.dbills || []).push({ id: 'D' + k, no: String(h.no).trim(), who: me.trim(), date: h.date, total: h.total === '' ? root.Purchase.sum(list) : +h.total, order: o && mine(me, o) ? o.id : '', at: now(), state: 'sent', why: '', lines: list.map(d => ({ name: d.name.trim(), strength: d.strength || '', pack: d.pack || '', batch: d.batch || '', exp: d.exp || '', qty: +d.qty, free: v(d.free), rate: v(d.rate), mrp: v(d.mrp) })) }); return 'D' + k;
    }); return { ok: true, kept, ids: [r] };
  }
  function takeBack(me, id) { const b = myBill(me, id); if (!b || b.state !== 'sent') return { ok: false }; const { kept } = Stock.change(S => { one(S.dbills, id).state = 'back'; }); return { ok: true, kept, ids: [id] }; }
  /* a new bill from an order: pack, price and MRP as on his own last bill for that medicine; batch and expiry are always asked */
  function fromOrder(me, id) {
    const o = myOrder(me, id); if (!o) return []; const old = myBills(me).reduce((a, b) => a.concat(b.lines), []);
    return o.lines.filter(l => l.got > 0).map(l => { const p = old.filter(x => n(x.name) === n(l.name))[0], d = Object.assign(Stock.blank(), { name: l.name, strength: l.strength || '', qty: l.got, skip: { name: 1, strength: 1, qty: 1 } }); if (p) { d.pack = p.pack; d.rate = p.rate; d.mrp = p.mrp; } return d; });
  }
  /* -- at the chemist's: it waits here until he accepts or says no -- */
  const waiting = () => sent().filter(b => b.state === 'sent').sort(newest), bill = id => one(sent(), id);
  const ordered = (b, name) => { const o = b.order && one(orders(), b.order), l = o && o.lines.filter(x => n(x.name) === n(name))[0]; return l ? l.qty : null; };
  const toCheck = b => b.lines.map(l => Object.assign(Stock.blank(), l, { ord: ordered(b, l.name), skip: { name: 1, strength: 1, pack: 1, qty: 1, mrp: 1, exp: 1, batch: 1, rate: 1 } }));
  function refuseBill(id, why) { const b = bill(id); if (!b || b.state !== 'sent' || !okText(why)) return { ok: false }; const { kept } = Stock.change(S => { Object.assign(one(S.dbills, id), { state: 'refused', why: why.trim() }); }); return { ok: true, kept, ids: [id] }; }
  /* called inside the chemist's own save of the purchase bill */
  function accepted(S, id, buy) { const b = one(S.dbills || [], id); if (!b) return; b.state = 'accepted'; b.buy = buy; const o = b.order && one(S.orders || [], b.order); if (o && root.Orders.open(o)) { o.state = 'closed'; o.log.push({ at: now(), state: 'closed' }); } }

  /* ---- 3. money: the same numbers the chemist sees under Dues ---- */
  function money(me) {
    const due = root.Acc.due('out'), P = Stock.book('pays'), B = buys().filter(b => mine(me, b)).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : newest(a, b))), G = rets().filter(g => mine(me, g));
    const bills = B.map(b => { const l = due.filter(d => d.ref === b.id)[0]; return { id: b.id, no: b.no, date: b.date, total: b.total, left: l ? l.left : 0, got: P.filter(p => p.kind === 'out' && p.ref === b.id && p.amount > 0).map(p => pick(p, ['date', 'amount', 'by'])), credit: G.reduce((a, g) => a.concat((g.used || []).filter(u => u.ref === b.id).map(u => ({ date: u.date, amount: u.amount, no: g.no }))), []) }; });
    return { bills, due: add(bills, b => b.left), total: add(bills, b => b.total), got: add(bills, b => add(b.got, x => x.amount)), credit: add(G, left) };
  }

  /* ---- 4. returns ---- */
  const priceOf = l => (l.cost > 0 ? l.cost : +l.rate > 0 ? r2(l.rate * l.qty / (l.qty + (+l.free || 0))) : null);
  /* who sold this batch last, and his own price for one pack */
  function seller(item) { const l = buys().slice().sort(newest).map(b => ({ b, l: b.lines.filter(x => x.item === item)[0] })).filter(x => x.l && x.b.who)[0]; return l ? { who: l.b.who, bill: l.b.id, cost: priceOf(l.l) } : null; }
  /* called inside Marks.mark, when the goods leave the stock */
  function make(S, m, x, who) {
    const s = seller(x.id), own = s && n(s.who) === n(who) ? s : null, per = Stock.per(m) || 1, units = m.qty * per + (m.loose || 0), k = S.nextRet = (S.nextRet || 0) + 1;
    (S.drets = S.drets || []).push({ id: 'G' + k, no: 'G-' + k, who: String(who).trim(), date: today(), at: now(), name: m.name, strength: m.strength || '', pack: m.pack || '', batch: m.batch, exp: m.exp, mrp: x.mrp, cost: x.cost == null ? null : x.cost, units, value: own && own.cost ? r2(own.cost * units / per) : null, item: x.id, bill: own ? own.bill : '', state: 'sent', amount: 0, why: '', used: [], mark: m.id });
  }
  const left = g => (g.state === 'done' || g.state === 'agreed' ? r2(g.amount - add(g.used || [], u => u.amount)) : 0);
  /* thrown or back in stock is the chemist's own matter: the distributor only sees that he said no, or that it was not sent after all */
  const seeRet = g => { const o = pick(g, ['id', 'no', 'date', 'name', 'strength', 'pack', 'batch', 'exp', 'mrp', 'units', 'value', 'state', 'amount', 'why']); if (o.state === 'stock' || o.state === 'thrown') o.state = g.why ? 'refused' : 'back'; if (o.state === 'done') o.left = left(g); return o; };
  const myReturns = me => rets().filter(g => mine(me, g)).sort(newest).map(seeRet), most = g => (g.value != null ? g.value : g.mrp ? r2(g.mrp * g.units / (Stock.per(g) || 1)) : 200000);
  function say(me, id, v) { const g = one(rets(), id); if (!g || !mine(me, g) || g.state !== 'sent') return { ok: false }; const { kept } = Stock.change(S => { Object.assign(one(S.drets, id), v, { said: now() }); }); return { ok: true, kept, ids: [id] }; }
  function agree(me, id, amount) { const g = one(rets(), id), m = root.Acc.money(amount); return !g || !(m > 0) || m > most(g) + 0.004 ? { ok: false } : say(me, id, { state: 'agreed', amount: m }); }
  const refuse = (me, id, why) => (okText(why) ? say(me, id, { state: 'refused', why: why.trim() }) : { ok: false });
  /* -- at the chemist's -- */
  const open = () => rets().filter(g => ['sent', 'agreed', 'refused'].includes(g.state) || left(g) > 0).sort(newest), ret = id => one(rets(), id), creditOn = ref => add(rets(), g => add((g.used || []).filter(u => u.ref === ref), u => u.amount));
  const dueTo = who => root.Acc.due('out').filter(d => n(d.who) === n(who)), canUse = g => r2(Math.min(left(g), add(dueTo(g.who), d => d.left)));
  /* his own tap takes the amount off what he owes: first the bill the goods came on, then the oldest. What does not fit waits for the next bill */
  function useCredit(id) {
    const g = ret(id); if (!g || !['agreed', 'done'].includes(g.state)) return { ok: false }; let rest = left(g); const plan = [];
    dueTo(g.who).sort((a, b) => (a.ref === g.bill ? -1 : b.ref === g.bill ? 1 : 0)).forEach(d => { const a = r2(Math.min(rest, d.left)); if (a > 0) { plan.push({ ref: d.ref, amount: a }); rest = r2(rest - a); } }); if (g.state === 'done' && !plan.length) return { ok: false };
    const { kept } = Stock.change(S => { const x = one(S.drets, id); x.state = 'done'; plan.forEach(p => x.used.push(Object.assign({ id: 'C' + (S.nextCredit = (S.nextCredit || 0) + 1), date: today() }, p))); }); return { ok: true, kept, ids: [id], used: add(plan, p => p.amount) };
  }
  /* the distributor said no, or the chemist changed his mind before the answer */
  function goods(id, to) {
    const g = ret(id); if (!g || !(g.state === 'refused' || (g.state === 'sent' && to === 'stock')) || !['stock', 'thrown'].includes(to)) return { ok: false };
    const { kept } = Stock.change(S => {
      one(S.drets, id).state = to; if (to === 'thrown') { S.marks.push(Object.assign({}, one(S.marks, g.mark), { id: 'K' + (S.nextMark = (S.nextMark || 0) + 1), kind: 'discard', at: now() })); return; }
      const d = { name: g.name, strength: g.strength, pack: g.pack, batch: g.batch, exp: g.exp, mrp: g.mrp }; let x = S.items.filter(i => i.id === g.item && (Stock.per(i) || 1) === (Stock.per(g) || 1))[0] || Stock.same(d);
      if (!x) { x = Object.assign({ id: S.items.some(i => i.id === g.item) ? 'M' + S.next++ : g.item, since: now(), at: '', qty: 0 }, d); if (g.cost != null) x.cost = g.cost; S.items.push(x); } const was = x.qty; delete x.mk; Stock.setUnits(x, Stock.units(x) + g.units); Stock.note('dback', x, was);
    }); return { ok: true, kept, ids: [id] };
  }
  root.Dist = { okText, myOrders, myOrder, answer, myBills, myBill, checkHead, again, sendBill, takeBack, fromOrder, money, myReturns, most, agree, refuse, waiting, bill, toCheck, ordered, refuseBill, accepted, seller, make, open, ret, left, canUse, creditOn, useCredit, goods };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Dist;
})(typeof window !== 'undefined' ? window : globalThis);
