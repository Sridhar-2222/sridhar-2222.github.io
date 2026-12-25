/* What a patient gets from this shop, on the chemist's side (owner, 22 Dec 2026, 11:05 PM: "those benefits pertaining to patient all has to reflect here"; the full list is in functions/26-patients.md).
   S.care: one record for a patient, made only when something is written about them: { id, at, who, phone, home, allergy: [text], docs: [{ id, at, date, kind, name, pics: [key on this phone] }] (made with the first paper), reads: [{ at, date, k: 'bp'|'sugar'|'weight', v }], shots: [{ id, name, due, done }], dose: [{ name, strength, m, n, e, food: 'after'|'before'|'' }] } ; home = the same word for all of one family
   S.jobs: { id, no, at, date, kind, who, phone, what, qty, due, how, addr, when, rx, pic, state, log } ; kind: want (not available), ready (pack it for them), rent, home (service at home), old (old medicines taken back)
   Nothing here is medical advice: what to take and which vaccine on which day is only what the chemist writes from the prescription or the card. The allergy check compares names, no more. No message leaves the app. Stock and money do not change here. */
(function (root) {
  'use strict';
  const Stock = root.Stock, n = Stock.norm, now = () => new Date().toISOString(), today = () => root.Sale.today(), tidy = v => String(v == null ? '' : v).replace(/\s+/g, ' ').trim(), text = v => /[^\s\d]{2}/.test(v || '');
  const phoneOk = v => !v || /^\+?\d[\d\s-]{8,14}$/.test(v), one = (a, b) => root.Orders.one(a, b);
  const all = () => Stock.book('care'), of = p => all().filter(x => one(x, p))[0] || { who: p.who, phone: p.phone || '', home: '', allergy: [], reads: [], shots: [], dose: [] };
  /* writes into this patient's record, made now if there is none */
  function put(p, f) {
    if (!text(p.who) || !phoneOk(p.phone)) return { ok: false };
    const { kept, r } = Stock.change(S => { const x = rec(S, p); f(x, S); return x.id; }); return { ok: true, kept, ids: [r] };
  }
  function rec(S, p) { let x = (S.care = S.care || []).filter(q => one(q, p))[0]; if (!x) { x = { id: 'C' + (S.nextCare = (S.nextCare || 0) + 1), at: now(), who: tidy(p.who), phone: tidy(p.phone), home: '', allergy: [], reads: [], shots: [], dose: [] }; S.care.push(x); } return x; }
  const add = p => put(p, () => { });
  /* another name or phone for this patient (owner, 25 Dec 2026: "provision for edit"). Bills already made keep the old words: the record remembers them in was, so that his old bills still stand under him */
  function edit(p, v) {
    const to = { who: tidy('who' in v ? v.who : p.who), phone: tidy('phone' in v ? v.phone : p.phone) }; if (!text(to.who) || !phoneOk(to.phone)) return { ok: false }; if (one(p, to) && to.who === p.who && to.phone === (p.phone || '')) return { ok: true, same: true, p: to };
    if (!one(p, to) && root.Orders.patients(to.who).some(x => one(x, to))) return { ok: false, why: 'This patient is already on the list' };
    const old = { who: p.who, phone: p.phone || '' }, { kept } = Stock.change(S => {
      const x = rec(S, p), at = now(); (S.refills || []).forEach(r => { if (r.state === 'open' && one(r, old)) Object.assign(r, to); }); (S.jobs || []).forEach(j => { if (!over(j) && one(j, old)) Object.assign(j, to); });
      (S.rare || []).forEach(r => { if (one(r, old) && !(root.Rare && ['given', 'off'].includes(root.Rare.state(r)))) Object.assign(r, to); });
      x.was = (x.was || []).filter(w => !one(w, to) && !one(w, old)); if (!one(old, to)) x.was.push(Object.assign({ till: at }, old)); Object.assign(x, to);
    }); return { ok: true, kept, p: to };
  }
  /* ---- family ---- */
  const family = p => { const x = of(p); return x.home ? all().filter(q => q.home === x.home && !one(q, p)) : []; };
  function join(p, q) { if (one(p, q)) return { ok: false }; return put(p, (x, S) => { const y = rec(S, q), a = x.home, b = y.home, k = a || b || x.id; x.home = k; y.home = k; if (a && b && a !== b) S.care.forEach(z => { if (z.home === b) z.home = k; }); }); }
  const leave = p => put(p, x => { x.home = ''; });
  /* ---- allergy: the word he wrote, against the names of what is inside each medicine on the bill ---- */
  const KIN = [[/^penicil/, /cillin/], [/^sul(f|ph)a/, /sul(f|ph)a(?!te|ph)/]];
  const parts = name => { const m = Stock.med(name); return (m ? m.salt.split(/\s*\+\s*/) : []).map(n).filter(Boolean); };
  function hit(word, name) {
    const w = n(word); if (w.length < 3) return false; const inside = parts(name), l = [n(name), ...inside], own = parts(word), kin = KIN.filter(k => k[0].test(w))[0]; if (kin) return l.some(x => kin[1].test(x)); /* a whole family of medicines */
    return l.some(x => x.includes(w)) || own.some(x => inside.includes(x));
  }
  /* the same name is enough here when one side has no phone: better to ask once too often */
  const near = (a, b) => n(a.who) === n(b.who) && (!n(a.phone || '') || !n(b.phone || '') || n(a.phone) === n(b.phone));
  function clash(p, list) { if (!text(p.who)) return []; const l = [...new Set(all().filter(x => near(x, p) || (x.was || []).some(w => near(w, p))).flatMap(x => x.allergy))], o = []; list.forEach(d => l.forEach(w => { if (d.name && hit(w, d.name) && !o.some(x => x.name === d.name)) o.push({ name: d.name, word: w }); })); return o; }
  const allergy = (p, w) => (tidy(w).length > 2 ? put(p, x => { if (!x.allergy.some(q => n(q) === n(w))) x.allergy.push(tidy(w)); }) : { ok: false }), noAllergy = (p, w) => put(p, x => { x.allergy = x.allergy.filter(q => q !== w); });
  const editAllergy = (p, w, v) => (tidy(v).length > 2 ? put(p, x => { x.allergy = [...new Set(x.allergy.map(q => (q === w ? tidy(v) : q)))]; }) : { ok: false });
  /* ---- health book: only what was measured, no opinion on it ---- */
  const READ = { bp: v => { const m = /^(\d{2,3})\s*[\/\- ]\s*(\d{2,3})$/.exec(v); return m && +m[1] >= 50 && +m[1] <= 280 && +m[2] >= 30 && +m[2] <= 180 && +m[1] > +m[2] ? m[1] + '/' + m[2] : null; }, sugar: v => (/^\d{2,3}$/.test(v) && +v >= 20 ? v : null), weight: v => (/^\d{1,3}(\.\d)?$/.test(v) && +v > 0 && +v <= 300 ? String(+v) : null) };
  const readOk = (k, v) => !!READ[k](tidy(v)), read = (p, k, v) => (READ[k] && readOk(k, v) ? put(p, x => { x.reads.push({ at: now(), date: today(), k, v: READ[k](tidy(v)) }); }) : { ok: false }), unread = (p, at) => put(p, x => { x.reads = x.reads.filter(q => q.at !== at); }), editRead = (p, at, k, v) => (READ[k] && readOk(k, v) ? put(p, x => { x.reads.forEach(q => { if (q.at === at) q.v = READ[k](tidy(v)); }); }) : { ok: false });
  /* ---- vaccination dates, from the child's or the mother's own card ---- */
  const shot = (p, name, due) => (tidy(name).length > 1 && /^20\d\d-\d\d-\d\d$/.test(due) ? put(p, x => { x.shots.push({ id: 'v' + Date.now().toString(36) + x.shots.length, name: tidy(name), due, done: '' }); }) : { ok: false }), shotDone = (p, id) => put(p, x => { x.shots.forEach(s => { if (s.id === id) s.done = today(); }); }), noShot = (p, id) => put(p, x => { x.shots = x.shots.filter(s => s.id !== id); }), editShot = (p, id, v) => (('name' in v && tidy(v.name).length < 2) || ('due' in v && !/^20\d\d-\d\d-\d\d$/.test(v.due)) ? { ok: false } : put(p, x => { x.shots.forEach(s => { if (s.id === id) { if ('name' in v) s.name = tidy(v.name); if ('due' in v) s.due = v.due; } }); }));
  const shots = () => all().flatMap(x => x.shots.filter(s => !s.done).map(s => ({ p: x, s }))).sort((a, b) => (a.s.due < b.s.due ? -1 : 1));
  /* ---- family papers: what it is and its date are in the record, the pictures stay on the phone that took them ---- */
  const DOCS = { lab: 'Lab report', rx: 'Prescription', scan: 'Scan or X-ray', hosp: 'Hospital paper', ins: 'Insurance paper', bill: 'Medical bill', other: 'Other paper' };
  function paperDay(t) { const m = /^\s*(\d{1,2})\s*[\/\-. ]\s*(\d{1,2})\s*[\/\-. ]\s*(20\d\d|19\d\d|\d\d)\s*$/.exec(t || ''); if (!m) return null; const d = (m[3].length === 2 ? '20' + m[3] : m[3]) + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2), x = new Date(d + 'T00:00:00Z'); return !isNaN(x) && x.toISOString().slice(0, 10) === d && d <= today() ? d : null; }
  const papers = x => x.docs || [], doc = (p, d) => (DOCS[d.kind] && d.pics && (d.pics.length || text(d.name)) && /^\d{4}-\d\d-\d\d$/.test(d.date) ? put(p, x => { (x.docs = x.docs || []).push({ id: 'd' + Date.now().toString(36) + x.docs.length, at: now(), date: d.date, kind: d.kind, name: tidy(d.name), pics: d.pics.slice() }); }) : { ok: false }), morePages = (p, id, l) => put(p, x => { papers(x).forEach(d => { if (d.id === id) d.pics.push(...l); }); }), noDoc = (p, id) => put(p, x => { x.docs = papers(x).filter(d => d.id !== id); }), editDoc = (p, id, v) => (('kind' in v && !DOCS[v.kind]) || ('date' in v && !/^\d{4}-\d\d-\d\d$/.test(v.date || '')) ? { ok: false } : put(p, x => { papers(x).forEach(d => { if (d.id === id) { if (v.kind) d.kind = v.kind; if ('name' in v) d.name = tidy(v.name); if (v.date) d.date = v.date; } }); }));
  /* a paper goes to another person of the same family */
  const moveDoc = (p, id, q) => { const d = papers(of(p)).filter(x => x.id === id)[0]; if (!d || one(p, q)) return { ok: !!d }; const { kept } = Stock.change(S => { const a = rec(S, p), b = rec(S, q); a.docs = papers(a).filter(x => x.id !== id); (b.docs = b.docs || []).push(d); }); return { ok: true, kept }; };
  /* this patient's and the whole family's, the newest paper first */
  const docs = p => [of(p), ...family(p)].flatMap(x => papers(x).map(d => ({ p: x, d }))).sort((a, b) => (b.d.date + b.d.at < a.d.date + a.d.at ? -1 : 1)), keptPics = () => new Set(all().flatMap(papers).flatMap(d => d.pics));
  /* ---- how to take it ---- */
  const NUM = { '½': .5, '1/2': .5 }, num = s => (s in NUM ? NUM[s] : +s);
  function times(v) { const m = /^\s*(½|1\/2|\d(?:\.5)?)\s*[-, ]\s*(½|1\/2|\d(?:\.5)?)\s*[-, ]\s*(½|1\/2|\d(?:\.5)?)\s*$/.exec(v || ''); if (!m) return null; const l = m.slice(1).map(num); return l.some(x => x > 0) && l.every(x => x <= 4) ? l : null; }
  const setDose = (p, d) => { const l = times(d.t); if (!l || !text(d.name)) return { ok: false }; return put(p, x => { const y = { name: tidy(d.name), strength: tidy(d.strength), m: l[0], n: l[1], e: l[2], food: ['after', 'before'].includes(d.food) ? d.food : '' }, i = x.dose.findIndex(q => n(q.name) === n(y.name)); i < 0 ? x.dose.push(y) : x.dose[i] = y; }); }, nameDose = (p, name, v) => (text(v) ? put(p, x => { if (!x.dose.some(q => q.name !== name && n(q.name) === n(v))) x.dose.forEach(q => { if (q.name === name) q.name = tidy(v); }); }) : { ok: false }), noDose = (p, name) => put(p, x => { x.dose = x.dose.filter(q => q.name !== name); });
  /* what so many days need, and what the shop has. have = null when this medicine is not counted in tablets here */
  const need = (p, days) => of(p).dose.map(d => { const l = Stock.list(d.name).filter(i => n(i.name) === n(d.name) && Stock.state(i.exp) !== 'expired'), tab = l.some(i => Stock.per(i) > 1); return { d, qty: Math.ceil((d.m + d.n + d.e) * days), have: l.length ? (tab ? l.reduce((a, i) => a + Stock.units(i), 0) : null) : 0 }; });
  /* ---- a batch that is called back: who took it home, and what is still on the shelf ---- */
  function batch(b) {
    const k = n(b || ''); if (k.length < 2) return null; const people = [];
    Stock.book('sales').slice().reverse().forEach(s => s.lines.forEach((l, i) => { const f = (l.from || []).filter(x => n(x.batch || '') === k); if (f.length && !(root.Back && root.Back.gone(s, i))) people.push({ who: s.who || '', phone: s.phone || '', date: s.date, no: s.no || '', sale: s.id, name: l.name, qty: l.qty, unit: l.unit }); }));
    return { people, shelf: Stock.list('').filter(x => n(x.batch || '') === k && Stock.units(x) > 0) };
  }
  /* ---- a cheaper brand of the same medicine, only from his own shelf and his own MRP ---- */
  function cheaper(name) {
    const m = Stock.ready() && Stock.bank(name)[0], sure = m && n(m.name) === n(name) ? m : null; if (!sure) return { found: m || null, list: [] };
    const each = i => (+i.mrp > 0 ? +i.mrp / (Stock.per(i) || 1) : null), shelf = q => Stock.list(q).filter(i => n(i.name) === n(q) && Stock.units(i) > 0 && Stock.state(i.exp) !== 'expired' && each(i)), best = q => shelf(q).map(i => ({ item: i, each: each(i) })).sort((a, b) => a.each - b.each)[0];
    const o = Stock.others(sure.id), mine = best(sure.name), all1 = Stock.list('').filter(i => n(i.name) === n(sure.name) && each(i)).map(each)[0], base = mine ? mine.each : all1 || null;
    return { found: sure, clear: o.clear, base, list: o.list.map(b => ({ b, x: best(b.name) })).filter(q => q.x && (!base || q.x.each < base)).sort((a, b) => a.x.each - b.x.each) };
  }
  /* ---- small jobs for a patient ---- */
  const STEPS = { want: ['wait', 'told'], ready: ['pack', 'ready', 'way', 'given'], rent: ['out', 'back'], home: ['booked', 'done'], old: ['kept', 'safe'] };
  const jobs = () => Stock.book('jobs'), get = id => jobs().filter(x => x.id === id)[0], over = x => x.state === 'off' || x.state === STEPS[x.kind][STEPS[x.kind].length - 1];
  const list = (kind, old, q) => { q = n(q || ''); return jobs().filter(x => x.kind === kind && over(x) === !!old && (!q || n(x.who + x.phone + x.what).includes(q))).sort((a, b) => ((a.due || '9') + a.at < (b.due || '9') + b.at ? -1 : 1)); };
  function job(kind, v) {
    if (!STEPS[kind] || !text(v.who) || !phoneOk(v.phone) || (!text(v.what) && !v.pic)) return { ok: false };
    const { kept, r } = Stock.change(S => { const at = now(), k = S.nextJob = (S.nextJob || 0) + 1, state = STEPS[kind][0]; (S.jobs = S.jobs || []).push({ id: 'J' + k, no: 'P-' + (root.Share ? root.Share.nice(k) : k), at, date: today(), kind, who: tidy(v.who), phone: tidy(v.phone), what: tidy(v.what), qty: tidy(v.qty), due: v.due || '', how: v.how || '', addr: tidy(v.addr), when: v.when || '', rx: v.rx === 'yes', pic: v.pic || '', ...(v.src ? { src: v.src } : {}), state, log: [{ at, state }] }); return 'J' + k; }); return { ok: true, kept, ids: [r] };
  }
  function step(id, to) { const x = get(id); if (!x || over(x) || !(to === 'off' || STEPS[x.kind].indexOf(to) > STEPS[x.kind].indexOf(x.state))) return { ok: false }; if (x.kind === 'home' && to === 'done' && x.what === 'Injection' && !x.rx) return { ok: false, why: 'Prescription not seen' }; const { kept } = Stock.change(S => { const y = S.jobs.filter(q => q.id === id)[0]; y.state = to; y.log.push({ at: now(), state: to }); }); return { ok: true, kept, ids: [id] }; }
  function editJob(id, v) { const x = get(id), KEYS = ['what', 'qty', 'due', 'addr', 'when', 'how']; if (!x || over(x) || ('what' in v && !text(v.what)) || Object.keys(v).some(k => !KEYS.includes(k))) return { ok: false }; const { kept } = Stock.change(S => { const y = S.jobs.filter(q => q.id === id)[0]; KEYS.forEach(k => { if (k in v) y[k] = tidy(v[k]); }); }); return { ok: true, kept, ids: [id] }; }
  const seen = id => { const { kept } = Stock.change(S => { S.jobs.filter(q => q.id === id)[0].rx = true; }); return { ok: true, kept }; };
  /* the wanted medicine has come: found by itself in the stock */
  const here = x => x.kind === 'want' && x.state === 'wait' && Stock.list(x.what).filter(i => (n(i.name) === n(x.what) || n(i.name + i.strength) === n(x.what)) && Stock.units(i) > 0 && Stock.state(i.exp) !== 'expired')[0] || null;
  root.Care = { all, of, add, edit, editAllergy, editRead, editShot, editDoc, moveDoc, nameDose, editJob, family, join, leave, allergy, noAllergy, clash, hit, read, readOk, unread, shot, shotDone, noShot, shots, DOCS, paperDay, doc, docs, morePages, noDoc, keptPics, times, setDose, noDose, need, batch, cheaper, STEPS, list, get, over, job, step, seen, here, phoneOk, text };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Care;
})(typeof window !== 'undefined' ? window : globalThis);
