/* Family Circle, I am fine, Emergency Card and Blood Help, without any page code. S.fam is kept beside the rest. All people are made up.
   Every view takes the id of the person who looks and returns only what that person may see. The chemist's pages use only chem, setChem and bloodForShop from here: never a post, a paper, a card or a check-in.
   No message leaves the page and nothing here can know that something is wrong: it only says "No check-in received". */
(function (root) {
const M = typeof module !== 'undefined' ? require('./store.js') : root.Mart, { day, left, prod, one } = M;
const now = () => { const d = new Date(); return { date: day(0), hm: String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') }; }, mins = s => +s.slice(0, 2) * 60 + +s.slice(3), clean = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n || 60), low = s => String(s || '').toLowerCase();
const fresh = () => ({ n: 100,
  circles: [{ id: 'g1', owner: 'p2', members: ['p2', 'p1'], invites: [] }], nick: { p1: { p2: 'Amma' } },
  /* see[whose][who]: what this person lets that member see. fine = check-in, med = medicines and refill (and helping with them), card = emergency card, edit = may change the card */
  see: { p2: { p1: { fine: 1, med: 1, card: 1, edit: 0 } }, p1: { p2: { fine: 0, med: 0, card: 1, edit: 0 } } },
  posts: [{ id: 'q1', g: 'g1', by: 'p1', date: day(-1), hm: '18:20', kind: 'text', text: 'I will come on Sunday', to: [] }, { id: 'q2', g: 'g1', by: 'p1', date: day(0), hm: '07:40', kind: 'paper', paper: 'Prescription', img: 'sample', text: '', to: ['p2'] }],
  fine: { p2: { on: true, by: '09:00', tell: ['p1'], until: '', log: {}, sim: '' } },
  card: { p2: { blood: '', allergy: 'Penicillin', cond: '', doc: 'Dr. Sample', docPhone: '00000 00010', f1: 'Ravi', f1p: '00000 00011', f2: '', f2p: '', hosp: 'Sample Hospital', ins: '', show: { allergy: 1, doc: 1, fam: 1, hosp: 1 }, at: day(-20), by: 'p2' } },
  bloods: [], wants: { p1: true, p2: false, p3: false }, chem: false });
const F = () => { const S = M.get(); if (!S.fam) S.fam = fresh(); return S.fam; }, nid = k => k + (++F().n), pat = p => one(M.get().pats, p), who = p => (pat(p) || { name: '' }).name;

/* ---- the circle: by invitation only. The person who invites gives the code; the other person writes it on their own phone. A code works once ---- */
const circleOf = p => F().circles.find(g => g.members.includes(p)), callName = (me, p) => (F().nick[me] || {})[p] || who(p);
const members = me => { const g = circleOf(me); return g ? g.members.filter(p => p !== me).map(p => ({ id: p, name: callName(me, p), owner: g.owner === p })) : []; }, inCircle = (a, b) => { const g = circleOf(a); return !!g && a !== b && g.members.includes(b); };
function makeCircle(me) { if (!pat(me) || circleOf(me)) return false; F().circles.push({ id: nid('g'), owner: me, members: [me], invites: [] }); return true; }
const allCodes = () => F().circles.flatMap(g => g.invites.map(i => i.code));
function invite(me) { const g = circleOf(me); if (!g || g.invites.length > 5) return ''; let c; do c = String(100000 + Math.floor(Math.random() * 900000)); while (allCodes().includes(c)); g.invites.push({ code: c, by: me }); return c; }
const invites = me => { const g = circleOf(me); return g ? g.invites.filter(i => i.by === me).map(i => i.code) : []; }, unInvite = (me, c) => { const g = circleOf(me); if (g) g.invites = g.invites.filter(i => !(i.code === c && i.by === me)); };
const askCode = (me, c) => { c = String(c).replace(/\D/g, ''); const g = F().circles.find(x => x.invites.some(i => i.code === c)); return g && !circleOf(me) && pat(me) ? { code: c, by: who(g.invites.find(i => i.code === c).by) } : null; };
function enter(me, c) { const a = askCode(me, c); if (!a) return false; const g = F().circles.find(x => x.invites.some(i => i.code === a.code)); g.invites = g.invites.filter(i => i.code !== a.code); g.members.push(me); return true; }
/* the owner may take a member out; anyone may leave. Nothing that was shared stays open to them */
function out(me, p) { const g = circleOf(me); if (!g || (p !== me && g.owner !== me) || !g.members.includes(p)) return false; g.members = g.members.filter(x => x !== p); g.invites = g.invites.filter(i => i.by !== p); g.members.forEach(x => { if (F().see[x]) delete F().see[x][p]; const c = F().fine[x]; if (c) c.tell = c.tell.filter(y => y !== p); }); delete F().see[p]; if (F().fine[p]) F().fine[p].tell = []; if (g.owner === p) g.owner = g.members[0]; if (!g.members.length) F().circles = F().circles.filter(x => x !== g); return true; }
const lets = (whose, p) => Object.assign({ fine: 0, med: 0, card: 0, edit: 0 }, (F().see[whose] || {})[p]), may = (whose, p, what) => whose === p || (inCircle(whose, p) && !!lets(whose, p)[what]);
function setSee(me, p, what, on) { if (!inCircle(me, p) || !['fine', 'med', 'card', 'edit'].includes(what)) return false; const x = F().see[me] = F().see[me] || {}; x[p] = lets(me, p); x[p][what] = +!!on; if (what === 'edit' && on) x[p].card = 1; if (what === 'card' && !on) x[p].edit = 0; if (what === 'fine' && !on && F().fine[me]) F().fine[me].tell = F().fine[me].tell.filter(y => y !== p); return true; }

/* ---- posts: text, photo, voice, paper. to = chosen members; for a paper someone must be chosen. Papers never open to the chemist ---- */
const PAPERS = ['Prescription', 'Report', 'Bill'];
function post(me, x) { const g = circleOf(me); if (!g) return ''; const o = { id: nid('q'), g: g.id, by: me, date: now().date, hm: now().hm, kind: x.kind, text: clean(x.text, 200), to: (x.to || []).filter(p => inCircle(me, p)) };
  if (x.kind === 'text') { if (!o.text) return ''; } else if (x.kind === 'photo') { if (!x.img) return ''; o.img = x.img; } else if (x.kind === 'voice') { if (!x.audio && !x.say) return ''; if (x.audio) o.audio = x.audio; else o.say = clean(x.say, 120); } else if (x.kind === 'paper') { if (!x.img || !PAPERS.includes(x.paper) || !o.to.length) return ''; o.img = x.img; o.paper = x.paper; } else return '';
  F().posts.push(o); return o.id; }
const posts = me => { const g = circleOf(me); return g ? F().posts.filter(p => p.g === g.id && (p.by === me || !p.to.length || p.to.includes(me)) && (p.by === me || g.members.includes(p.by))).map(p => Object.assign({}, p, { mine: p.by === me, name: callName(me, p.by), to: p.by === me ? p.to.map(x => callName(me, x)) : [] })).reverse() : []; };
const unPost = (me, i) => { const n0 = F().posts.length; F().posts = F().posts.filter(p => !(p.id === i && p.by === me)); return F().posts.length < n0; };

/* ---- I am fine. wait: before the time; ask: the person is reminded first, for 30 minutes; none: the chosen family is told ---- */
const REMIND = 30, fineOf = p => Object.assign({ on: false, by: '09:00', tell: [], until: '', log: {}, sim: '' }, F().fine[p]);
function setFine(p, x) { if (!pat(p)) return false; const f = fineOf(p); if (/^([01]\d|2[0-3]):[0-5]\d$/.test(x.by || '')) f.by = x.by; if ('on' in x) f.on = !!x.on; if ('tell' in x) f.tell = x.tell.filter(y => inCircle(p, y)); if ('days' in x) f.until = x.days > 0 ? day(x.days - 1) : ''; if ('sim' in x) f.sim = x.sim; F().fine[p] = f; (x.tell || []).forEach(y => setSee(p, y, 'fine', true)); return true; }
/* at: a made-up time, only for the sample's own test */
function fineState(p, at) { const f = fineOf(p), t = at || now(); if (!f.on) return { s: 'off' }; const got = f.log[t.date]; if (got) return { s: 'ok', hm: got }; if (f.until && t.date <= f.until) return { s: 'pause', until: f.until }; if (f.sim) return { s: f.sim, by: f.by }; const d = mins(t.hm) - mins(f.by); return { s: d < 0 ? 'wait' : d < REMIND ? 'ask' : 'none', by: f.by }; }
function tapFine(p, at) { const f = fineOf(p), t = at || now(); if (!f.on || f.log[t.date]) return false; const L = f.log; for (const k in L) if (left(k) < -30) delete L[k]; L[t.date] = t.hm; f.sim = ''; f.until = f.until && t.date <= f.until ? '' : f.until; F().fine[p] = f; return true; }
const unFine = p => { const f = fineOf(p); delete f.log[now().date]; F().fine[p] = f; };
/* what this person's phone shows about the others: only from people who chose them, and a missed check-in only to the chosen ones */
const family = (me, at) => members(me).filter(m => may(m.id, me, 'fine')).map(m => { const x = fineState(m.id, at), told = fineOf(m.id).tell.includes(me); return Object.assign({ id: m.id, name: m.name }, x.s === 'none' && !told ? { s: 'wait', by: x.by } : x.s === 'ask' ? { s: 'wait', by: x.by } : x); }).filter(x => x.s !== 'off'), alerts = (me, at) => family(me, at).filter(x => x.s === 'none');

/* ---- helping a member with medicines: only after that member allowed it ---- */
const helpView = (me, p) => (p !== me && may(p, me, 'med') ? { id: p, name: callName(me, p), take: M.forPatient(p).take, refills: M.forPatient(p).refills, asked: M.get().asks.filter(k => k.pat === p && k.by === me).map(k => ({ id: k.id, item: M.nameOf(k), state: k.state })).reverse() } : null);
function askRefill(me, p, pid) { const v = helpView(me, p); if (!v || !v.refills.concat(v.take).some(x => x.pid === pid) || M.get().asks.some(k => k.pat === p && k.pid === pid && !['done', 'no'].includes(k.state))) return ''; const i = M.ask(p, { pid, q: 1 }); one(M.get().asks, i).by = me; return i; }

/* ---- Today in my circle: short facts, put into words by the page ---- */
function today(me, at) { const o = [], t = (at || now()).date; family(me, at).forEach(x => o.push({ k: 'fine', s: x.s, name: x.name, hm: x.hm, by: x.by })); members(me).filter(m => may(m.id, me, 'med')).forEach(m => M.forPatient(m.id).refills.filter(f => f.left <= 3).forEach(f => o.push({ k: 'refill', name: m.name, left: f.left, item: f.item }))); posts(me).filter(p => p.date === t && !p.mine).forEach(p => o.push({ k: 'post', name: p.name, kind: p.kind, paper: p.paper, text: p.text })); M.get().asks.filter(k => k.pat === me && k.by && k.state !== 'done').forEach(k => o.push({ k: 'help', name: callName(me, k.by), item: M.nameOf(k) })); return o; }

/* ---- Emergency Card. Nothing is guessed: an empty blood group shows as "Not entered". Only the person or an allowed member changes it ---- */
const GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'], TEXT = { allergy: 80, cond: 80, doc: 40, docPhone: 15, f1: 40, f1p: 15, f2: 40, f2p: 15, hosp: 60, ins: 60 }, SHOW = ['blood', 'allergy', 'cond', 'meds', 'doc', 'fam', 'hosp', 'ins'];
const raw = p => Object.assign({ blood: '', allergy: '', cond: '', doc: '', docPhone: '', f1: '', f1p: '', f2: '', f2p: '', hosp: '', ins: '', show: { allergy: 1, doc: 1, fam: 1, hosp: 1 }, at: '', by: '' }, F().card[p]);
const mayEdit = (me, p) => me === p || may(p, me, 'edit');
/* the card as it is shown: only the parts the person chose; the blood group line always stands there */
function cardView(me, p) { if (!may(p, me, 'card')) return null; const c = raw(p), s = c.show, o = { id: p, name: who(p), blood: c.blood, at: c.at, by: c.by ? who(c.by) : '', edit: mayEdit(me, p), empty: !F().card[p] }; if (s.allergy) o.allergy = c.allergy; if (s.cond) o.cond = c.cond; if (s.meds) o.meds = M.forPatient(p).take.map(x => x.item).join(', '); if (s.doc) { o.doc = c.doc; o.docPhone = c.docPhone; } if (s.fam) o.fam = [[c.f1, c.f1p], [c.f2, c.f2p]].filter(x => x[0]); if (s.hosp) o.hosp = c.hosp; if (s.ins) o.ins = c.ins; return o; }
const cardEdit = (me, p) => (mayEdit(me, p) ? raw(p) : null), phoneOk = s => !s || /^\d{10,11}$/.test(String(s).replace(/[\s+-]/g, '').replace(/^91(?=\d{10}$)/, ''));
function saveCard(me, p, x) { if (!mayEdit(me, p) || (x.blood && !GROUPS.includes(x.blood)) || !['docPhone', 'f1p', 'f2p'].every(k => phoneOk(x[k]))) return false; const c = raw(p); if ('blood' in x) c.blood = x.blood; for (const k in TEXT) if (k in x) c[k] = clean(x[k], TEXT[k]); if (x.show && me === p) c.show = Object.fromEntries(SHOW.map(k => [k, +!!x.show[k]])); c.at = day(0); c.by = me; F().card[p] = c; return true; }

/* ---- Blood Help: only the group, hospital, place, time, units and a contact. Never a name, an illness or a paper. It goes only to people who chose to get it ---- */
const TO = ['circle', 'donors', 'near', 'chem'], number12 = s => /(\d[\s-]?){12}/.test(s), named = s => M.get().pats.some(p => p.name.length > 2 && low(s).split(/[^\p{L}]+/u).includes(low(p.name)));
function askBlood(me, x) {
  const hosp = clean(x.hosp, 60), place = clean(x.place, 40), units = +x.units || 0, phone = String(x.phone || '').replace(/[\s+-]/g, '').replace(/^91(?=\d{10}$)/, '');
  if (!GROUPS.includes(x.blood)) return 'group'; if (hosp.length < 3 || place.length < 2) return 'place'; if (named(hosp + ' ' + place) || number12(hosp + ' ' + place)) return 'name'; if (!/^\d{4}-\d\d-\d\d$/.test(x.date || '') || !/^\d\d:\d\d$/.test(x.time || '')) return 'time'; if (x.date < day(0) || (x.date === day(0) && x.time <= now().hm)) return 'past'; if (left(x.date) > 7) return 'far'; if (x.units && !(units >= 1 && units <= 20 && units % 1 === 0)) return 'units'; if (x.via !== 'chemist' && !/^\d{10}$/.test(phone)) return 'phone'; const to = TO.filter(k => (x.to || []).includes(k)); if (!to.length) return 'to';
  F().bloods.push({ id: nid('z'), by: me, blood: x.blood, hosp, place, date: x.date, time: x.time, units, phone: x.via === 'chemist' ? '' : phone, to, state: 'open' }); return 'ok';
}
const over = b => b.date < day(0) || (b.date === day(0) && b.time <= now().hm), show = b => ({ id: b.id, blood: b.blood, hosp: b.hosp, place: b.place, date: b.date, time: b.time, units: b.units, phone: b.phone });
/* the other person's view has no name of the asker */
const bloodFor = me => F().bloods.filter(b => b.state === 'open' && !over(b) && b.by !== me && wantsBlood(me) && ((b.to.includes('circle') && inCircle(b.by, me)) || b.to.includes('donors') || b.to.includes('near'))).map(show).reverse(), myBlood = me => F().bloods.filter(b => b.by === me).map(b => Object.assign(show(b), { state: b.state === 'open' && over(b) ? 'late' : b.state, to: b.to })).reverse(), bloodForShop = () => (F().chem ? F().bloods.filter(b => b.state === 'open' && !over(b) && b.to.includes('chem')).map(show).reverse() : []);
function closeBlood(me, i, how) { const b = one(F().bloods, i); if (!b || b.by !== me || b.state !== 'open' || !['done', 'cancel'].includes(how)) return false; b.state = how; return true; }
const wantsBlood = p => !!F().wants[p], setWants = (p, on) => { F().wants[p] = !!on; }, chem = () => !!F().chem, setChem = on => { F().chem = !!on; };
const api = { get: F, fresh, now, circleOf, callName, members, makeCircle, invite, invites, unInvite, askCode, enter, out, lets, may, setSee, inCircle, PAPERS, post, posts, unPost, fineOf, setFine, fineState, tapFine, unFine, family, alerts, helpView, askRefill, today, GROUPS, SHOW, cardView, cardEdit, saveCard, mayEdit, TO, askBlood, bloodFor, myBlood, bloodForShop, closeBlood, wantsBlood, setWants, chem, setChem };
if (typeof module !== 'undefined') module.exports = api; else root.Family = api;
})(this);
