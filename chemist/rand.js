/* Quick bills and Random bills (owner, 23 Dec 2026, 9:19 to 9:35 AM). Kept in the shop's list "rand".
   "random bills column, that is where anything can be stored, like random purchases, random bills ... expenses ... customers credits and unpaid bills, electricity bill, etc. So the common store box."  "informal bill ... No details asked, just chemist boy would be able to make simple bill."
   An entry: { id, at, date, kind, text, who, amount, pic, state: 'check'|'done'|'off', to, no, lines }.  kind: quick, buy, sale, stock, expense, unpaid, credit, other.
   Nothing here touches the stock by itself. Money is counted once: a quick bill in the day's cash until its proper bill is made; an expense in Accounts (S.pays) and not here; a customer's credit in Dues (Acc.due) */
(function (root) {
  'use strict';
  const Stock = root.Stock, n = Stock.norm, r2 = v => Math.round(v * 100) / 100, all = () => Stock.book('rand'), get = id => all().filter(x => x.id === id)[0], KINDS = ['quick', 'buy', 'sale', 'stock', 'expense', 'unpaid', 'credit', 'other', 'batch', 'count'];
  /* P purchase, S sale, E expense, R random (owner, 9:22 AM: "it should show what you are entering ... everything should keep header") */
  const LETTER = { quick: 'S', sale: 'S', buy: 'P', expense: 'E', unpaid: 'E' }, letter = k => LETTER[k] || 'R';
  const money = v => { const s = String(v == null ? '' : v).replace(/[,₹\s]/g, ''); return /^\d+(\.\d{1,2})?$/.test(s) && +s > 0 ? +s : null; };
  /* the words and the money in what he typed or said: "current bill 1200" */
  function split(s) { s = String(s).replace(/\b(rs|rupees|inr)\b\.?|₹/gi, ' ').replace(/\s+/g, ' ').trim(); const m = /^(.*?)\s*(\d[\d,]*(?:\.\d{1,2})?)$/.exec(s); return m && money(m[2]) ? { text: m[1].trim(), amount: money(m[2]) } : { text: s, amount: '' }; }
  const put = (S, o) => { const x = Object.assign({ id: 'N' + (S.nextRand = (S.nextRand || 0) + 1), at: new Date().toISOString(), date: root.Sale.today(), text: '', who: '', amount: '', pic: '', state: 'check' }, o); (S.rand = S.rand || []).push(x); return x; };
  function add(o) { if (!KINDS.includes(o.kind) || (!String(o.text || '').trim() && !o.pic && !String(o.who || '').trim())) return { ok: false }; if (o.kind === 'credit' && (!money(o.amount) || !/[^\s\d]{2}/.test(o.who || ''))) return { ok: false }; const { kept, r } = Stock.change(S => put(S, o).id); return { ok: true, kept, ids: [r] }; }
  const edit = (id, v) => { const { kept } = Stock.change(S => { const x = (S.rand || []).filter(q => q.id === id)[0]; if (x) { Object.assign(x, v); if (Stock.touch) Stock.touch(x); } }); return { ok: true, kept, ids: [id] }; };
  const done = (id, to) => edit(id, { state: 'done', to: to || '' }), off = id => edit(id, { state: 'off' });
  /* an expense goes to Accounts at once; what stays here (a photo, or an unpaid bill now paid) says so and has no money of its own */
  function expense(o, by, id) {
    const what = String(o.text || '').trim(), m = money(o.amount); if (!m || !/[^\s\d]{2}/.test(what) || !['cash', 'upi'].includes(by)) return { ok: false }; let ref = '', at = id;
    const { kept } = Stock.group(() => { const r = root.Acc.pay('expense', what, m, by); ref = r.ids[0]; if (id) done(id, ref); else if (o.pic) { const a = add({ kind: 'expense', text: what, amount: m, pic: o.pic }); at = a.ids[0]; done(at, ref); } }); return { ok: true, kept, ids: [ref], at };
  }
  /* ---- quick bill ---- */
  function quick(lines) {
    const l = lines.map(x => ({ name: String(x.name || '').trim(), qty: +x.qty || 1, amount: money(x.amount) })); if (!l.length || l.some(x => !/[^\s\d]{2}/.test(x.name) || !x.amount)) return { ok: false };
    const { kept, r } = Stock.change(S => put(S, { kind: 'quick', no: root.Gst.number(S, 'Q', root.Sale.today()), lines: l, amount: r2(l.reduce((a, x) => a + x.amount, 0)) }).id); return { ok: true, kept, ids: [r] };
  }
  /* quick bills whose proper bill is not made yet: their money is in the day's cash */
  const open = (a, b) => all().filter(x => x.kind === 'quick' && x.state === 'check' && (!a || (x.date >= a && x.date <= (b || a))));
  /* the special lists: these need a proper bill */
  const strict = name => (root.Reg && root.Reg.kind(name)) || (root.Reg && root.Reg.showH(name) ? 'H' : '');
  const credits = () => all().filter(x => x.kind === 'credit' && x.state !== 'off');
  /* paid credits leave the "to check" list by themselves */
  const left = x => { const d = root.Acc.due('in').filter(q => q.ref === x.id)[0]; return d ? d.left : 0; };
  const waits = x => x.state === 'check' && (x.kind !== 'credit' || left(x) > 0);
  const list = q => { q = n(q || ''); return all().filter(x => x.state !== 'off' && (!q || n([x.text, x.who, x.no].concat((x.lines || []).map(l => l.name)).join(' ')).includes(q))).sort((a, b) => (waits(b) - waits(a)) || (a.at < b.at ? 1 : -1)); };

  /* ---- temporary items of Make bill, until their purchase bill is entered ---- */
  function temps() {
    const o = []; Stock.book('sales').forEach(s => s.lines.forEach((l, i) => { if (!l.hand || l.met || (root.Back && root.Back.gone && root.Back.gone(s, i))) return; const u = l.from.reduce((a, f) => a + f.units, 0) - (root.Back ? root.Back.rows(s).filter(r => r.i === i).reduce((a, r) => a + r.back, 0) : 0); if (u <= 0) return;
      const came = root.Purchase.list().filter(b => b.at > s.at).flatMap(b => b.lines.filter(q => n(q.name) === n(l.name)).map(q => q.item)), x = [...new Set(came)].map(Stock.get).filter(q => q && (l.unit !== 'loose' || (Stock.per(q) || 1) === (Stock.per({ pack: l.from[0].pack }) || Stock.per(q) || 1)) && Stock.units(q) >= need(l, q, u))[0]; o.push({ sale: s, i, line: l, units: u, item: x || null }); })); return o.reverse();
  }
  /* 2 packs written by hand are 2 of whatever the pack holds */
  const need = (l, x, u) => (l.unit === 'loose' ? u : u * (Stock.per(x) || 1) / (Stock.per({ pack: l.from[0].pack }) || 1));
  function meet(sale, i) {
    const t = temps().filter(x => x.sale.id === sale && x.i === i)[0]; if (!t || !t.item) return { ok: false }; const id = t.item.id, u = need(t.line, t.item, t.units);
    const { kept } = Stock.change(S => { const x = S.items.filter(q => q.id === id)[0], s = S.sales.filter(q => q.id === sale)[0], l = s.lines[i], f = l.from[0], was = x.qty, k = u / t.units; if (Stock.touch) Stock.touch(s); Stock.setUnits(x, Stock.units(x) - u); Stock.note('sale', x, was); l.met = true; l.from.forEach(q => { q.units *= k; q.item = id; q.pack = x.pack; if (!q.batch) q.batch = x.batch || ''; if (!q.exp) q.exp = x.exp || ''; if (x.cost > 0) q.cost = x.cost / (Stock.per(x) || 1); }); }); return { ok: true, kept, ids: [id] };
  }
  root.Rand = { KINDS, letter, money, split, add, edit, done, off, expense, quick, open, strict, credits, left, waits, list, get, temps, meet, put, check: () => all().filter(waits).length + temps().filter(t => t.item).length };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Rand;
})(typeof window !== 'undefined' ? window : globalThis);
