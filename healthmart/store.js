/* What happens in the health mart, without any page code. One saved object S.
   Three views are kept apart on purpose: forDist gives a distributor only shop, product and quantity; forPatient gives a patient only their own chemist's answers.
   S.link joins a request or an order to a patient's ask. Only the chemist's side reads it. */
(function (root) {
const D = typeof module !== 'undefined' ? require('./data.js') : root.DATA;
const CU = typeof module !== 'undefined' ? require('./rules.js') : root.CU;
/* critical care: the same columns as medicine; storage is read from the other columns */
CU.TYPES.crit = { name: 'Critical care', fields: CU.TYPES.med.fields };
CU.TYPES.con = { name: 'Consumer', fields: CU.TYPES.oth.fields };
const WHEN = ['Today 5 PM', 'Tomorrow 11 AM', 'In 2 days'];
const ME = { c: 'c1' }, copy = x => JSON.parse(JSON.stringify(x)), r2 = v => Math.round(v * 100) / 100;
const day = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const month = n => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
const left = d => { const [y, m, x] = d.split('-').map(Number), t = new Date(); return Math.round((Date.UTC(y, m - 1, x) - Date.UTC(t.getFullYear(), t.getMonth(), t.getDate())) / 864e5); };

function fresh() {
  const stock = {}; for (const d in D.STOCK) { stock[d] = {}; for (const p in D.STOCK[d]) { const [q, rate, offer] = D.STOCK[d][p]; stock[d][p] = { q, rate, offer: offer || '' }; } }
  return { v: 6, n: 100, stock, traders: copy(D.DISTS), tr: {}, added: [], serv: ['refill', 'doubt', 'home', 'bp', 'order', 'aid'], open: true, held: {}, did: {}, link: {},
    join: { d1: { c1: 'ok', c2: 'ok', c3: 'wait' }, d2: { c1: 'ok' }, d3: { c1: 'ok', c2: 'ok' }, d4: { c1: 'ok' }, d5: {} },
    shelf: { m1: 22, m4: 10, m6: 9, m9: 14, m12: 6, m15: 3, m18: 0, m19: 12, m22: 12, s2: 10, s3: 3, b1: 2 },
    pats: [{ id: 'p1', name: 'Ravi', code: '4821', joined: false }, { id: 'p2', name: 'Lakshmi', code: '7315', joined: true }, { id: 'p3', name: 'Salma', code: '2690', joined: true }],
    me: '',
    asks: [{ id: 'k1', pat: 'p2', pid: 'm21', q: 1, state: 'new', slip: '', at: 1 }],
    reqs: [{ id: 'r1', shop: 'c2', pid: 's1', q: 2, ans: { d3: { s: 'wait' } }, at: 2 }, { id: 'r2', shop: 'c2', pid: 'm9', q: 5, ans: { d1: { s: 'wait' } }, at: 2 }],
    orders: [{ id: 'o1', shop: 'c2', d: 'd1', pid: 'm1', q: 10, rate: 22.4, offer: '10 + 1', state: 'new', at: 3 }, { id: 'o2', shop: 'c1', d: 'd2', pid: 'm3', q: 5, rate: 14.8, offer: '', state: 'sent', when: WHEN[0], at: 4 }, { id: 'o3', shop: 'c1', d: 'd1', pid: 'm9', q: 20, rate: 9.3, offer: '', state: 'got', on: day(-6), at: 1 }],
    msgs: [], doubts: [], take: [{ pat: 'p2', pid: 'm18', m: 1, n: 1, food: 'after' }], docs: [{ id: 'x1', who: 'c1', kind: 'Licence', name: 'Drug licence, sample', date: day(-40), amt: 0, dir: '' }, { id: 'x2', who: 'c1', kind: 'Bill', name: 'Electricity bill, sample', date: day(-8), amt: 1450, dir: 'out' }],
    catCode: { c1: 'C-6407', c2: 'C-8162', c3: 'C-1925' }, extra: [{ id: 'e1', code: 'C-5038', shop: 'c2', pid: 'm18', q: 6, exp: month(9), asks: [] }, { id: 'e2', code: 'C-7714', shop: 'c2', pid: 's4', q: 5, exp: month(20), asks: [] }, { id: 'e3', code: 'C-2741', shop: 'c1', pid: 'm9', q: 5, exp: month(11), asks: [{ id: 'a1', code: 'C-3390', by: 'c2', q: 3, state: 'new', d: '' }] }],
    bills: [{ id: 'b1', no: 41, pat: 'p1', date: day(-12), lines: [{ pid: 'm5', q: 1, mrp: 108.36 }] }, { id: 'b2', no: 44, pat: 'p2', date: day(-19), lines: [{ pid: 'm18', q: 1, mrp: 43.01 }] }],
    refills: [{ id: 'f1', pat: 'p1', pid: 'm5', q: 1, due: day(3) }, { id: 'f2', pat: 'p2', pid: 'm18', q: 1, due: day(1) }] };
}
let S = fresh();
/* each kind of seller has an own door: d = distributors of medicines, i = critical care, s = surgicals, n = consumer products */
const DOORS = { d: ['med'], i: ['crit'], s: ['sur'], n: ['con'] }, doorOf = d => Object.keys(DOORS).find(k => DOORS[k].includes(d.sells[0]));
const dists = () => S.traders, secOf = type => Object.keys(D.SECTIONS).find(k => D.SECTIONS[k].includes(type)), sells = (d, type) => d.sells.includes(secOf(type)), auto = d => !!(one(S.traders, d) || {}).auto;
const id = k => k + (++S.n), one = (l, i) => l.find(x => x.id === i);
const all = () => D.PRODUCTS.concat(S.added);
const prod = pid => all().find(p => p.id === pid);
const nameOf = x => x.pid ? prod(x.pid).name : x.text;
const norm = s => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
/* same medicine, strength, form and release type. Never for a product that is not in the bank */
const famOf = p => p && (p.type === 'med' || p.type === 'crit') && p.salts && p.strength && p.form && !p.added ? [p.salts, p.strength, p.form, p.rel].map(norm).join('|') : '';
const same = pid => { const f = famOf(prod(pid)); return f ? all().filter(p => p.id !== pid && famOf(p) === f).sort((a, b) => a.mrp / a.units - b.mrp / b.units) : []; };
function find(q, lim) {
  const n = norm(q); if (!n) return [];
  const l = all().map(p => { const a = norm(p.name), b = norm(p.salts || p.detail); return [a.startsWith(n) ? 0 : a.includes(n) ? 1 : b.startsWith(n) ? 2 : b.includes(n) ? 3 : 9, p]; }).filter(x => x[0] < 9);
  return l.sort((a, b) => a[0] - b[0]).slice(0, lim || 12).map(x => x[1]);
}
const level = q => q >= 10 ? 'In stock' : q > 0 ? 'Low' : 'Out';

/* ---- chemist ---- */
const joined = (d, c) => (S.join[d] || {})[c] === 'ok';
/* a distributor's line as a shop sees it: no rate and no offer before the licence check */
function sellers(pid, c) {
  return dists().filter(d => S.stock[d.id][pid]).map(d => { const l = S.stock[d.id][pid], ok = joined(d.id, c); return { d: d.id, name: d.name, level: level(l.q), ok, rate: ok ? l.rate : null, offer: ok ? l.offer : '' }; })
    .sort((a, b) => (b.level !== 'Out') - (a.level !== 'Out') || (b.ok - a.ok) || a.rate - b.rate);
}
function askAll(x, q, ask) {
  const type = x.pid ? prod(x.pid).type : '', ans = {}, r = { id: id('r'), shop: ME.c, q, ans, at: S.n };
  if (x.pid) r.pid = x.pid; else r.text = String(x.text || '').trim().slice(0, 60);
  for (const d of dists()) if (joined(d.id, ME.c) && (!type || sells(d, type))) {
    if (!d.auto) { ans[d.id] = { s: 'wait' }; continue; }
    const l = x.pid && S.stock[d.id][x.pid]; /* this one answers by itself in the sample */
    ans[d.id] = l && l.q >= q ? { s: 'yes', rate: l.rate, q, when: WHEN[1] } : { s: 'no' };
  }
  S.reqs.push(r); if (ask) { S.link[r.id] = ask; const k = one(S.asks, ask); if (k && k.state === 'new') tell(ask, 'look'); }
  S.did.askall = 1; return r.id;
}
const reqFor = ask => S.reqs.filter(r => S.link[r.id] === ask).slice(-1)[0], orderFor = ask => S.orders.filter(o => S.link[o.id] === ask && o.state !== 'no').slice(-1)[0];
function order(d, x, q, o) {
  o = o || {}; if (!joined(d, ME.c) || !(q > 0)) return '';
  const l = (x.pid && S.stock[d][x.pid]) || {}, n = { id: id('o'), shop: ME.c, d, q, rate: o.rate != null ? o.rate : l.rate, offer: o.offer != null ? o.offer : l.offer || '', state: 'new', at: S.n };
  if (x.pid) n.pid = x.pid; else n.text = x.text; if (o.when) n.when = o.when;
  if (auto(d)) { n.state = 'sent'; n.when = n.when || WHEN[1]; }
  S.orders.push(n); if (o.req) one(S.reqs, o.req).done = n.id; if (o.ask) S.link[n.id] = o.ask;
  S.did.order = 1; return n.id;
}
function got(oid) { const o = one(S.orders, oid); if (!o || o.state !== 'sent') return false; o.state = 'got'; o.on = day(0); if (o.pid) S.shelf[o.pid] = (S.shelf[o.pid] || 0) + o.q + free(o); S.did.got = 1; return true; }
/* 10 + 1 means one more for every ten */
const free = o => { const m = /^(\d+) \+ (\d+)$/.exec(o.offer || ''); return m ? Math.floor(o.q / +m[1]) * +m[2] : 0; };
/* a name that is not in the bank has no shelf count: it is here once its order is received */
const hasText = ask => { const o = orderFor(ask); return !!o && !o.pid && o.state === 'got'; };
/* the chemist's word to the patient. x: { when, alt } */
function tell(ask, state, x) {
  const k = one(S.asks, ask); if (!k || k.state === 'done') return false; x = x || {};
  if (state === 'have' && !(k.pid ? (S.shelf[k.pid] || 0) >= k.q : hasText(ask))) return false;
  if (state === 'other' && (!same(k.pid).some(p => p.id === x.alt) || (prod(x.alt).rx && !x.doctor))) return false;
  k.state = state; k.news = 1; k.when = x.when || ''; k.alt = state === 'other' ? x.alt : ''; if (state === 'have') S.did.ready = 1; if (state === 'coming') S.did.told = 1; return true;
}
function addFromSlip(slip, pid, q) { const s = one(S.asks, slip); if (!s || !s.photo) return ''; const k = { id: id('k'), pat: s.pat, pid, q: q || 1, state: 'new', slip, at: S.n }; S.asks.push(k); s.state = 'read'; s.news = 1; return k.id; }
const needsSlip = k => !!(k.pid && prod(k.pid).rx && !k.slip && !k.seen);
function bill(ask, days, take) {
  const k = one(S.asks, ask); if (!k || !k.pid || k.state === 'done' || needsSlip(k) || (S.shelf[k.pid] || 0) < k.q) return '';
  const p = prod(k.pid), b = { id: id('b'), no: 45 + S.bills.length, pat: k.pat, date: day(0), lines: [{ pid: k.pid, q: k.q, mrp: p.mrp }], isNew: 1 };
  S.shelf[k.pid] -= k.q; k.state = 'done'; k.news = 0; S.bills.push(b);
  S.refills = S.refills.filter(f => !(f.pat === k.pat && f.pid === k.pid)); if (days) S.refills.push({ id: id('f'), pat: k.pat, pid: k.pid, q: k.q, due: day(days) });
  if (take && (take.m || take.a || take.n)) { S.take = S.take.filter(x => !(x.pat === k.pat && x.pid === k.pid)); S.take.push({ pat: k.pat, pid: k.pid, m: +!!take.m, a: +!!take.a, n: +!!take.n, food: ['before', 'after'].includes(take.food) ? take.food : '' }); }
  S.did.bill = 1; return b.id;
}
const total = b => r2(b.lines.reduce((a, l) => a + l.q * l.mrp, 0));
function addPat(name) { name = String(name || '').trim().slice(0, 40); if (!/\p{L}{2}/u.test(name)) return ''; let c; do c = String(1000 + Math.floor(Math.random() * 9000)); while (S.pats.some(p => p.code === c)); const p = { id: id('p'), name, code: c, joined: false }; S.pats.push(p); return p.id; }
function joinDist(d) { S.join[d][ME.c] = 'ok'; }
/* a new trader starts with an empty list; shops join it from My distributors */
function addTrader(name, sec) { name = String(name || '').trim().slice(0, 40); if (!/\p{L}{2}/u.test(name) || !D.SECTIONS[sec]) return ''; const d = { id: id('d'), name, sells: [sec], own: 1 }; S.traders.push(d); S.stock[d.id] = {}; S.join[d.id] = {}; return d.id; }
/* products of one section that any trader lists */
const inSection = k => all().filter(p => D.SECTIONS[k].includes(p.type) && dists().some(d => S.stock[d.id][p.id]));

/* ---- distributor: every value here comes from a fresh object with chosen fields only ---- */
const shop = c => D.SHOPS.find(s => s.id === c);
const line = x => { const o = { id: x.id, shop: shop(x.shop).name, item: nameOf(x), q: x.q }; if (x.pid) { const p = prod(x.pid); o.pid = x.pid; o.pack = p.pack; o.type = p.type; o.mrp = p.mrp; } return o; };
const forDist = d => ({
  reqs: S.reqs.filter(r => r.ans[d]).map(r => Object.assign(line(r), { ans: copy(r.ans[d]), closed: !!r.done && !S.orders.some(o => o.id === r.done && o.d === d), at: r.at })).reverse(),
  orders: S.orders.filter(o => o.d === d).map(o => Object.assign(line(o), { rate: o.rate, offer: o.offer, free: free(o), state: o.state, when: o.when || '', at: o.at })).reverse(),
  shops: D.SHOPS.filter(s => S.join[d][s.id]).map(s => ({ id: s.id, name: s.name, licence: s.licence, state: S.join[d][s.id] })),
  items: Object.keys(S.stock[d]).map(pid => Object.assign({ level: level(S.stock[d][pid].q) }, S.stock[d][pid], { p: prod(pid) })), held: copy(S.held[d] || []),
  msgs: S.msgs.filter(m => m.d === d).map(m => ({ id: m.id, kind: m.kind, shop: shop(m.shop).name, item: m.pid ? prod(m.pid).name : '', amt: m.amt || 0, day: m.day || '', state: m.state, news: !!m.newsD })).reverse(),
  moves: moves(d).map(([e, a]) => ({ id: a.id, from: shop(e.shop).name, to: shop(a.by).name, item: prod(e.pid).name, pid: e.pid, q: a.q, exp: e.exp, state: a.state }))
});
function answer(d, rid, a) {
  const r = one(S.reqs, rid); if (!r || !r.ans[d] || r.ans[d].s !== 'wait') return false;
  if (!a) { r.ans[d] = { s: 'no' }; r.news = 1; return true; }
  if (!(a.q > 0) || !(a.rate > 0) || (r.pid && a.rate > prod(r.pid).mrp)) return false;
  r.ans[d] = { s: 'yes', q: Math.min(a.q, r.q), rate: r2(a.rate), when: a.when }; r.news = 1; S.did.yes = 1; return true;
}
function move(d, oid, to, when) {
  const o = one(S.orders, oid); if (!o || o.d !== d) return false;
  if (to === 'ok' || to === 'no') { if (o.state !== 'new') return false; } else if (to !== 'sent' || o.state !== 'ok') return false;
  o.state = to; if (when) o.when = when; if (to === 'ok' && o.pid && S.stock[d][o.pid]) S.stock[d][o.pid].q = Math.max(0, S.stock[d][o.pid].q - o.q - free(o)); if (to === 'sent') S.did.sent = 1; return true;
}
const mayOffer = p => p.type !== 'baby';
function setLine(d, pid, v) { const l = S.stock[d][pid], p = prod(pid); if (!l || !(v.q >= 0) || !(v.rate > 0) || v.rate > p.mrp) return false; l.q = Math.floor(v.q); l.rate = r2(v.rate); if (v.offer != null) l.offer = mayOffer(p) ? v.offer : ''; return true; }
function setShop(d, c, ok) { S.join[d][c] = ok ? 'ok' : 'wait'; }
/* a list of the maker: rows of cells, read with the same rules as the company upload page */
function readList(name, rows, type) {
  const sh = CU.readSheet(name, rows), med = sh.type === 'med'; if (type) { sh.type = type; sh.map = CU.mapColumns(type, sh.head); }
  const seen = {}, L = CU.toProducts(sh).list.map(p => {
    const o = { type: p.t === 'con' ? (sh.head.some(x => /^age|stage/i.test(x)) || /baby|infant/i.test(p.name + ' ' + (p.kind || '')) || CU.detectRow([p.name, p.kind].join(' ')) === 'baby' ? 'baby' : 'oth') : p.t, name: p.name || '', pack: p.pack || '', mrp: CU.money(p.mrp), rate: CU.money(p.rate), company: p.company || '', salts: p.salts || '', strength: p.strength || '', form: p.form || '', detail: p.size || p.age || p.kind || '', q: 0, noStock: 1, offer: '', bad: '' };
    for (const k in p.x) { if (/stock|qty|quantity|balance/i.test(k)) o.noStock = 0, o.q = Math.max(0, Math.floor(CU.money(p.x[k]) || 0)); if (/storage|store|keep/i.test(k)) o.detail = p.x[k].slice(0, 40); if (/^age|stage/i.test(k) && !o.detail) o.detail = p.x[k].slice(0, 40); if (/offer|scheme|deal/i.test(k)) { const m = /(\d+)\s*\+\s*(\d+)/.exec(p.x[k]); if (m) o.offer = m[1] + ' + ' + m[2]; } }
    if (o.type === 'baby') o.offer = '';
    const size = v => (/\d+/.exec(String(v)) || [''])[0], hit = all().find(x => x.type === o.type && norm(x.name) === norm(o.name) && (!o.pack || size(o.pack) === size(x.pack))); if (hit) o.pid = hit.id; /* another pack size is another product */
    const key = norm([o.name, o.detail, o.pack].join('|'));
    if (!norm(o.name)) o.bad = 'No name'; else if (!(o.rate > 0)) o.bad = 'No rate'; else if ((o.mrp || (hit && hit.mrp)) && o.rate > Math.min(o.mrp || 1e9, hit ? hit.mrp : 1e9)) o.bad = 'Rate is more than MRP'; else if (seen[key]) o.bad = 'Written twice';
    seen[key] = 1; o.wait = !o.bad && !hit && (o.type === 'med' || o.type === 'crit'); return o;
  });
  return { type: sh.type, sec: D.SECTIONS[sh.type] ? sh.type : secOf(sh.type), looksMed: med, list: L };
}
function putList(d, L) {
  let n = 0; const held = [], H = S.held[d] = S.held[d] || [], T = one(S.traders, d);
  for (const o of L) if (!o.bad && !T.sells.includes(secOf(o.type))) T.sells.push(secOf(o.type)); /* a trader can sell in more than one section */
  for (const o of L) { if (o.bad) continue; if (o.wait) { held.push(o.name); if (!H.includes(o.name)) H.push(o.name); continue; }
    let pid = o.pid; if (!pid) { pid = id('u'); S.added.push({ id: pid, type: o.type, name: o.name.slice(0, 60), company: o.company.slice(0, 40), pack: o.pack.slice(0, 40), mrp: o.mrp || o.rate, detail: o.detail.slice(0, 40), added: 1 }); }
    S.stock[d][pid] = { q: o.q, rate: o.rate, offer: o.offer }; n++; }
  S.did.list = 1; return { n, held: held.length };
}

/* ---- catalogues: traders and shops see one another's products. A rate shows only to a joined shop; a shop's list shows names only, never how many, and only while the shop keeps it open ---- */
const shelfOf = c => (c === ME.c ? Object.keys(S.shelf).filter(p => S.shelf[p] > 0) : D.SHELVES[c] || []).map(prod).filter(Boolean);
/* viewer: a trader's id or the shop's id */
function catalogues(viewer) {
  return { traders: dists().filter(d => d.id !== viewer).map(d => ({ id: d.id, name: d.name, sells: d.sells.slice(), n: Object.keys(S.stock[d.id]).length })), shops: D.SHOPS.filter(c => c.id !== viewer && (c.id !== ME.c || S.open)).map(c => ({ id: shop(viewer) ? S.catCode[c.id].slice(2) : c.id, name: shop(viewer) ? S.catCode[c.id] : c.name, n: shelfOf(c.id).length })) }; /* a chemist sees another chemist's code, never the name */
}
function catalogue(viewer, who) {
  if (shop(viewer)) who = Object.keys(S.catCode).find(c => S.catCode[c].slice(2) === who) || (shop(who) ? '' : who); const d = one(S.traders, who), c = shop(who); if (who === viewer) return null;
  if (d) { const ok = joined(who, viewer); return { name: d.name, trader: true, rates: ok, items: Object.keys(S.stock[who]).map(pid => { const l = S.stock[who][pid], o = { p: prod(pid), level: level(l.q) }; if (ok) o.rate = l.rate; return o; }) }; }
  return c && (who !== ME.c || S.open) ? { name: shop(viewer) ? S.catCode[c.id] : c.name, trader: false, rates: false, items: shelfOf(who).map(p => ({ p })) } : null;
}

/* ---- patient: only their own things, no rates, no offers, no distributor ---- */
function join(code) { const p = S.pats.find(x => x.code === String(code).replace(/\D/g, '')); if (!p) return false; p.joined = true; S.me = p.id; S.did.join = 1; return true; }
function ask(pat, x) { const k = { id: id('k'), pat, q: x.q || 1, state: 'new', slip: '', at: S.n }; if (x.photo) k.photo = x.photo; else if (x.pid) k.pid = x.pid; else k.text = String(x.text).trim().slice(0, 60); S.asks.push(k); S.did.ask = 1; return k.id; }
function reply(kid, yes) { const k = one(S.asks, kid); if (!k || k.state !== 'other') return false; if (yes) { k.first = k.pid; k.pid = k.alt; } k.alt = ''; k.state = yes ? 'want' : 'nope'; return true; }
const forPatient = pat => ({
  chemist: shop(ME.c).name, name: (one(S.pats, pat) || {}).name,
  asks: S.asks.filter(k => k.pat === pat && k.state !== 'done').map(k => ({ id: k.id, item: k.photo ? '' : nameOf(k), photo: k.photo || '', q: k.q, state: k.state, when: k.when || '', news: !!k.news, alt: k.alt ? prod(k.alt).name : '', slipNeeded: needsSlip(k), home: k.home || '', homeWhen: k.homeWhen || '', mayHome: k.state === 'have' && !k.home && S.serv.includes('home') })).reverse(),
  take: S.take.filter(x => x.pat === pat).map(x => ({ pid: x.pid, item: prod(x.pid).name, m: x.m, a: x.a, n: x.n, food: x.food })).reverse(),
  doubts: S.doubts.filter(x => x.pat === pat).map(x => ({ id: x.id, text: x.text, ans: x.ans, news: !!x.news })).reverse(), mayAsk: S.serv.includes('doubt'),
  bills: S.bills.filter(b => b.pat === pat).map(b => ({ id: b.id, no: b.no, date: b.date, total: total(b), isNew: !!b.isNew, lines: b.lines.map(l => ({ item: prod(l.pid).name, pack: prod(l.pid).pack, q: l.q, mrp: l.mrp })) })).reverse(),
  refills: S.refills.filter(f => f.pat === pat).map(f => ({ id: f.id, pid: f.pid, item: prod(f.pid).name, q: f.q, due: f.due, left: left(f.due), asked: S.asks.some(k => k.pat === pat && k.pid === f.pid && k.state !== 'done' && k.state !== 'no') })).sort((a, b) => a.left - b.left)
});
/* the patient's own chemist: services, and things on the shelf that are not medicines. No list of medicines, so nothing here advertises one */
const myChemist = () => ({ name: shop(ME.c).name, services: D.SERVICES.filter(x => S.serv.includes(x[0])).map(x => ({ e: x[1], name: x[2] })), items: shelfOf(ME.c).filter(p => p.type !== 'med' && p.type !== 'crit').map(p => ({ id: p.id, name: p.name, type: p.type, detail: p.detail || p.pack })) });
const setServ = (k, on) => { S.serv = S.serv.filter(x => x !== k); if (on) S.serv.push(k); };
/* names only: a patient can look for a product, never see where it comes from or an offer */
const lookup = q => find(q, 30).filter(p => p.type !== 'crit').slice(0, 8) /* hospital injections are not for patients to ask */.map(p => ({ id: p.id, name: p.name, type: p.type, detail: p.type === 'med' ? p.pack : p.detail || p.pack }));

/* ---- messages between a distributor and a shop: a medicine has come, returns to pick up, a payment day. Only to a shop that joined, and never the same one twice while it waits ---- */
const dueOf = (d, c) => r2(S.orders.filter(o => o.d === d && o.shop === c && o.state === 'got' && !o.pay).reduce((a, o) => a + o.q * o.rate, 0));
function sayTo(d, c, kind, x) {
  x = x || {}; if (!joined(d, c) || !['come', 'ret', 'pay'].includes(kind)) return '';
  if (kind === 'come' && !(S.stock[d][x.pid] && S.stock[d][x.pid].q > 0)) return ''; if (kind === 'pay' && !(dueOf(d, c) > 0 && x.day)) return '';
  if (S.msgs.some(m => m.d === d && m.shop === c && m.kind === kind && m.state === 'new' && (m.pid || '') === (x.pid || ''))) return 'same';
  const m = { id: id('g'), d, shop: c, kind, state: 'new' }; if (kind === 'come') m.pid = x.pid; if (kind === 'pay') { m.amt = dueOf(d, c); m.day = x.day; } S.msgs.push(m); return m.id;
}
/* x: q for an order, day for another payment day */
function replyMsg(mid, yes, x) {
  const m = one(S.msgs, mid); if (!m || m.shop !== ME.c || m.state !== 'new') return false; x = x || {};
  if (m.kind === 'come' && yes) { const o = order(m.d, { pid: m.pid }, x.q); if (!o) return false; m.done = o; }
  if (m.kind === 'pay') { if (!yes && !x.day) return false; if (x.day) m.day = x.day; yes = true; }
  m.state = yes ? 'yes' : 'no'; m.newsD = 1; return true;
}
const payDay = o => { const m = S.msgs.filter(m => m.kind === 'pay' && m.d === o.d && m.shop === o.shop && m.state === 'yes').slice(-1)[0]; return m ? m.day : ''; };
/* the shop says it has paid; the distributor says the money came. No money moves here */
function paid(oid) { const o = one(S.orders, oid); if (!o || o.shop !== ME.c || o.state !== 'got' || o.pay) return false; o.pay = 'said'; return true; }
function moneyCame(d, oid) { const o = one(S.orders, oid); if (!o || o.d !== d || o.pay !== 'said') return false; o.pay = 'got'; return true; }

/* ---- extra stock between shops. Names, packs and expiry only; no price. It never goes from shop to shop: a distributor whom both shops joined takes it back and bills the other shop ---- */
const mayExtra = p => !!p && p.type !== 'crit' && p.type !== 'baby' && !p.special;
function addExtra(pid, q, exp) {
  if (!mayExtra(prod(pid)) || !(q > 0) || q > (S.shelf[pid] || 0)) return 'no'; if (!/^\d{4}-\d\d$/.test(exp || '')) return 'exp'; if (exp < month(3)) return 'near';
  S.extra = S.extra.filter(e => !(e.shop === ME.c && e.pid === pid && !e.asks.length)); if (S.extra.some(e => e.shop === ME.c && e.pid === pid && e.q > 0)) return 'same';
  S.extra.push({ id: id('e'), code: newCode(), shop: ME.c, pid, q, exp, asks: [] }); return 'ok';
}
const offExtra = eid => { const e = one(S.extra, eid); if (!e || e.shop !== ME.c) return false; e.q = 0; e.asks.forEach(a => { if (['new', 'yes'].includes(a.state)) a.state = 'no'; }); return true; };
const myExtra = () => S.extra.filter(e => e.shop === ME.c && (e.q > 0 || e.asks.some(a => ['move', 'sent'].includes(a.state))));
const bothJoined = (e, by) => dists().filter(d => joined(d.id, e.shop) && joined(d.id, by) && sells(d, prod(e.pid).type));
const moves = d => S.extra.flatMap(e => e.asks.filter(a => a.d === d && ['move', 'sent', 'got'].includes(a.state)).map(a => [e, a]));
const findAsk = aid => { for (const e of S.extra) { const a = one(e.asks, aid); if (a) return [e, a]; } return null; };
/* Between chemists only a code shows, a new one for every item, every ask and the catalogue, so two of them can not be joined to one shop. Name, place, phone and licence open to both, for that ask, after the shop that has the stock says yes. A no, or no answer, keeps both as codes.
   The pages read extra stock only through these two views, so a name can not slip out before that */
const codes = () => Object.values(S.catCode).concat(S.extra.flatMap(e => [e.code, ...e.asks.map(a => a.code)])), newCode = () => { let c; do c = 'C-' + (1000 + Math.floor(Math.random() * 9000)); while (codes().includes(c)); return c; };
const known = a => ['yes', 'move', 'sent', 'got'].includes(a.state), details = c => { const s = shop(c); return { name: s.name, place: s.place, phone: s.phone, licence: s.licence }; };
const seeAsk = (e, a) => a ? { id: a.id, q: a.q, state: a.state, code: e.shop === ME.c ? a.code : e.code } : null;
function extraView() {
  const v = (e, a) => ({ id: e.id, pid: e.pid, q: e.q, exp: e.exp, code: e.code, ask: seeAsk(e, a) }), last = (e, f) => e.asks.filter(f).slice(-1)[0];
  return { other: S.extra.filter(e => e.shop !== ME.c && (e.q > 0 || e.asks.some(a => a.by === ME.c && a.state === 'sent'))).map(e => v(e, last(e, a => a.by === ME.c && a.state !== 'got'))), mine: myExtra().map(e => v(e, last(e, a => ['new', 'move', 'sent'].includes(a.state)))) };
}
function askView(aid) { const x = findAsk(aid); if (!x || (x[0].shop !== ME.c && x[1].by !== ME.c)) return null; const [e, a] = x, mine = e.shop === ME.c; return Object.assign(seeAsk(e, a), { pid: e.pid, mine, eid: e.id, back: !!a.back, d: a.d, who: known(a) ? details(mine ? a.by : e.shop) : null, dists: known(a) ? bothJoined(e, a.by).map(d => ({ id: d.id, name: d.name })) : [] }); }
/* the other shop answers by itself in this sample: yes, but no for surgical items, so both answers can be seen */
function askExtra(eid, q) { const e = one(S.extra, eid); if (!e || e.shop === ME.c || !(q > 0) || q > e.q || e.asks.some(a => a.by === ME.c && a.state !== 'got' && a.state !== 'no')) return ''; const a = { id: id('a'), code: newCode(), by: ME.c, q, state: prod(e.pid).type === 'sur' ? 'no' : 'yes', d: '' }; e.asks.push(a); return a.id; }
function sayExtra(aid, yes) { const x = findAsk(aid); if (!x || x[0].shop !== ME.c || x[1].state !== 'new') return false; const [e, a] = x; if (!yes) { a.state = 'no'; return true; } if (a.q > e.q || a.q > (S.shelf[e.pid] || 0)) return false; const d = bothJoined(e, a.by)[0]; a.state = d ? 'move' : 'yes'; a.d = d ? d.id : ''; return true; }
function through(aid, d) { const x = findAsk(aid); if (!x || x[1].by !== ME.c || x[1].state !== 'yes' || !bothJoined(x[0], ME.c).some(y => y.id === d)) return false; x[1].d = d; x[1].state = 'move'; return true; }
function moveExtra(d, aid, yes) {
  const x = findAsk(aid); if (!x || x[1].d !== d || x[1].state !== 'move') return false; const [e, a] = x;
  if (!yes || a.q > e.q || (e.shop === ME.c && a.q > (S.shelf[e.pid] || 0))) { a.state = 'yes'; a.d = ''; a.back = 1; return !yes; }
  a.state = 'sent'; e.q -= a.q; if (e.shop === ME.c) S.shelf[e.pid] -= a.q; return true;
}
function gotExtra(aid) { const x = findAsk(aid); if (!x || x[1].by !== ME.c || x[1].state !== 'sent') return false; x[1].state = 'got'; S.shelf[x[0].pid] = (S.shelf[x[0].pid] || 0) + x[1].q; return true; }

/* ---- home delivery and doubts: only between a patient and the own chemist ---- */
function askHome(pat, kid) { const k = one(S.asks, kid); if (!k || k.pat !== pat || k.state !== 'have' || k.home || !S.serv.includes('home')) return false; k.home = 'ask'; return true; }
function sayHome(kid, when) { const k = one(S.asks, kid); if (!k || k.home !== 'ask') return false; k.home = when ? 'yes' : 'no'; k.homeWhen = when || ''; k.news = 1; return true; }
function doubt(pat, text) { text = String(text || '').trim().slice(0, 200); if (text.length < 3 || !S.serv.includes('doubt') || !one(S.pats, pat)) return ''; const x = { id: id('q'), pat, text, ans: '', news: 0 }; S.doubts.push(x); return x.id; }
function clear(qid, text) { const x = one(S.doubts, qid); text = String(text || '').trim().slice(0, 300); if (!x || x.ans || text.length < 2) return false; x.ans = text; x.news = 1; return true; }

/* ---- document box and money. who: a shop, a trader or a patient. Each one's list is made from their own papers, bills and orders only.
   dir: in, out, due (to pay), get (to come), or nothing ---- */
function papers(who) {
  const L = S.docs.filter(x => x.who === who).map(copy), items = l => l.map(i => prod(i.pid).name).join(', ');
  if (who === ME.c) {
    S.bills.forEach(b => L.push({ id: b.id, auto: 1, kind: 'Bill', name: one(S.pats, b.pat).name, sub: items(b.lines), date: b.date, amt: total(b), dir: 'in' }));
    S.orders.filter(o => o.shop === who && o.state === 'got').forEach(o => L.push({ id: o.id, auto: 1, kind: 'Bill', name: one(S.traders, o.d).name, sub: nameOf(o), date: o.on, amt: r2(o.q * o.rate), dir: o.pay ? 'out' : 'due', pay: o.pay || '', day: o.pay ? '' : payDay(o) }));
  } else if (one(S.traders, who)) S.orders.filter(o => o.d === who && o.state === 'got').forEach(o => L.push({ id: o.id, auto: 1, kind: 'Bill', name: shop(o.shop).name, sub: nameOf(o), date: o.on, amt: r2(o.q * o.rate), dir: o.pay === 'got' ? 'in' : 'get', pay: o.pay || '', day: o.pay ? '' : payDay(o) }));
  else S.bills.filter(b => b.pat === who).forEach(b => L.push({ id: b.id, auto: 1, kind: 'Bill', name: shop(ME.c).name, sub: items(b.lines), date: b.date, amt: total(b), dir: 'out' }));
  return L.sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : 0);
}
/* any word of the name, medicine, kind, amount or date finds a paper */
const findPapers = (who, q, days) => { const w = String(q || '').toLowerCase().split(/\s+/).map(norm).filter(Boolean); return papers(who).filter(x => (days == null || left(x.date) > -days) && w.every(y => norm([x.name, x.sub, x.kind, x.amt || '', x.date].join(' ')).includes(y))); };
const money = L => { const o = { in: 0, out: 0, due: 0, get: 0 }; L.forEach(x => { if (x.dir in o) o[x.dir] = r2(o[x.dir] + x.amt); }); return o; };
function addDoc(who, x) { const name = String(x.name || '').trim().slice(0, 60), amt = x.amt || 0; if (!name || !(amt >= 0) || (x.dir && !(amt > 0))) return ''; const o = { id: id('x'), who, kind: x.kind || 'Other', name, date: day(0), amt: r2(amt), dir: ['in', 'out'].includes(x.dir) ? x.dir : '' }; if (x.img) o.img = x.img; S.docs.push(o); return o.id; }
const dropDoc = (who, i) => { const n0 = S.docs.length; S.docs = S.docs.filter(x => !(x.id === i && x.who === who)); return S.docs.length < n0; };

const waitReq = d => S.reqs.filter(r => r.ans[d] && r.ans[d].s === 'wait' && !r.done).length, newOrd = d => S.orders.filter(o => o.d === d && o.state === 'new').length, waitMsg = d => moves(d).filter(([, a]) => a.state === 'move').length + S.msgs.filter(m => m.d === d && m.newsD).length, waitPay = d => S.orders.filter(o => o.d === d && o.pay === 'said').length, forTrader = d => waitReq(d) + newOrd(d) + waitMsg(d) + waitPay(d);
const atDoor = k => dists().filter(d => doorOf(d) === k).reduce((a, d) => a + forTrader(d.id), 0);
/* me: the trader who is open now */
const count = me => ({
  d: atDoor('d'), i: atDoor('i'), s: atDoor('s'), n: atDoor('n'), dreq: waitReq(me), dord: newOrd(me) + S.orders.filter(o => o.d === me && o.state === 'ok').length, dshop: Object.values(S.join[me] || {}).filter(x => x === 'wait').length,
  dmsg: waitMsg(me), dpay: waitPay(me), cmsg: S.msgs.filter(m => m.shop === ME.c && m.state === 'new').length, cext: S.extra.reduce((a, e) => a + e.asks.filter(x => e.shop === ME.c ? x.state === 'new' : x.by === ME.c && ['yes', 'sent'].includes(x.state)).length, 0),
  cask: S.asks.filter(k => ['new', 'want', 'nope'].includes(k.state) || (k.home === 'ask' && k.state !== 'done')).length + S.doubts.filter(x => !x.ans).length, creq: S.reqs.filter(r => r.shop === ME.c && r.news && !r.done).length, cord: S.orders.filter(o => o.shop === ME.c && o.state === 'sent').length,
  p: S.me ? S.asks.filter(k => k.pat === S.me && k.news && k.state !== 'done').length + S.doubts.filter(x => x.pat === S.me && x.news).length : 0, pdoubt: S.doubts.filter(x => x.pat === S.me && x.news).length
});
const api = { every: () => all(), sayTo, replyMsg, dueOf, paid, moneyCame, mayExtra, addExtra, offExtra, extraView, askView, findAsk, askExtra, sayExtra, through, moveExtra, gotExtra, askHome, sayHome, doubt, clear, papers, findPapers, money, addDoc, dropDoc, month, DOORS, doorOf, catalogues, catalogue, myChemist, setServ, SERVICES: D.SERVICES, hasText, WHEN, ME, fresh, get: () => S, set: x => { S = x; }, reset: () => { S = fresh(); }, prod, nameOf, find, same, level, sellers, askAll, reqFor, orderFor, order, got, free, tell, addFromSlip, needsSlip, bill, total, addPat, joinDist, joined, shop, forDist, answer, move, mayOffer, setLine, setShop, readList, putList, join, ask, reply, forPatient, lookup, count, day, left, one, dists, sells, secOf, auto, addTrader, inSection, forTrader, LISTS: D.LISTS, SECTIONS: D.SECTIONS };
if (typeof module !== 'undefined') module.exports = api; else root.Mart = api;
})(this);
