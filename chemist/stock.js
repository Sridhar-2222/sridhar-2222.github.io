/* Stock Box rules (function 1). No screen code here, so a new design can replace index.html and app.js
   and keep calling the same functions. Works in the browser and in Node (see tests/).

   A draft / stock item: { name, strength, pack, qty, mrp, exp: 'YYYY-MM', batch, ask: {field: true} }
   ask = fields the chemist should look at before saving (guessed or not sure). */
(function (root) {
  'use strict';
  const KEY = 'chemist.stock.v1';
  const FIELDS = ['name', 'strength', 'pack', 'qty', 'mrp', 'exp'];

  /* ---------- medicine list ---------- */
  let strict4 = null, NB = [], twins = new Map(), young = new Set(), generic = new Set(), M = null, exact = new Map(), base = new Map(), byLen = new Map();
  /* letters and numbers of every language count: a customer's name written in Telugu must not become empty */
  const normed = new Map(); /* the same names are asked thousands of times in a big shop */
  const norm = s => { if (typeof s !== 'string' || s.length > 60) return norm1(s); let v = normed.get(s); if (v === undefined) { if (normed.size > 6e4) normed.clear(); normed.set(s, v = norm1(s)); } return v; };
  const norm1 = s => { s = String(s || '').toLowerCase(); return /[^\x00-\x7F]/.test(s) ? s.normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]/gu, '') : s.replace(/[^a-z0-9]/g, ''); };
  const STOP = new Set(('tablet tablets tab tabs capsule capsules cap caps syrup strip strips each contains store dosage warning schedule physician directed keep children protect light moisture ' +
    'date price limited ltd pvt pharma pharmaceuticals laboratories labs india indian made manufactured marketed mfg mfd exp expiry batch mrp incl inclusive taxes all sold retail prescription registered ' +
    'medical practitioner only not reach cool dry place below temperature colour color coated film uncoated composition excipients paracetamol tax invoice total amount rate qty quantity pack item name product ' +
    'the and for with use one two bill cash gst net gross free discount cream gel ointment injection drops oral solution suspension sample stock list medicines medicine new old rest atoz spas').split(' '));

  function setMeds(meds) {
    generic = new Set(); meds.f.forEach(f => f[0].split(/[^A-Za-z]+/).forEach(w => { if (w.length > 5) generic.add(w.toLowerCase()); }));
    M = meds; exact = new Map(); base = new Map(); byLen = new Map(); NB = M.b.map(b => norm(b[0])); /* the names are made ready once: 60,000 of them must not be cleaned again at every letter */
    M.b.forEach((b, i) => {
      const n = b[0].includes('(') ? norm(b[0].replace(/\(.*?\)/g, '')) : NB[i];
      if (n.length < 3) return;
      const had = exact.get(n);
      if (had === undefined || (M.b[had][3] !== 1 && b[3] === 1)) exact.set(n, i);
      const w = norm(b[0].split(/[\s\-\/(]/)[0]).replace(/\d+$/, '');
      if (w.length >= 3 && !STOP.has(w) && !base.has(w)) base.set(w, b[0].split(/[\s\-\/(]/)[0]);
    });
    if (M.strict) { M.p = {}; const S4 = { X: 4, H1: 3, H: 2, '?': 1 }; strict4 = new Map(); M.b.forEach((b, i) => { const n = NB[i], s = M.f[b[2]][3] || '', w = strict4.get(n); if (w === undefined || (S4[s] || 0) > (S4[w] || 0)) strict4.set(n, s); if (b.length > 9) M.p[b[0].includes('(') ? norm(b[0].replace(/\(.*?\)/g, '')) : n] = [M.k[b[8]], b[9], b[10], b[11]]; }); } else strict4 = null;
    /* one name can stand under two mixtures. twins: the row that is asked by name is not marked, another row with this name is; young: any row with this name must not go to children below 4 */
    twins = new Map(); young = new Set(); const kid = M.f.map(f => kids4(f[0])); M.b.forEach((b, i) => { const o = b[5] || (M.strict && b[4] === 1 && 'S.O.'); if (!o && !kid[b[2]]) return; const n = norm(b[0].replace(/\(.*?\)/g, '')); if (o && exact.get(n) !== i && !M.b[exact.get(n)]?.[4]) twins.set(n, o); if (kid[b[2]]) young.add(n); });
    for (const k of exact.keys()) { if (k.length < 6) continue; const a = byLen.get(k.length) || []; a.push(k); byLen.set(k.length, a); }
  }
  /* S.O. 4595(E), 18 Aug 2026: every mixture with chlorpheniramine and phenylephrine carries "shall not be used in children below four years of age". A warning, not a ban */
  function kids4(salt) { return /chlorphen/i.test(salt) && /phenylephrine/i.test(salt); }
  const unread = s => s.replace(/0/g, 'o').replace(/[1i|!]/g, 'l').replace(/5/g, 's').replace(/8/g, 'b');
  /* letters may be misread, numbers may not: 'Telma 40' must never become 'Telma 80' */
  function near(q) {
    if (q.length < 6) return null;
    const dig = q.replace(/\D/g, '');
    let hit = null;
    for (const L of [q.length, q.length - 1, q.length + 1]) for (const k of byLen.get(L) || []) {
      if (k.replace(/\D/g, '') !== dig && unread(k) !== unread(q)) continue;
      if (unread(k) === unread(q) || edit1(k, q)) { if (hit && hit !== k) return null; hit = k; }
    }
    return hit;
  }
  function edit1(a, b) {
    if (a.length > b.length) [a, b] = [b, a];
    if (b.length - a.length > 1) return false;
    let i = 0; while (i < a.length && a[i] === b[i]) i++;
    return a.length === b.length ? a.slice(i + 1) === b.slice(i + 1) : a.slice(i) === b.slice(i + 1);
  }
  const FORM = /^(tab|tabs|tablet|tablets|cap|caps|capsule|capsules|syrup|syp|gel|cream|oint|ointment|inj|injection|drops|susp|suspension)\.?$/i;

  /* best brand starting at words[i]: {n: words used, name, id, sure} */
  function brandAt(words, i, fuzzy, photo) {
    if (!M || i >= words.length) return null;
    const first = norm(words[i]);
    if (!first || !/[a-z]/.test(first) || STOP.has(first)) return null;
    if (photo && [...generic].some(g => g === first || (first.length > 7 && Math.abs(g.length - first.length) < 2 && edit1(g, first)))) return null; /* cefpodoxime, not a brand */
    for (let n = Math.min(5, words.length - i); n >= 1; n--) {
      const k = norm(words.slice(i, i + n).join(''));
      if (k.length < 3 || STOP.has(k)) continue;
      if (exact.has(k) && (k.length >= 4 || i === 0)) return { n, id: exact.get(k), name: clean(M.b[exact.get(k)][0]), sure: true };
    }
    if (fuzzy !== false) for (let n = Math.min(4, words.length - i); n >= 1; n--) {
      const k = near(norm(words.slice(i, i + n).join('')));
      if (k) return { n, id: exact.get(k), name: clean(M.b[exact.get(k)][0]), sure: false };
    }
    const m = /^([a-z]{3,})(\d+)?$/.exec(first);
    if (m && base.has(m[1])) {
      let n = 1, name = base.get(m[1]) + (m[2] ? ' ' + m[2] : '');
      const next = words[i + 1] || '';
      if (!m[2] && /^\d{1,4}(\.\d)?$/.test(next) && !/^(strips?|packs?|box|boxes|bottles?|nos?|pcs)$/i.test(words[i + 2] || '')) { n = 2; name += ' ' + next; }
      else if (photo && !m[2] && /^(CV|SP|LS|XR|SR|XL|DSR|DS|AM|MR|OD|CT|LC|BR|P|D|H|M|AT|AZ|TH|GP|Plus|Forte|Gold|Duo|Junior)$/i.test(next)) { n = 2; name += ' ' + (next.length < 4 ? next.toUpperCase() : next); }
      return { n, id: null, name, sure: false };
    }
    return null;
  }
  const clean = s => s.replace(/\s*\(.*?\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
  function strengthOf(id) {
    const f = id == null ? null : M.f[M.b[id][2]], s = f ? f[1] : '';
    return /\d/.test(s) && s.length <= 34 && !/tablet|&/i.test(s) ? s.replace(/(\d)(mg|mcg|ml|g|iu)\b/gi, '$1 $2') : '';
  }
  /* 'H', 'H1' or 'X' from the medicine list; '?' when the list is not sure; '' when it is in none of them */
  function schedule(name) { if (!M) return ''; if (strict4) return strict4.get(norm(name)) || ''; /* the big list: one name, two medicines: the stricter mark */ const i = exact.get(norm(name)); return i === undefined ? '' : M.f[M.b[i][2]][3] || ''; }
  /* one row of the medicine list by its name: { salt, strength, form, mark } or null */
  const med = name => { const i = M ? exact.get(norm(name)) : undefined; if (i === undefined) return null; const f = M.f[M.b[i][2]]; return { salt: f[0], strength: f[1], form: f[2], mark: f[3] || '' }; };
  /* the company of a brand, short, as bills print it: "Glenmark Pharmaceuticals Ltd" = Glenmark */
  const maker = name => { const i = M ? exact.get(norm(name)) : undefined; return i === undefined ? '' : none(M.b[i][1]).split(/[\s,(]+/)[0].slice(0, 12); };
  /* held back in the medicine list: 1 = on a list of banned mixtures, 2 = doubtful, 3 = to be checked: only on the list of 2016, or on the order written in b[5] (drug-bank/mark-lists-dec2026.py) */
  const held = name => { const i = M && exact.get(norm(name)); return i != null ? M.b[i][4] || 0 : 0; }, maybe = name => held(name) === 3;
  /* why it is to be checked: { order, twin } or null. twin = only another medicine with the same name is marked */
  const whyHeld = name => { const k = norm(name), i = M && exact.get(k), o = i != null && M.b[i][4] === 3 && M.b[i][5]; return o ? { order: o } : twins.has(k) ? { order: twins.get(k), twin: true } : null; }, notKids = name => young.has(norm(name));
  const banned = name => { const i = M && exact.get(norm(name)); return i != null && M.b[i][4] === 1; }; /* on an official list of banned mixtures */
  /* the checked MRP in the medicine list (meds.js, MEDS.p), only a starting value: { pack, mrp } or null. ask = in doubt (third value of the row): shown with "?", never filled into a bill (owner's yes, 24 Dec 2026, 11:11 PM). An official ban, a doubt or two prices: null */
  /* the 62 names stand here too: on a slow line the phone can open this file new and meds.js still old (24 Dec 2026, 11:29 PM: "No, it fills the price"). mrp is empty for them, the doubtful figure is only in maybe */
  const DOUBT = new Set('ajaduo aldactone25 amantrel100 amaryl1 amlong5 amlopres5 axcer90 azoran50 brilinta90 cardace5 cardace5mg cinod10 crestor10 dulcoflex dulcoflex5mg dytorplus10 emeset4 febutaz40 forxiga10 frisium10 frisium10mg galvus50 galvusmet galvusmet50500 glyxambi imuran50 ivabrad5 januvia100 lasilactone50 levipil500 lobazam10 lobazam10mg losarh mazetol200 myfortic360 nexito10 nexpro40 novastat10 olmezest20 ondem4 ondem4mg ondero5 pangraf1 pantociddsr pantopdsr razel10 redotil100 renopressxl5 roseday10 rozucor10 silodald8 sobisis500 strocit500 stugeron25 tadacip20 telmaam telmaamh tryptomer10 tryptomer10mg wysolone10 zofer4 zyloric100'.split(' '));
  /* the medicines he added himself (fresh.js, S.newp; 25 Dec 2026): every medicine box finds them, first. They are not checked: never another brand for them, and never they for another (others() and bank() know only the list) */
  const added = name => { const k = norm(name); return k ? (load().newp || []).filter(x => x.kind === 'new' && norm(x.name) === k)[0] || null : null; };
  const price = name => { const p = M && M.p && M.p[norm(String(name || '').replace(/\(.*?\)/g, ''))]; if (!p && !known(name)) { const o = added(name); if (o && +o.mrp > 0) return { pack: o.pack || '', mrp: +o.mrp, own: true }; } if (!p || banned(name) || maybe(name)) return null; const k = norm(String(name || '').replace(/\(.*?\)/g, '')); return p[2] || DOUBT.has(k) ? { pack: p[0], mrp: '', ask: true, maybe: p[1] === '' ? p[3] : p[1], ...(p[1] !== '' && p[3] ? { other: p[3] } : {}) } : { pack: p[0], mrp: p[1] }; };
  const known = name => !!M && exact.get(norm(name)) !== undefined;
  function suggest(q, max) {
    if (root.Say && root.Say.indic(q)) q = root.Say.en(q); q = norm(q); if (q.length < 2) return []; const mine4 = (load().newp || []).filter(x => x.kind === 'new' && !known(x.name) && norm(x.name).includes(q)).sort((x, y) => norm(y.name).startsWith(q) - norm(x.name).startsWith(q) || x.name.length - y.name.length).map(x => ({ name: x.name, strength: x.strength || '', company: x.by || '', own: true })); if (!M) return mine4.slice(0, max || 5);
    const a = [], b = [], seen = new Set();
    for (let i = 0; i < M.b.length; i++) {
      const n = NB[i], at = n.indexOf(q); if (at < 0 || seen.has(n)) continue;
      seen.add(n); (at === 0 ? a : b).push(i);
    }
    a.sort((x, y) => M.b[x][0].length - M.b[y][0].length);
    return mine4.concat(a.concat(b).slice(0, max || 5).map(i => ({ name: clean(M.b[i][0]), strength: strengthOf(i), company: M.b[i][1] }))).slice(0, max || 5);
  }

  /* the data bank: every row that has these letters. Names that start with them first, then names with them inside, then the medicine inside the pack. Nothing found: one letter may be wrong */
  const none = v => (/^(not (stated|shown in source)|company not shown)$/i.test(v || '') ? '' : v || '');
  function bank(q) {
    if (root.Say && root.Say.indic(q)) q = root.Say.en(q); q = norm(q); if (!M || q.length < 2) return [];
    const at = [[], [], []], salt = q.length > 3 ? M.f.map(f => norm(f[0]).includes(q)) : [];
    const look = k => M.b.forEach((b, i) => { const p = NB[i].indexOf(k); if (p === 0) at[0].push(i); else if (p > 0) at[1].push(i); else if (salt[b[2]]) at[2].push(i); });
    look(q); if (!at.some(l => l.length)) { const k = near(q); if (k) look(k); else if (q.length > 4) [...base.keys()].filter(w => w.length > 4 && edit1(w, q)).slice(0, 3).forEach(look); }
    const by = (x, y) => M.b[x][0].length - M.b[y][0].length || M.b[x][0].localeCompare(M.b[y][0]); at[0].sort(by); at[1].sort(by); at[2].sort((x, y) => M.b[x][0].localeCompare(M.b[y][0]));
    return at[0].concat(at[1], at[2]).map(brand);
  }
  /* the brands that hold each of these medicines, in one look through the list. ok = which forms */
  function inside(names, ok) { const o = names.map(k => ({ name: k, list: [] })), K = names.map(norm), by = new Map(); if (!M) return o; M.f.forEach((f, i) => { if (ok && !ok.test(f[2] + ' ' + f[1])) return; const s = norm(f[0].split('(')[0]), z = norm(f[0]); const k = K.findIndex(x => s === x || z === x); if (k >= 0) by.set(i, k); }); M.b.forEach((b, i) => { const k = by.get(b[2]); if (k !== undefined && !b[4]) o[k].list.push(brand(i)); }); return o; }
  const brand = i => { const b = M.b[i], f = M.f[b[2]]; return { id: i, name: clean(b[0]), company: none(b[1]), salt: none(f[0]), strength: none(f[1]), form: none(f[2]), rel: f[4] || '', mark: f[3] || '', checked: b[3] === 1, banned: b[4] === 1, doubt: b[4] >= 2, order: b[4] === 3 && b[5] || '', kids: kids4(f[0]), safe: close(f) ? 1 : b[7] || 0 }; };

  /* ---- substitutes: the same ingredients, each with the same strength, the same form and the same release type. When any of these is not clear in the list there is no key, so nothing is offered ---- */
  const UNIT = { g: ['mg', 1000], gm: ['mg', 1000], mg: ['mg', 1], mcg: ['mg', 0.001], 'µg': ['mg', 0.001], iu: ['iu', 1], '%': ['%', 1], '%w/w': ['%w/w', 1], '%w/v': ['%w/v', 1], '%v/v': ['%v/v', 1], meq: ['meq', 1], mmol: ['mmol', 1] };
  function dose(s) { const m = /^([\d,]*\.?\d+)\s*(%\s*w\/w|%\s*w\/v|%\s*v\/v|%|mcg|µg|mg|gm|g|iu|meq|mmol)(?:\s*(?:\/|per)\s*(\d*\.?\d*)\s*(ml|g|gm|dose|puff|actuation))?$/i.exec(s.trim()); if (!m) return null; const u = UNIT[m[2].toLowerCase().replace(/\s/g, '')], v = +m[1].replace(/,/g, '') * u[1], per = m[4] ? +(m[3] || 1) : 0; return +(per ? v / per : v).toPrecision(6) + u[0] + (per ? '/' + m[4].toLowerCase().replace('gm', 'g') : ''); }
  const CLEAR = /^(tablet|capsule|injection|syrup|oral (suspension|solution|drops)|dry syrup|cream|gel|ointment|lotion|ear drops|eye drops|inhaler|powder \/ sachet|rotacap \/ inhalation capsule|vaginal tablet \/ pessary|suppository|patch|lozenge|shampoo|respules \(nebuliser\)|(dispersible|effervescent|chewable|mouth dissolving) tablet|expectorant)$/i;
  function keyOf(f) {
    if (!CLEAR.test(f[2]) || !f[0] || !f[1]) return ''; let s = f[1], end = ''; const m = /^(.*\+.*?)\s+(per\s+\d*\s*ml)$/i.exec(s); if (m) { s = m[1]; end = ' ' + m[2]; } /* "8 mg + 5 mg per 5 ml": the 5 ml is for all */
    const a = f[0].split(' + '), d = s.split(' + ').map(x => dose(x + (end && !/\/|per/i.test(x) ? end : ''))); if (a.length !== d.length || d.includes(null)) return '';
    return a.map((x, i) => norm(x) + '=' + d[i]).sort().join('+') + '|' + f[2].toLowerCase() + '|' + (f[4] || '');
  }
  /* a number in the brand's name must fit its strength: "Ampoclav 625" written in the list as 500 mg of one medicine cannot be right, so it gets no substitutes and is nobody's substitute */
  function fits(name, f) {
    const v = (f[1].match(/\d[\d,]*\.?\d*/g) || []).map(x => +x.replace(/,/g, '')), d = f[1].split(' + ').map(dose), mg = d.map(x => (x && /mg$/.test(x) ? parseFloat(x) : null)), sum = mg.includes(null) ? null : mg.reduce((a, x) => a + x, 0), ok = [...v, ...mg.filter(x => x), sum, sum && sum / 1000, ...v.map(x => x / 1000), ...v.map(x => x * 1000)];
    return (clean(name).replace(/\b[a-z]+\d*[a-z]+\b/gi, w => (/^\d/.test(w) ? w : ' ')).match(/\d+(?:\.\d+)?/g) || []).every(x => ok.some(y => y != null && Math.abs(y - x) < 1e-6));
  }
  let same4 = null, sameOf = null;
  const word = s => norm(String(s).split(/[\s\-\/(.]/)[0]).replace(/\d+$/, '');
  /* { clear: false } when the list is not exact enough for this medicine; otherwise its other brands, checked ones first. Never one that is banned or held back, never the same brand written twice */
  function others(id) {
    if (!M) return { clear: false, list: [] }; if (M.strict || root.BIG_LIST) return bySwap(id); if (M.b[id] && close(M.f[M.b[id][2]])) return { clear: false, strict: true, list: [] }; if (sameOf !== M) { same4 = new Map(); sameOf = M; const K = M.f.map(keyOf); M.b.forEach((b, i) => { const k = K[b[2]]; if (k && !b[4] && fits(b[0], M.f[b[2]])) (same4.get(k) || same4.set(k, []).get(k)).push(i); }); }
    const me = M.b[id], k = keyOf(M.f[me[2]]); if (!k || me[4] || !fits(me[0], M.f[me[2]])) return { clear: false, list: [] }; const seen = new Set([norm(me[0])]), l = [];
    (same4.get(k) || []).slice().sort((x, y) => (M.b[y][3] === 1) - (M.b[x][3] === 1) || M.b[x][0].localeCompare(M.b[y][0])).forEach(i => { const b = M.b[i], n1 = norm(clean(b[0])); if (i === id || seen.has(n1) || (word(b[0]) === word(me[0]) && word(b[1]) === word(me[1]))) return; seen.add(n1); l.push(brand(i)); }); return { clear: true, list: l };
  }

  /* a second lock, in the app itself (24 Dec 2026): a small change of dose matters in these, so no other brand is offered, whatever the list says. Eye drops of ciclosporin are left out */
  const CLOSE = /methotrexate|\bcarbamazepine|c[iy]closporin|levetiracetam|topiramate|warfarin|acenocoumarol|nicoumalone|phenytoin|valpro|lamotrigine|thyroxin|amiodarone|digoxin|lithium|theophylline|tacrolimus|mycophenol/i, close = f => { const m = CLOSE.exec(f[0]); if (m) return !(/^c[iy]clo/i.test(m[0]) && /eye|ophthal/i.test(f[2])); return SHUT.has(String(f[0] || '').trim().toLowerCase()) && !/eye|ear drop|cream|gel|ointment|lotion|shampoo/i.test(f[2]); };
  /* the medicines whose every brand has "Ask the doctor first" in the list v54, whole names only (diethylcarbamazine is not carbamazepine). Works on the small list too */
  const SHUT = new Set('abiraterone acetate|acalabrutinib|acenocoumarol|acenocoumarol (nicoumalone)|adalimumab|ado-trastuzumab emtansine|afatinib dimaleate|aflibercept|albumin|alpelisib|alteplase|aminophylline|amiodarone|amphotericin b|amphotericin b (plain, old type)|anastrozole|andexanet alfa|anti-d (rho) immunoglobulin|antithymocyte immunoglobulins|arsenic trioxide|asparaginase|atezolizumab|axitinib|azacitidine|azathioprine|basiliximab|basiliximab / anti-thymocyte globulin (atg)|bendamustine|benzyl nicotinate + heparin|bevacizumab|bicalutamide|bleomycin|bortezomib|bosutinib|busulfan|cabazitaxel|cabozantinib|capecitabine|capecitabine + cyclophosphamide|capmatinib|carbamazepine|carboplatin|carfilzomib|carmustine|ceritinib|cetuximab|chlorambucil|ciclosporin|cisplatin|cladribine|clofarabine|clozapine|colchicine|colfosceril palmitate|crizotinib|cyclophosphamide|cyclosporine|cytarabine|dacarbazine|dacomitinib|dactinomycin|dalteparin|dalteparin sodium|daratumumab|dasatinib|daunorubicin|decitabine|degarelix|denosumab|deriphyllin (etofylline + theophylline)|digoxin|divalproex|divalproex sodium|docetaxel|doxifluridine|doxorubicin|dronedarone|durvalumab|endoxifen|enoxaparin|enoxaparin sodium|enzalutamide|ephedrine + theophylline|epirubicin|epoetin alfa (erythropoietin)|equine rabies immunoglobulin|erenumab|eribulin mesylate|erlotinib|erythropoietin alfa|ethosuximide|etofylline + theophylline|etofylline + theophylline + salbutamol|etophylline + theophylline|etoposide|everolimus|evolocumab|exemestane|factor viia|fibrinogen|filgrastim|flecainide|fludarabine|fluorouracil|flutamide|fosfestrol|fosphenytoin|fosphenytoin sodium|fulvestrant|gefitinib|gemcitabine|glucagon|golimumab|goserelin|goserelin acetate|heparin|human albumin|human fibrinogen|human insulin|human normal immunoglobulin (ivig)|human normal immunoglobulin + histamine dihydrochloride|human rabies immunoglobulin|human regular + nph insulin|hydroxyethyl starch|hydroxyurea|ibrutinib|idarubicin|idarucizumab|ifosfamide|imatinib mesylate|infliximab|inotuzumab ozogamacin|insulin aspart|insulin aspart (faster, fiasp)|insulin aspart + insulin aspart protamine|insulin aspart / lispro|insulin degludec|insulin degludec + insulin aspart|insulin detemir|insulin glargine|insulin glulisine|insulin isophane|insulin isophane nph + human insulin soluble insulin|insulin lispro|insulin lispro + insulin lispro protamine|interferon alpha 2a|irinotecan|lamotrigine|lapatinib|lenalidomide|lenvatinib|letrozole|leuprolide|leuprolide acetate|levothyroxine|levothyroxine 25, 50, 75, 100 mcg|liposomal amphotericin b|liraglutide + insulin degludec|lithium carbonate|lorlatinib|magnesium valproate|megestrol|melphalan|mepolizumab|mercaptopurine|mesna + ifosfamide|methotrexate|methotrexate + folic acid|methylprednisolone sodium succinate|mexiletine|mitomycin|mitoxantrone|mycophenolate mofetil|mycophenolate sodium|mycophenolate sodium (ec)|nilotinib|nimorazole|nimotuzumab|ofatumumab|olaparib|omalizumab|osimertinib|oxaliplatin|paclitaxel|palbociclib|panitumumab|pazopanib|pegfilgrastim|pegylated interferon alpha 2a|pegylated interferon alpha 2b|pembrolizumab|pemetrexed|pertuzumab|phenobarbitone|phenytoin|phenytoin sodium|polygeline + sodium chloride + potassium chloride + calcium chloride|pomalidomide|premixed human insulin|primidone|procarbazine|propafenone|protamine sulfate|protamine sulphate|quinidine|ranibizumab|regorafenib|ribociclib|rituximab|rucaparib|ruxolitinib|salbutamol + theophylline|secukinumab|selpercatinib|sirolimus|snake antivenom|sodium valproate|sodium valproate + valproic acid|sorafenib|sotalol|standard cobra venom + standard common krait venom|sunitinib|tacrolimus|tamoxifen|temozolomide|temsirolimus|tenecteplase|tenecteplase / alteplase|tetanus immunoglobulin|thalidomide|theophylline|theophylline + ambroxol|theophylline + ketotifen|theophylline + levosalbutamol|thioguanine|thiotepa|thyroxine|thyroxine sodium|tocilizumab|topotecan|trametinib|trastuzumab|treosulfan|triptorelin|triptorelin acetate|urokinase|vandetanib|vincristine|vinorelbine|warfarin|warfarin / acenocoumarol'.split('|'));
  /* the big list (MEDS.strict): another brand is offered only when the list itself says so for both rows: b[6] = its group, given only when the row is ok and may be exchanged. No group = no exchange. Nothing is worked out here from names or strengths */
  let bySw = null, bySwOf = null;
  function bySwap(id) {
    if (bySwOf !== M) { bySw = new Map(); bySwOf = M; M.b.forEach((b, i) => { if (b[6] && !b[4]) (bySw.get(b[6]) || bySw.set(b[6], []).get(b[6])).push(i); }); }
    const me = M.b[id]; if (!me || !me[6] || me[4] || close(M.f[me[2]])) return { clear: false, strict: true, list: [] }; const seen = new Set([norm(me[0])]), l = [];
    bySw.get(me[6]).slice().sort((x, y) => (M.b[y][3] === 1) - (M.b[x][3] === 1) || M.b[x][0].localeCompare(M.b[y][0])).forEach(i => { const b = M.b[i], n1 = norm(clean(b[0])); if (i === id || close(M.f[b[2]]) || seen.has(n1) || (word(b[0]) === word(me[0]) && word(b[1]) === word(me[1]))) return; seen.add(n1); l.push(brand(i)); }); return { clear: true, list: l };
  }

  /* ---------- reading one piece of text ---------- */
  const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  const pad = n => ('0' + n).slice(-2);
  const okYear = y => y >= 2015 && y <= 2045;
  function dates(t) {
    const out = [], add = (m, y, i, len) => { m = +m; y = +y; if (y < 100) y += 2000; if (m >= 1 && m <= 12 && okYear(y) && !out.some(d => i < d.i + d.len && d.i < i + len)) out.push({ v: y + '-' + pad(m), i, len }); };
    let m, r;
    r = /\b(\d{1,2})\s?[\/\-.]\s?(\d{1,2})\s?[\/\-.]\s?(20\d\d|\d\d)\b/g; while ((m = r.exec(t))) add(m[2], m[3], m.index, m[0].length);
    r = /\b(20\d\d)\s?[\/\-.]\s?(0?[1-9]|1[0-2])\b/g; while ((m = r.exec(t))) add(m[2], m[1], m.index, m[0].length);
    r = /(?<![\d\/.])(0?[1-9]|1[0-2])\s?[\/\-.]\s?(20\d\d)\b/g; while ((m = r.exec(t))) add(m[1], m[2], m.index, m[0].length);
    r = /\b(0?[1-9]|1[0-2])\s?[\/\-]\s?(\d\d)\b(?!\s?(?:mg|ml|mcg|g\b|[\/\d]))/gi; while ((m = r.exec(t))) if (+m[2] >= 20 && +m[2] <= 40) add(m[1], m[2], m.index, m[0].length);
    r = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s.,\-\/']{0,3}(20\d\d|\d\d)\b/gi; while ((m = r.exec(t))) add(MON[m[1].toLowerCase()], m[2], m.index, m[0].length);
    r = /(?<!\d)(0[1-9]|1[0-2])[1lI|7](20[2-4]\d)\b/g; while ((m = r.exec(t))) { const k = out.length; add(m[1], m[2], m.index, m[0].length); if (out.length > k) out[k].soft = true; } /* the / was read as 1 */
    out.sort((a, b) => a.i - b.i);
    out.forEach((d, k) => {
      const from = k ? out[k - 1].i + out[k - 1].len : 0, before = t.slice(Math.max(from, d.i - 28), d.i);
      const e = before.search(/(e[xk]p|expiry|use\s*before|best\s*before)[^a-z]*[a-z. ]{0,8}[^a-z]*$/i), f = before.search(/[mwn][efi][gdr]\b|manuf|^\W*f?g\W+d/i);
      d.kind = e >= 0 && f >= 0 ? '' : e >= 0 ? 'exp' : f >= 0 || /^[^\d\n]{0,6}(e[xk]p|xpiry)/i.test(t.slice(d.i + d.len, d.i + d.len + 14)) ? 'mfg' : '';
    });
    /* "MFG. EXP." printed as headings with the two dates after them: the later date is the expiry */
    if (out.length > 1 && out.filter(d => d.kind === 'exp').length !== 1) out.forEach(d => { d.kind = ''; });
    return out;
  }
  function pickExp(t) {
    const ds = dates(t); if (!ds.length) return null;
    const e = ds.filter(d => d.kind === 'exp')[0];
    if (e) return { v: e.v, sure: !e.soft && !ds.some(d => d !== e && d.v >= e.v), clean: !e.soft && !ds.some(d => d !== e && d.v >= e.v), said: true, ds };
    const free = ds.filter(d => d.kind !== 'mfg'); if (!free.length) return { v: '', sure: false, ds };
    const last = free.reduce((a, d) => (d.v > a.v ? d : a));
    return { v: last.v, sure: ds.length > 1 && last.v > ds.reduce((a, d) => (d.v < a ? d.v : a), '9'), ds };
  }
  const num = s => +String(s).replace(/,(?=\d{3})/g, '').replace(',', '.');

  /* fields from text with the medicine name already taken out. photo=true: a pack label, so a loose number is never the quantity */
  function fields(t, photo) {
    const d = { strength: '', pack: '', qty: '', mrp: '', exp: '', batch: '', ask: {} };
    let m; const cut = () => { t = t.slice(0, m.index) + ' ; ' + t.slice(m.index + m[0].length); };
    const e = pickExp(t);
    if (e) { d.exp = e.v; d.expSaid = !!e.said; d.expClean = !!e.clean; if (!e.sure && photo) d.ask.exp = true; e.ds.slice().reverse().forEach(x => { t = t.slice(0, x.i) + ' ; ' + t.slice(x.i + x.len); }); }
    if ((m = /\b(?:batch|b\s?\.?\s?no|lot)\b\s?\.?\s*(?:no\b)?\s?[.:\-]*\s*([a-z0-9][a-z0-9\-\/]{2,14})/i.exec(t)) && /\d/.test(m[1])) { d.batch = m[1].toUpperCase(); cut(); }
    else if (photo && (m = /\b(?:batch|b\s?\.?\s?n[o0]|lot)\b\s?\.?\s*(?:no\b)?\s?[.:\-]*\s*([a-z0-9][a-z0-9&$?§\-\/]{2,14})/i.exec(t)) && /\d/.test(m[1])) { d.batchDim = m[1].toUpperCase(); cut(); } /* a letter in it could not be read */
    if (!photo && (m = /\b(?:rate|ptr|purchase(?:\s*price)?|cost)\s*[:.]?\s*(?:rs\.?|₹)?\s*(\d[\d,]*(?:\.\d{1,3})?)/i.exec(t))) { d.rate = num(m[1]); cut(); }
    if (!photo && (m = /\b(\d{1,4})\s*free\b|\bfree\s*(\d{1,4})\b/i.exec(t))) { d.free = +(m[1] || m[2]); cut(); }
    if ((m = /[mwn]\s?\.?\s?r\s?\.?\s?p\b\s?\.?[^0-9;]{0,24}?((?:rs\.?|inr|₹)\s*[.:]?\s*)?(\d[\d,]*(?:\.\d{1,2})?)/i.exec(t))) { d.mrp = num(m[2]); if (photo && !/rs|inr|₹/i.test(m[0])) d.ask.mrp = true; cut(); }
    else if ((m = /(?:\brs\.?|₹|\binr|\bprice)\s*[:.]?\s*(\d[\d,]*(?:\.\d{1,2})?)/i.exec(t)) || (m = /(\d[\d,]*(?:\.\d{1,2})?)\s*(?:rs\b|rupees?|\/-)(?:\s*(\d{1,2})\s*paise)?/i.exec(t))) { d.mrp = num(m[1]) + (m[2] ? +m[2] / 100 : 0); cut(); }
    /* a stamp whose word MRP was not read: the only price-like number beside the date. Always to be checked */
    if (photo && d.mrp === '' && /mfg|mfd|e[xk]p|tabs?\b|taxes/i.test(t)) { const l = [...new Set((t.match(/(?<![\d.\/])\d{1,5}\.\d{2}(?=0{0,2}(?!\d))/g) || []))]; if (l.length === 1) { d.mrp = +l[0]; d.ask.mrp = true; } }
    if ((m = /\b(?:qty|quantity|count)\s*[:.\-]?\s*(\d{1,5})\b/i.exec(t)) || (m = /\b(\d{1,5})\s*(?:strips?|packs?|packets?|boxe?s?|bottles?|tubes?|nos?\b|pcs|pieces?|vials?|sheets?|units?\b)(?!\s*of\s*strips)/i.exec(t))) { d.qty = +m[1]; d.unit = 'pack'; cut(); }
    if ((m = /\b(?:strip|pack|box|sheet|bottle)?\s*(?:of\s+)?(\d{1,4})\s*(tablets?|tabs?|capsules?|caps?)\b/i.exec(t))) { d.pack = +m[1] + (/^c/i.test(m[2]) ? ' capsules' : ' tablets'); cut(); }
    else if ((m = /\b(\d{1,3})\s?['’`‘]\s?s?\b/i.exec(t)) || (m = /\b(\d{1,3})\s?s\b/i.exec(t))) { d.pack = +m[1] + ' tablets'; d.ask.pack = true; cut(); }
    else if ((m = /\b(\d{1,3})\s?[x×*]\s?(\d{1,3})\s?(ml|gm?|)\b/i.exec(t))) { d.pack = +m[1] + ' x ' + +m[2] + (m[3] ? ' ' + m[3].toLowerCase().replace('gm', 'g') : ''); cut(); }
    else if ((m = /\b(?:strip|pack|sheet|box)s?\s*of\s*(\d{1,4})\b/i.exec(t)) || (m = /;\s*of\s*(\d{1,4})\b/i.exec(t))) { d.pack = +m[1] + ' tablets'; d.ask.pack = true; cut(); }
    if ((m = /(\d+(?:\.\d+)?)\s?(mg|mcg|iu|%)(?:\s?\/\s?(\d*)\s?ml)?/i.exec(t))) { d.strength = m[1] + (m[2] === '%' ? '%' : ' ' + m[2].toLowerCase().replace('iu', 'IU')) + (m[3] !== undefined ? '/' + (m[3] ? m[3] + ' ' : '') + 'ml' : ''); cut(); }
    if (!d.pack && (m = /(?:^|[^\/\d.])(\d{1,4}(?:\.\d)?)\s?(ml|gms?|g|grams?)\b/i.exec(t))) { d.pack = m[1] + (/^m/i.test(m[2]) ? ' ml' : ' g'); cut(); }
    if (!photo) {
      if (d.mrp === '' && (m = /\b(\d{1,5}\.\d{2})\b/.exec(t))) { d.mrp = +m[1]; d.ask.mrp = true; cut(); }
      if (d.qty === '' && (m = /(?:^|[\s;])(\d{1,5})(?=$|[\s;,.])/.exec(t))) { d.qty = +m[1]; cut(); }
    }
    if (d.mrp === 0) d.mrp = '';
    if (photo && /^\d+ (tab|cap)/.test(d.pack) && ![1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 14, 15, 20, 21, 25, 28, 30, 50, 60, 90, 100].includes(parseInt(d.pack, 10))) d.ask.pack = true; /* unusual pack: maybe misread */
    return d;
  }

  /* put a name and its fields together */
  function build(b, f, text) {
    const d = { name: b ? b.name : '', strength: f.strength, pack: f.pack, qty: f.qty, mrp: f.mrp, exp: f.exp, batch: f.batch, rate: f.rate === undefined ? '' : f.rate, free: f.free === undefined ? '' : f.free, unit: f.unit || '', ask: Object.assign({}, f.ask) };
    if (!b || !b.sure) d.ask.name = true;
    /* "10's" on a bill: tablets or capsules, as the medicine list says */
    if (b && b.id != null && d.ask.pack && /^\d+ tablets$/.test(d.pack) && /^(tablet|capsule)/i.test(M.f[M.b[b.id][2]][2]) && [2, 3, 4, 5, 6, 7, 8, 10, 12, 14, 15, 20, 28, 30].includes(parseInt(d.pack, 10)) && !f.dim) { d.pack = parseInt(d.pack, 10) + (/^c/i.test(M.f[M.b[b.id][2]][2]) ? ' capsules' : ' tablets'); delete d.ask.pack; }
    const s = b ? strengthOf(b.id) : '';
    if (s) {
      const nums = s.match(/\d+(\.\d+)?/g) || [], seen = nums.every(n => new RegExp('(^|[^\\d.])' + n.replace('.', '\\.') + '([^\\d]|$)').test(text));
      if (!f.strength || nums.length > 1 || !seen) { if (f.strength && !seen) d.ask.strength = true; else { d.strength = s; if (!seen) d.ask.strength = true; } }
    } else if (d.strength && !b) d.ask.strength = true;
    return d;
  }

  /* ---------- typed or spoken ---------- */
  const NUMS = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
  function digits(t) {
    const tens = 'twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety', ones = 'one|two|three|four|five|six|seven|eight|nine', all = Object.keys(NUMS).join('|');
    t = t.replace(new RegExp('\\btwenty[ -]twenty[ -](' + ones + ')\\b', 'gi'), (x, a) => '202' + NUMS[a.toLowerCase()]).replace(/\btwenty[ -]thirty\b/gi, '2030');
    t = t.replace(new RegExp('\\b(' + tens + ')[ -](' + ones + ')\\b', 'gi'), (x, a, b) => NUMS[a.toLowerCase()] + NUMS[b.toLowerCase()]);
    t = t.replace(new RegExp('\\b(' + all + ')\\b', 'gi'), x => NUMS[x.toLowerCase()]);
    return t.replace(/\b(\d{1,2})\s+hundred(?:\s+and)?(?:\s+(\d{1,2}))?\b/gi, (x, a, b) => +a * 100 + (+b || 0)).replace(/\b(\d+)\s+point\s+(\d+)\b/gi, '$1.$2');
  }
  const FIELDWORD = /^(m\.?r\.?p|rate|ptr|free|purchase|cost|rs|₹|price|exp|expiry|expires|expiring|qty|quantity|batch|b\.?no|strips?|packs?|pack|pcs|boxes|bottles?|of|rupees|tablets?|tabs?|capsules?|\d)/i;
  /* a name in English letters only when the list or his own stock has it; otherwise in the letters he used */
  const mineOr = (name, raw) => (!root.Say || !name || suggest(name, 1).length || load().items.some(x => norm(x.name).startsWith(norm(name))) ? name : root.Say.back(name, raw));
  function fromText(raw) {
    const raw0 = String(raw), out = []; if (root.Say && root.Say.indic(raw)) raw = root.Say.en(raw);
    digits(String(raw)).split(/\n|;/).forEach(line => {
      let segs = [];
      line.split(/,(?!\d{3}\b)|\band\b|\.\s+(?=[a-z])/i).map(s => s.trim()).filter(Boolean).forEach(s => {
        if (segs.length && FIELDWORD.test(s)) segs[segs.length - 1] += ' , ' + s; else segs.push(s);
      });
      segs.forEach(s => {
        /* spoken without a pause: start again when another medicine name follows a number */
        const w = s.split(/\s+/); let start = 0;
        for (let i = 1; i < w.length; i++) {
          if (!/[a-z]{3}/i.test(w[i]) || FIELDWORD.test(w[i]) || FORM.test(w[i]) || MON[w[i].slice(0, 3).toLowerCase()]) continue;
          const own = brandAt(w, start), from = start + (own ? own.n : 1);
          if (i < from || !/\d/.test(w.slice(from, i).join(' '))) continue;
          const b = brandAt(w, i, false); if (b) { one(w.slice(start, i)); start = i; }
        }
        one(w.slice(start));
      });
    });
    if (root.Say && root.Say.indic(raw0)) out.forEach(d => { if (d.ask && d.ask.name) d.name = mineOr(d.name, raw0); }); return out;
    function one(w) {
      while (w.length && /^(add|stock|i|have|there|are|is|the|of|new|received|got|tab\.?|cap\.?|syp\.?|inj\.?)$/i.test(w[0])) w = w.slice(1);
      if (!w.length || !/[a-z]{2}/i.test(w.join(''))) return;
      let b = brandAt(w, 0);
      let rest = w.slice(b ? b.n : 0);
      if (!b) { /* not in the list: words up to the first number are the name; "xyz 500 20 strips" keeps 500 */
        let n = 0; while (n < w.length && !/\d/.test(w[n]) && !(n && FIELDWORD.test(w[n])) && !(n && FORM.test(w[n]))) n++;
        if (!n) n = 1;
        let name = w.slice(0, n);
        if (/^\d{1,4}$/.test(w[n] || '') && /^\d/.test(w[n + 1] || '') && !/^(mg|mcg|ml)/i.test(w[n + 1])) { name.push(w[n]); n++; }
        b = { n, id: null, name: nice(name.join(' ')), sure: false }; rest = w.slice(n);
      }
      const f = fields(rest.filter((x, i) => i || !FORM.test(x)).join(' '), false);
      out.push(build(b, f, w.join(' ')));
    }
  }
  const nice = s => s.replace(/[^\w\s\-+\/.&%]/g, ' ').replace(/\s+/g, ' ').trim().replace(/\b[a-z]/g, c => c.toUpperCase());

  /* ---------- photo: page = {lines: [{text, h, words: [{t, x0, x1}]}]} from reader.js ---------- */
  const COLS = [[/^(item|product|partic|descr|medicine|name)/i, 'name'], [/^pack/i, 'pack'], [/^(batch|b\.?no|lot)/i, 'batch'], [/^e[xk]p/i, 'exp'], [/^(qty|quant|nos)/i, 'qty'], [/^m\.?\s?r\.?\s?p/i, 'mrp'],
    [/^(rate|ptr|p\.?rate|price)/i, 'rate'], [/^(free|fr\.?$|bonus)/i, 'free'], [/^(amount|amt|total|value|net)/i, 'amt'], [/^(pts|taxable|gst|cgst|sgst|igst|tax|disc|hsn|mfg|mfr|sch|no\.?$|s\.?\s?no|sl)/i, 'skip']];
  const colOf = w => { const c = COLS.filter(c => c[0].test(w))[0]; return c && c[1]; };
  /* a distributor's bill read by its own headings (trade.js) */
  function fromBill(T) {
    return T.rows.map(o => {
      const w = o.name.split(/\s+/).filter(Boolean); while (w.length > 1 && FORM.test(w[0])) w.shift(); let b = o.name ? brandAt(w, 0) : null; if (b && !b.sure && b.id == null) b = null; if (!b && o.name) b = { n: w.length, id: null, name: nice(w.join(' ')).slice(0, 60), sure: false };
      const k = fields(o.pack.replace(/(\d+)\s?t\b/i, '$1 tablets').replace(/(\d+)\s?c\b/i, '$1 capsules') || (b && w.slice(b.n).join(' ')) || '', true), one = o.pack === '1 pc', f = { strength: '', pack: one ? '1 pc' : k.pack, qty: o.qty, mrp: o.mrp, exp: o.exp, batch: o.batch, rate: o.rate, free: o.free, ask: Object.assign({}, k.ask.pack ? { pack: true } : {}, o.ask) }; if (f.pack === '') delete f.ask.pack; ['mrp', 'exp', 'batch', 'free'].forEach(x => { if (f[x] === '') delete f.ask[x]; });
      const d = build(b, f, o.name); if (o.ask.name) d.ask.name = true; if (o.gst != null) d.gst = o.gst; if (o.hsn) d.hsn = o.hsn; if (o.oddHsn) d.oddHsn = o.oddHsn; if (o.mfg) d.mfg = o.mfg; if (o.pts) d.pts = o.pts; if (o.dis && o.rate > 0) { d.dis = o.dis; d.list = o.rate; d.rate = Math.round(o.rate * (100 - o.dis) * 100) / 10000; } if (o.none) d.none = true; return d;
    });
  }
  function fromPhoto(page) {
    const T = page.paper && page.table; if (T && T.rows.length) return fromBill(T);
    const own = (page.lines || []).filter(l => /[a-z0-9]{2}/i.test(l.text)), lines = page.rows && page.rows.length ? page.rows : own;
    let head = -1, cols = [];
    lines.forEach((l, i) => {
      if (head >= 0) return;
      const c = l.words.map(w => ({ k: colOf(w.t), x: (w.x0 + w.x1) / 2 })).filter(c => c.k);
      const kinds = new Set(c.map(x => x.k)); ['skip', 'rate', 'free', 'amt'].forEach(k => kinds.delete(k));
      if (kinds.size >= 3 && !dates(l.text).length) { head = i; cols = c; }
    });
    const rowish = l => (dates(l.text).length ? 1 : 0) + (/\b\d{1,5}\.\d{2}\b/.test(l.text) ? 1 : 0) + (/\b\d{1,3}\s?['’`‘]?s\b|\b\d+\s?x\s?\d+|\b\d+\s?(tab|cap|ml|g)\b/i.test(l.text) ? 1 : 0) + (/(^|\s)\d{1,4}(\s|$)/.test(l.text) ? 1 : 0);
    const label = l => /m\.?r\.?p|mfg|mfd|batch\s*no|b\.\s*no/i.test(l.text);
    const rows = lines.filter((l, i) => i > head && /[a-z]{3}/i.test(l.text) && rowish(l) >= 2 && !label(l) && !/total|invoice|gstin|phone/i.test(l.text));
    return head >= 0 && rows.length ? rows.map(l => row(l, cols)).filter(Boolean) : rows.length >= 2 ? rows.map(l => row(l, [])).filter(Boolean) : product(own, page);
  }
  /* a picture is taken for a bill when the reader found a printed table, a medicine it knows, or a line with a batch or a rate and one more figure. Words of a phone screen are not medicines (owner's picture, 23 Dec 2026, 1:59 PM) */
  const billish = (page, list) => !!(page.paper && page.table && page.table.rows.length) || list.some(d => (d.name && !d.ask.name) || ((d.batch || d.rate !== '') && ['batch', 'rate', 'mrp', 'exp', 'pack'].filter(k => d[k] !== '' && d[k] != null).length >= 2));
  function row(l, cols) {
    let ws = l.words.slice(); while (ws.length > 1 && !/[a-z]{2}/i.test(ws[0].t)) ws.shift(); /* serial number */
    while (ws.length > 1 && /^(tab|cap|syp|inj|syr)\.?$/i.test(ws[0].t)) ws.shift();
    const w = ws.map(x => x.t); let b = brandAt(w, 0), n;
    if (b) n = b.n; else {
      n = 0; while (n < w.length && !/\d/.test(w[n])) n++;
      if (!n) return null;
      if (/^\d{1,4}$/.test(w[n] || '') && n + 1 < w.length) n++;
      b = { n, id: null, name: nice(w.slice(0, n).join(' ')), sure: false };
    }
    let rest = ws.slice(n); while (rest.length && FORM.test(rest[0].t)) rest = rest.slice(1);
    let f;
    if (cols.length) {
      const got = {}, dim = {}, use = cols.filter(c => c.k !== 'name');
      rest.forEach(x => { const mid = (x.x0 + x.x1) / 2, c = use.reduce((a, c) => (!a || Math.abs(c.x - mid) < Math.abs(a.x - mid) ? c : a), null); if (c) { got[c.k] = ((got[c.k] || '') + ' ' + x.t).trim(); if (x.c < 70) dim[c.k] = true; } });
      f = fields(rest.map(x => x.t).join(' '), true); f.rate = f.free = '';
      const q = /\d{1,5}/.exec(got.qty || ''), p = /\d[\d,]*(\.\d{1,2})?/.exec(got.mrp || ''), e = pickExp(got.exp || '');
      f.qty = q ? +q[0] : ''; f.mrp = p ? num(p[0]) : ''; f.ask = {};
      if (p && !/\./.test(p[0])) f.ask.mrp = true;
      if (e && e.v) f.exp = e.v; else if (f.exp) f.ask.exp = true;
      const plus = /(\d+)\s*\+\s*(\d+)/.exec(got.qty || ''), fr = /^\d{1,4}$/.exec(got.free || ''), rt = /\d[\d,]*(\.\d{1,3})?/.exec(got.rate || ''), am = /\d[\d,]*\.\d{1,2}/.exec(got.amt || '');
      if (plus) f.free = +plus[2]; else if (fr) f.free = +fr[0]; if (rt) { f.rate = num(rt[0]); if (!/\./.test(rt[0])) f.ask.rate = true; }
      /* quantity x rate must give the amount printed on the bill (tax of 5, 12 or 18% allowed) */
      if (am && f.qty && f.rate) { const a = num(am[0]), b = f.qty * f.rate; if (![1, 1.05, 1.12, 1.18].some(k => Math.abs(a - b * k) <= Math.max(1, a * 0.004))) { f.ask.qty = true; f.ask.rate = true; } }
      const lead = /^[\[|(]?\s*(\d{1,3}\s?(?:[tc]\b|ml\b|gm?\b|['’]?s\b)|\d{1,3}\s?x\s?\d{1,3})\s+(?=\S)/i.exec(got.batch || ''); /* pack printed close to the batch */
      if (lead) { got.batch = got.batch.slice(lead[0].length); got.pack = ((got.pack || '') + ' ' + lead[1]).trim(); }
      if (got.pack) got.pack = got.pack.replace(/(\d+)\s?t\b/i, '$1 tablets').replace(/(\d+)\s?c\b/i, '$1 capsules');
      if (got.pack) { const k = fields(got.pack, true); if (k.pack) { f.pack = k.pack; if (k.ask.pack) f.ask.pack = true; else delete f.ask.pack; } else if (/^\d{1,3}$/.test(got.pack)) { f.pack = got.pack + ' tablets'; f.ask.pack = true; } }
      if (got.batch && /\d/.test(got.batch)) f.batch = got.batch.toUpperCase();
      Object.keys(dim).forEach(k => { if (f[k] !== undefined && f[k] !== '') { f.ask[k] = true; if (k === 'pack') f.dim = true; } }); /* print was not clear */
    } else { f = fields(rest.map(x => x.t).join(' '), false); f.ask.qty = true; f.ask.mrp = true; f.batch = ''; }
    return build(b, f, l.text);
  }
  /* strips, boxes and bottles. Each look at the photo votes; a value is sure only when two looks agree. */
  function hitsIn(lines, li0) {
    const out = [], top = Math.max.apply(null, [1].concat(lines.map(l => l.h)));
    lines.forEach((l, li) => { if (/\btaxes\b/i.test(l.text)) return; const w = l.words.map(x => x.t); for (let i = 0; i < w.length; i++) { const b = brandAt(w, i, true, true); if (b) { const h = Math.max.apply(null, l.words.slice(i, i + b.n).map(x => x.h || l.h)); if (h >= top * 0.25 || (b.sure && norm(b.name).length > 5)) out.push({ b, li: li0 + li, h: h / top }); i += b.n - 1; } } });
    return out;
  }
  function vote(vals, both) { /* vals: [{v, ok}] one for each look that saw something */
    const n = new Map(); vals.forEach(x => { const o = n.get(x.v) || { v: x.v, c: 0, k: 0, ok: false }; o.c++; if (x.ok) o.k++; o.ok = o.ok || x.ok; n.set(x.v, o); });
    const a = [...n.values()].sort((p, q) => (both ? q.k - p.k : 0) || q.c - p.c || q.ok - p.ok); if (!a.length) return { v: '', ask: false };
    return { v: a[0].v, ask: !(a[0].ok && (both ? a[0].k : a[0].c) >= 2 && (a.length === 1 || a[0].c >= 3 && a[1].c === 1)) };
  }
  function product(lines, page) {
    const looks = (page.looks && page.looks.length ? page.looks : [page]).map(p => (p.lines || []).filter(l => /[a-z0-9]{2}/i.test(l.text)));
    const seen = new Map(); looks.forEach((ls, k) => { const mine = new Set(); hitsIn(ls, 0).forEach(h => { const n = norm(h.b.name), o = seen.get(n) || { b: h.b, c: 0, h: 0, k }; if (!mine.has(n)) { o.c++; mine.add(n); } o.h = Math.max(o.h, h.h); if (h.b.sure) o.b = h.b; o.li = h.li; seen.set(n, o); }); });
    const score = o => o.c + (o.b.sure ? 2 : 0) + o.h * 2 + (norm(o.b.name).length > 6 ? 0.5 : 0);
    /* 'P-650' inside 'Dolo-650' is a piece of a name, not a medicine */
    [...seen.keys()].forEach(k => { if ([...seen.keys()].some(o => o !== k && o.length > k.length && (o.endsWith(k) || (o.startsWith(k) && seen.get(o).c >= seen.get(k).c)))) seen.delete(k); });
    const names = [...seen.values()].sort((a, b) => score(b) - score(a)), single = names.length < 2 || page.looks;
    if (!single || (names.length > 1 && names.filter(o => o.b.sure && o.h > 0.6 && o.c >= Math.min(2, looks.length)).length > 1)) {
      const pick = names.filter(o => o.b.sure && o.h > 0.45).filter((o, i, a) => !a.some((q, j) => j < i && norm(q.b.name).indexOf(norm(o.b.name)) === 0));
      if (pick.length > 1) return shelf(looks[0], pick);
    }
    const f = looks.map(ls => fields(ls.map(l => l.text).join('\n'), true)), text = looks.map(ls => ls.map(l => l.text).join('\n')).join('\n'), one = looks.length < 2, d = { ask: {}, qty: '', rate: '', free: '' };
    [['mrp', x => !x.ask.mrp], ['exp', x => x.expClean], ['batch', () => true], ['pack', x => !x.ask.pack]].forEach(([k, ok]) => {
      let l = f.filter(x => x[k] !== ''); if (k === 'exp' && l.some(x => x.expSaid)) l = l.filter(x => x.expSaid);
      const v = vote(l.map(x => ({ v: x[k], ok: ok(x) })), k === 'pack');
      /* batch letters are easily mixed up (6 and G, 8 and B): sure only when three looks agree and none saw it differently */
      if (k === 'batch' && !one && (l.filter(x => x.batch === v.v).length < 3 || l.some(x => x.batch !== v.v) || f.some(x => x.batchDim && !v.v.startsWith(x.batchDim)))) v.ask = true; d[k] = v.v; if (v.v !== '' && (one ? l[0].ask[k] : v.ask)) d.ask[k] = true;
    });
    /* strengths printed on the pack: keep the ones two looks saw */
    const mg = new Map(); looks.forEach(ls => { const s = new Set(); (ls.map(l => l.text).join('\n').match(/\b\d{1,4}(?:\.\d+)?\s?(?:mg|mcg)\b/gi) || []).forEach(x => s.add(x.toLowerCase().replace(/\s?(mg|mcg)/, ' $1'))); s.forEach(x => mg.set(x, (mg.get(x) || 0) + 1)); });
    const sure = [...mg].filter(x => one || x[1] > 1).map(x => x[0]).slice(0, 3); d.strength = sure.join(' + '); d.batch = d.batch || '';
    const best = names[0];
    if (best) { if (best.b.id != null && strengthOf(best.b.id)) d.strength = sure.length === 1 ? sure[0] : '';
      const x = build(best.b, d, text); if (!one && (best.c < 2 || norm(best.b.name).length < 5 || (names[1] && names[1].b.sure && names[1].c >= best.c && names[1].h > best.h * 0.7))) x.ask.name = true; if (x.strength && best.b.id == null) x.ask.strength = true; /* not in the medicine list, so nothing to check it against */ return [x]; }
    if (Math.max.apply(null, looks.map((l, i) => ((page.looks || [page])[i].good || 9))) < 6) return []; /* too few clear words: better to type it */
    const big = [].concat.apply([], looks).filter(l => /[a-z]{4}/i.test(l.text) && !/exp|mfg|m\.?r\.?p|batch|b\.?\s?no|date|tablets?$/i.test(l.text)).sort((a, b) => b.h - a.h)[0];
    if (!big && !d.exp && d.mrp === '') return [];
    return [build(big ? { id: null, name: nice(big.text).slice(0, 40), sure: false } : null, d, text)];
  }
  /* many packs in one photo: each name takes the lines down to the next name */
  function shelf(lines, pick) {
    pick.sort((a, b) => a.li - b.li);
    return pick.map((p, i) => { const t = lines.slice(p.li, i + 1 < pick.length ? Math.max(p.li + 1, pick[i + 1].li) : undefined).map(l => l.text).join('\n'); const f = fields(t, true); ['exp', 'mrp'].forEach(k => { if (f[k] !== '') f.ask[k] = true; }); return build(p.b, f, t); });
  }
  /* front and back of one strip come as two photos: fill the gaps instead of making two entries */
  function join(list) {
    const out = [];
    list.forEach(d => {
      const same = out.filter(o => norm(o.name) === norm(d.name) && d.name && (!o.exp || !d.exp || o.exp === d.exp) && (o.qty === '' || d.qty === ''))[0];
      const prev = out[out.length - 1];
      const back = !same && prev && prev.photo !== d.photo && d.ask.name && !prev.exp && prev.mrp === '' && (d.exp || d.mrp !== '') && !d.known ? prev : null;
      const to = same || back; if (!to) { out.push(d); return; }
      ['strength', 'pack', 'qty', 'mrp', 'exp', 'batch'].forEach(k => { if ((to[k] === '' || to[k] === undefined) && d[k] !== '') { to[k] = d[k]; if (d.ask[k] || back) to.ask[k] = true; } });
    });
    return out;
  }

  /* ---------- checking and saving ---------- */
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1); };
  function months(exp) { if (!exp) return null; const a = exp.split('-'), b = today().split('-'); return (a[0] - b[0]) * 12 + (a[1] - b[1]); }
  /* a medicine is good until the last day of its expiry month */
  function state(exp) { const m = months(exp); return m === null ? 'none' : m < 0 ? 'expired' : m <= 3 ? 'soon' : 'ok'; }
  const showExp = e => (e ? e.slice(5) + '/' + e.slice(0, 4) : '');
  function readExp(t) { /* '06/2027', '0627', '6/27' -> '2027-06'; '' if empty; null if wrong */
    t = String(t || '').trim(); if (!t) return '';
    const m = /^(\d{1,2})\s*[\/\-. ]\s*(\d{4}|\d{2})$/.exec(t) || /^(\d{2})(\d{4}|\d{2})$/.exec(t); if (!m) { const d = dates(t)[0]; return d ? d.v : null; }
    let y = +m[2]; if (y < 100) y += 2000; return +m[1] >= 1 && +m[1] <= 12 && okYear(y) ? y + '-' + pad(+m[1]) : null;
  }
  function check(d, edit) {
    const bad = {};
    if (!/[a-z]{2}/i.test(d.name || '')) bad.name = true;
    if (d.qty === '' || d.qty == null || !(Number.isInteger(+d.qty) && +d.qty >= 0 && +d.qty <= 99999)) bad.qty = true;
    if (d.loose != null && d.loose !== '' && d.loose !== 0 && !(Number.isInteger(+d.loose) && +d.loose > 0 && +d.loose < per(d))) bad.loose = true; /* tablets of an opened strip: always less than one full strip */
    if (d.mrp !== '' && d.mrp != null && !(+d.mrp >= 0 && +d.mrp <= 200000)) bad.mrp = true;
    if (d.exp && !/^20\d\d-(0[1-9]|1[0-2])$/.test(d.exp)) bad.exp = true;
    return bad;
  }
  let mem = null, S = null, last = null;
  const store = { get() { try { return localStorage.getItem(KEY); } catch (e) { return mem; } }, set(v) { mem = v; try { localStorage.setItem(KEY, v); return true; } catch (e) { return false; } } };
  /* A shop with many bills (25 Dec 2026, "Yes, fix it"): the whole shop was written again at every save. Now the long lists are kept in blocks of 400 beside the rest (the head), and a save writes only the head and the blocks that changed.
     In memory nothing is different: S.sales is the whole list, so every total is counted as before. A block is the same as long as its records are the same objects and none was given to touch(): whoever changes an OLD record of these lists must say so with Stock.touch(record). sweep() looks through all blocks now and then and saves again if one was forgotten.
     A pack = { head: text, cells: { sales: [{ id, text, refs }] } }; refs = the records themselves, or null when they are no longer what the text says */
  const BLOCK = root.BLOCK_SIZE || 400, BIG = ['sales', 'buys', 'reg', 'rand', 'backs', 'pays'];
  /* A shop with tens of thousands of batches (25 Dec 2026, a stock list of 1,14,000 lines): the stock itself is in blocks too, from 4,000 batches on. Any page may change a batch, so nobody has to say so here: each block keeps a copy of what its batches were, and all are compared at a save (some thousandths of a second) */
  const FLAT = root.FLAT_SIZE || 10 * BLOCK, flat = refs => refs.map(x => { const c = Object.assign({}, x); for (const k in c) if (c[k] && typeof c[k] === 'object') return null; return c; });
  const unlike = (x, c) => { if (!c) return true; let k, m = 0; for (k in x) { if (x[k] !== c[k]) return true; m++; } for (k in c) m--; return m !== 0; };
  let cells = {}, hot = new WeakSet(), warm = false, nth = 0;
  const touch = x => { if (x && typeof x === 'object') { hot.add(x); warm = true; } return x; }, blockId = () => Date.now().toString(36) + '-' + (++nth).toString(36) + Math.random().toString(36).slice(2, 6);
  function pack(o, old, all) {
    const h = {}, c = {}; let b = null;
    Object.keys(o).forEach(k => {
      const a = o[k], was = old[k] || []; if (k === '_b') { b = Object.assign(b || {}, a); return; } /* blocks that could not be read here (an older keep.js): they stay where they are */
      const it = k === 'items', n = (it ? a.length >= FLAT : BIG.includes(k) && Array.isArray(a) && a.length >= 2 * BLOCK) ? Math.floor(a.length / BLOCK) : 0; was.slice(n).forEach(w => { w.refs = null; }); if (!n) { h[k] = a; return; }
      c[k] = []; for (let i = 0; i < n; i++) {
        const w = was[i], at = i * BLOCK; let same = !all && !!w && !!w.refs; for (let j = 0; same && j < BLOCK; j++) { const x = a[at + j]; if (x !== w.refs[j] || (it ? !w.was || unlike(x, w.was[j]) : warm && hot.has(x))) same = false; }
        if (same) { if (root.BLOCK_CHECK && JSON.stringify(w.refs) !== w.text) root.BLOCK_CHECK(k, i); c[k].push(w); continue; }
        const refs = a.slice(at, at + BLOCK), text = JSON.stringify(refs); if (w && w.text === text) { w.refs = refs; if (it) w.was = flat(refs); c[k].push(w); continue; } if (w) w.refs = null; c[k].push(it ? { id: blockId(), text, refs, was: flat(refs) } : { id: blockId(), text, refs });
      }
      h[k] = a.slice(n * BLOCK); (b = b || {})[k] = c[k].map(w => w.id);
    });
    if (b) h._b = b; return { head: JSON.stringify(h), cells: c };
  }
  /* live = the records in memory are used again where they are still right */
  function unpack(p, live) {
    const j = JSON.parse(p.head || 'null'); if (!j || !j._b || !Object.keys(p.cells).length) return j; const o = {};
    Object.keys(j).forEach(k => { if (k === '_b') return; const l = p.cells[k]; o[k] = l ? [].concat(...l.map(w => { if (live && w.refs) return w.refs; const r = JSON.parse(w.text); if (live) { w.refs = r; if (k === 'items') w.was = flat(r); } return r; }), j[k]) : j[k]; }); return o;
  }
  /* the shop as it is now, as a pack */
  const snap = all => { const p = pack(S, cells, all); cells = p.cells; hot = new WeakSet(); warm = false; return p; };
  const put2 = p => (api.store.putPack ? api.store.putPack(p) : api.store.set(Object.keys(p.cells).length ? JSON.stringify(S) : p.head));
  let swept = 0, sweeper = 0;
  function sweep() {
    const l = [].concat(...Object.values(cells)), at = cells; let bad = 0; swept = Date.now(); const idle = root.requestIdleCallback || (f => setTimeout(f, 30));
    const next = () => { if (cells !== at) { swept = 0; later(); return; } const w = l.pop(); if (w) { if (w.refs && JSON.stringify(w.refs) !== w.text) { touch(w.refs[0]); bad++; } idle(next); } else if (bad) { console.warn('blocks saved again', bad); put2(snap()); } }; next();
  }
  const later = () => { if (!api.store.putPack || !root.document) return; clearTimeout(sweeper); sweeper = setTimeout(() => { if (Date.now() - swept > 6e5 && Object.keys(cells).length) sweep(); }, 5000); };
  function load() { if (S) return S; let j = null; try { if (api.store.pack) { const p = api.store.pack(); if (p) { j = unpack(p, true); cells = p.cells; } } else j = JSON.parse(api.store.get() || 'null'); } catch (e) { cells = {}; } S = j && Array.isArray(j.items) ? j : mine() ? root.Keep.empty() : seed(); if (!S.seen) { S.seen = {}; S.items.forEach(x => { S.seen[x.id] = units(x); }); S.flow = []; S.flowFrom = new Date().toISOString(); } return S; }
  /* every change of a quantity, in tablets (or packs), for the stock statement: { t, id, n: name, p: pack, k: kind, d: change, c: cost of one pack }. Only the newest are kept; flowFrom = the day from which they are complete */
  const FLOWS = 6000; let seenOf = null, seenN = 0; /* how many names S.seen has */
  function flow() {
    if (!S.seen) return; const was = S.seen, t = new Date().toISOString(), kind = {}; fresh.forEach(m => { kind[m.id] = m; }); const any = fresh.length ? fresh[fresh.length - 1].kind : 'edit'; fresh = [];
    if (seenOf !== was) { seenOf = was; seenN = Object.keys(was).length; }
    S.items.forEach(x => { const u = units(x), b = was[x.id], d = u - (b || 0); if (b === undefined) seenN++; if (b !== u) was[x.id] = u; if (d) S.flow.push(Object.assign(tag(), { t, id: x.id, n: x.name, p: x.pack || '', k: (kind[x.id] || { kind: any }).kind, d }, x.cost > 0 ? { c: x.cost } : {})); });
    if (seenN !== S.items.length) { const on = new Set(S.items.map(x => x.id)); Object.keys(was).forEach(id => { if (on.has(id)) return; if (was[id]) { const m = kind[id]; S.flow.push(Object.assign(tag(), { t, id, n: m ? m.name : '', p: m ? m.pack || '' : '', k: m ? m.kind : any, d: -was[id] }, m && m.cost > 0 ? { c: m.cost } : {})); } delete was[id]; }); seenN = on.size; }
    if (S.flow.length > FLOWS) { const cut = S.flow.splice(0, S.flow.length - FLOWS); S.flowFrom = cut[cut.length - 1].t; }
  }
  let fresh = [];
  /* a line of these two lists needs a name of its own once the shop is on many phones (share.js) */
  const tag = () => (root.Share && root.Share.on ? { u: root.Share.dev + '.' + (S.nextLog = (S.nextLog || 0) + 1) } : {});
  /* records of the other phones: into the shop and into what Undo would bring back. Gives the new text, share.js keeps it */
  function mix(f) { load(); f(S); turn++; if (last) { const l = unpack(last, false); f(l); last = pack(l, {}, true); } const p = snap(true); return api.store.putPack ? p : JSON.stringify(S); }
  const write = () => { turn++; flow(); const k = put2(snap()); later(); return k; };
  const mine = () => !!(root.Keep && root.Keep.own); /* his own shop: never any sample in it */
  function seed() {
    const ex = n => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + n); return d.getFullYear() + '-' + pad(d.getMonth() + 1); };
    const rows = [['Dolo 650', '650 mg', '15 tablets', 24, 30, ex(18)], ['Pan 40', '40 mg', '15 tablets', 12, 165, ex(11)], ['Okacet 10', '10 mg', '10 tablets', 30, 20, ex(2)], ['Telma 40', '40 mg', '30 tablets', 6, 230, ex(15)], ['Becosules Capsule', '', '20 capsules', 9, 55, ex(-1)], ['Ascoril LS', '', '100 ml', 5, 130, ex(9)], ['Zifi 200', '200 mg', '10 tablets', 8, 110, ex(14)]];
    /* sample history, in months ago: [came and was bought, last sold]; so that Non-moving has something to show */
    const past = [[2, 0], [7, 4], [4, 0], [13, 7], [14, null], [3, 1], [2, 0]], back = n => { const d = new Date(); d.setMonth(d.getMonth() - n); d.setDate(Math.max(1, d.getDate() - 1)); return d.toISOString(); };
    return { v: 1, next: rows.length + 1, moves: [], items: rows.map((r, i) => ({ cost: [22, 120, 14, 170, 40, null, 82][i], since: back(past[i][0]), sold: past[i][1] === null ? '' : back(past[i][1]), id: 'M' + (i + 1), name: r[0], strength: r[1], pack: r[2], qty: r[3], mrp: r[4], exp: r[5], batch: '', at: new Date().toISOString() })) };
  }
  /* the same medicine already in stock: medicine, strength, pack, batch and expiry must all match (ChatGPT's master plan, 22 Dec); a different MRP is another row */
  const is = (a, b) => norm(a || '') === norm(b || '');
  const alike = (a, b) => a === '' || a == null || b === '' || b == null || norm(a) === norm(b);
  let pool = null; /* many lines at once: only medicines of that name are looked at */
  const same = d => (pool ? pool.get(norm(d.name)) || [] : load().items).filter(x => norm(x.name) === norm(d.name) && (x.exp || '') === (d.exp || '') && is(x.strength, d.strength) && is(x.pack, d.pack) && is(x.batch, d.batch) && (alike(x.mrp, d.mrp) || +x.mrp === +d.mrp)).sort((a, b) => !!a.off - !!b.off)[0] || null; /* new stock never joins the part he marked for discount */
  const put = (x, d) => { FIELDS.forEach(k => { x[k] = typeof d[k] === 'string' ? d[k].trim() : d[k]; }); x.qty = +d.qty; if (d.loose !== undefined) x.loose = +d.loose || 0; x.mrp = d.mrp === '' || d.mrp == null ? '' : +d.mrp; if (d.batch !== undefined) x.batch = d.batch || ''; x.at = new Date().toISOString(); };
  const note = (kind, x, before) => { fresh.push({ id: x.id, name: x.name, pack: x.pack, cost: x.cost, kind }); S.moves.push({ ...tag(), t: new Date().toISOString(), id: x.id, name: x.name, kind, before, after: kind === 'remove' ? 0 : x.qty }); if (S.moves.length > 1000) S.moves.shift(); };
  /* ChatGPT's master plan (22 Dec): a price is needed and nothing may still say Check; an expiry that is not on the pack may stay empty and shows "No expiry" */
  function ready2(d) { const b = check(d); if (d.mrp === '' || d.mrp == null) b.mrp = true; Object.keys(d.ask || {}).forEach(k => { b[k] = true; }); return b; }
  function save(list) {
    load(); const bad = list.map(ready2); if (!list.length || bad.some(b => Object.keys(b).length)) return { ok: false, bad };
    last = snap(); const ids = [];
    list.forEach(d => ids.push(receive(d, d.how === 'set' ? 'count' : 'add').id));
    return { ok: true, kept: write(), ids };
  }
  /* put one checked line into stock; used by Stock Box and by purchase bills */
  function receive(d, kind) {
      let x = same(d); const before = x ? x.qty : 0;
      if (x) { if (d.how === 'set') { x.qty = +d.qty; x.loose = +d.loose || 0; } else if (+d.loose) setUnits(x, units(x) + d.qty * per(x) + +d.loose); else x.qty += +d.qty; x.at = new Date().toISOString(); ['strength', 'pack', 'mrp', 'batch'].forEach(k => { if (d[k] !== '' && d[k] != null && (k === 'batch' || x[k] === '')) x[k] = d[k]; }); } else { x = { id: 'M' + S.next++, since: new Date().toISOString() }; put(x, d); S.items.push(x); if (pool) { const k = norm(x.name); pool.has(k) ? pool.get(k).push(x) : pool.set(k, [x]); } }
      note(kind, x, before); return x;
  }
  function update(id, d) { load(); const x = S.items.filter(i => i.id === id)[0], b = check(d, true); if (!x || Object.keys(b).length) return { ok: false, bad: [b] }; last = snap(); const q = x.qty; put(x, d); note('edit', x, q); return { ok: true, kept: write(), ids: [id] }; }
  function remove(id) { load(); const x = S.items.filter(i => i.id === id)[0]; if (!x) return; last = snap(); note('remove', x, x.qty); S.items = S.items.filter(i => i !== x); write(); }
  /* the special drug register is never rubbed out: a line taken back with Undo stays, marked as cancelled */
  function undo() {
    if (!last) return false; const was = S; fresh = []; S = unpack(last, true); cells = last.cells; last = null;
    const gone = (was.reg || []).filter(r => !(S.reg || []).some(x => x.id === r.id)); if (gone.length) { S.reg = (S.reg || []).concat(gone.map(r => Object.assign(r, { off: new Date().toISOString() }))); S.nextReg = was.nextReg; if (was.nextSale) S.nextSale = was.nextSale; }
    write(); return true;
  }
  function reset() { if (mine()) return; load(); last = snap(); S = seed(); S.seen = {}; S.items.forEach(x => { S.seen[x.id] = units(x); }); S.flow = []; S.flowFrom = new Date().toISOString(); fresh = []; write(); }
  /* the stock by name and expiry. The order of the last time is used again as long as every batch still has the same name, strength and expiry */
  const byName = new Intl.Collator().compare; let kept = null, turn = 0, busy = 0; /* turn = one more at every change; between two changes the look at every batch is needed only once */
  function rows() { const a = load().items, m = a.length; if (kept && !busy && kept.turn === turn && kept.of === a && kept.a.length === m) return kept; let ok = !!kept && kept.a.length === m; for (let i = 0; ok && i < m; i++) { const x = a[i]; if (x !== kept.a[i] || x.name !== kept.n[i] || x.strength !== kept.s[i] || x.exp !== kept.e[i]) ok = false; }
    if (!ok) { const l = a.slice().sort((x, y) => byName(x.name, y.name) || byName(x.exp || '9', y.exp || '9')); kept = { a: a.slice(), n: a.map(x => x.name), s: a.map(x => x.strength), e: a.map(x => x.exp), l, k: null, m: null }; } kept.turn = busy ? -1 : turn; kept.of = a; return kept; }
  /* the batches of one medicine, in the same order as in list() */
  function named(name) { const r = rows(); if (!r.m) { r.m = new Map(); r.l.forEach(x => { const k = norm(x.name), o = r.m.get(k); o ? o.push(x) : r.m.set(k, [x]); }); } return (r.m.get(norm(name)) || []).slice(); }
  function list(q) { q = norm(q); const r = rows(); if (!q) return r.l.slice(); if (!r.k) r.k = r.l.map(x => norm(x.name + x.strength)); return r.l.filter((x, i) => r.k[i].indexOf(q) >= 0); }

  /* other functions keep their own list in the same saved data, so one entry can update them all */
  /* loose tablets: an item has full packs (qty) and tablets from an opened strip (loose) */
  const per = x => { const m = /^(\d+) (tablets|capsules)$/.exec(x.pack || ''); return m ? +m[1] : 0; };
  const units = x => (per(x) ? x.qty * per(x) + (x.loose || 0) : x.qty);
  function setUnits(x, u) { const p = per(x); if (p) { x.qty = Math.floor(u / p); x.loose = u % p; } else x.qty = u; x.at = new Date().toISOString(); }
  const book = name => { load(); return S[name] || (S[name] = []); };
  let deep = 0; function change(fn) { load(); if (!deep) last = snap(); let r; busy++; try { r = fn(S); } finally { busy--; turn++; } return { kept: deep ? true : write(), r }; }
  /* many savings that are one step for Undo, and one write */
  function many(fn) { load(); pool = new Map(); S.items.forEach(x => { const k = norm(x.name); pool.has(k) ? pool.get(k).push(x) : pool.set(k, [x]); }); try { return change(fn); } finally { pool = null; } }
  function group(fn) { load(); if (deep) return { kept: true, r: fn() }; last = snap(); deep = 1; let r; busy++; try { r = fn(); } finally { deep = 0; busy--; turn++; } return { kept: write(), r }; }

  const blank = () => ({ name: '', strength: '', pack: '', qty: '', mrp: '', exp: '', batch: '', rate: '', free: '', ask: {} });
  const api = { mineOr, turn: () => turn, FIELDS, setMeds, ready: () => !!M, suggest, bank, inside, others, keyOf, fits, med, added, brands: () => (M ? M.b.map(b => clean(b[0])) : []), schedule, maker, banned, held, maybe, whyHeld, notKids, known, price, fromText, fromPhoto, billish, join, blank, check, checkNew: ready2, same, save, update, remove, undo, reset, list, named, get: id => load().items.filter(x => x.id === id)[0], moves: () => load().moves.slice(), book, change, group, many, mix, whole: () => load(), norm, receive, per, units, setUnits, note: (kind, x, before) => note(kind, x, before), dates, state, showExp, readExp, store, touch, reload() { S = null; last = null; fresh = []; cells = {}; turn++; }, flow: () => load().flow.slice(), flowFrom: () => load().flowFrom, _: { fields, dates, brandAt, digits } };
  root.Stock = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
