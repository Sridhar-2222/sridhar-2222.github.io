/* Special drug register (function 8). Same saved data as stock, in the list named "reg".
   A line: { id, no, date, at, sale, kind: 'H'|'H1'|'X', name, strength, qty, unit, batch, exp, patient, doctor, docAt, was: [{ at, k, v }], off: when cancelled }
   S.sched: what he said himself about a medicine: 'H'|'H1'|'X'|'no' */
(function (root) {
  'use strict';
  const Stock = root.Stock, n = Stock.norm, KEYS = ['patient', 'doctor', 'docAt'], KINDS = ['H', 'H1', 'X'];
  const said = name => (Stock.book('sched')[0] || {})[n(name)] || '';
  const kind = name => { const s = said(name); if (s) return s === 'no' ? '' : s; const l = Stock.schedule(name); return l === 'H1' || l === 'X' ? l : ''; };
  /* Schedule H from the list is only shown (prescription needed): six thousand everyday medicines are in it, and the special register is for H1 and X. If he marks one as H himself, it is asked */
  const showH = name => !said(name) && Stock.schedule(name) === 'H';
  /* neither the medicine list nor he has said what it is */
  const unknown = name => !said(name) && (Stock.schedule(name) === '?' || !Stock.known(name));
  const okText = v => /[^\s\d.,\-]{2}/.test(String(v || ''));
  /* what is still to be asked before these medicines can be sold */
  function need(list, rx) {
    rx = rx || {}; const ask = [...new Set(list.filter(d => unknown(d.name)).map(d => d.name))].map(name => ({ k: 'kind', name })), sp = list.filter(d => kind(d.name));
    return sp.length ? ask.concat(KEYS.filter(k => !okText(rx[k])).map(k => ({ k }))) : ask;
  }
  function gate(list, rx) { if (!Stock.ready()) return { ok: false, bad: [], why: 'Medicine list did not open. Try again.' }; const l = need(list, rx); return l.length ? { ok: false, bad: [], need: l } : null; }
  function line(S, s, l, rx) {
    const f = l.from || [], x = { id: 'R' + (S.nextReg = (S.nextReg || 0) + 1), no: root.Share ? root.Share.nice(S.nextReg) : S.nextReg, date: s.date, at: new Date().toISOString(), sale: s.id, kind: kind(l.name), name: l.name, strength: l.strength, qty: l.qty, unit: l.unit, batch: f.map(b => b.batch).filter(Boolean).join(', '), exp: f[0] ? f[0].exp : '', was: [] };
    KEYS.forEach(k => { x[k] = String(rx[k]).trim(); }); (S.reg = S.reg || []).push(x); return x.id;
  }
  /* called by every sale, inside the same save */
  const write = (S, s, rx) => s.lines.forEach(l => { if (kind(l.name)) line(S, s, l, rx || {}); });
  function setKind(name, v) { if (v !== 'no' && !KINDS.includes(v)) return { ok: false }; const { kept } = Stock.change(S => { S.sched = S.sched && S.sched.length ? S.sched : [{}]; S.sched[0][n(name)] = v; }); return { ok: true, kept }; }
  /* sales of a special medicine that have no line yet, for example marked special later */
  const missing = () => Stock.book('sales').reduce((a, s) => a.concat(s.lines.filter((l, i) => kind(l.name) && !(root.Back && root.Back.gone(s, i)) && !Stock.book('reg').some(r => r.sale === s.id && n(r.name) === n(l.name))).map(l => ({ sale: s.id, date: s.date, who: s.who || '', line: l, kind: kind(l.name) }))), []);
  function add(saleId, name, rx) {
    const m = missing().filter(x => x.sale === saleId && n(x.line.name) === n(name))[0]; if (!m || KEYS.some(k => !okText(rx[k]))) return { ok: false };
    const { kept, r } = Stock.change(S => line(S, S.sales.filter(s => s.id === saleId)[0], m.line, rx)); return { ok: true, kept, ids: [r] };
  }
  /* the old value stays with the line */
  function correct(id, v) {
    const x = get(id); if (!x || x.off || KEYS.some(k => !okText(v[k]))) return { ok: false }; const ch = KEYS.filter(k => String(v[k]).trim() !== x[k]); if (!ch.length) return { ok: true, same: true, ids: [id] };
    const { kept } = Stock.change(S => { const y = S.reg.filter(r => r.id === id)[0], at = new Date().toISOString(); if (Stock.touch) Stock.touch(y); ch.forEach(k => { y.was.push({ at, k, v: y[k] }); y[k] = String(v[k]).trim(); }); }); return { ok: true, kept, ids: [id] };
  }
  /* H, H1 and X medicines that came in a purchase bill and that the app still has in stock: bought, not billed. The newest purchase holds what is left. A reminder only: nothing is sold here
     (owner, 23 Dec 2026, 4:37 PM: "chemist tend to buy the stock and forget ... That stock is not billed") */
  const watch = name => kind(name) || (showH(name) ? 'H' : ''), gap = d => Math.round((Date.parse(root.Sale.today()) - Date.parse(d)) / 864e5);
  function notBilled() {
    const left = {}, out = []; Stock.list().forEach(x => { left[x.id] = Stock.units(x); });
    Stock.book('buys').slice().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.at < b.at ? 1 : -1)).forEach(b => b.lines.forEach((l, i) => {
      const k = watch(l.name) || (unknown(l.name) ? '?' : ''); /* '?' = the medicine list does not say: he decides, nothing is hidden */ if (!k || !(left[l.item] > 0)) return; const per = Stock.per(l) || 1, came = (+l.qty + (+l.free || 0)) * per, u = Math.min(left[l.item], came); left[l.item] -= u;
      if (u > 0) out.push({ id: b.id + '-' + i, kind: k, name: l.name, strength: l.strength, batch: l.batch, exp: l.exp, item: l.item, units: u, per, came, who: b.who, no: b.no, date: b.date, days: Math.max(0, gap(b.date)) });
    })); const R = { X: 0, H1: 1, H: 2, '?': 3 }; return out.sort((a, b) => R[a.kind] - R[b.kind] || b.days - a.days);
  }
  const get = id => Stock.book('reg').filter(r => r.id === id)[0];
  const list = q => { const w = n(q || ''); return Stock.book('reg').filter(r => !w || n([r.name, r.patient, r.doctor, r.kind].join(' ')).includes(w)).sort((a, b) => b.no - a.no || (a.at < b.at ? 1 : a.at > b.at ? -1 : 0)); };
  /* doctors already written, newest first */
  const doctors = () => { const o = []; list().forEach(r => { if (!r.off && !o.some(d => n(d.doctor) === n(r.doctor))) o.push({ doctor: r.doctor, docAt: r.docAt }); }); return o.slice(0, 4); };
  root.Reg = { watch, notBilled, showH, KEYS, KINDS, kind, unknown, need, gate, write, setKind, missing, add, correct, get, list, doctors, okText };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Reg;
})(typeof window !== 'undefined' ? window : globalThis);
