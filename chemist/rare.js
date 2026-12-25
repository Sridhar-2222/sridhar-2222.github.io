/* Costly rare drugs that are ordered for one patient (owner, 22 Dec 2026: note 8 and "Both").
   S.rare: { id, no, at, date, name, qty, who, phone, rx, state: 'wanted'|'ordered'|'came'|'given'|'off', from, order, log: [{ at, state }] }
   S.rareby: { id, name, phone, what } = who supplies such drugs: only what the chemist writes himself, the app suggests no company.
   An order goes into the usual orders to the distributor. No message leaves the app; stock changes only by the purchase bill; no money is written here. */
(function (root) {
  'use strict';
  const Stock = root.Stock, n = Stock.norm, now = () => new Date().toISOString(), text = v => /[^\s\d]{2}/.test(v || ''), all = () => Stock.book('rare'), by = () => Stock.book('rareby'), get = id => all().filter(x => x.id === id)[0], tidy = v => String(v || '').replace(/\s+/g, ' ').trim();
  const phoneOk = v => !v || /^\+?\d[\d\s-]{8,14}$/.test(v);
  /* what the order says now: refused or cancelled there means it is wanted again; closed there means it came */
  function state(x) {
    if (x.state !== 'ordered') return x.state; const o = root.Orders.get(x.order); if (!o || o.state === 'cancelled') return 'wanted';
    const l = o.lines.filter(q => n(q.name) === n(x.name))[0]; if (l && l.got === 0) return 'wanted'; return o.state === 'closed' ? 'came' : 'ordered';
  }
  const refused = x => { const o = x.state === 'ordered' && root.Orders.get(x.order); return !!o && o.state !== 'cancelled' && state(x) === 'wanted'; }, live = x => !['given', 'off'].includes(x.state);
  const list = (q, old) => { q = n(q || ''); return all().filter(x => live(x) !== !!old && (!q || n(x.name + x.who + x.phone).includes(q))).sort((a, b) => (a.at < b.at ? 1 : -1)); };
  function add(v) {
    if (!text(v.name) || !text(v.who) || !/^\d{1,4}$/.test(String(v.qty)) || +v.qty < 1 || !phoneOk(v.phone)) return { ok: false };
    const { kept, r } = Stock.change(S => { const at = now(), k = S.nextRare = (S.nextRare || 0) + 1; (S.rare = S.rare || []).push({ id: 'Q' + k, no: 'R-' + k, at, date: root.Sale.today(), name: tidy(v.name), qty: +v.qty, who: tidy(v.who), phone: tidy(v.phone), rx: v.rx === 'yes', state: 'wanted', from: '', order: '', log: [{ at, state: 'wanted' }] }); return 'Q' + k; }); return { ok: true, kept, ids: [r] };
  }
  const step = (id, f) => { const { kept } = Stock.change(S => { const x = S.rare.filter(q => q.id === id)[0], was = x.state; f(x, S); if (x.state !== was || x.state === 'ordered') x.log.push({ at: now(), state: x.state }); }); return { ok: true, kept, ids: [id] }; };
  const seen = id => (get(id) ? step(id, x => { x.rx = true; }) : { ok: false });
  function order(id, from) { const x = get(id); if (!x || state(x) !== 'wanted' || !text(from)) return { ok: false }; return step(id, (y, S) => { y.from = tidy(from); y.order = root.Orders.put(S, y.from, [{ name: y.name, strength: '', qty: y.qty }]); y.state = 'ordered'; }); }
  function came(id) { const x = get(id); if (!x || state(x) !== 'ordered') return { ok: false }; return step(id, (y, S) => { y.state = 'came'; const o = (S.orders || []).filter(q => q.id === y.order)[0]; if (o && (o.state === 'sent' || o.state === 'answered')) { o.lines.forEach(l => { if (l.got === null) l.got = l.qty; }); o.state = 'closed'; o.log.push({ at: now(), state: 'closed' }); } }); }
  /* not without the prescription */
  function given(id) { const x = get(id); if (!x || state(x) !== 'came') return { ok: false }; if (!x.rx) return { ok: false, why: 'Prescription not seen' }; return step(id, y => { y.state = 'given'; }); }
  function off(id) { const x = get(id); if (!x || !live(x)) return { ok: false }; return step(id, (y, S) => { y.state = 'off'; const o = (S.orders || []).filter(q => q.id === y.order)[0]; if (o && (o.state === 'sent' || o.state === 'answered')) { o.state = 'cancelled'; o.log.push({ at: now(), state: 'cancelled' }); } }); }
  function addBy(v) { if (!text(v.name) || !phoneOk(v.phone)) return { ok: false }; const { kept, r } = Stock.change(S => { S.rareby = (S.rareby || []).filter(q => n(q.name) !== n(v.name)); const k = S.nextRareBy = (S.nextRareBy || 0) + 1; S.rareby.push({ id: 'W' + k, name: tidy(v.name), phone: tidy(v.phone), what: tidy(v.what) }); return 'W' + k; }); return { ok: true, kept, ids: [r] }; }
  /* one word of a supplier changed */
  /* name and packs only before it is ordered; the patient's name and phone until it is given */
  function edit(id, v) { const x = get(id), s = x && state(x), ok = { name: text, who: text, phone: phoneOk, qty: q => /^\d{1,4}$/.test(q) && +q > 0 }, k = Object.keys(v); if (!x || ['given', 'off'].includes(s) || k.some(f => !ok[f] || !ok[f](v[f]) || (s !== 'wanted' && (f === 'name' || f === 'qty')))) return { ok: false }; const { kept } = Stock.change(S => { const y = S.rare.filter(q => q.id === id)[0]; k.forEach(f => { y[f] = f === 'qty' ? +v.qty : tidy(v[f]); }); }); return { ok: true, kept, ids: [id] }; }
  function editBy(id, v) { const o = by().filter(x => x.id === id)[0]; if (!o || ('name' in v && (!text(v.name) || by().some(x => x !== o && n(x.name) === n(v.name)))) || ('phone' in v && !phoneOk(v.phone))) return { ok: false }; const { kept } = Stock.change(S => { const x = S.rareby.filter(q => q.id === id)[0]; ['name', 'phone', 'what'].forEach(k => { if (k in v) x[k] = tidy(v[k]); }); }); return { ok: true, kept }; }
  const dropBy = id => { const { kept } = Stock.change(S => { S.rareby = (S.rareby || []).filter(q => q.id !== id); }); return { ok: true, kept }; };
  root.Rare = { list, get, state, refused, add, seen, order, came, given, off, by: () => by().slice(), edit, addBy, editBy, dropBy, phoneOk, text };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Rare;
})(typeof window !== 'undefined' ? window : globalThis);
