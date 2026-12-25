/* Update your shop, train your staff (owner, 23 Dec 2026, 7:31 and 7:34 AM).
   S.newp: { id, at, date, kind: 'new'|'care'|'costly', name, by, what, rx: 'yes'|'no'|'' } = what the chemist writes himself: a new product, or a medicine for one of the two lists below; by = its company, or where to get it.
   A medicine that came into the shop for the first time in the last 30 days stands in New products by itself.
   A new product also has { salt, strength, form, mrp } (25 Dec 2026): only the name is needed, the rest is filled whenever he likes, each word is saved by itself. Not checked.
   CARE and COSTLY are names only, no use and no dose. CARE starts from the project's "Critical care top 10" sheet of 21 Dec 2026, with common emergency medicines whose brands are in the medicine list. NOT YET CHECKED by the owner or by a doctor. */
(function (root) {
  'use strict';
  const Stock = root.Stock, n = Stock.norm, text = v => /[^\s\d]{2}/.test(v || ''), tidy = v => String(v || '').replace(/\s+/g, ' ').trim(), DAYS = 30;
  const CARE = ['Ceftriaxone', 'Meropenem', 'Piperacillin + Tazobactam', 'Colistin', 'Vancomycin', 'Pantoprazole', 'Ondansetron', 'Paracetamol', 'Hydrocortisone', 'Dexamethasone', 'Furosemide', 'Enoxaparin', 'Heparin', 'Norepinephrine', 'Adrenaline', 'Dopamine', 'Dobutamine', 'Vasopressin', 'Amiodarone', 'Midazolam', 'Propofol'];
  const COSTLY = ['Human Normal Immunoglobulin', 'Human Albumin', 'Anti-D (Rho) Immunoglobulin', 'Tenecteplase', 'Alteplase', 'Liposomal Amphotericin B', 'Caspofungin', 'Micafungin', 'Teicoplanin', 'Tigecycline', 'Rituximab', 'Filgrastim', 'Epoetin Alfa', 'Octreotide', 'Terlipressin', 'Levosimendan'];
  const all = () => Stock.book('newp'), own = kind => all().filter(x => x.kind === kind), get = id => all().filter(x => x.id === id)[0];
  function add(kind, v) {
    if (!['new', 'care', 'costly'].includes(kind) || !text(v.name)) return { ok: false }; if (own(kind).some(x => n(x.name) === n(v.name))) return { ok: false, why: 'Already on this list' };
    const { kept, r } = Stock.change(S => { const k = S.nextNewp = (S.nextNewp || 0) + 1; (S.newp = S.newp || []).push({ id: 'N' + k, at: new Date().toISOString(), date: root.Sale.today(), kind, name: tidy(v.name), by: tidy(v.by), what: tidy(v.what), rx: v.rx === 'yes' || v.rx === 'no' ? v.rx : '', ...(kind === 'new' ? { salt: tidy(v.salt), strength: tidy(v.strength), form: tidy(v.form), mrp: +v.mrp > 0 ? +v.mrp : '' } : {}) }); return 'N' + k; }); return { ok: true, kept, ids: [r] };
  }
  /* one word of it changed: { name } or { mrp } and so on. The old one comes back with Undo */
  const EDIT = ['name', 'salt', 'strength', 'form', 'by', 'mrp', 'rx', 'what'];
  function edit(id, v) {
    const o = get(id); if (!o) return { ok: false }; const k = Object.keys(v).filter(x => EDIT.includes(x)); if ('name' in v && !text(v.name)) return { ok: false }; if ('name' in v && own(o.kind).some(x => x !== o && n(x.name) === n(v.name))) return { ok: false, why: 'Already on this list' };
    if ('mrp' in v && v.mrp !== '' && !(+v.mrp > 0 && +v.mrp <= 200000)) return { ok: false }; const { kept } = Stock.change(S => { const x = S.newp.filter(q => q.id === id)[0]; k.forEach(f => { x[f] = f === 'mrp' ? (v.mrp === '' ? '' : +v.mrp) : tidy(v[f]); }); }); return { ok: true, kept };
  }
  const drop = id => { const { kept } = Stock.change(S => { S.newp = (S.newp || []).filter(x => x.id !== id); }); return { ok: true, kept }; };
  /* bought for the first time in these days: no older bill has it, and no older stock */
  function came() {
    const from = root.Orders.inDays(-DAYS), first = new Map(); root.Purchase.list().slice().sort((a, b) => (a.at < b.at ? -1 : 1)).forEach(b => b.lines.forEach(l => { const k = n(l.name); if (!first.has(k)) first.set(k, { name: l.name, by: b.who || '', date: b.date, at: b.at, first: l.first }); }));
    const old = new Map(); Stock.list().forEach(x => { const s = String(x.since || x.at || ''), k = n(x.name); if (!old.has(k) || s < old.get(k)) old.set(k, s); });
    return [...first].filter(([k, f]) => f.first && root.Acc.local(f.at) >= from && !(old.get(k) && old.get(k).slice(0, 19) < f.at.slice(0, 19))).map(([, f]) => f);
  }
  /* newest first; one he wrote himself stands once, also when it has come since */
  function news(q) { q = n(q || ''); const w = own('new'), c = came().filter(f => !w.some(x => n(x.name) === n(f.name))); return [...w.map(x => ({ own: x, name: x.name, date: x.date, at: x.at })), ...c.map(f => ({ own: null, name: f.name, by: f.by, date: f.date, at: f.at }))].filter(x => !q || n(x.name + (x.own ? x.own.by : '')).includes(q)).sort((a, b) => (a.at < b.at ? 1 : -1)); }
  /* one medicine for each day: the new ones and everything on the shelf that is in the medicine list, one after the other */
  function lessons() { const seen = new Set(), o = []; [...news().map(x => x.name), ...Stock.list().map(x => x.name)].forEach(w => { const k = n(w); if (!seen.has(k) && Stock.known(w)) { seen.add(k); o.push(w); } }); return o; }
  const dayNo = () => Math.floor(Date.parse(root.Sale.today() + 'T00:00:00Z') / 864e5), lesson = i => { const l = lessons(); return l.length ? { name: l[(dayNo() + i) % l.length], of: l.length } : null; };
  const FORM = /inj|\biv\b|pfs|infusion|emulsion|syringe|vial/i, list = kind => { const l = Stock.inside(kind === 'care' ? CARE : COSTLY, FORM).filter(x => x.list.length); return l; };
  /* his own costly packs: MRP of one thousand rupees or more */
  const dear = () => { const seen = new Set(); return Stock.list().filter(x => +x.mrp >= 1000 && !seen.has(n(x.name)) && seen.add(n(x.name))); };
  root.Fresh = { DAYS, CARE, COSTLY, own, get, add, edit, drop, came, news, lessons, lesson, list, dear, text };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Fresh;
})(typeof window !== 'undefined' ? window : globalThis);
