/* The shared plain screen: sliding menu, middle, one ask box, photo, voice and the correction list.
   Owner's sequence (22 Dec 2026): tap a menu button on top, he works in the bottom box, the reply shows in the middle. Otherwise the middle stays empty.
   Owner, 3:28 PM: photo, upload and file only from the + of the bottom box, voice only from its mic, the same on every page. Boxes in the middle only open a list or a function.
   Each function is a part (part-*.js) that says what to list, how to read words and photos, and how to save.
   All rules are in stock.js and shortage.js. A new design can replace this file and app.css. */
const App = (() => {
  const $ = id => document.getElementById(id);
  /* in a language written from right to left, names, numbers and amounts keep their own order: Dolo 650, 40 mg, ₹230 */
  let rtl = false; const iso = s => (rtl ? s.replace(/[₹+−(-]?[A-Za-z0-9](?:[\w₹.,:\/%+&×()'−-]*[\w%)])?(?: (?:[&+×-] )?[₹+−(-]?[A-Za-z0-9](?:[\w₹.,:\/%+&×()'−-]*[\w%)])?)*(?: ₹)?/g, '\u2066$&\u2069') : s);
  const h = (tag, props, ...kids) => { const e = document.createElement(tag); for (const k in props || {}) { const v = props[k]; if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v; else if (k in e && k !== 'list' && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v === true ? '' : v); } kids.flat(9).forEach(c => c != null && c !== false && e.append(c.nodeType ? c : iso(String(c)))); return e; };
  const ICON = { back: 'M15 5l-7 7 7 7', cam: 'M4 8h3l2-3h6l2 3h3v11H4zM12 10a3.5 3.5 0 100 7 3.5 3.5 0 000-7', up: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9h.01', on: 'M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 010 6M18.5 6.5a8 8 0 010 11', off: 'M4 9h4l5-4v14l-5-4H4zM17 10l4 4M21 10l-4 4', mic: 'M12 3a3 3 0 00-3 3v5a3 3 0 006 0V6a3 3 0 00-3-3zM6 11a6 6 0 0012 0M12 17v4', try: 'M7 3h10v18H7zM10 7h4M10 11h4M10 15h2', go: 'M5 12h14M13 6l6 6-6 6', plus: 'M12 5v14M5 12h14', stock: 'M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9', short: 'M12 4l9 16H3zM12 10v4M12 17h.01', buy: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6', exp: 'M7 3h10M7 21h10M8 3c0 5 8 6 8 9s-8 4-8 9M16 3c0 5-8 6-8 9s8 4 8 9', slow: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 3', bill: 'M7 3h7l4 4v14H7zM10 11h6M10 15h6', reg: 'M6 3h13v18H6zM6 8H3M6 13H3M6 18H3M10 8h5M10 12h5', acc: 'M4 20V10M10 20V4M16 20v-8M21 20H3', pat: 'M12 4a4 4 0 100 8 4 4 0 000-8zM4 21c0-5 4-7 8-7s8 2 8 7', order: 'M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19h.01M17 19h.01', pc: 'M3 5h18v11H3zM9 20h6M12 16v4', erp: 'M8 8L4 12l4 4M16 8l4 4-4 4M13 6l-2 12', sale: 'M4 5h2l2 10h10l2-7H7M10 19h.01M17 19h.01' };
  /* the small picture in front of each option */
  Object.assign(ICON, { doc: 'M7 3h7l4 4v14H7zM14 3v5h4M10 13h4M10 17h4', list: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01', day: 'M5 5h14v15H5zM5 10h14M9 3v4M15 3v4', add: 'M12 4a8 8 0 100 16 8 8 0 000-16zM12 9v6M9 12h6', held: 'M6 4h12v16l-6-4-6 4z', lock: 'M6 11h12v9H6zM9 11V8a3 3 0 016 0v3', two: 'M7 7h13M16 3l4 4-4 4M17 17H4M8 13l-4 4 4 4', next: 'M9 6l6 6-6 6', send: 'M12 19V5M6 11l6-6 6 6', ok: 'M5 12.5l4.5 4.5L19 7.5' });
  /* owner, 22 Dec 2026, 11:04 AM: no rows; every function and option is an emoji box, one beside the other and the next ones below */
  const emo = k => h('span', { class: 'e', 'aria-hidden': 'true' }, EMO[k] || '📋');
  /* the picture of a button: by its id, else by its words. __noe: tests/emo.mjs collects the ones without */
  const pic = (id, w) => { const n = String(id || '').replace(/-\d+$/, '-n'), k = EMO[id] ? id : EMO[n] ? n : EMO[w] ? w : null; if (!k && window.__noe) window.__noe.add(id + ' ' + w); return k && emo(k); };
  const icon = n => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', ICON[n]); s.append(p); return s; };
  const show = (el, ...kids) => el.replaceChildren(...kids.flat(9).filter(k => k != null && k !== false));
  const rs = n => '₹' + (+n).toLocaleString('en-IN', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

  /* ---------- words: Telugu first, English with one tap ---------- */
  const W = { 'No network, type here': 'నెట్‌వర్క్ లేదు, ఇక్కడ టైప్ చేయండి',
    'Stock Box': 'స్టాక్ బాక్స్', 'Take photo': 'ఫోటో తీయండి', 'Upload photo': 'ఫోటో ఎంచుకోండి', 'Upload file': 'ఫైల్ ఎంచుకోండి', medicine: 'మందు', medicines: 'మందులు', 'Reset sample': 'నమూనా మళ్లీ', 'Type medicine': 'మందు పేరు టైప్ చేయండి',
    Speak: 'మాట్లాడండి', Stop: 'ఆపండి', Add: 'కలపండి', 'New count': 'కొత్త లెక్క', Cancel: 'వద్దు', Save: 'సేవ్', 'Save to stock': 'స్టాక్‌లో సేవ్', Medicine: 'మందు పేరు', Strength: 'శక్తి', Pack: 'ప్యాక్', Quantity: 'పరిమాణం', Expiry: 'గడువు తేదీ', Batch: 'బ్యాచ్ నంబర్',
    Check: 'చూడండి', Fill: 'నింపండి', 'Check the purple boxes': 'ఊదా గడులు చూడండి', 'Fill the peach boxes': 'పీచ్ రంగు గడులు నింపండి', Expired: 'గడువు ముగిసింది', 'Expiring soon': 'త్వరలో గడువు', 'No expiry': 'గడువు రాయలేదు', Exp: 'గడువు', 'In stock': 'స్టాక్‌లో',
    'Expired medicine cannot be sold': 'గడువు ముగిసిన మందు అమ్మకూడదు', 'Leave out': 'తీసేయండి', Remove: 'తొలగించండి', 'Tap again to remove': 'మళ్లీ నొక్కండి', Undo: 'వెనక్కి', 'Reading photo': 'ఫోటో చదువుతోంది', Photo: 'ఫోటో', 'Could not read this photo. Type it here.': 'ఫోటో చదవలేకపోయాను. ఇక్కడ టైప్ చేయండి.', 'photo not read': 'ఫోటో చదవలేదు',
    saved: 'సేవ్ అయింది', removed: 'తొలగించాను', 'Saved until you close this page': 'ఈ పేజీ మూసే వరకు సేవ్', 'Type the medicine name': 'మందు పేరు టైప్ చేయండి', 'Voice does not work here. Tap the mic on your keyboard and speak': 'ఇక్కడ వాయిస్ పనిచేయదు. కీబోర్డ్‌లో మైక్ నొక్కి మాట్లాడండి', 'Nothing heard. Speak again': 'ఏమీ వినిపించలేదు. మళ్లీ చెప్పండి', Camera: 'కెమెరా', 'Phone camera': 'ఫోన్ కెమెరా', 'The camera does not open here': 'ఇక్కడ కెమెరా తెరుచుకోదు', 'Take the photo with your phone camera, then choose it here': 'ఫోన్ కెమెరాతో ఫోటో తీసి, ఇక్కడ ఎంచుకోండి', 
    Stock: 'స్టాక్', All: 'అన్నీ', Send: 'పంపండి', 'Photo or file': 'ఫోటో లేదా ఫైల్', Undone: 'వెనక్కి తీసుకున్నాను', 'Not found': 'దొరకలేదు', 'Nothing here yet': 'ఇంకా ఏమీ లేదు', 'Unsaved list': 'సేవ్ చేయని జాబితా', 'Sample stock is back': 'నమూనా స్టాక్ మళ్లీ వచ్చింది', Close: 'మూసేయండి', 'Is this name right?': 'ఈ మందు పేరు సరైనదేనా?', 'How many packs?': 'ఎన్ని ప్యాక్‌లు ఉన్నాయి?', 'What is the MRP?': 'MRP ఎంత?', 'What is the expiry?': 'గడువు ఎప్పటి వరకు?', 'What was the buying price?': 'కొన్న ధర ఎంత?', 'How much money?': 'ఎంత డబ్బు?', 'Is everything right?': 'అన్నీ సరిగ్గా ఉన్నాయా?', Yes: 'అవును', Next: 'తర్వాత', Skip: 'తెలియదు', No: 'కాదు', 'Is this a special drug?': 'ఇది ప్రత్యేక మందా?', "What is the patient's name?": 'రోగి పేరు ఏమిటి?', "Patient's name": 'రోగి పేరు', 'Which doctor wrote it?': 'ఏ డాక్టర్ రాశారు?', "Doctor's name": 'డాక్టర్ పేరు', "What is the doctor's address?": 'డాక్టర్ చిరునామా ఏమిటి?', "Doctor's address": 'డాక్టర్ చిరునామా', Home: 'హోమ్', Back: 'వెనుకకు', 'Type it in the box below': 'కింద గడిలో టైప్ చేయండి', 'Fill this first': 'ముందు ఇది నింపండి', 'Medicine list did not open. Try again.': 'మందుల జాబితా తెరవలేదు. మళ్లీ నొక్కండి.', Done: 'అయింది', 'All boxes': 'అన్నీ మార్చండి', 'Change name': 'పేరు మార్చండి', 'Add to shortage': 'కొరతలో చేర్చండి', 'added to shortage': 'కొరతలో చేర్చాను', 'Not on the pack': 'ప్యాక్‌పై లేదు', 'What is the strength?': 'శక్తి ఎంత?', 'How many tablets in one pack?': 'ఒక ప్యాక్‌లో ఎన్ని?', 'What is the batch number?': 'బ్యాచ్ నంబర్ ఏమిటి?', Edit: 'మార్చు', 'Use these words': 'ఇది సరైనది', 'Say again': 'మళ్లీ చెప్పండి', Sample: 'నమూనా', 'Reading medicine names': 'మందు పేర్లు చదువుతోంది', 'Checking strength and pack': 'శక్తి, ప్యాక్ చూస్తోంది', 'Reading price and expiry': 'ధర, గడువు చదువుతోంది', 'Preparing your list': 'జాబితా తయారవుతోంది', 'Fill this first': 'ముందు ఇది నింపండి', 'Read aloud': 'చదివి వినిపించు', 'This phone has no Urdu voice': 'ఈ ఫోన్‌లో ఉర్దూ వాయిస్ లేదు', 'This phone has no Hindi voice': 'ఈ ఫోన్‌లో హిందీ వాయిస్ లేదు', 'This phone has no Telugu voice': 'ఈ ఫోన్‌లో తెలుగు వాయిస్ లేదు', 'Tap a button on top': 'పైన ఒక బటన్ నొక్కండి', tablets: 'మాత్రలు', packs: 'ప్యాక్‌లు', Amount: 'మొత్తం', 'Make photo bigger': 'ఫోటో పెద్దగా', 'Your photo': 'మీ ఫోటో', Less: 'తగ్గించు', More: 'పెంచు', 'List cleared': 'జాబితా తీసేశాను'
  };
  let L = 'te'; try { L = localStorage.getItem('chemist.lang') || 'te'; } catch (e) { }
  /* The languages. A new one: one line here and its own words file (App.words(words, 'xx')), like hindi.js. dir: 'rtl' turns the screen around */
  const LANGS = [{ id: 'te', name: 'తెలుగు', voice: 'te-IN' }, { id: 'hi', name: 'हिंदी', voice: 'hi-IN' }, { id: 'ur', name: 'اردو', voice: 'ur-IN', dir: 'rtl' }, { id: 'en', name: 'EN', voice: 'en-IN' }], DICT = { te: W, hi: {} }, now = () => LANGS.filter(x => x.id === L)[0] || LANGS[0];
  const t = s => { const w = L === 'en' ? s : DICT[L] && DICT[L][s]; if (!w && window.__miss) window.__miss.add(s); return w || s; }; /* __miss: tests/lang.mjs collects words that have no translation */
  /* '10 tablets' of a pack, in his language; '10 x 10' and '60 ml' stay */
  const pk = s => String(s || '').replace(/\b(tablets|capsules|strips)\b/g, w => t(w));
  function lang(l) {
    L = l; try { localStorage.setItem('chemist.lang', l); } catch (e) { } document.documentElement.lang = l; document.documentElement.dir = now().dir || 'ltr'; rtl = now().dir === 'rtl';
    document.documentElement.style.setProperty('--check', JSON.stringify(t('Check'))); document.documentElement.style.setProperty('--fill', JSON.stringify(t('Fill')));
    $('lang').replaceChildren(...LANGS.map(x => h('button', { type: 'button', id: 'lang-' + x.id, class: x.id === l ? 'now' : null, 'aria-pressed': String(x.id === l), lang: x.id, onclick: () => { if (x.id === L) return; lang(x.id); ear(); menu(); if (drafts.length) drawDrafts(); else home(); } }, x.name)));
  }

  /* ---------- parts: one for each function in the menu ---------- */
  const PARTS = []; let P = null;
  let extra = [], drafts = [], meta = null, shots = [], editId = null, busy = 0, typed = '', tried = false, full = null, asking = null; /* asking = a question answered in the bottom box; full = the one medicine opened with all its boxes */
  const slot = p => Keep.key('chemist.draft.' + p.key);
  function keep() { if (!P) return; const l = drafts.length && !editId ? { drafts, meta } : P.held && { drafts: P.held.drafts, meta: P.held.meta }; try { l ? localStorage.setItem(slot(P), JSON.stringify(l)) : localStorage.removeItem(slot(P)); } catch (e) { } }
  /* The buttons on top. The chemist's page gives groups (menu.js): a button opens its functions as boxes in the middle; a function in no group stands in the last one.
     Without groups (the distributor's page) each function is a button. Tapping the lit button again makes the screen plain. */
  let GROUPS = null, grp = null; const part = k => PARTS.filter(p => p.key === k)[0];
  const groupOf = p => p && GROUPS && (GROUPS.filter(g => g.list.includes(p.key))[0] || GROUPS[GROUPS.length - 1]);
  const members = g => [...g.list.filter(k => !(g.off || []).includes(k)).map(k => part(k) || GROUPS.filter(x => x.key === k)[0]).filter(Boolean), ...PARTS.filter(p => groupOf(p) === g && !g.list.includes(p.key))];
  /* a long name on top is never more than two lines: its letters get a little smaller */
  function fitTitle() {
    const b = document.querySelector('#here b'); if (!b) return; const box = b.parentNode, two = L === 'te' ? 2.72 : 2.4; b.style.overflowWrap = 'normal';
    /* a title breaks only between words; when its letters would get small, the picture beside it gives its place */
    for (const [tight, sizes] of [[false, [20, 17.5, 15.5]], [true, [20, 17.5, 15.5, 14, 13, 12]]]) { box.classList.toggle('tight', tight); for (const s of sizes) { b.style.fontSize = s + 'px'; if (b.scrollWidth <= b.clientWidth + 1 && b.getBoundingClientRect().height <= s * two + 2) return; } }
    b.style.overflowWrap = '';
  }
  function menu() {
    const b = (id, k, title, lit, tap) => h('button', { id, 'aria-current': String(lit), onclick: tap }, emo(k), h('span', {}, t(title)));
    const front = !!GROUPS && !!App.front && !grp && !P, at = P || grp; document.body.classList.toggle('front', front); /* the front page has its own large boxes instead */
    /* owner, 22 Dec 2026, 10:56 PM: "One option is chosen, the rest of page should get cleaned up." In a work only its name, one Back and a small Home stay on top */
    document.body.classList.toggle('work', !!at); { const g = grp || (P && groupOf(P)); document.body.classList.toggle('buying', !!g && g.key === 'g-buy'); } /* buying is blue, selling stays green */
    if (at) { const small = (id, k, w, f) => { const e = h('button', { type: 'button', id, 'aria-label': t(w), onclick: f }, k === 'back' ? icon('back') : emo(k)); return e; }; show($('menu'), small('goup', 'back', 'Back', back), h('span', { id: 'here' }, TAG[at.key] ? h('i', { class: 'tag t' + TAG[at.key], id: 'tag', 'data-raw': '' }, TAG[at.key]) : null, emo(at.key), h('b', {}, t(at.name || at.title))), small('m-home', 'home', 'Home', plain)); $('menu').className = 'wbar'; fitTitle(); return; }
    const up = groupOf(P), top = grp || (P && P.from) || up, lit = top && top.hid ? GROUPS[GROUPS.length - 1] : top;
    show($('menu'), GROUPS ? [App.front && b('m-home', 'home', 'Home', front, plain), ...GROUPS.filter(g => !g.hid).map(g => b('m-' + g.key, g.key, g.title, lit === g, () => (grp === g ? plain() : group(g))))].filter(Boolean) : PARTS.map(p => b('m-' + p.key, p.key, p.title, p === P, () => (p === P && bare() ? plain() : open(p))))); $('menu').className = 'few' + ((GROUPS && App.front) || (!GROUPS && PARTS.length === 5) ? ' five' : '');
  }
  /* what is being entered: P purchase, S sales bill, E expense, R random bills. On top of its page and on its saved rows (owner, 23 Dec 2026, 9:22 AM: "it should show what you are entering ... everything should keep header") */
  const TAG = { 'g-buy': 'P', buy: 'P', many: 'P', 'g-sold': 'S', mkb: 'S', quick: 'S', bill: 'S', sale: 'S', xpn: 'E', rand: 'R' };
  const bare = () => !$('main').childElementCount;
  /* d = how many steps of ours are in the phone's Back list; at the front page they are taken out again, so that Back there closes the app */
  const push = o => { try { history.pushState(Object.assign(o, { d: ((history.state && history.state.d) || 0) + 1 }), ''); } catch (e) { } }, mark = () => { if (!history.state) push({ o: 1 }); }; let skip = false;
  const base = () => { if (skip) return; try { const d = (history.state && history.state.d) || 0; if (d && !P && !grp) { skip = true; history.go(-d); } } catch (e) { } };
  /* one step up. The same for the Back on the screen and the phone's own */
  function up() {
    if (asking && ($('back') || $('cancel'))) { ($('back') || $('cancel')).click(); return; } if (drafts.length) { if (full) { full = null; tried = false; drawDrafts(); return; } park(); home(); return; } if (busyNow()) { busy++; freeShots(); home(); return; }
    const b = $('back') || $('close'); if (b && b.closest('#dock') && !$('live')) { b.click(); return; } if (!bare()) { home(); return; }
    if (P && GROUPS && P.from !== null) group(P.from || groupOf(P)); else if (!P && grp && grp.up) group(GROUPS.filter(g => g.key === grp.up)[0]); else plain();
  }
  const back = () => { shutUps(); up(); base(); };
  PARTS.wake = p => { p.resume = () => { const w = p.held; if (!w) return; shots = w.shots || []; meta = w.meta; openDrafts(w.drafts); }; };
  function open(p) { if (talk(typed)) typed = ''; /* a sentence stays on its own page */ const from = grp || (!P && GROUPS && App.front ? null : groupOf(p)); if (P) park(); P = p; p.from = from; grp = null; mark(); menu(); home(); if (p.plus && bare()) $('plus').click(); if (p.opens) p.opens(); }
  function plain() { if (P) park(); grp = null; P = null; menu(); home(); base(); }
  function group(g) { if (P) park(); grp = g; P = null; mark(); menu(); home(); }
  /* he types or adds a photo before choosing a function: the group's own first job, otherwise stock */
  function begin() { P = (grp && part(grp.main)) || PARTS[0]; P.from = grp; grp = null; menu(); }

  /* ---------- the phone's own free voice reads the reply or the question ---------- */
  let aloud = false, words = ''; try { aloud = localStorage.getItem('chemist.aloud') === '1'; } catch (e) { }
  const voice = () => { try { const l = speechSynthesis.getVoices(), te = /[\u0C00-\u0C7F]/.test(words), hi = /[\u0900-\u0963]/.test(words), ur = /[\u0620-\u06D3]/.test(words); return l.filter(v => (te ? /^te/i : hi ? /^hi/i : ur ? /^ur/i : /^en[-_]IN/i).test(v.lang))[0] || (te || hi || ur ? null : l.filter(v => /^en/i.test(v.lang))[0]); } catch (e) { return null; } };
  function speakOut(text) { words = text; if (!aloud || !text) return; const v = voice(); if (!v) { if (speechSynthesis.getVoices().length) toast({ hi: 'This phone has no Hindi voice', ur: 'This phone has no Urdu voice' }[L] || 'This phone has no Telugu voice'); return; } try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.rate = 0.9; speechSynthesis.speak(u); } catch (e) { } }
  function ear() { const b = $('ear'); if (!('speechSynthesis' in window)) { b.hidden = true; return; } show(b, icon(aloud ? 'on' : 'off')); const nm = Keep.own && Keep.ready && (Stock.book('shop')[0] || {}).name; $('badge').textContent = nm || t(Keep.own ? 'My shop' : 'Sample'); $('badge').classList.toggle('own', Keep.own); if (App.mark) queueMicrotask(App.mark); b.setAttribute('aria-pressed', String(aloud)); b.setAttribute('aria-label', t('Read aloud')); }

  /* ---------- medicine names, loaded once ---------- */
  let medsP = null;
  /* on the web link every file has the version in its address, so that a slow line never gives an old file to a new page (25 Dec 2026) */
  const ver = f => f + (window.BUILD ? '?v=' + window.BUILD : '');
  const small = () => medsP || (medsP = new Promise(ok => { const s = h('script', { src: ver('meds.js'), onload: () => { Stock.setMeds(window.MEDS); ok(); }, onerror: () => { medsP = null; ok(); } }); document.head.append(s); }));
  /* the big list (window.BIG_LIST, about 60,000 brands) is read only when he searches for the first time; without it the small one goes on working */
  let bigP = null; const big = () => bigP || (bigP = new Promise(ok => { const s = h('script', { src: window.BIG_LIST, onload: () => { Stock.setMeds(window.MEDS_BIG); window.MEDS_BIG = window.MEDS = null; ok(); }, onerror: () => { bigP = null; ok(); } }); document.head.append(s); })), meds = () => small().then(() => (window.BIG_LIST ? big() : undefined));

  function toast(text, undo, ms, label) {
    clearTimeout(toast.t); show($('toast'), h('span', {}, t(text)), undo && h('button', { onclick: () => { $('toast').hidden = true; undo(); } }, t(label || 'Undo')));
    /* a short message sits on the title, between Back and Home, so it never covers the page (owner's phone picture, 23 Dec, 10:43 AM) */
    $('toast').hidden = false; $('toast').classList.toggle('up', document.body.classList.contains('work')); if ($('toast').offsetHeight > 64) $('toast').classList.remove('up'); toast.t = setTimeout(() => { $('toast').hidden = true; }, ms || (undo ? 9000 : 5000));
  }
  const undoSave = () => { Stock.undo(); reply('Undone'); };

  /* ---------- the bottom box: options of the function, then + , words, mic ---------- */
  const see = () => [P.listLabel, () => listView()];
  const held = () => P.held && [t('Unsaved list') + ' (' + P.held.drafts.length + ')', () => { const w = P.held; shots = w.shots || []; meta = w.meta; openDrafts(w.drafts); }, 'held'];
  const pick = a => { $('up').accept = a; $('up').click(); };
  /* what the + opens. A page that takes only photos (P.take) has no file choice */
  /* a long line with no medicine, number or price in it is talk, not a medicine (owner, 25 Dec 2026: "Telugu is not proper."). Shorter lines are left alone: a name can have four words */
  const ASKS = /మార్చ|తీసేయ|తీసివేయ|తొలగించ|డిలీట్|పెట్టండి|పెట్టాలి|చేర్చ|రాయండి|ఉండాలి|కావాలి|చేయండి|बदल|हटा|डिलीट|लगा|जोड़|रख|चाहिए|लिख|بدل|ہٹا|ڈیلیٹ|لگا|جوڑ|رکھ|چاہیے|لکھ|\b(delete|remove|change|should|instead|move|bigger|smaller)\b/i;
  const takes = p => !!p && !(p.raw && p.raw()) && (['mkb', 'quick'].includes(p.key) || !!p.typed || !p.words) && !p.accept;
  const talk = s => { s = String(s || '').trim(); const w = s.split(/\s+/).length; if (w < 5 || !Stock.ready() || /[\d\u0966-\u096F\u0C66-\u0C6F\u06F0-\u06F9]/.test(s) || !(Say.indic(s) || ASKS.test(s) || w > 8)) return false; const l = Stock.fromText(s); return l.length > 0 && l.every(d => d.ask && d.ask.name && d.mrp === '' && !d.exp && (d.qty === '' || ASKS.test(s))); };
  /* a line that does not fit beside the buttons gets the whole width, above them */
  let pen2 = null; const long = e => { const f = e.form; if (!f) return; const c = getComputedStyle(e); pen2 = pen2 || document.createElement('canvas').getContext('2d'); pen2.font = c.fontSize + ' ' + c.fontFamily; f.classList.toggle('tall', !!e.value && pen2.measureText(e.value).width > f.clientWidth - 176); };
  const ways = () => P && P.accept ? [['Choose the file', () => pick(P.accept)]] : [['Take photo', takePhoto], ['Upload photo', () => pick('image/*')], !(P && P.take && !P.files) && ['Upload file', () => pick('application/pdf,image/*' + (P && P.take ? '' : ',.xlsx,.xls,.csv,.txt,text/csv,text/comma-separated-values,text/plain,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/octet-stream'))], P && P.apart && ['Type it', () => $('say').focus()]].filter(Boolean);
  /* a page of bills: a new bill never mixes with the items of an earlier bill that wait unsaved. then = what he wanted to do, same = the case that it is the same bill */
  function apart(then, same) {
    const w = P && P.apart && !drafts.length && !asking && P.held; if (!w) return false; const m = w.meta || {}, n = w.drafts.filter(x => x.name).length || w.drafts.length, open = held()[1];
    clear(); show($('main'), h('p', { class: 'q', id: 'q' }, t('An earlier bill is not saved yet')), h('div', { class: 'item', id: 'earlier' }, h('span', {}, h('b', { 'data-raw': '' }, m.who || w.drafts[0].name || ''), h('small', {}, [m.no, n + ' ' + t(n === 1 ? 'medicine' : 'medicines')].filter(Boolean).join(' · ')))));
    dock([['Back', home, 'back'], ['Remove it', () => dropHeld(then), 'dropheld'], same && ['It is the same bill', same, 'sameheld']], yes('openheld', 'Open and save it', open)); scrollTo(0, 0); return true;
  }
  /* the unsaved items go away with one tap; Undo brings them back */
  function dropHeld(then) { const p = P, w = P.held; P.held = null; keep(); home(); if (then) then(); toast('Removed', () => { if (p !== P || drafts.length || p.held) return; p.held = w; keep(); home(); }, 9000); }
  const openPlus = () => { const b = $('plus'); if (b && b.getAttribute('aria-expanded') !== 'true') b.click(); }, newBill = () => { if (!apart(openPlus)) openPlus(); };
  /* a half-checked list waits when he goes Back or taps the menu; nothing typed is lost */
  function park() { busy++; camStop(); Voice.drop(); if (drafts.length && !editId) P.held = { drafts, shots, meta }; else freeShots(); full = null; if (asking) { asking = null; typed = ''; } drafts = []; meta = null; shots = []; editId = null; tried = false; }
  /* the plain screen: nothing in the middle, the function's options below */
  function home() { clear(); show($('main')); dock(P ? (P.options ? P.options() : [P.apart && ['New bill', newBill, 'newb'], held(), P.apart && P.held && ['Remove all', () => dropHeld(), 'dropall'], P.first && P.first(), see(), P.last && P.last()]) : []); scrollTo(0, 0); }
  function clear() { camStop(); full = null; if (asking) { asking = null; typed = ''; } try { speechSynthesis.cancel(); } catch (e) { } if (drafts.length || editId) { drafts = []; editId = null; freeShots(); } meta = null; tried = false; $('toast').hidden = true; if (P) keep(); }
  /* a reply in the middle, with the next choices below */
  function reply(text, next, asked) { const nx = next && next.some(o => o && o[2] === 'undo') && leads(); clear(); show($('main'), asked && h('div', { class: 'me' }, asked), h('div', { class: 'say', id: 'reply' }, [].concat(text).map(x => (x && x.nodeType ? x : h('p', {}, t(x)))))); dock(next || [see()], nx && yes('nextstep', t('Next step') + ': ' + t(nx.title), () => open(nx))); scrollTo(0, 0); speakOut($('reply').textContent); }
  /* the step that comes after this one, where the group's page is a row of steps (menu.js, leads) */
  function leads() { const g = groupOf(P), k = g && g.leads && g.leads(P.key); return k ? part(k) : null; }
  function listView(q, asked) {
    clear(); const items = P.items(q || ''), unit = P.unit || ['medicine', 'medicines'];
    if (!items.length) { reply(q ? 'Not found' : 'Nothing here yet', [], asked); return; }
    show($('main'), asked && h('div', { class: 'me' }, asked), h('div', { class: 'count' }, h('span', {}, items.length + ' ' + t(unit[items.length === 1 ? 0 : 1])), P.tool && P.tool()),
      items.slice(0, 300).map(x => { if (P.draw) return P.draw(x, () => edit(x.id)); const r = P.row(x); return h('button', { class: 'item' + (r.none ? ' none' : ''), 'data-id': x.id, onclick: () => (P.open ? P.open(x) : P.view ? look(x.id) : edit(x.id)) }, h('span', {}, h('b', {}, TAG[P.key] && h('i', { class: 'tag t' + TAG[P.key], 'data-raw': '' }, TAG[P.key]), r.name || x.name), r.lines.map(l => h('small', {}, l))), h('span', { class: 'n' }, r.n)); }));
    dock([...(P.more && !q ? P.more() : []), ['Close', home, 'close']]); scrollTo(0, 0);
  }
  /* any middle and bottom, for functions that are choices and not entry */
  function screen(mid, opts, main) { clear(); if (!history.state || !history.state.s) push({ s: 1 }); show($('main'), mid); dock(opts, main && [yes(main[2], main[0], main[1])]); scrollTo(0, 0); }
  /* one medicine of the stock, as a row */
  function stockRow(x, tap) {
    const st = Stock.state(x.exp), chip = { expired: ['chip expired', 'Expired'], soon: ['chip', 'Expiring soon'], none: ['chip', 'No expiry'] }[st];
    return h(tap ? 'button' : 'div', { class: 'item' + (Stock.units(x) ? '' : ' none'), 'data-id': x.id, onclick: tap }, h('span', {}, h('b', {}, x.name), h('small', {}, [x.strength, pk(x.pack), x.mrp !== '' && rs(x.mrp), x.off && '-' + x.off + '%'].filter(Boolean).join(' · ')), h('small', {}, x.exp ? t('Exp') + ' ' + Stock.showExp(x.exp) + ' ' : '', chip && h('span', { class: chip[0] }, t(chip[1])))),
      h('span', { class: 'n' }, String(x.qty), x.loose ? h('small', {}, '+ ' + x.loose + ' ' + t('tablets')) : ''));
  }
  /* a saved record, only to read */
  function look(id) { const x = P.get(id); if (!x) return; push({ look: 1 }); show($('main'), P.view(x)); dock([see(), ['Close', home, 'close']]); scrollTo(0, 0); }
  const day = d => (d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : '');
  /* questions answered in the bottom box, one by one. qs: [{ k, q, hint, num, picks(vals), ok(v), may }]; at the end done(vals) */
  function ask(head, qs, vals, done, back) {
    let i = 0; vals = Object.assign({}, vals);
    const next = () => { i++; if (i >= qs.length) { asking = null; typed = ''; done(vals); } else draw(); };
    const put = v => { const q = qs[i]; if (q.ok && !q.ok(v)) { toast(q.bad || 'Fill this first'); return false; } vals[q.k] = v; next(); return true; };
    function draw() {
      const q = qs[i], text = t(q.q), now = vals[q.k] == null ? '' : String(vals[q.k]); typed = q.only ? '' : now;
      asking = { hint: q.hint || q.q, num: q.num, answer: put };
      show($('main'), h('div', { class: 'what' }, h('div', {}, qs.length > 1 && h('small', {}, (i + 1) + ' / ' + qs.length), h('b', {}, q.head || head))), h('p', { class: 'q', id: 'q' }, text), q.mid && q.mid(() => { vals[q.k] = $('say').value; draw(); }));
      const picks = (q.picks ? q.picks(vals) : []).map(p => [p[1], () => { if (p[2]) Object.assign(vals, p[2]); put(p[0]); }, p[3]]);
      dock([i ? ['Back', () => { i--; draw(); }, 'back'] : ['Cancel', () => { asking = null; typed = ''; back(); }, 'cancel'], ...picks, q.may && ['Skip', () => { vals[q.k] = ''; next(); }, 'skip']], q.only ? null : [yes('next', 'Next', () => { const v = $('say').value.trim(); if (!v) { $('say').focus(); toast('Fill this first'); return; } put(v); })]);
      speakOut(text); scrollTo(0, 0);
    }
    draw();
  }
  /* He may say or type the words of a button instead of tapping it: any button he can see, or the name of a function in any of the languages */
  const alike = s => Stock.norm(Say.nums(s)).replace(/^(open|show)/, '');
  function tapped(said) {
    const w = alike(said); if (!w) return false;
    const b = [...document.querySelectorAll('#dock .opt,#boxes .opt,#prboxes .opt,.pair button')].filter(e => { const s = e.querySelector('span:not(.e)') || e; return e.offsetParent && alike(s.textContent) === w; })[0]; if (b) { typed = ''; $('say').value = ''; b.click(); return true; }
    if (drafts.length) return false; const is = s => [s, ...Object.values(DICT).map(d => d[s])].some(x => x && alike(x) === w);
    const g = GROUPS && GROUPS.filter(x => is(x.title))[0], p = PARTS.filter(x => is(x.title) || (x.also && is(x.also)) || (x.listLabel && is(x.listLabel)))[0]; if (!g && !p) return false; typed = ''; g ? group(g) : open(p); if (!g && !is(p.title) && !(p.also && is(p.also))) listView(); return true;
  }
  /* a tap anywhere else, or Escape, closes the + menu */
  let shutUps = () => { };
  document.addEventListener('pointerdown', e => { if (!e.target.closest('#ups,#plus')) shutUps(); }); document.addEventListener('keydown', e => { if (e.key === 'Escape') shutUps(); });
  /* the sign while the app works: part-sign.js */
  const sign = (P, line) => (window.Sign ? Sign.start(drafts.length ? { head: 1 } : P, { line: line && t(line) }) : () => { });
  /* always there: + for photo or file, the words, the mic; while checking a list, what he types joins the list */
  function dock(options, main) {
    if (options) extra = [options, main]; const [opts, big] = extra;
    const inp = h('textarea', { id: 'say', rows: '1', dir: 'auto', spellcheck: 'false', inputmode: asking && asking.num ? 'decimal' : null, placeholder: t(asking ? asking.hint : P && P.ask ? (typeof P.ask === 'function' ? P.ask() : P.ask) : !P && !grp && App.question ? 'Medicine name, or ask how' : 'Type medicine'), autocomplete: 'off', autocapitalize: 'off', enterkeyhint: 'go', 'aria-label': t(asking ? asking.hint : 'Type medicine') });
    const mic = h('button', { type: 'button', id: 'mic', 'aria-label': t('Speak'), onclick: e => speak(e.currentTarget) }, icon('mic')), go = h('button', { id: 'go', class: 'go', 'aria-label': t('Send') }, icon('send')), chips = h('div', { id: 'opts' }), title = h('p', { id: 'name' });
    let rows = false; /* plain middle: the function's options stand in the middle as emoji boxes; otherwise they are small buttons in the bottom box */
    const chip = o => h('button', { type: 'button', id: o[2] || null, class: 'opt' + (o[2] === 'held' ? ' held' : ''), onclick: o[1] }, pic(o[2], o[0]) || (rows && emo('')), h('span', {}, t(o[0])));
    const paint = () => {
      const every = grp && !P, l0 = (opts || []).filter(Boolean), lone = big && l0.length === 1; rows = !big && !asking && bare();
      const l = lone ? [] : l0;
      const made = every ? members(grp).map((p, i) => h('button', { type: 'button', id: 'a-' + p.key, class: 'opt', onclick: () => (p.list ? group(p) : open(p)) }, emo(p.key), h('span', {}, t((grp.names || {})[p.key] || p.title)), (grp.cards || grp.box) && p.line && h('small', {}, t(p.line)), grp.cards && p.pics && h('i', { class: 'pics', 'aria-hidden': 'true' }, p.pics.map((e, j) => h('i', { style: `--x:${[-150, 120, -60, 170, 60, -120, 140][(i + j * 3) % 7]}px;--y:${[180, -120, 90, 200, -160, -60, 130][(i * 2 + j) % 7]}px;--r:${[90, -140, 160, -70][(i + j) % 4]}deg;animation-delay:${i * 70 + j * 60}ms` }, e))))) : l.map(chip), mid = rows && bare();
      show(title, P && emo(P.key), P && t(P.title)); title.hidden = !mid || !P || !l.length; const fr = mid && !P && !grp && GROUPS && App.front;
      /* the steps of one work: numbered boxes, two in a row, each with an arrow to the next (owner, 23 Dec 2026, 1:04 PM); what is not a step stands below them */
      if (every && grp.flow && mid) { const f = made.splice(0, grp.flow.length); made.unshift(h('div', { class: 'flow' }, f.map((b, i) => { b.prepend(h('i', { class: 'num', 'data-raw': '' }, String(i + 1))); return h('div', { class: 'st' }, b, i < f.length - 1 && h('i', { class: 'arr', 'aria-hidden': 'true' })); }))); }
      /* the one box to do now moves softly; the others stand still */
      const now = mid && (every ? grp.now && 'a-' + grp.now() : P && (l.some(o => o[2] === 'held') ? 'held' : 'newb')); if (now) (every && grp.flow ? made[0].querySelectorAll('.opt') : made).forEach(b => { if (b.id === now) b.classList.add('now'); });
      if (every && grp.note) made.push(h('p', { class: 'gnote' }, t(grp.note))); const foot = !every && mid && P && P.note && P.note(); if (foot && l.length) made.push(h('p', { class: 'gnote', id: 'pnote' }, foot));
      show($('boxes'), fr ? App.front() : mid && made.length > 0 && [title, P && P.top && l.length > 0 && h('h2', { class: 'ghead' }, t(P.top)), every && grp.head && h('h2', { class: 'ghead' }, t(grp.head)), h('div', { class: 'boxes' + (every && grp.cards ? ' cards' : every && grp.box ? ' long' : every && made.length > 6 ? ' all' : '') }, made, every && grp.box && h('p', { class: 'ltop' }, t(grp.box)))]); show(chips, mid ? [] : made); chips.hidden = mid || !made.length; 
      if (lone && pair.childNodes.length === 1) pair.prepend(chip(l0[0]));
    };
    const tall = window.CSS && CSS.supports && CSS.supports('field-sizing', 'content'), face = () => { go.hidden = !inp.value.trim(); long(inp); if (!tall) { inp.style.height = 'auto'; inp.style.height = Math.min(inp.scrollHeight, 120) + 'px'; } };
    /* the hint is made a little smaller when it does not fit, so that its end is never cut */
    queueMicrotask(() => { if (!inp.isConnected || !inp.placeholder) return; const m = h('span', { class: 'hint' }, inp.placeholder), c = getComputedStyle(inp); inp.parentNode.append(m); const w = m.getBoundingClientRect().width; m.remove(); inp.style.setProperty('--fit', Math.max(.68, Math.min(1, (inp.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight) - 3) / w)).toFixed(3)); });
    inp.value = typed; const push = () => { if (inp.form) inp.form.requestSubmit(); };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); push(); } }); inp.addEventListener('input', () => { if (/\n/.test(inp.value)) { const end = /\n$/.test(inp.value); inp.value = inp.value.replace(/\s*\n+\s*/g, ' ').trimEnd(); if (end) { typed = inp.value; push(); return; } } typed = inp.value; face(); hints(); });
    /* suggestions above the box while he types (Make bill) */
    const near = h('div', { id: 'near', hidden: true }), hints = () => { if (!asking && takes(P) && talk(inp.value)) { near.hidden = false; show(near, [h('p', { id: 'nomed' }, t('No medicine found. Say only the name of the medicine.')), App.notes && App.notes.on() && h('button', { type: 'button', id: 'tonote', onpointerdown: e => e.preventDefault(), onclick: () => { App.notes.put(inp.value.trim()); typed = ''; inp.value = ''; near.hidden = true; face(); } }, h('b', {}, '✏️ ' + t('Write it as a change note')), h('small', {}, P ? t(P.title) : t('First page')))]); return; } const l = P && P.live && !asking && inp.value.trim() ? P.live(inp.value) : []; near.hidden = !l.length; show(near, l.map(g => [h('p', {}, t(g.head)), g.rows.map(r => h('button', { type: 'button', id: r.id, onpointerdown: e => e.preventDefault(), onclick: () => { typed = ''; inp.value = ''; near.hidden = true; r.go(); } }, h('b', { 'data-raw': '' }, r.name), h('small', { 'data-raw': '' }, r.sub)))])); near.scrollTop = 0; };
    const send = async e => {
      e.preventDefault(); if (Voice.on) { Voice.drop(); mic.classList.remove('on'); } const said = inp.value.trim(); if (!said) { inp.focus(); return; }
      if (asking) { asking.answer(asking.num ? Say.nums(said).trim() : said); return; }
      if (App.said && App.said(said)) { typed = ''; inp.value = ''; face(); return; } /* the owner's pencil, notes.js */
      if (App.question && !(P && P.raw && P.raw())) { const land = sign(P, 'We are searching…'); if (App.question(said)) { typed = ''; inp.value = ''; land(); return; } if (window.Sign) Sign.stop(); } /* a question about the app, part-help.js */
      if (!(P && P.raw && P.raw()) && tapped(said)) return; /* the name of a paper is only a name */
      const first = !P && !grp; if (!P) begin();
      const land = sign(P, 'We are searching…'); try { await answer(said); } finally { land(); } if (first && App.tip && !drafts.length && !asking) App.tip();
    };
    const answer = async said => {
      const mine = P; await meds(); if (P !== mine) return; if (takes(P) && talk(said)) { typed = said; const e = $('say'); e.value = said; e.dispatchEvent(new Event('input')); return; } if (P.words) { typed = ''; const en = Say.en(said), who = Stock.norm(said), known = ['sales', 'orders', 'buys', 'refills'].some(k => Stock.book(k).some(x => Stock.norm(x.who).includes(who))); P.words(P.raw && P.raw() ? said : Say.hit && !known ? en : Say.nums(said), said); return; } if (P.typed) { typed = ''; const x = Stock.fromText(said)[0], w = Say.en(said); P.typed(Stock.list(w).length || !x ? w : x.name, said); return; } const d = P.fromText(said); if (!d.length) { toast('Type the medicine name'); return; }
      typed = ''; inp.value = ''; face(); inp.blur();
      if (drafts.length && !editId) { openDrafts(drafts.filter(x => x.name || x.exp).concat(d), '', true); return; }
      if (P.answer && !P.held && P.answer(d, Say.en(said))) return;
      if (apart(() => openDrafts(d), () => { meta = P.held.meta; openDrafts(P.held.drafts.concat(d)); })) return;
      freeShots(); editId = null; drafts = []; if (P.held) meta = P.held.meta; openDrafts(P.held ? P.held.drafts.concat(d) : d);
    };
    const add = h('button', { type: 'button', id: 'plus', 'aria-label': t('Photo or file'), 'aria-expanded': 'false', 'aria-haspopup': 'menu', onclick: () => ups(add.getAttribute('aria-expanded') !== 'true') }, icon('plus'));
    const menuUp = h('div', { id: 'ups', hidden: true }), ups = on => { add.setAttribute('aria-expanded', String(on)); add.classList.toggle('on', on); menuUp.hidden = !on; if (on) show(menuUp, ways().map(o => h('button', { type: 'button', onclick: () => { ups(false); if (!P) begin(); if (o[0] === 'Type it' || !apart(o[1], () => o[1]())) o[1](); } }, emo(o[0]), h('span', {}, t(o[0]))))); };
    shutUps = () => ups(false);
    const pair = h('div', { class: 'pair' }, big); show($('dock'), chips, big && pair, h('div', { class: 'askbox' }, menuUp, near, h('p', { id: 'nonet', hidden: !(deaf || navigator.onLine === false) }, t('No network, type here')), h('form', { class: 'pill', onsubmit: send }, add, inp, mic, go))); paint(); face();
  }

  /* ---------- voice ---------- */
  /* the mic needs the internet on most phones; typing, stock, bills and saving do not. One small line, only while that is so (owner, 23 Dec 2026, 10:47 AM) */
  let deaf = false; const net = v => { deaf = v; const e = $('nonet'); if (e) e.hidden = !(deaf || navigator.onLine === false); }; addEventListener('offline', () => net(deaf)); addEventListener('online', () => net(false));
  function speak(btn) {
    try { speechSynthesis.cancel(); } catch (e) { } const inp = $('say'); if (Voice.on) { Voice.stop(); return; }
    let done = inp.value ? inp.value.trim() + ' ' : ''; const face0 = () => { long(inp); if (!(window.CSS && CSS.supports && CSS.supports('field-sizing', 'content'))) { inp.style.height = 'auto'; inp.style.height = Math.min(inp.scrollHeight, 120) + 'px'; } inp.scrollTop = inp.scrollHeight; };
    const noVoice = () => { inp.focus(); toast('Voice does not work here. Tap the mic on your keyboard and speak', null, 9000); };
    const off = why => { btn.classList.remove('on'); btn.setAttribute('aria-label', t('Speak')); typed = inp.value.trim(); if (why === 'net') { net(true); inp.focus(); return; } net(false); if (why === 'no') noVoice(); else if (!typed && why !== 'hidden') toast('Nothing heard. Speak again'); else if (typed && inp.isConnected) { inp.dispatchEvent(new Event('input')); $('go').hidden = false; const c = $('opts'); c.hidden = false; show(c, h('button', { class: 'opt', id: 'use', onclick: () => inp.form.requestSubmit() }, t('Use these words')), h('button', { class: 'opt', onclick: () => { inp.value = typed = ''; dock(); } }, t('Say again'))); } };
    const ok = Voice.start(now().voice, (heard, final) => { inp.value = done + heard; if (final) done += heard.trim() + ' '; typed = inp.value; face0(); }, off);
    if (ok) { btn.classList.add('on'); btn.setAttribute('aria-label', t('Stop')); } else noVoice();
  }

  /* ---------- the camera ----------
     Live camera inside the page where the browser allows it. The Claude phone app never gives a page the camera, and its picker has no camera choice,
     so there he is told plainly what to do. "Phone camera" (the phone's own camera app) is offered only where it can open. */
  let cam = null, camTurn = 0, camShut = false; const inApp = /; wv\)/.test(navigator.userAgent);
  function camStop() { camTurn++; if (cam) { cam.getTracks().forEach(k => k.stop()); cam = null; } }
  const camBack = kept => () => { const w = kept && held(); if (w) w[1](); else home(); };
  async function takePhoto() {
    if (!P) begin(); const md = navigator.mediaDevices, kept = drafts.length > 0 && !editId, turn = ++camTurn; if (camShut || !md || !md.getUserMedia) { noCam(kept); return; }
    let s; try { s = await md.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 3840 }, height: { ideal: 2160 } } }); }
    catch (e) { if (turn !== camTurn) return; camShut = /NotAllowed|Security|NotFound/.test(e && e.name); noCam(kept); return; }
    if (turn !== camTurn) { s.getTracks().forEach(k => k.stop()); return; }
    if (kept) park(); screen(null, []); cam = s; const v = h('video', { id: 'live', playsinline: true, autoplay: true, 'aria-label': t('Camera') }); v.muted = true; v.srcObject = s; show($('main'), v); dock([['Cancel', camBack(kept)]], [yes('snap', 'Take photo', () => snap(v, s))]); Promise.resolve(v.play()).catch(() => { });
    s.getVideoTracks()[0].addEventListener('ended', () => { if (cam === s) noCam(kept); });
  }
  async function snap(v, s) {
    const b = $('snap'); if (!b || b.disabled || !v.videoWidth) return; b.disabled = true; let shot = null;
    try { if (window.ImageCapture) shot = await Promise.race([new ImageCapture(s.getVideoTracks()[0]).takePhoto(), new Promise((ok, no) => setTimeout(no, 4000))]); } catch (e) { }
    if (cam !== s) return; if (!shot || !shot.size) { const c = h('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); shot = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .92)); }
    if (cam !== s) return; camStop(); if (shot) photos([shot]); else home();
  }
  function noCam(kept) {
    if (kept && drafts.length) park(); const mine = !inApp && matchMedia('(pointer:coarse)').matches;
    screen([h('p', { class: 'q', id: 'q' }, t('The camera does not open here')), h('p', { class: 'note' }, t('Take the photo with your phone camera, then choose it here'))], [mine && ['Phone camera', () => $('cam').click()], ['Cancel', camBack(kept)]], ['Upload photo', () => pick('image/*'), 'choose']); speakOut($('main').textContent);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden && cam) home(); });

  /* ---------- photos ---------- */
  function freeShots() { shots.forEach(s => s.blob && URL.revokeObjectURL(s.url)); shots = []; }
  async function photos(files) { const l = [...files].filter(Boolean); if (!l.length) return; const land = asking || (window.Sign && Sign.quiet(P)) ? () => { } : sign(P); try { await photos1(l); } finally { land(); } }
  async function photos1(files) {
    files = [...files].filter(Boolean).slice(0, P && P.take ? 60 : 20); if (!files.length) return; camStop();
    /* a stock list is not a photo: it opens Stock from Excel, from any page (owner's desktop, 25 Dec 2026) */
    const xl = !(P && P.take) && files.filter(f => /\.(xlsx?|csv|txt)$/i.test(f.name || '') || /spreadsheet|ms-excel|\bcsv\b|comma-separated|text\/plain/i.test(f.type || ''))[0]; if (xl && PARTS.some(p => p.key === 'xl')) { go('xl'); await P.take([xl]); return; } if (P && P.take) { await P.take(files); return; } if (asking) { asking = null; typed = ''; } if (!P) begin();
    const waiting = drafts.length && !editId ? drafts : P.held && P.held.drafts, wasMeta = drafts.length && !editId ? meta : P.held && P.held.meta, run = ++busy; if (waiting) P.held = { drafts: waiting, meta: wasMeta }; drafts = []; editId = null; freeShots(); shots = files.map(f => ({ url: URL.createObjectURL(f), blob: true }));
    const img = h('img', { alt: t('Your photo') }), bar = h('i'), txt = h('span'), stage = h('small');
    show($('main'), h('div', { class: 'wait' }, img, h('div', { class: 'bar' }, bar), stage, txt));
    $('toast').hidden = true; dock([['Cancel', () => { busy++; freeShots(); home(); }]]);
    let all = [], failed = 0, bill = !P.apart, top = P.head ? Object.assign({ ask: {} }, P.blankHead, wasMeta) : null; await meds();
    for (let i = 0; i < files.length; i++) {
      if (run !== busy) return;
      if (/pdf/i.test(files[i].type)) img.removeAttribute('src'); else img.src = shots[i].url; img.hidden = !img.getAttribute('src'); txt.textContent = files.length > 1 ? t('Photo') + ' ' + (i + 1) + ' / ' + files.length : t('Reading photo'); bar.style.width = '4%';
      try {
        const got = await Reader.read(files[i], p => { bar.style.width = Math.max(4, p * 100) + '%'; stage.textContent = t(['Reading medicine names', 'Checking strength and pack', 'Reading price and expiry', 'Preparing your list'][Math.min(3, Math.floor(p * 4))]); }, r => { const d = (P.fromPhoto || Stock.fromPhoto)(r); return d.length > 0 && d.every(x => (P.whole ? P.whole(x, d.length) : !x.ask.name)); });
        if (run !== busy) return;
        if (got.shot) { URL.revokeObjectURL(shots[i].url); shots[i].url = URL.createObjectURL(got.shot); }
        const list = got.pages || [got]; let d = []; list.forEach(p => { const o = (P.fromPhoto || Stock.fromPhoto)(p); if (!bill && Stock.billish(p, o)) bill = true; d = d.concat(o); if (top) { const m = P.readHead(p); Object.keys(P.blankHead).forEach(k => { if (m[k] !== '' && (top[k] === '' || top[k] == null || (k === 'total' && m[k] > top[k]))) { top[k] = m[k]; if (m.ask[k]) top.ask[k] = true; } }); } });
        d.forEach(x => { x.photo = i; }); if (d.length) all = all.concat(d); else failed++;
      } catch (e) { if (run !== busy) return; failed++; console.warn('photo', e && e.message); }
    }
    if (run !== busy) return; if (P.words) { freeShots(); reply('Type it in the box below', P.options()); return; } if (P.typed) { freeShots(); if (all.length) P.typed(all[0].name, ''); else reply('Could not read this photo. Type it here.', P.options()); return; } meta = top; all = P.head ? all : Stock.join(all); if (!bill && all.length) { notBill(all, waiting, top, wasMeta); return; } if (waiting) all = waiting.concat(all);
    openDrafts(all.length ? all : [Stock.blank()], failed ? (all.length ? failed + ' ' + t('photo not read') : t('Could not read this photo. Type it here.')) : '');
  }

  /* the picture has no line of a bill: nothing is made from its words unless he says that it is one */
  function notBill(all, waiting, top, wasMeta) {
    const pic = shots[0]; meta = wasMeta || null; const kept = shots; shots = [];
    show($('main'), pic && h('div', { class: 'shots one' }, h('img', { src: pic.url, alt: t('Your photo') })), h('p', { class: 'q', id: 'q' }, t('This does not look like a bill')));
    const off = f => () => { kept.forEach(s => s.blob && URL.revokeObjectURL(s.url)); home(); if (f) f(); };
    dock([['Back', off(), 'back'], ['It is a bill', () => { shots = kept; meta = top; openDrafts(waiting ? waiting.concat(all) : all); }, 'isbill'], ['Type it', off(() => $('say').focus()), 'typebill']], [yes('nbphoto', 'Another photo', off(openPlus))]); scrollTo(0, 0); speakOut(t('This does not look like a bill'));
  }

  /* ---------- the correction list ---------- */
  function openDrafts(list, msg, end) { $('toast').hidden = true; P.held = null; if (P.head && !meta && !editId) meta = Object.assign({ ask: {} }, P.blankHead); if (!drafts.length) push({ check: 1 }); drafts = list; tried = false; full = null; if (P.auto && !editId) drafts.forEach(d => { if (d.name) P.auto(d, '', drafts); }); drawDrafts(msg); keep(); $('main').focus({ preventScroll: true }); scrollTo(0, end ? document.body.scrollHeight : 0); }
  function cancel() { const d = drafts, m = meta, was = editId; if (!was && d.some(x => x.name)) reply('List cleared', [['Undo', () => { meta = m; openDrafts(d); }, 'undo'], see()]); else if (was && !P.view) listView(); else home(); }
  window.addEventListener('popstate', () => { if (App.shut && App.shut()) return; if (skip) { skip = false; if (P || grp) mark(); return; } if (!P && !grp) { home(); return; } up(); if (P || grp) mark(); else base(); });
  function edit(id) { const x = P.get(id); if (!x) return; park(); editId = id; const held = P.held; openDrafts([Object.assign({}, x, { ask: {} })]); P.held = held; keep(); }
  /* the bill's own details, above its medicines */
  function headCard() {
    const bad = tried ? P.checkHead(meta, drafts) : {}, warn = h('div', { class: 'say warn', id: 'warn' }), sums = h('div', { id: 'sums' });
    headCard.paint = () => { const w = P.warn ? P.warn(drafts, meta) : ''; warn.textContent = t(w); warn.hidden = !w; show(sums, P.sums ? P.sums(drafts, meta) : ''); };
    const el = h('section', { class: 'card headcard' }, P.head.map(([k, label, type, w, picks]) => {
      if (type === 'pick') { const box = h('div', { class: 'f w6' }), draw = () => show(box, h('label', {}, t(label)), choice(picks, meta[k], v => { meta[k] = v; draw(); headCard.paint(); keep(); })); draw(); return box; }
      const need = (P.headNeed || []).includes(k) && !meta[k], box = h('div', { class: 'f ' + (w || '') + (meta.ask[k] || need ? ' ask' : '') + (bad[k] ? ' bad' : '') }), inp = h('input', { id: 'h' + k, type: type === 'date' ? 'date' : 'text', inputmode: type === 'money' ? 'decimal' : type === 'tel' ? 'tel' : null, autocomplete: 'off' });
      inp.value = meta[k] == null ? '' : meta[k];
      inp.addEventListener('input', () => { const v = inp.value.trim(); meta[k] = type === 'money' ? (v === '' ? '' : /^[\d,]+(\.\d{1,2})?$/.test(v) ? +v.replace(/,/g, '') : NaN) : inp.value; delete meta.ask[k]; box.classList.remove('ask', 'bad'); headCard.paint(); keep(); });
      box.append(h('label', { for: 'h' + k }, t(label)), inp); return box;
    }), sums);
    headCard.paint(); return [warn, el];
  }
  /* one step at a time: only what was not read, or not read surely, is asked; then a short list to save */
  const Q = { strength: 'What is the strength?', pack: 'How many tablets in one pack?', batch: 'What is the batch number?', name: 'Is this name right?', qty: 'How many packs?', mrp: 'What is the MRP?', exp: 'What is the expiry?', rate: 'What was the buying price?', amount: 'How much money?' };
  const empty = v => v === '' || v == null || Number.isNaN(v);
  const steps = () => P.steps || ['name', 'qty'], may = k => ['strength', 'pack', 'batch', 'rate', 'free', 'exp'].includes(k); /* may = can be missing on a pack */
  function nextAsk() { for (let i = 0; i < drafts.length; i++) for (const k of steps()) { const d = drafts[i]; if (!(d.skip && d.skip[k]) && (d.ask[k] || empty(d[k]))) return { i, k }; } return null; }
  const facts = d => [d.strength, pk(d.pack), !empty(d.mrp) && 'MRP ' + rs(d.mrp), d.exp && /^\d{4}-/.test(d.exp) && t('Exp') + ' ' + Stock.showExp(d.exp), !empty(d.amount) && rs(d.amount)].filter(Boolean).join(' · ');
  const pics = () => shots.length > 0 && h('div', { class: 'shots' }, shots.map(s => h('button', { 'aria-label': t('Make photo bigger'), onclick: e => e.currentTarget.classList.toggle('big') }, h('img', { src: s.url, alt: t('Your photo') }))));
  const yes = (id, text, fn) => h('button', { class: 'main', id, onclick: fn }, pic(id, text), t(text));
  function drawDrafts(msg) {
    if (editId) { show($('main'), card(drafts[0], 0, P.fields)); dock([['Cancel', cancel, 'cancel']], [yes('save', 'Save', save)]); return; }
    if (full) { const i = drafts.indexOf(full); show($('main'), pics(), card(full, i, P.fields)); dock([], [yes('done', 'Done', () => { const bad = P.check(full, false, drafts); if (Object.keys(bad).length) { tried = true; drawDrafts(); fixFirst(); toast(P.whyBad ? P.whyBad(full, drafts) : 'Fill the peach boxes'); return; } full.ask = {}; full.skip = { name: 1, strength: 1, pack: 1, qty: 1, mrp: 1, exp: 1, batch: 1, rate: 1, amount: 1 }; tried = false; full = null; keep(); drawDrafts(); })]); return; }
    const gone = P.gone ? drafts.findIndex(d => d.name && !d.ask.name && P.gone(d, drafts)) : -1;
    if (gone >= 0) {
      const d = drafts[gone], out = () => { drafts.splice(gone, 1); if (!drafts.length) { home(); return; } drafts.forEach(x => P.auto && P.auto(x, '', drafts)); keep(); drawDrafts(); };
      show($('main'), h('div', { class: 'what' }, h('div', {}, h('b', {}, d.name), h('span', {}, d.strength))), h('p', { class: 'q', id: 'q' }, t('Not in stock')));
      dock([['Leave out', out, 'leave'], ['Change name', () => { d.ask.name = true; drawDrafts(); }, 'rename']], [yes('toshort', 'Add to shortage', () => { const q = d.unit === 'pack' && +d.qty > 0 ? +d.qty : 1, nm = d.name; Shortage.save([Object.assign(Stock.blank(), { name: nm, strength: d.strength, qty: q })]); out(); toast(nm + ': ' + t('added to shortage') + ', ' + q); })]);
      speakOut(d.name + '. ' + t('Not in stock')); return;
    }
    const a = nextAsk();
    if (a) {
      const d = drafts[a.i], ask = t((P.asks && P.asks[a.k]) || Q[a.k]), pic = shots[d.photo || 0];
      const past = () => { delete d.ask[a.k]; d.skip = Object.assign({}, d.skip, { [a.k]: 1 }); tried = false; keep(); drawDrafts(); scrollTo(0, 0); };
      const go = () => { if (empty(d[a.k]) || P.check(d, false, drafts)[a.k]) { tried = true; drawDrafts(); fixFirst(); toast(P.whyBad ? P.whyBad(d, drafts) : 'Fill this first'); return; } past(); };
      const box = card(d, a.i, [a.k], true); box.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); go(); } });
      show($('main'), msg && h('div', { class: 'say' }, msg), h('div', { class: 'what' }, pic && h('button', { class: 'pic', 'aria-label': t('Make photo bigger'), onclick: e => e.currentTarget.classList.toggle('big') }, h('img', { src: pic.url, alt: t('Your photo') })), h('div', {}, drafts.length > 1 && h('small', {}, (a.i + 1) + ' / ' + drafts.length), a.k !== 'name' && h('b', {}, d.name || t('Medicine')), facts(d) && h('span', {}, facts(d)))), h('p', { class: 'q', id: 'q' }, ask), box);
      dock([[P.apart && drafts.length > 1 ? 'Remove all' : 'Cancel', cancel, 'cancel'], may(a.k) && [P.skipLabel || 'Not on the pack', () => { d[a.k] = ''; past(); }, 'skip'], ['All boxes', () => { full = d; drawDrafts(); }, 'all'], drafts.length > 1 && ['Leave out', () => { drafts.splice(a.i, 1); keep(); drawDrafts(); }, 'leave']], [yes('next', a.k === 'name' && d.name ? 'Yes' : 'Next', go)]);
      speakOut((d.name ? d.name + '. ' : '') + ask); return;
    }
    const all = drafts.reduce((n, d) => n + (+d.qty || 0) + (+d.free || 0), 0);
    show($('main'), msg && h('div', { class: 'say' }, msg), pics(), h('p', { class: 'q', id: 'q' }, t('Is everything right?')), !P.sheet && h('div', { class: 'count' }, h('span', {}, drafts.length + ' ' + t(drafts.length === 1 ? 'medicine' : 'medicines') + ' · ' + all)), meta && !P.headLast && headCard(),
      P.sheet ? P.sheet(drafts, meta || {}) : drafts.map(d => {
        const foot = P.foot ? P.foot(d, false, () => { if (P.auto) P.auto(d, 'unit', drafts); keep(); drawDrafts(); }, drafts) : null;
        return h('div', { class: 'item edit' }, h('div', { class: 'in' }, h('span', {}, h('b', {}, d.name), h('small', {}, facts(d)), d.batch && h('small', {}, t('Batch') + ' ' + d.batch)), h('span', { class: 'n' }, d.qty + (d.free ? ' + ' + d.free : ''), d.loose ? h('small', {}, '+ ' + d.loose + ' ' + t('tablets')) : null)),
          h('div', { class: 'foot' }, foot, h('button', { type: 'button', class: 'lite', onclick: () => { full = d; drawDrafts(); scrollTo(0, 0); } }, pic('', 'Edit'), t('Edit')), drafts.length > 1 && h('button', { type: 'button', class: 'lite red', onclick: () => { drafts.splice(drafts.indexOf(d), 1); keep(); drawDrafts(); } }, pic('', 'Remove'), t('Remove'))));
      }), meta && P.headLast && headCard());
    dock([['Cancel', cancel, 'cancel']], [yes('save', P.saveText && P.saveText(meta) || P.saveLabel, save)]); speakOut(t('Is everything right?'));
  }
  function fixFirst() { const b = document.querySelector('.f.bad input'); if (b) { b.focus(); b.scrollIntoView({ block: 'center' }); } }
  function card(d, i, only, bare) {
    const bad = tried ? P.check(d, !!editId, drafts) : {}, foot = h('div', { class: 'foot' }), sug = h('div', { class: 'sug', hidden: true });
    const set = (k, v, box) => { d[k] = v; delete d.ask[k]; box.classList.remove('ask', 'bad'); follow(k); keep(); paintFoot(); if (meta && headCard.paint) headCard.paint(); };
    /* a box the app works out by itself, like the amount, until he types in it */
    const follow = k => { if (P.auto && P.auto(d, k, drafts)) amt.value = d.amount; };
    const f = (k, label, w, props, val, read) => {
      const box = h('div', { class: 'f ' + w + (d.ask[k] || (!editId && !bare && P.need.includes(k) && (d[k] === '' || d[k] == null)) ? ' ask' : '') + (bad[k] ? ' bad' : '') }), id = 'f' + i + k;
      const inp = h('input', Object.assign({ id, autocomplete: 'off' }, props)); inp.value = val;
      inp.addEventListener('input', () => { const v = Say.digits(inp.value); set(k, read ? read(v) : v, box); });
      box.append(h('label', { for: id }, label), inp); return [box, inp];
    };
    const [nameBox, name] = f('name', t('Medicine'), 'w6', { type: 'text', autocapitalize: 'words' }, d.name);
    const [strBox, str] = f('strength', t('Strength'), '', { type: 'text' }, d.strength), [packBox] = f('pack', t('Pack'), '', { type: 'text' }, pk(d.pack), v => (Say.indic(v) ? Say.en(v).trim() : v));
    const [qtyBox, qty] = f('qty', t(P.qtyLabel || 'Quantity'), '', { type: 'text', inputmode: 'numeric', maxlength: 5 }, d.qty, v => (/^\d+$/.test(v.trim()) ? +v : v.trim() ? NaN : ''));
    const [mrpBox] = f('mrp', 'MRP ₹', '', { type: 'text', inputmode: 'decimal' }, d.mrp, v => { v = v.replace(/,/g, '').trim(); return v === '' ? '' : /^\d+(\.\d{1,2})?$/.test(v) ? +v : NaN; });
    const [expBox, exp] = f('exp', t('Expiry'), '', { type: 'text', inputmode: 'numeric', placeholder: 'MM/YYYY', maxlength: 7 }, d.exp && !/^\d{4}-/.test(d.exp) ? '' : Stock.showExp(d.exp), v => { const e = Stock.readExp(v); return e === null ? 'wrong' : e; });
    const [batBox] = f('batch', t('Batch'), '', { type: 'text', autocapitalize: 'characters' }, d.batch || '');
    const cash = v => { v = v.replace(/,/g, '').trim(); return v === '' ? '' : /^\d+(\.\d{1,3})?$/.test(v) ? +v : NaN; };
    const [rateBox] = f('rate', t('Rate') + ' ₹', '', { type: 'text', inputmode: 'decimal' }, d.rate == null ? '' : d.rate, cash), [freeBox] = f('free', t('Free'), '', { type: 'text', inputmode: 'numeric', maxlength: 4 }, d.free == null ? '' : d.free, v => (/^\d+$/.test(v.trim()) ? +v : v.trim() ? NaN : ''));
    const [amtBox, amt] = f('amount', t('Amount') + ' ₹', '', { type: 'text', inputmode: 'decimal' }, d.amount == null ? '' : d.amount, cash);
    exp.addEventListener('input', e => { if (/^\d\d$/.test(exp.value) && !/delete/i.test(e.inputType || '')) exp.value += '/'; });
    exp.addEventListener('blur', () => { const e = Stock.readExp(exp.value); if (e) exp.value = Stock.showExp(e); });
    const step = n => { const v = Math.max(0, (parseInt(qty.value, 10) || 0) + n); qty.value = v; set('qty', v, qtyBox); };
    const row = h('div', { class: 'step' }); qty.replaceWith(row); row.append(h('button', { type: 'button', 'aria-label': t('Less'), onclick: () => step(-1) }, '−'), qty, h('button', { type: 'button', 'aria-label': t('More'), onclick: () => step(1) }, '+'));
    /* names from the medicine list while typing */
    name.addEventListener('input', () => { meds().then(() => { const l = Stock.suggest(name.value); sug.hidden = !l.length || document.activeElement !== name; show(sug, l.map(s => h('button', { type: 'button', onpointerdown: e => e.preventDefault(), onclick: () => { name.value = s.name; set('name', s.name, nameBox); if (s.strength) { str.value = s.strength; set('strength', s.strength, strBox); } sug.hidden = true; } }, s.name, ' ', h('small', {}, s.strength)))); }); });
    name.addEventListener('blur', () => { sug.hidden = true; }); nameBox.append(sug);
    function paintFoot() {
      const x = P.foot ? P.foot(d, !!editId, k => { if (k) follow(k); paintFoot(); keep(); if (meta && headCard.paint) headCard.paint(); }, drafts) : null;
      show(foot, x || h('span'),
        bare ? null : editId ? h('button', { type: 'button', class: 'lite red', onclick: e => { const b = e.currentTarget; if (b.dataset.sure) { P.remove(editId); reply(d.name + ' ' + t('removed'), [['Undo', undoSave, 'undo'], see()]); } else { b.dataset.sure = 1; b.textContent = t('Tap again to remove'); } } }, pic('', 'Remove'), t('Remove')) :
          drafts.length > 1 && h('button', { type: 'button', class: 'lite red', onclick: () => { drafts.splice(drafts.indexOf(d), 1); full = null; drawDrafts(); keep(); } }, pic('', 'Leave out'), t('Leave out')));
      foot.hidden = bare ? only[0] !== 'qty' || !(x && x.length) : !(x && x.length) && !editId && drafts.length < 2;
    }
    if (P.auto) follow('');
    paintFoot();
    const [looseBox] = f('loose', t('Loose tablets'), '', { type: 'text', inputmode: 'numeric', maxlength: 3 }, d.loose || '', v => (/^\d+$/.test(v.trim()) ? +v : v.trim() ? NaN : 0));
    const boxes = { loose: looseBox, name: nameBox, strength: strBox, pack: packBox, qty: qtyBox, mrp: mrpBox, exp: expBox, batch: batBox, rate: rateBox, free: freeBox, amount: amtBox };
    return h('section', { class: 'card' + (bare ? ' bare' : ''), 'aria-label': d.name || t('Medicine') }, only.map(k => boxes[k]), foot);
  }
  /* two choices side by side, for the foot of a card */
  const choice = (opts, now, pick) => h('div', { class: 'seg' }, opts.map(o => h('button', { type: 'button', 'aria-pressed': String(now === o[0]), onclick: () => pick(o[0]) }, pic(o[0], o[1]), t(o[1]))));
  /* a special drug: patient and doctor are asked now, so that nothing is written twice */
  const rxAsk = (need, special) => need.map(x => (x.k === 'kind' ? { k: 'kind:' + x.name, head: x.name, q: 'Is this a special drug?', only: true, picks: () => [['no', 'No'], ['H', 'Schedule H'], ['H1', 'Schedule H1'], ['X', 'Schedule X']] }
    : x.k === 'patient' ? { k: 'patient', q: "What is the patient's name?", hint: "Patient's name", ok: Reg.okText, head: special }
      : x.k === 'doctor' ? { k: 'doctor', q: 'Which doctor wrote it?', hint: "Doctor's name", ok: Reg.okText, head: special, picks: () => Reg.doctors().map(d => [d.doctor, d.doctor, { docAt: d.docAt }]) }
        : { k: 'docAt', q: "What is the doctor's address?", hint: "Doctor's address", ok: Reg.okText, head: special }));
  function askRx(need) {
    const sp = drafts.filter(d => Reg.kind(d.name)).map(d => d.name + ' (' + Reg.kind(d.name) + ')').join(', '), had = Sale.rxOf(drafts, meta);
    const first = need.filter(x => x.k === 'kind'), list = first.length ? first : need;
    /* several names the app does not know, on the bill sheet: all on one page, not one question for each */
    if (P.sheet && first.length > 1) {
      const v = {}; show($('main'), h('p', { class: 'q', id: 'q' }, t('Is any of these a special drug?')), first.map(x => { v[x.name] = 'no'; const box = h('div', { class: 'item kinds' }), draw = () => show(box, h('span', {}, h('b', { 'data-raw': '' }, x.name)), choice([['no', 'No'], ['H', 'H'], ['H1', 'H1'], ['X', 'X']], v[x.name], k => { v[x.name] = k; draw(); })); draw(); return box; }));
      dock([['Back', () => drawDrafts(), 'back']], [yes('kindsok', 'Next', () => { first.forEach(x => Reg.setKind(x.name, v[x.name])); save(); })]); scrollTo(0, 0); return;
    }
    ask(sp, rxAsk(list, sp), had, v => {
      first.forEach(x => Reg.setKind(x.name, v['kind:' + x.name])); if (!first.length) { drafts.forEach(d => { delete d.rx; }); drafts[0].rx = { patient: v.patient, doctor: v.doctor, docAt: v.docAt }; if (meta && P.head && 'who' in P.blankHead && !meta.who) meta.who = v.patient; } keep(); save();
    }, () => drawDrafts());
  }
  function save() {
    if (P.rx && !Stock.ready()) { meds().then(() => (Stock.ready() ? save() : toast('Medicine list did not open. Try again.'))); return; }
    const r = editId ? P.update(editId, drafts[0]) : P.save(drafts, meta);
    if (!r.ok && r.need) { askRx(r.need); return; }
    if (!r.ok && r.askHead) { ask(t(P.title), P.headAsk(r.askHead, r), meta, v => { if (v.alg === 'no') { drawDrafts(); return; } Object.assign(meta, v); keep(); save(); }, () => drawDrafts()); return; } /* details this bill must have, asked one by one */
    if (!r.ok) { tried = true; const i = (r.bad || []).findIndex(b => Object.keys(b).length); if (i >= 0 && !editId) full = drafts[i]; drawDrafts(); fixFirst(); toast(r.why || 'Fill the peach boxes'); return; }
    if (App.saved && !editId) App.saved(P.key, r);
    if (P.done) { P.done(r); return; }
    const more = meta && meta.pile && App.pileDone ? App.pileDone(meta.pile, r.ids[0]) : null, n = drafts.length, nm = drafts[0].name, id = r.ids[0], w = [(n > 1 ? n + ' ' + t('medicines') : nm) + ' ' + t('saved')];
    if (P.after) w.push(...[].concat(P.after(r))); w.push(day(Sale.today()) + ' · ' + new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })); if (!r.kept) w.push('Saved until you close this page');
    reply(w, [['Undo', undoSave, 'undo'], more, P.next && P.next(r), see()]);
  }

  /* small phone with the keyboard open: only the question, its box and Next stay */
  let quiet = 0;
  document.addEventListener('focusin', e => { if (e.target.closest('main') && e.target.tagName === 'INPUT') { clearTimeout(quiet); document.body.classList.add('typing'); } }); /* the others come back a little after, so that a tap on Next does not miss */
  document.addEventListener('focusout', () => { clearTimeout(quiet); quiet = setTimeout(() => document.body.classList.remove('typing'), 400); });
  const busyNow = () => !!document.querySelector('main .wait');
  const fresh = here => { if (here !== true) Stock.reload(); if (!P) { if (!grp && bare() && App.front) home(); return; } if (drafts.length || editId || asking || busyNow()) return; if (P.again) P.again(); };
  /* how high the bottom box is now: the row above it on the front page stands on it (app.css, .corners) */
  if (window.ResizeObserver) new ResizeObserver(() => { const d = $('low'); if (d) document.body.style.setProperty('--lowh', d.offsetHeight + 'px'); }).observe($('low'));
  function start() {
    if (!Keep.ready) { Keep.on(w => toast(w, null, 12000), fresh); Keep.start().then(() => window.Old && Old.start()).then(start); return; }
    ['cam', 'up'].forEach(id => $(id).addEventListener('change', e => { const f = [...e.target.files]; e.target.value = ''; photos(f); }));
    PARTS.forEach(p => { try { const d = JSON.parse(localStorage.getItem(slot(p)) || 'null'); if (d && Array.isArray(d.drafts) && d.drafts.length) p.held = { meta: d.meta, drafts: d.drafts.map(x => Object.assign(Stock.blank(), x)) }; } catch (e) { } });
    ear(); $('ear').onclick = () => { aloud = !aloud; try { localStorage.setItem('chemist.aloud', aloud ? '1' : '0'); } catch (e) { } ear(); if (aloud) { const q = $('q') || $('reply'); speakOut(q ? q.textContent : t(P ? P.title : 'Tap a button on top')); } else try { speechSynthesis.cancel(); } catch (e) { } };
    try { speechSynthesis.getVoices(); } catch (e) { }
    lang(L); 
    /* saved in another window of this app: read it again, so that nothing is overwritten and the screen is right */
    addEventListener('storage', e => { if (e.key === 'chemist.mode' && !window.SAMPLE_ONLY) { location.reload(); return; } if (Keep.own || (e.key && e.key !== 'chemist.stock.v1')) return; fresh(); });
    P = null; const wait = PARTS.filter(p => p.held); menu(); if (wait.length && !wait[0].apart) { P = wait[0]; menu(); } home(); if (App.hello) App.hello();
    setTimeout(() => { small(); Reader.warm(); }, 1200);
  }
  /* go to another function; with a list already filled if there is one */
  function go(key, list, head, pics) { open(PARTS.filter(p => p.key === key)[0]); if (list) { meta = head ? Object.assign({ ask: {} }, P.blankHead, head) : null; if (pics) { freeShots(); shots = pics; } openDrafts(P.held ? P.held.drafts.concat(list) : list); } }
  /* the names of the page he is on, in English: the button on top and the function */
  /* the one thing to do next has a thin, still edge, on every page inside: the empty box he must fill, else the main button, else the line to add a medicine, else the box for typing and speaking
     (owner, 23 Dec 2026, 2:00 PM: "nothing changes on the screen, it is not blinking, there is no flow") */
  function cue() {
    const at = e => e && e.getClientRects().length > 0, first = (r, s) => [...(r ? r.querySelectorAll(s) : [])].filter(at)[0], m = $('main'), say = $('say'), pill = say && say.closest('.pill'), work = document.body.classList.contains('work');
    let x = null; const no = e => e && !e.value.trim(), need = s => [...m.querySelectorAll(s)].filter(e => at(e) && no(e))[0];
    if (work && m) {
      const card = $('qcard') || $('handcard') || $('stripcard');
      x = first($('ups'), 'button') || first($('near'), 'button') || need('.f.bad input') || (card ? need('#bqty,#wname,#wmrp,#wqty,#stripcard input') : need('.bare input'));
      if (!x && asking) x = say.value.trim() ? $('go') : first($('dock'), '.main') || pill;
      if (!x) x = say && say.value.trim() ? $('go') : first($('dock'), '.main') || (document.activeElement === say ? pill : first(m, '.add button')) || (first($('boxes'), '.opt') ? null : pill);
    }
    document.querySelectorAll('.cue').forEach(e => { if (e !== x) e.classList.remove('cue'); }); if (x) x.classList.add('cue');
  }
  let cued = 0; const soon = () => { if (!cued) cued = requestAnimationFrame(() => { cued = 0; cue(); }); };
  new MutationObserver(soon).observe(document.body, { childList: true, subtree: true }); ['input', 'focusin', 'focusout', 'click'].forEach(e => document.addEventListener(e, soon));
  /* the front page says that a bill waits, in place of opening on that bill's page */
  const heldNews = () => { const p = PARTS.filter(x => x.held && x.apart)[0]; return p && h('button', { type: 'button', class: 'opt', id: 'news-held', onclick: () => open(p) }, emo('news-held'), h('span', {}, t('Finish the unsaved bill'))); };
  const where = () => { const g = grp || groupOf(P); return [g && g.title, P && P.title].filter(Boolean); };
  /* a list on its last check waits again while one more medicine is added to it */
  const hold = () => { if (drafts.length && !editId) { P.held = { drafts, shots: [], meta }; drafts = []; full = null; tried = false; freeShots(); } };
  return { at: () => P && P.key, ver, plain, hold, heldNews, photos, where, fresh, opener: {}, emo, pic, takePhoto, pick, words: (w, l) => { DICT[l || 'te'] = Object.assign(DICT[l || 'te'] || {}, w); }, dict: DICT, pk, groups: g => { GROUPS = g; g.forEach(x => { EMO[x.key] = x.emo; }); }, groupOf: k => { if (!GROUPS) return GROUPS; const g = groupOf(part(k)); return g && (g.hid && !g.cards ? GROUPS[GROUPS.length - 1] : g).key; }, inside: k => { const g = GROUPS.filter(x => x.key === k)[0]; g ? group(g) : open(part(k)); }, has: k => !!part(k), go, plus: () => { const b = $('plus'); if (b.getAttribute('aria-expanded') !== 'true') b.click(); }, ask, rxAsk, day, part: (p, words) => { PARTS.push(p); PARTS.wake(p); Object.assign(W, words || {}); }, start, h, t, rs, toast, choice, home, reply, screen, stockRow, listView, openDrafts, see, undoSave, meds, voice: x => { words = x; return 'speechSynthesis' in window ? voice() : null; }, read: x => { const was = aloud; aloud = true; speakOut(x); aloud = was; } };
})();
