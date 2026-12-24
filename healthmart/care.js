/* Doctor, hospital, lab and physiotherapy, and what each Ask box understands. No page code. S.care is kept beside the rest. All people and places are made up.
   Kept apart on purpose: a patient sees only their own bookings, papers and care places; a doctor sees a report only after the patient allows it;
   a trader sees a purchase request under a code, never the buyer's name, until the buyer orders; suppliers' names and prices show only on the buyer's purchase page. */
(function (root) {
const M = typeof module !== 'undefined' ? require('./store.js') : root.Mart, { day, left, one, month } = M;
const PROV = [
  { id: 'o1', k: 'o', name: 'Dr. Sample One', what: 'General doctor' }, { id: 'o2', k: 'o', name: 'Dr. Sample Two', what: 'Bones and joints', auto: 1 }, { id: 'o3', k: 'o', name: 'Dr. Sample Three', what: 'Children', auto: 1 },
  { id: 'h1', k: 'h', name: 'Sample Hospital', what: 'Hospital' },
  { id: 'l1', k: 'l', name: 'Green Leaf Lab', what: 'Lab' }, { id: 'l2', k: 'l', name: 'Blue Drop Lab', what: 'Lab', auto: 1 },
  { id: 'y1', k: 'y', name: 'Steady Steps Physio', what: 'Physiotherapy' }, { id: 'y2', k: 'y', name: 'Easy Move Physio', what: 'Physiotherapy', auto: 1 }];
const ME = { o: 'o1', h: 'h1', l: 'l1', y: 'y1' }, TESTS = [['CBC', 300], ['Lipid Profile', 500], ['HbA1c', 400], ['Thyroid test', 450]], FEE = { y: 350 }, KIND = { o: 'visit', h: 'visit', l: 'test', y: 'physio' };
const VISITORS = [{ id: 'v1', name: 'Ramesh' }, { id: 'v2', name: 'Sita' }], WHEN = M.WHEN;
const fresh = () => ({ n: 320, on: day(0),
  books: [
    { id: 'b311', no: 311, pat: 'p2', to: 'l1', what: 'Thyroid test', home: 1, when: WHEN[0], st: 'ok' }, { id: 'b312', no: 312, pat: 'v1', to: 'l1', what: 'HbA1c', when: WHEN[0], st: 'ok', by: 'o1' }, { id: 'b313', no: 313, pat: 'p3', to: 'l1', what: 'CBC', home: 1, when: WHEN[1], st: 'new' },
    { id: 'b314', no: 314, pat: 'p2', to: 'o1', what: 'Visit', when: WHEN[0], st: 'ok' }, { id: 'b315', no: 315, pat: 'v1', to: 'o1', what: 'Visit', when: WHEN[0], st: 'ok' }, { id: 'b316', no: 316, pat: 'p3', to: 'o1', what: 'Visit', when: WHEN[1], st: 'new' },
    { id: 'b317', no: 317, pat: 'v1', to: 'y1', what: 'Frozen shoulder', home: 1, when: WHEN[0], st: 'ok', by: 'o1', n: 10, done: 3 }, { id: 'b318', no: 318, pat: 'v2', to: 'y1', what: 'Back exercises', when: WHEN[0], st: 'ok', by: 'h1', n: 5, done: 1 }, { id: 'b319', no: 319, pat: 'p2', to: 'y1', what: 'Knee exercises', home: 1, when: WHEN[1], st: 'new', by: 'o1', n: 6, done: 0 }],
  reports: [{ id: 'r1', pat: 'v1', lab: 'l1', what: 'Lipid Profile', date: day(-3), img: 'sample', see: { o1: 'yes' } }, { id: 'r2', pat: 'p2', lab: 'l1', what: 'HbA1c', date: day(-20), img: 'sample', see: {} }],
  rx: [], opd: [['General doctor', 12], ['Bones and joints', 8], ['Children', 6]].map(([d, w]) => ({ d, wait: w, now: 4 })),
  rfq: [{ id: 'q1', by: 'h1', code: 'B-2041', items: ['20 Syringe 5 ml, boxes'], date: day(-1), q: { d3: { amt: 11800, when: WHEN[1] } }, no: {}, take: '' }],
  exp: { m15: ['AZ118', month(1), 3], m12: ['AT204', month(2), 4], m22: ['ZY077', month(2), 5], m1: ['DL391', month(5), 10], m19: ['BG050', month(6), 6] }, back: {} });
/* a sample left open since yesterday: what waits is for today again */
const C = () => { const S = M.get(); if (!S.care) S.care = fresh(); return S.care; };
const nid = k => k + (++C().n), text = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n || 60), prov = id => one(PROV, id), provs = k => PROV.filter(p => p.k === k);
const people = () => M.get().pats.map(p => ({ id: p.id, name: p.name })).concat(VISITORS), pname = id => (one(people(), id) || { name: '' }).name, low = s => String(s || '').toLowerCase();
const who = s => { const w = low(s); return (people().filter(p => p.name.length > 1 && w.includes(low(p.name))).sort((a, b) => b.name.length - a.name.length)[0] || {}).id || ''; };

/* ---- bookings: a visit, a test or physiotherapy. by = the doctor or hospital who sent the patient ---- */
function book(pat, to, x) { const p = prov(to); if (!p || !one(people(), pat) || !WHEN.includes(x.when)) return ''; const what = p.k === 'l' || p.k === 'y' ? text(x.what, 80) : 'Visit'; if (!what) return ''; const no = ++C().n, b = { id: 'b' + no, no, pat, to, what, when: x.when, st: p.auto ? 'ok' : 'new' }; if (x.home && p.k !== 'o' && p.k !== 'h') b.home = 1; if (x.by) b.by = x.by; if (p.k === 'y') { b.n = Math.min(40, Math.max(1, x.n || 1)); b.done = 0; } C().books.push(b); return b.id; }
const view = b => Object.assign({}, b, { name: pname(b.pat), place: prov(b.to).name, k: prov(b.to).k, from: b.by ? prov(b.by).name : '' });
const booksOf = pr => C().books.filter(b => b.to === pr && b.st !== 'off').map(view).sort((a, b) => (b.st === 'new') - (a.st === 'new') || a.no - b.no), myBooks = pat => C().books.filter(b => b.pat === pat && b.st !== 'off').map(view).reverse();
const say = (pr, id, yes) => { const b = one(C().books, id); if (!b || b.to !== pr || b.st !== 'new') return false; b.st = yes ? 'ok' : 'no'; return true; }, offBook = (pat, id) => { const b = one(C().books, id); if (!b || b.pat !== pat || !['new', 'ok'].includes(b.st)) return false; b.st = 'off'; return true; };
function session(pr, id, n) { const b = one(C().books, id); if (!b || b.to !== pr || !b.n || b.st !== 'ok' || !(n > b.done) || n > b.n) return false; b.done = n; if (n === b.n) b.st = 'done'; return true; }
const price = what => what.split(' + ').reduce((a, w) => a + ((TESTS.find(t => low(t[0]) === low(w)) || [0, 0])[1]), 0);
function invoice(id) { const b = one(C().books, id); if (!b || b.to !== 'l1' || b.bill || !price(b.what)) return 0; b.bill = price(b.what); if (one(M.get().pats, b.pat)) M.addDoc(b.pat, { kind: 'Bill', name: prov(b.to).name + ' #' + b.no, amt: b.bill, dir: '' }); return b.bill; }

/* ---- reports: into the patient's own papers. see: '' no, 'ask' the doctor asked, 'yes' the patient allowed ---- */
function report(id, img) { const b = one(C().books, id); if (!b || b.to !== 'l1' || b.st !== 'ok' || !img) return ''; b.st = 'done'; const r = { id: nid('r'), pat: b.pat, lab: b.to, what: b.what, date: day(0), img, see: {} }; if (b.by) r.see[b.by] = 'ask'; C().reports.push(r); if (one(M.get().pats, b.pat)) M.addDoc(b.pat, { kind: 'Report', name: b.what + ', ' + prov(b.to).name, amt: 0, dir: '', img: img === 'sample' ? '' : img }); return r.id; }
const reportsOf = pat => C().reports.filter(r => r.pat === pat).map(r => ({ id: r.id, what: r.what, date: r.date, lab: prov(r.lab).name, img: r.img, see: Object.keys(r.see).map(d => ({ id: d, name: prov(d).name, s: r.see[d] })) })).reverse();
/* the last report as this doctor may see it: the picture only after the patient's yes */
function lastReport(dr, pat) { const r = C().reports.filter(x => x.pat === pat).slice(-1)[0]; if (!r) return null; const s = r.see[dr] || '', o = { id: r.id, s }; if (s === 'yes') Object.assign(o, { what: r.what, date: r.date, lab: prov(r.lab).name, img: r.img }); return o; }
const askSee = (dr, id) => { const r = one(C().reports, id); if (!r || r.see[dr]) return false; r.see[dr] = 'ask'; return true; }, setSee = (pat, id, dr, yes) => { const r = one(C().reports, id); if (!r || r.pat !== pat || !(dr in r.see)) return false; r.see[dr] = yes ? 'yes' : 'no'; return true; };

/* ---- prescription: only what the doctor typed, line by line. It goes to the patient; the patient sends it to the own chemist ---- */
const lines = s => String(s || '').replace(/^\s*(e-?rx|rx|prescription)\s*[:\-]?\s*/i, '').replace(/\s+for\s+\S+(\s+\S+)?\s*$/i, m => (who(m) ? '' : m)).split(/[,;\n]+/).map(x => text(x, 80)).filter(x => /[a-z\u0900-\u0d7f\u0600-\u06ff]/i.test(x)).slice(0, 12);
const drugName = s => text(s.replace(/\s\b(od|bd|bid|tds|tid|qid|hs|sos|ac|pc|stat|daily|once|twice|\d-\d-\d|x\s*\d+|for|\d+\s*days?|before|after)\b.*$/i, ''), 60);
function sendRx(by, pat, L) { if (!prov(by) || !one(people(), pat) || !L.length) return ''; const r = { id: nid('x'), by, pat, lines: L.map(x => text(x, 80)), date: day(0), sent: 0 }; C().rx.push(r); return r.id; }
const rxOf = pat => C().rx.filter(r => r.pat === pat).map(r => ({ id: r.id, from: prov(r.by).name, lines: r.lines.slice(), date: r.date, sent: r.sent })).reverse();
function rxToChemist(pat, id) { const r = one(C().rx, id); if (!r || r.pat !== pat || r.sent) return 0; r.sent = 1; r.lines.forEach(l => { const w = drugName(l), p = M.find(w, 3).find(x => low(x.name) === low(w)); const k = M.ask(pat, p ? { pid: p.id, q: 1 } : { text: l, q: 1 }); one(M.get().asks, k).seen = 1; }); return r.lines.length; }

/* ---- hospital ---- */
const opd = () => C().opd.map(o => Object.assign({}, o)), nextOpd = i => { const o = C().opd[i]; if (!o || !o.wait) return false; o.wait--; o.now++; return true; };
const night = () => ({ in: 48250, out: 17900, look: [['Bills not paid yet', 2], ['Beds not cleaned', 1]] });

/* ---- purchase requests: hospital, lab, physiotherapy to the surgical sellers, under a code ---- */
const isSeller = d => { const t = one(M.dists(), d); return !!t && t.sells.includes('sur'); };
const items = s => String(s || '').replace(/^\s*(rfq|quote|order|buy)\s*(for)?\s*[:\-]?\s*/i, '').split(/[,;\n&]+|\band\b/i).map(x => text(x, 60)).filter(x => /[^\d\s]/.test(x)).slice(0, 12);
function askPrice(by, L) { if (!['h1', 'l1', 'y1'].includes(by) || !L.length) return ''; let c; do c = 'B-' + (1000 + Math.floor(Math.random() * 9000)); while (C().rfq.some(r => r.code === c)); const r = { id: nid('q'), by, code: c, items: L.map(x => text(x, 60)), date: day(0), q: {}, no: {}, take: '' }; C().rfq.push(r); return r.id; }
const rfqFor = d => (isSeller(d) ? C().rfq.map(r => ({ id: r.id, code: r.code, items: r.items.slice(), mine: r.q[d] ? Object.assign({}, r.q[d]) : null, no: !!r.no[d], closed: !!r.take && r.take !== d, name: r.take === d ? prov(r.by).name : '' })).filter(r => !r.closed || r.mine).reverse() : []);
function quote(d, id, x) { const r = one(C().rfq, id); if (!r || !isSeller(d) || r.take || r.q[d] || r.no[d]) return false; if (!x) { r.no[d] = 1; return true; } if (!(x.amt > 0) || !WHEN.includes(x.when)) return false; r.q[d] = { amt: Math.round(x.amt), when: x.when }; return true; }
const myRfq = by => C().rfq.filter(r => r.by === by).map(r => ({ id: r.id, items: r.items.slice(), take: r.take, date: r.date, quotes: Object.keys(r.q).map(d => Object.assign({ d, name: one(M.dists(), d).name }, r.q[d])).sort((a, b) => a.amt - b.amt) })).reverse(), takeQuote = (by, id, d) => { const r = one(C().rfq, id); if (!r || r.by !== by || r.take || !r.q[d]) return false; r.take = d; return true; };

/* ---- chemist ---- */
const shelf = () => { const s = M.get().shelf; return Object.keys(s).map(p => ({ p: M.prod(p), q: s[p] })).filter(x => x.p); }, short = () => shelf().filter(x => x.q <= 3).sort((a, b) => a.q - b.q);
const expDays = m => { const [y, x] = m.split('-').map(Number), d = new Date(y, x, 0); return left(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')); };
const expiring = n => Object.entries(C().exp).map(([p, [batch, m, q]]) => ({ p: M.prod(p), batch, m, q: Math.min(q, M.get().shelf[p] || 0), left: expDays(m), back: !!C().back[p] })).filter(x => x.p && x.q > 0 && x.left <= n).sort((a, b) => a.left - b.left), sendBack = p => { if (!C().exp[p] || C().back[p]) return false; C().back[p] = day(0); return true; };
/* a medicine by name or salt from the distributors this shop joined, the lowest cost first; 10 + 1 is counted in */
const schemes = w => M.find(w, 30).filter(p => p.type === 'med').flatMap(p => M.sellers(p.id, 'c1').filter(s => s.ok && s.level !== 'Out').map(s => { const m = /^(\d+) \+ (\d+)$/.exec(s.offer || ''); return { p, name: s.name, rate: s.rate, offer: s.offer, net: Math.round(s.rate * (m ? +m[1] / (+m[1] + +m[2]) : 1) * 100) / 100 }; })).sort((a, b) => a.net / a.p.units - b.net / b.p.units);
const stockIn = L => { L.forEach(([p, q]) => { const s = M.get().shelf; s[p] = (s[p] || 0) + q; }); return L.length; };

/* ---- what the words mean. Everyday words in English, Telugu, Hindi and Urdu; anything not understood goes to the ordinary search ---- */
const R = {
  trade: /whole\s*sale|distributor|\bptr\b|\bpts\b|scheme|trade rate|margin|హోల్\s*సేల్|డిస్ట్రిబ్యూటర్|స్కీమ్|मार्जिन|थोक|होलसेल|डिस्ट्रीब्यूटर|स्कीम|ہول\s*سیل|تھوک|ڈسٹری\s*بیوٹر|اسکیم/i,
  physio: /physio|rehab|ఫిజియో|फिजियो|फ़िज़ियो|فزیو/i, lab: /\blab|blood test|\btest\b|thyroid|hba1c|lipid|\bcbc\b|టెస్ట్|పరీక్ష|ల్యాబ్|जांच|जाँच|टेस्ट|लैब|ٹیسٹ|لیب/i,
  doctor: /doctor|\bdr\b|ortho|hospital|clinic|appointment|డాక్టర్|హాస్పిటల్|ఆసుపత్రి|डॉक्टर|अस्पताल|हॉस्पिटल|ڈاکٹر|ہسپتال/i, papers: /my papers|my reports?|store box|కాగితాలు|काग़ज़|کاغذ/i,
  best: /best (scheme|rate|price|offer)|scheme|offer|rate of|స్కీమ్|ఆఫర్|రేట్|स्कीम|ऑफ़र|रेट|اسکیم|آفر|ریٹ/i, same: /same (salt|molecule|medicine)|substitute|other brand|సేమ్|అదే మందు|వేరే బ్రాండ్|वही दवा|दूसरा ब्रांड|وہی دوا|دوسرا برانڈ/i,
  reqs: /patient.*(request|rx|ask)|rx requests?|పేషెంట్.*(అడిగిన|రిక్వెస్ట్)|मरीज़.*(रिक्वेस्ट|मांग)|مریض.*(درخواست|ریکویسٹ)/i, exp: /expiry|expiring|ekspiry|ఎక్స్‌?పైరీ|एक्सपायरी|ایکسپائری/i, short: /shortage|out of stock|low stock|షార్టేజ్|తక్కువ|कम स्टॉक|शॉर्टेज|شارٹیج|کم اسٹاک/i, stock: /stock|స్టాక్|स्टॉक|اسٹاک/i,
  rx: /^\s*(e-?rx|rx|prescription)\b|ప్రిస్క్రిప్షన్|पर्चा|نسخہ/i, report: /report|రిపోర్ట్|रिपोर्ट|رپورٹ/i, pats: /patients|పేషెంట్|मरीज़|مریض/i,
  opd: /\bopd\b|queue|token|టోకెన్|టोकन|ٹوکن/i, night: /collection|expense|night|review|కలెక్షన్|ఖర్చు|कलेक्शन|खर्च|کلیکشن|خرچ/i, dis: /discharge|డిశ్చార్జ్|डिस्चार्ज|ڈسچارج/i, buy: /\brfq\b|quote|\border\b|\bbuy\b|కొటేషన్|ఆర్డర్|कोटेशन|ऑर्डर|کوٹیشن|آرڈر/i,
  home: /home|pick\s*up|ఇంటి|హోమ్|घर|होम|گھر|ہوم/i, bill: /invoice|\bbill\b|బిల్లు|बिल|بل/i, book: /booking|బుకింగ్|बुकिंग|بکنگ/i, refs: /referral|referred|రిఫరల్|रेफ़रल|ریفرل/i, session: /session|సెషన్|सेशन|سیشن/i };
const strip = (s, re) => text(s.replace(re, ' ').replace(/[?!*"“”]/g, ' ').replace(/\b(do you have|is there|any|available|availability|check|show|for|on|of|the|please|in|near|me|my|all|at|to|send|i need|need|want)\b/gi, ' ').replace(/(^|\s)(ఉందా|ఉన్నాయా|ఉంది|కావాలి|చూపించు|చూపించండి|है|हैं|का|की|चाहिए|दिखाओ|दिखाएँ|ہے|ہیں|کا|کی|چاہیے|دکھاؤ)(?=\s|$)/g, ' ').replace(/[؟।۔]/g, ' '), 60);
function understand(role, s) {
  s = text(s, 200).replace(/[\u200c\u200d]/g, ''); const has = k => R[k].test(s), pat = who(s), num = re => { const m = re.exec(s); return m ? +m[1] : 0; };
  if (role === 'p') { if (has('trade')) return { k: 'trade' }; if (has('papers')) return { k: 'papers' }; if (has('physio')) return { k: 'care', to: 'y', home: has('home'), what: strip(s, new RegExp(R.physio.source + '|physiotherapy|therapy|home', 'gi')) }; if (has('lab')) return { k: 'care', to: 'l', home: has('home'), tests: TESTS.map(t => t[0]).filter(t => low(s).includes(low(t.split(' ')[0]))) }; if (has('doctor')) return { k: 'care', to: 'o', bones: /ortho|bone|joint|knee|ఎముక|हड्डी|ہڈی/i.test(s), child: /child|baby|పిల్ల|बच्च|بچ/i.test(s) }; return { k: 'med', w: strip(s, /$^/) }; }
  if (role === 'c') { if (has('exp')) return { k: 'exp', n: num(/(\d+)/) || 90 }; if (has('reqs')) return { k: 'reqs' }; if (has('same')) return { k: 'same', w: strip(s, new RegExp(R.same.source, 'gi')) }; if (has('best')) return { k: 'best', w: strip(s, new RegExp(R.best.source + '|best', 'gi')) }; if (has('short')) return { k: 'short' }; if (has('stock')) return { k: 'stock', w: strip(s, new RegExp(R.stock.source, 'gi')) }; return { k: 'find', w: strip(s, /$^/) }; }
  if (role === 'o') { if (has('rx')) return { k: 'rx', pat, lines: lines(s) }; if (has('same')) return { k: 'same', w: strip(s, new RegExp(R.same.source, 'gi')) }; if (has('report') && !/refer/i.test(s)) return { k: 'report', pat }; if (has('physio')) return { k: 'ref', to: 'y', pat, n: num(/(\d+)\s*(?:sessions?|సెషన్|सेशन|سیشن)/i), what: strip(s.replace(/,?\s*\d+\s*sessions?/i, '').replace(pat ? new RegExp(pname(pat), 'i') : /$^/, ''), new RegExp(R.physio.source + '|refer|physiotherapy', 'gi')) };
    const T = TESTS.map(t => t[0]).filter(t => low(s).includes(low(t.split(' ')[0]))); if (T.length || has('lab')) return { k: 'ref', to: 'l', pat, what: T.join(' + '), place: (PROV.find(p => p.k === 'l' && low(s).includes(low(p.name))) || {}).id || '' }; if (has('pats')) return { k: 'pats' }; return { k: 'same', w: strip(s, /$^/) }; }
  if (role === 'h') { if (has('dis')) return { k: 'dis', pat, lines: lines(s.replace(/discharge\s*(rx|summary)?\s*[:\-]?/i, '')) }; if (/^\s*(rfq|quote)/i.test(s) || has('buy')) return { k: 'rfq', items: items(s) }; if (has('night')) return { k: 'night' }; if (has('opd')) return { k: 'opd' }; return { k: 'no' }; }
  if (role === 'l') { if (has('bill')) return { k: 'bill', no: num(/#?\s*(\d{2,})/) }; if (/^\s*(rfq|quote)/i.test(s) || has('buy')) return { k: 'rfq', items: items(s) }; if (has('home')) return { k: 'home' }; if (has('report')) return { k: 'up' }; if (has('book') || has('lab')) return { k: 'book' }; return { k: 'no' }; }
  if (role === 'y') { if (/^\s*(rfq|quote)/i.test(s) || has('buy')) return { k: 'rfq', items: items(s) }; if (has('session') && num(/(\d+)/)) return { k: 'mark', pat, n: num(/(\d+)/) }; if (has('refs')) return { k: 'refs' }; if (has('home')) return { k: 'home' }; if (has('session') || /today/i.test(s)) return { k: 'today' }; return { k: 'no' }; }
  return { k: 'no' };
}
const waits = r => (r === 'p' ? 0 : C().books.filter(b => b.to === ME[r] && b.st === 'new').length + (r === 'h' ? C().rfq.filter(q => q.by === 'h1' && !q.take && Object.keys(q.q).length).length : 0));
const patWaits = pat => C().reports.filter(r => r.pat === pat && Object.values(r.see).includes('ask')).length + C().rx.filter(r => r.pat === pat && !r.sent).length;
const api = { get: C, fresh, PROV, ME, TESTS, FEE, WHEN, prov, provs, people, pname, who, book, booksOf, myBooks, say, offBook, session, price, invoice, report, reportsOf, lastReport, askSee, setSee, lines, drugName, sendRx, rxOf, rxToChemist, opd, nextOpd, night, items, askPrice, rfqFor, quote, myRfq, takeQuote, isSeller, shelf, short, expiring, sendBack, schemes, stockIn, understand, waits, patWaits };
if (typeof module !== 'undefined') module.exports = api; else root.Care = api;
})(this);
