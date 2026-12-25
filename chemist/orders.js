/* Orders and patient support rules (function 10). Same saved data.
   S.orders: { id, no, date, at, who, state: 'sent'|'answered'|'closed'|'cancelled', lines: [{ name, strength, qty, got }], log: [{ at, state }] } ; got = what the distributor will give, null until he answers
   S.refills: { id, at, who, phone, name, strength, qty, unit, due, state: 'open'|'given'|'dropped', done }
   "Sent" stays inside the app: no message goes to anyone. Stock and the shortage list change only by the purchase bill. */
(function (root) {
  'use strict';
  const Stock = root.Stock, n = Stock.norm, now = () => new Date().toISOString(), whole = v => /^\d+$/.test(String(v).trim());
  const orders = () => Stock.book('orders'), refills = () => Stock.book('refills'), open = o => o.state === 'sent' || o.state === 'answered';
  const get = id => orders().filter(o => o.id === id)[0];
  /* shortages with how many are already on an order that is still open; one the distributor said he cannot give is free again */
  function wanted() { return root.Shortage.list().map(s => { const on = orders().filter(open).reduce((a, o) => a + o.lines.filter(l => n(l.name) === n(s.name)).reduce((b, l) => b + (l.got === null ? l.qty : l.got), 0), 0); return Object.assign({}, s, { ordered: on, left: Math.max(0, s.qty - on) }); }); }
  /* names he already buys from, newest first */
  function distributors() { const o = []; [...orders().slice().reverse(), ...root.Purchase.list()].forEach(x => { if (x.who && !o.some(w => n(w) === n(x.who))) o.push(x.who); }); return o.slice(0, 4); }
  /* writes the order inside a change that somebody else has begun */
  const put = (S, who, lines) => { const at = now(), o = { id: 'O' + (S.nextOrder = (S.nextOrder || 0) + 1), no: 'O-' + (root.Share ? root.Share.nice(S.nextOrder) : S.nextOrder), date: root.Sale.today(), at, who: who.trim(), state: 'sent', lines: lines.map(l => ({ name: l.name, strength: l.strength || '', qty: +l.qty, got: null })), log: [{ at, state: 'sent' }] }; (S.orders = S.orders || []).push(o); return o.id; };
  function send(who, lines) {
    if (!/[^\s\d]{2}/.test(who || '') || !lines.length || lines.some(l => !(Number.isInteger(+l.qty) && +l.qty > 0))) return { ok: false };
    const { kept, r } = Stock.change(S => put(S, who, lines));
    return { ok: true, kept, ids: [r] };
  }
  function answer(id, got) {
    const o = get(id); if (!o || !open(o) || got.length !== o.lines.length || got.some((g, i) => !whole(g) || +g > o.lines[i].qty)) return { ok: false };
    const { kept } = Stock.change(S => { const x = S.orders.filter(q => q.id === id)[0]; x.lines.forEach((l, i) => { l.got = +got[i]; }); x.state = 'answered'; x.log.push({ at: now(), state: 'answered' }); }); return { ok: true, kept, ids: [id] };
  }
  function finish(id, state) {
    const o = get(id); if (!o || !open(o) || !['closed', 'cancelled'].includes(state) || (state === 'closed' && o.state !== 'answered')) return { ok: false };
    const { kept } = Stock.change(S => { const x = S.orders.filter(q => q.id === id)[0]; x.state = state; x.log.push({ at: now(), state }); }); return { ok: true, kept, ids: [id] };
  }
  /* ---- what the distributor did not supply (owner, 23 Dec 2026, 7:17 AM): the order against the purchase bills entered after it. Goods that came, from him first and then from anybody, are given to the oldest order first. An order without any bill yet is still waiting, unless he has already said that less will come */
  function missing() {
    const from = inDays(-60), L = orders().filter(o => o.state !== 'cancelled' && o.date >= from), B = root.Purchase.list(), came = B.flatMap(b => b.lines.map(l => ({ n: n(l.name), who: n(b.who || ''), at: b.at, left: (+l.qty || 0) + (+l.free || 0) }))).sort((a, b) => (a.at < b.at ? -1 : 1)), out = [];
    L.slice().sort((a, b) => (a.at < b.at ? -1 : 1)).forEach(o => {
      const w = n(o.who), mine = new Set(o.lines.map(l => n(l.name))), billed = came.some(c => c.at > o.at && (c.who === w || mine.has(c.n)));
      o.lines.forEach((l, i) => {
        const k = n(l.name); let got = 0; [true, false].forEach(same => came.forEach(c => { if (c.n === k && c.at > o.at && (c.who === w) === same && got < l.qty) { const u = Math.min(c.left, l.qty - got); c.left -= u; got += u; } }));
        const miss = billed ? l.qty - got : l.got !== null ? Math.max(0, l.qty - Math.max(l.got, got)) : 0;
        if (miss > 0 && !l.off && !L.some(p => p.at > o.at && p.lines.some(z => n(z.name) === k))) out.push({ id: o.id, i, no: o.no, who: o.who, date: o.date, name: l.name, strength: l.strength || '', qty: l.qty, got: l.qty - miss, miss });
      });
    }); return out.reverse();
  }
  /* these lines are settled: what came is written as the answer, so that the shortage is free to be ordered again */
  const settled = (S, list, all) => list.forEach(m => { const o = S.orders.filter(q => q.id === m.id)[0], l = o.lines[m.i], at = now(); l.off = true; l.got = m.got; if (o.state === 'sent') { o.state = 'answered'; o.lines.forEach(z => { if (z.got === null) { const y = all.filter(q => q.id === m.id && o.lines[q.i] === z)[0]; z.got = y ? y.got : z.qty; } }); o.log.push({ at, state: 'answered' }); } if (o.state === 'answered') { o.state = 'closed'; o.log.push({ at, state: 'closed' }); } });
  const pickMiss = keys => { const m = missing(); return keys.map(k => m.filter(x => x.id === k.id && x.i === k.i)[0]).filter(Boolean); };
  function again(keys, who) { const l = pickMiss(keys); if (!l.length || !/[^\s\d]{2}/.test(who || '')) return { ok: false }; const all = missing(); const { kept, r } = Stock.change(S => { settled(S, l, all); return put(S, who, l.map(x => ({ name: x.name, strength: x.strength, qty: x.miss }))); }); return { ok: true, kept, ids: [r] }; }
  function enough(keys) { const l = pickMiss(keys), all = missing(); if (!l.length) return { ok: false }; const { kept } = Stock.change(S => settled(S, l, all)); return { ok: true, kept }; }
  const reply = o => (o.state === 'sent' ? 'sent' : o.state === 'cancelled' ? 'cancelled' : o.lines.every(l => l.got === 0) ? 'none' : o.lines.every(l => l.got >= l.qty) ? 'full' : 'short');
  const list = (q, isOpen) => { q = n(q || ''); return orders().filter(o => (isOpen == null || open(o) === isOpen) && (!q || n(o.who + o.no).includes(q) || o.lines.some(l => n(l.name).includes(q)))).sort((a, b) => (a.at < b.at ? 1 : -1)); };

  /* patients are the people on his bills and in the special drug register's sales */
  function patients(q) {
    q = n(q || ''); const o = [], at = new Map(), S = Stock.book('sales'), key = x => n(x.who) + '|' + n(x.phone || ''), seen = new Map(), k1 = x => { const w = x.who + '|' + (x.phone || ''); let k = seen.get(w); if (k === undefined) seen.set(w, k = key(x)); return k; }, was = new Map(); Stock.book('care').forEach(c => (c.was || []).forEach(w => was.set(key(w), [...(was.get(key(w)) || []), { c, till: w.till }]))); /* the name was changed after these bills */
    for (let i = S.length - 1; i >= 0; i--) { const s = S[i]; if (!s.who) continue; let k = k1(s), c = null; if (was.size) { const w = (was.get(k) || []).filter(x => (s.at || '') <= x.till).sort((a, b) => (a.till < b.till ? -1 : 1))[0]; if (w) { c = w.c; k = k1(c); } } let p = at.get(k); if (!p) { p = { who: (c || s).who, phone: (c || s).phone || '', last: s.date, bills: [] }; at.set(k, p); o.push(p); } p.bills.push(s); }
    Stock.book('care').forEach(c => { const k = k1(c); if (!at.has(k)) { const p = { who: c.who, phone: c.phone || '', last: '', bills: [] }; at.set(k, p); o.push(p); } }); /* written down before the first bill */
    return o.filter(p => !q || n(p.who).includes(q) || (p.phone && n(p.phone).includes(q)));
  }
  /* what this patient bought, newest first, once each */
  function bought(p) { const o = []; p.bills.forEach(s => s.lines.forEach((l, i) => { if (!(root.Back && root.Back.gone(s, i)) && !o.some(x => n(x.name) === n(l.name))) o.push({ name: l.name, strength: l.strength, qty: l.qty, unit: l.unit, date: s.date }); })); return o; }
  /* the same person only when name and phone are both the same; two people can share a name */
  const one = (a, b) => n(a.who) === n(b.who) && n(a.phone || '') === n(b.phone || '');
  const isDay = d => /^20\d\d-\d\d-\d\d$/.test(d) && !isNaN(new Date(d + 'T00:00')) && new Date(d + 'T12:00').getDate() === +d.slice(8);
  const inDays = k => { const d = new Date(); d.setDate(d.getDate() + k); return root.Acc.local(d.toISOString()); };
  /* '5/1/2027', '05-01-27' or '10' (days from now) */
  function readDay(t) { t = String(t || '').trim(); if (/^\d{1,3}$/.test(t)) return +t > 0 ? inDays(+t) : null; const m = /^(\d{1,2})\s*[\/\-. ]\s*(\d{1,2})\s*[\/\-. ]\s*(20\d\d|\d\d)$/.exec(t); if (!m) return null; const d = (m[3].length === 2 ? '20' + m[3] : m[3]) + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2); return isDay(d) && d >= root.Sale.today() ? d : null; }
  function refill(p, m, qty, due) {
    if (!p.who || !m.name || !whole(qty) || +qty < 1 || !isDay(due)) return { ok: false };
    const { kept, r } = Stock.change(S => { S.refills = S.refills || []; let x = S.refills.filter(y => y.state === 'open' && one(y, p) && n(y.name) === n(m.name))[0]; if (!x) { x = { id: 'F' + (S.nextFill = (S.nextFill || 0) + 1), state: 'open' }; S.refills.push(x); } Object.assign(x, { at: now(), who: p.who, phone: p.phone || '', name: m.name, strength: m.strength || '', qty: +qty, unit: m.unit, due }); return x.id; });
    return { ok: true, kept, ids: [r] };
  }
  const due = q => { q = n(q || ''); return refills().filter(x => x.state === 'open' && (!q || n(x.who + x.name).includes(q))).sort((a, b) => (a.due < b.due ? -1 : 1)); };
  function editRefill(id, v) { const x = refills().filter(y => y.id === id)[0]; if (!x || x.state !== 'open' || ('qty' in v && (!whole(v.qty) || +v.qty < 1)) || ('due' in v && !isDay(v.due || ''))) return { ok: false }; const { kept } = Stock.change(S => { const y = S.refills.filter(z => z.id === id)[0]; if ('qty' in v) y.qty = +v.qty; if ('due' in v) y.due = v.due; }); return { ok: true, kept, ids: [id] }; }
  function settle(id, state) { const x = refills().filter(y => y.id === id)[0]; if (!x || x.state !== 'open' || !['given', 'dropped'].includes(state)) return { ok: false }; const { kept } = Stock.change(S => { const y = S.refills.filter(z => z.id === id)[0]; y.state = state; y.done = now(); }); return { ok: true, kept, ids: [id] }; }
  /* a bill to the same patient for the same medicine closes the refill by itself */
  const onBill = (S, s) => (S.refills || []).forEach(x => { if (x.state === 'open' && s.who && (one(x, s) || (!s.phone && n(x.who) === n(s.who))) && s.lines.some(l => n(l.name) === n(x.name))) { x.state = 'given'; x.done = now(); x.bill = s.id; } });
  root.Orders = { missing, again, enough, put, one, wanted, distributors, send, answer, finish, reply, list, get, open, patients, bought, readDay, inDays, refill, editRefill, due, settle, onBill, refills };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Orders;
})(typeof window !== 'undefined' ? window : globalThis);
