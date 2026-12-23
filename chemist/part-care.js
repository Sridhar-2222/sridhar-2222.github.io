/* The Patients page: picture cards (four since 23 Dec 2026; one of them holds the four medicine works), and only the chosen card's work behind each (owner, 22 Dec 2026, 11:05 and 11:11 PM). Rules in care.js. "Never runs out" (refills) is in part-orders.js.
   Staff use this page. What needs the patient's own phone (joining, ordering from home, alarms) is not here. */
{
  const { h, t, rs, day, screen, reply, home, ask, undoSave, toast, go } = App, $ = id => document.getElementById(id), today = () => Sale.today(), late = d => !!d && d <= today();
  const chip = (w, c) => h('span', { class: 'chip' + (c ? ' ' + c : '') }, t(w)), count = (w, n) => h('div', { class: 'count' }, h('span', {}, t(w) + (n == null ? '' : ' · ' + n))), nothing = w => h('div', { class: 'say' }, t(w || 'Nothing here')), warn = w => h('div', { class: 'say warn' }, t(w));
  const row = (b, small, n, tap, id) => h(tap ? 'button' : 'div', { class: 'item', onclick: tap, id }, h('span', {}, h('b', { 'data-raw': '' }, b), [].concat(small).filter(Boolean).map(s => h('small', {}, s))), h('span', { class: 'n small' }, n || ''));
  const head = p => [h('p', { class: 'q', id: 'q', 'data-raw': '' }, p.who), p.phone && h('div', { class: 'count' }, h('span', { 'data-raw': '' }, p.phone))], raw = w => h('span', { 'data-raw': '' }, w);
  const call = p => !!p.phone && ['Call', () => { location.href = 'tel:' + String(p.phone).replace(/[^\d+]/g, ''); }, 'call'];
  const PHONE = { k: 'phone', q: 'Phone number?', hint: 'Phone', num: true, may: true, ok: Care.phoneOk, bad: 'Check this phone number' };
  /* a change that can be taken back; the same page is drawn again */
  const did = (r, again, w) => { if (!r.ok) { toast(r.why || 'Fill this first'); return; } again(); toast(w || 'Saved', () => { Stock.undo(); again(); }); };
  /* which patient: the last ones are one tap, a typed name finds the others, a new name is written with his phone */
  function who(title, then, back) {
    ask(t(title), [{ k: 'who', q: "What is the patient's name?", hint: "Patient's name", ok: Care.text, picks: () => Orders.patients().slice(0, 4).map((p, i) => [p.who, p.who, { phone: p.phone, got: true }, 'pt-' + i]) }], {}, v => {
      if (v.got) { then({ who: v.who, phone: v.phone || '' }); return; } const same = Orders.patients(v.who).filter(p => Stock.norm(p.who).includes(Stock.norm(v.who)));
      const fresh = () => ask(v.who, [PHONE], {}, x => then({ who: v.who.trim(), phone: x.phone || '' }), back);
      if (!same.length) { fresh(); return; } screen([h('p', { class: 'q', id: 'q' }, t('Which patient?')), same.slice(0, 20).map(p => row(p.who, [raw(p.phone)], '', () => then({ who: p.who, phone: p.phone || '' })))], [['Back', back, 'back']], ['New patient', fresh, 'newpt']);
    }, back);
  }

  /* ---- 1. family ---- */
  const people = () => { go('pat'); App.people(); };
  function family(p, back) {
    const again = () => family(p, back), l = Care.family(p);
    screen([head(p), count('Family', l.length), l.length ? l.map(q => row(q.who, [raw(q.phone)], '', () => book(q, again))) : nothing()], [['Back', back || home, 'back'], l.length > 0 && ['Take out of this family', () => did(Care.leave(p), again), 'leave']], ['Add family member', () => who('Family', q => did(Care.join(p, q), again), again), 'addfam']);
  }
  const KIND = { bp: ['BP', '130/80', 'Write it like 130/80'], sugar: ['Sugar', '110', 'Check this number'], weight: ['Weight', '60', 'Check this number'] }, UNIT = { bp: '', sugar: ' mg/dL', weight: ' kg' };
  function book(p, back) {
    const again = () => book(p, back), l = Care.of(p).reads.slice().reverse(), put = k => () => ask(p.who, [{ k: 'v', head: t(KIND[k][0]), q: 'How much is it now?', hint: KIND[k][1], num: k !== 'bp', ok: v => Care.readOk(k, v), bad: KIND[k][2] }], {}, v => did(Care.read(p, k, v.v), again), again);
    screen([head(p), count('Health book'), l.length ? l.slice(0, 60).map(x => h('div', { class: 'item' }, h('span', {}, h('b', {}, t(KIND[x.k][0]) + ' ', h('span', { 'data-raw': '', dir: 'ltr' }, x.v + UNIT[x.k])), h('small', {}, day(x.date))), h('button', { class: 'lite rm', 'aria-label': t('Remove'), onclick: () => did(Care.unread(p, x.at), again, 'Removed') }, '✕'))) : nothing()], [['Back', back || home, 'back'], ['BP', put('bp'), 'r-bp'], ['Sugar', put('sugar'), 'r-sugar'], ['Weight', put('weight'), 'r-weight']]);
  }
  function shotsOf(p, back) {
    const again = () => shotsOf(p, back), l = Care.of(p).shots.slice().sort((a, b) => (a.due < b.due ? -1 : 1));
    screen([head(p), count('Vaccination dates'), l.length ? l.map(s => row(s.name, [h('span', { class: 'chip' + (s.done ? ' done' : late(s.due) ? ' expired' : '') }, s.done ? t('Given') + ' ' + day(s.done) : day(s.due))], '', s.done ? null : () => shotOne(p, s, again))) : nothing('Write the names and dates from the card')], [['Back', back || home, 'back']],
      ['Add a date', () => ask(p.who, [{ k: 'name', q: 'Which vaccine is on the card?', hint: 'Vaccine name', ok: v => v.trim().length > 1 }, { k: 'due', q: 'By which day?', hint: 'DD/MM/YYYY', ok: v => !!Orders.readDay(v), bad: 'Write the day like 25/01/2027' }], {}, v => did(Care.shot(p, v.name, Orders.readDay(v.due)), again), again), 'addshot']);
  }
  const shotOne = (p, s, back) => screen([head(p), row(s.name, [h('span', { class: 'chip' + (late(s.due) ? ' expired' : '') }, day(s.due))])], [['Back', back, 'back'], call(p), ['Remove', () => did(Care.noShot(p, s.id), back, 'Removed'), 'noshot']], ['Given', () => did(Care.shotDone(p, s.id), back), 'shotdone']);
  function shots() { const l = Care.shots(); screen([count('Vaccination dates', l.length), l.length ? l.map(({ p, s }) => row(p.who, [raw(s.name), h('span', { class: 'chip' + (late(s.due) ? ' expired' : '') }, day(s.due))], '', () => shotOne(p, s, shots))) : nothing()], [['Back', home, 'back']], ['Choose patient', () => who('Vaccination dates', p => shotsOf(p, shots), shots), 'shotwho']); }

  /* ---- family papers (owner, 23 Dec 2026, 6:03 AM: "family health details, save and also collect anytime any family documents"): one list for the whole family, a paper is added on any day ---- */
  let docOf = null; /* whose papers are open: { p, back, id } ; id = pages go to this paper */
  const kindOf = d => (d.kind === 'other' && d.name) || t(Care.DOCS[d.kind]), GONE = Keep.key('chemist.docs.gone'), gone = () => { try { return JSON.parse(localStorage.getItem(GONE)) || []; } catch (e) { return []; } };
  /* pictures of a paper taken out are cleared only later, so that Undo brings the paper back whole */
  function sweep() { const l = gone(), old = l.filter(x => Date.now() - x.at > 6e5); if (!old.length) return; const used = Care.keptPics(), o = {}; old.forEach(x => { if (!used.has(x.k)) o[x.k] = null; }); try { localStorage.setItem(GONE, JSON.stringify(l.filter(x => !old.includes(x)))); } catch (e) { } if (Object.keys(o).length) Keep.putAll(o).catch(() => { }); }
  const plusDoc = () => App.plus();
  function docsOf(p, back) {
    docOf = { p, back }; const again = () => docsOf(p, back), l = Care.docs(p);
    screen([head(p), count('Family documents', l.length), l.length ? l.map(x => row(kindOf(x.d), [raw(x.p.who), day(x.d.date)], x.d.pics.length > 1 ? x.d.pics.length + ' ' + t('pages') : '', () => docOne(x.p, x.d.id, again))) : nothing('Reports, prescriptions, any paper, on any day'), h('p', { class: 'note' }, t('The photos stay on this phone only. They are not in the backup file.'))], [['Back', back || home, 'back']], ['Add a document', plusDoc, 'adddoc']);
  }
  function docOne(p, id, back) {
    const x = Care.docs(p).filter(q => q.d.id === id)[0]; if (!x) { back(); return; } docOf = { p, back, id }; const d = x.d, box = h('div', { class: 'rxpic' });
    screen([h('section', { class: 'card plain rec' }, h('h2', {}, kindOf(d)), h('p', { 'data-raw': '' }, p.who + ' · ' + day(d.date))), box], [['Back', back, 'back'], ['Remove', () => { try { localStorage.setItem(GONE, JSON.stringify([...gone(), ...d.pics.map(k => ({ k, at: Date.now() }))])); } catch (e) { } did(Care.noDoc(p, id), back, 'Removed'); }, 'nodoc']], ['Add a page', plusDoc, 'addpage']);
    (async () => { for (const k of d.pics) { const b = await Keep.get(k).catch(() => null); if (!box.isConnected) return; if (b) { const u = URL.createObjectURL(b); box.append(h('img', { src: u, alt: kindOf(d), onload: () => URL.revokeObjectURL(u) })); } else { box.append(h('p', { class: 'note' }, t('This photo is on the other phone'))); return; } } })();
  }
  async function takeDocs(files) {
    const at = docOf, l = []; let left = 0; screen([h('div', { class: 'say', id: 'keeping' }, t('Keeping the photos'))], []);
    for (const f of files) {
      if (/pdf/i.test(f.type) || /\.pdf$/i.test(f.name || '')) { try { const r = await Reader.sheets(f, 20); l.push(...r.list); left += r.left; } catch (e) { } } else { const b = await small(f); if (b) l.push(b); }
      if (!$('keeping')) return;
    }
    const back = () => (at ? (at.id ? docOne(at.p, at.id, at.back) : docsOf(at.p, at.back)) : home()); if (!l.length) { back(); toast('Could not read this photo'); return; }
    const put = async () => { const o = {}, n = Date.now().toString(36); l.forEach((b, i) => { o['doc-' + (Keep.own ? '' : 'sample-') + n + '-' + i] = b; }); try { await Keep.putAll(o); } catch (e) { toast('Not saved. The phone memory may be full.'); return null; } return Object.keys(o); }, said = () => (left ? 'Only the first 20 pages are kept' : 'Saved');
    if (at && at.id) { const k = await put(); if (k) did(Care.morePages(at.p, at.id, k), back, said()); else back(); return; }
    const kin = at ? [at.p, ...Care.family(at.p)] : [];
    const rest = p => ask(p.who, [kin.length > 1 && { k: 'w', q: 'Whose paper is it?', only: true, picks: () => kin.map((x, i) => [String(i), x.who, null, 'kin-' + i]) }, { k: 'kind', q: 'What is this paper?', only: true, picks: () => Object.keys(Care.DOCS).map(k => [k, Care.DOCS[k], null, 'dk-' + k]) }, { k: 'date', q: 'Which date is on the paper?', hint: 'DD/MM/YYYY', ok: v => v === 'today' || !!Care.paperDay(v), bad: 'Write the day like 25/01/2026', picks: () => [['today', 'Today', null, 'p-today']] }].filter(Boolean), {}, async v => {
      const q = kin.length > 1 ? kin[+v.w] : p, save = async name => { const k = await put(); if (!k) { back(); return; } const b = at ? at.back : undefined, p0 = at ? at.p : q; did(Care.doc(q, { kind: v.kind, name, date: v.date === 'today' ? today() : Care.paperDay(v.date), pics: k }), () => docsOf(p0, b), said()); };
      v.kind === 'other' ? ask(q.who, [{ k: 'n', q: 'What do you call it?', hint: 'Like discharge summary', ok: Care.text }], {}, x => save(x.n), back) : save('');
    }, back);
    at ? rest(at.p) : who('Family documents', rest, home);
  }

  /* ---- 2. safe medicine ---- */
  function allergy(p, back) {
    const again = () => allergy(p, back), l = Care.of(p).allergy;
    screen([head(p), count('Allergy', l.length), l.length ? l.map(w => h('div', { class: 'item' }, h('span', {}, h('b', { 'data-raw': '' }, w)), h('button', { class: 'lite rm', 'aria-label': t('Remove'), onclick: () => did(Care.noAllergy(p, w), again, 'Removed') }, '✕'))) : nothing(), l.length > 0 && h('p', { class: 'note' }, t('The bill will ask you before it is saved. It compares names only, so look yourself too.'))], [['Back', back || home, 'back']],
      ['Add allergy', () => ask(p.who, [{ k: 'w', q: 'Which medicine does not suit?', hint: 'Like penicillin', ok: v => Stock.norm(v).length > 2 }], {}, v => did(Care.allergy(p, v.w), again), again), 'addallergy']);
  }
  const FOOD = { after: 'After food', before: 'Before food', '': '' }, WHEN = [['m', 'Morning'], ['n', 'Afternoon'], ['e', 'Night']], amt = x => (x === .5 ? '½' : String(x));
  const lineOf = d => WHEN.filter(([k]) => d[k] > 0).map(([k, w]) => t(w) + ' ' + amt(d[k])).join(', ') + (d.food ? '. ' + t(FOOD[d.food]) : '');
  const aloud = p => [p.who, ...Care.of(p).dose.map(d => d.name + ': ' + lineOf(d))].join('. ');
  function dose(p, back) {
    const again = () => dose(p, back), l = Care.of(p).dose;
    screen([head(p), count('How to take it'), l.length ? l.map(d => row(d.name, [lineOf(d)], '', () => doseOne(p, d, again))) : nothing('Write it from the prescription')], [['Back', back || home, 'back'], l.length > 0 && ['Read aloud', () => App.read(aloud(p)), 'sayit'], l.length > 0 && App.print.can() && ['Print', () => App.print.start(slip(p), again), 'print'], l.length > 0 && ['Monthly pack', () => pack(p, again), 'topack']], ['Add medicine', () => addDose(p, again), 'adddose']);
  }
  function addDose(p, back, had) {
    const q = Orders.patients(p.who).filter(x => Orders.one(x, p))[0], got = q ? Orders.bought(q).slice(0, 4) : [];
    ask(p.who, [!had && { k: 'name', q: 'Which medicine?', hint: 'Medicine', ok: Care.text, picks: () => got.map((m, i) => [m.name, m.name, { strength: m.strength }, 'dm-' + i]) }, { k: 't', head: had && had.name, q: 'How many: morning, afternoon, night?', hint: '1-0-1', ok: v => !!Care.times(v), bad: 'Write it like 1-0-1', picks: () => ['1-0-1', '1-1-1', '1-0-0', '0-0-1'].map(x => [x, x, null, 't-' + x]) }, { k: 'food', head: had && had.name, q: 'Before or after food?', only: true, picks: () => [['after', 'After food', null, 'f-after'], ['before', 'Before food', null, 'f-before'], ['any', 'Not written', null, 'f-any']] }].filter(Boolean), had ? { name: had.name, strength: had.strength } : {}, v => did(Care.setDose(p, v), back), back);
  }
  const doseOne = (p, d, back) => screen([head(p), row(d.name, [lineOf(d)])], [['Back', back, 'back'], ['Remove', () => did(Care.noDose(p, d.name), back, 'Removed'), 'nodose']], ['Change', () => addDose(p, back, d), 'chdose']);
  /* the paper that goes home with the medicines */
  function slip(p, from, to) {
    const s = Gst.shop(), x = Care.of(p); return { key: 'dose:' + x.id + Date.now(), kind: 'dose', ref: x.id, no: day(from || today()), who: p.who, title: s.name, top: [s.addr, s.phone && t('Phone') + ' ' + s.phone, t(from ? 'Monthly pack' : 'How to take it'), p.who, from && day(from) + ' – ' + day(to)].filter(Boolean), cols: ['Medicine', 'Morning', 'Afternoon', 'Night', 'Food'].map(t), rows: x.dose.map(d => ({ name: d.name, sub: lineOf(d), qty: '', amount: '', cells: [...WHEN.map(([k]) => (d[k] ? amt(d[k]) : '–')), t(FOOD[d.food])] })), sums: [], notes: [t('Written from the prescription. Ask us if anything is not clear.')] };
  }
  App.opener.dose = ['safe', (r, only) => { const p = Care.all().filter(x => x.id === r.ref)[0]; if (!p) return false; if (!only) dose(p); }];
  function pack(p, back) {
    const DAYS = 30, again = () => pack(p, back), l = Care.need(p, DAYS), to = Orders.inDays(DAYS - 1), next = Orders.inDays(DAYS - 3);
    if (!l.length) { dose(p, back); return; } const bill = l.filter(x => x.have === null || x.have > 0).map(x => Object.assign(Stock.blank(), { name: x.d.name, strength: x.d.strength, qty: x.qty, unit: x.have === null ? 'pack' : 'loose', amount: '' }));
    screen([head(p), count('Monthly pack'), h('div', { class: 'count' }, h('span', {}, day(today()) + ' – ' + day(to))), l.map(x => row(x.d.name, [lineOf(x.d), x.have !== null && x.have < x.qty && chip(x.have ? 'Not enough in stock' : 'Not in stock', 'expired')], x.have === null ? '' : x.qty + ' ' + t('tablets')))],
      [['Back', back, 'back'], App.print.can() && ['Print', () => App.print.start(slip(p, today(), to), again), 'print'], ['Remind for the next pack', () => { let ok = true; Stock.group(() => l.forEach(x => { ok = Orders.refill(p, { name: x.d.name, strength: x.d.strength, unit: x.have === null ? 'pack' : 'loose' }, x.have === null ? 1 : x.qty, next).ok && ok; })); did({ ok }, again, 'Refill noted'); }, 'nextpack']], bill.length ? ['Make bill', () => go('bill', bill, { who: p.who, phone: p.phone }), 'mkbill'] : null);
  }
  function batch() {
    ask(t('Bad batch'), [{ k: 'b', q: 'Which batch number?', hint: 'Batch', ok: v => Stock.norm(v).length > 1 }], {}, v => gotBatch(v.b), home);
  }
  function gotBatch(b) {
    const r = Care.batch(b), again = () => gotBatch(b), known = r.people.filter(x => x.who), un = r.people.length - known.length;
    screen([h('p', { class: 'q', id: 'q', 'data-raw': '' }, b), count('Who took it', r.people.length), known.length ? known.map(x => row(x.who, [raw(x.name), day(x.date) + ' · ' + x.qty + ' ' + t(x.unit === 'loose' ? 'tablets' : 'packs')], '', () => screen([head(x), row(x.name, [raw(b), day(x.date) + ' · ' + x.no])], [['Back', again, 'back'], call(x)]))) : nothing(), un > 0 && h('div', { class: 'say' }, t('Bills without a name') + ': ' + un), r.shelf.length > 0 && [count('Still in the shop'), r.shelf.map(x => App.stockRow(x))]], [['Back', home, 'back']], ['Another batch', batch, 'batch2']);
  }

  /* ---- 4. not available ---- */
  const STATE = { wait: ['Waiting', ''], told: ['Told the patient', 'done'], pack: ['Pack it', ''], ready: ['Ready', 'done'], given: ['Given', 'done'], out: ['With the patient', ''], back: ['Came back', 'done'], booked: ['To go', ''], done: ['Done', 'done'], kept: ['Kept apart', ''], safe: ['Given for safe disposal', 'done'], off: ['Cancelled', ''] };
  const LIST = { want: ['want', 'Waiting for medicine'], ready: ['ready', 'To pack and give'], rent: ['athome', 'On rent'], home: ['athome', 'Service at home'], old: ['athome', 'Old medicines back'] };
  const stateOf = x => (Care.here(x) ? chip('It is in stock now', 'done') : chip(...STATE[x.state])), whatOf = x => x.what && (x.kind === 'rent' || x.kind === 'home' ? t(x.what) : x.what) || t('Prescription photo');
  function jobs(kind, old, q) { const l = Care.list(kind, old, q); screen([count(old ? 'Finished' : LIST[kind][1], l.length), l.length ? l.map(x => row(whatOf(x), [raw(x.who), [stateOf(x), x.due && [' ', h('span', { class: 'chip' + (!Care.over(x) && late(x.due) ? ' expired' : '') }, day(x.due))]]], x.qty, () => job(x.id))) : nothing()], [['Back', old ? () => jobs(kind) : home, 'back'], !old && Care.list(kind, true).length > 0 && ['Finished', () => jobs(kind, true), 'jobold']], old ? null : ['New', () => NEW[kind](), 'newjob']); }
  const NEXT = { wait: ['told', 'I told the patient'], pack: ['ready', 'It is ready'], ready: ['given', 'Given'], out: ['back', 'It came back'], booked: ['done', 'Done'], kept: ['safe', 'Given for safe disposal'] };
  function job(id) {
    const x = Care.get(id); if (!x) { home(); return; } const again = () => job(id), over = Care.over(x), here = Care.here(x), dl = (k, v) => v && h('div', {}, h('dt', {}, t(k)), h('dd', { 'data-raw': '' }, v)), nx = !over && NEXT[x.state], pic = h('div', { class: 'rxpic' });
    if (x.pic) Keep.get(x.pic).then(b => { if (b && pic.isConnected) { const u = URL.createObjectURL(b); pic.append(h('img', { src: u, alt: t('Prescription photo'), onload: () => URL.revokeObjectURL(u) })); } else if (pic.isConnected) pic.append(h('p', { class: 'note' }, t('This photo is on the other phone'))); }, () => { });
    const words = () => { const l = x.what ? Sale.fromText(x.what).filter(d => d.name) : []; l.forEach(d => Sale.auto(d, '', l)); return l; };
    screen([h('section', { class: 'card plain rec' }, h('h2', { 'data-raw': '' }, whatOf(x)), h('p', {}, stateOf(x), x.kind === 'home' && x.what === 'Injection' && !x.rx && [' ', chip('Prescription not seen')]), h('dl', {}, dl("Patient's name", x.who), dl('Phone', x.phone), dl('Quantity', x.qty), x.how && dl('How', t(x.how === 'home' ? 'Delivery at home' : 'Pickup at the shop')), dl('Address', x.addr), x.when && dl('Time', t(x.when)), dl(x.kind === 'rent' ? 'Return by' : 'Day', x.due && day(x.due)), dl('Number', x.no + ' · ' + day(x.date)))), x.pic && pic],
      [['Back', () => jobs(x.kind, over), 'back'], call(x), x.kind === 'home' && !x.rx && !over && ['Prescription seen', () => { Care.seen(id); again(); }, 'rxseen'], !over && (x.kind === 'ready' || here) && ['Make bill', () => { const l = words(); go('bill', l.length ? l : null, l.length ? { who: x.who, phone: x.phone } : null); }, 'mkbill'], !over && ['Cancel', () => did(Care.step(id, 'off'), () => jobs(x.kind), 'Cancelled'), 'joboff']], nx ? [nx[1], () => did(Care.step(id, nx[0]), again), 'jobnext'] : null);
  }
  const saved = (r, kind) => { if (!r.ok) { toast('Fill this first'); jobs(kind); return; } job(r.ids[0]); toast('Saved', () => { Stock.undo(); jobs(kind); }); };
  const DAY = { k: 'due', q: 'By which day?', hint: 'DD/MM/YYYY', ok: v => !!Orders.readDay(v), bad: 'Write the day like 25/01/2027' }, plus = l => () => l.map(k => [String(k), k === 0 ? 'Today' : k + ' ' + t(k === 1 ? 'day' : 'days'), null, 'd' + k]), pickOf = l => () => l.map((w, i) => [w, w, null, 'w-' + i]);
  const NEW = {
    want: () => who('Medicine not found', p => ask(p.who, [{ k: 'what', q: 'Which medicine?', hint: 'Name and strength', ok: Care.text }, { k: 'qty', q: 'How many packs?', hint: '1', num: true, ok: v => /^\d{1,3}$/.test(v) && +v > 0 }], {}, v => { let r; Stock.group(() => { r = Care.job('want', Object.assign(v, p)); const d = Object.assign(Stock.blank(), { name: v.what.trim(), qty: +v.qty }); if (r.ok && !Care.here(Care.get(r.ids[0])) && !Shortage.same(d)) Shortage.save([d]); }); saved(r, 'want'); }, () => jobs('want')), () => jobs('want')),
    ready: pic => who('Keep ready', p => ask(p.who, [!pic && { k: 'what', q: 'Which medicines?', hint: 'Dolo 650 10, Telma 40 30', ok: Care.text }, { k: 'how', q: 'Pickup or delivery?', only: true, picks: () => [['shop', 'Pickup at the shop', null, 'h-shop'], ['home', 'Delivery at home', null, 'h-home']] }].filter(Boolean), {}, v => { const end = x => saved(Care.job('ready', Object.assign(v, p, x, { pic: typeof pic === 'string' ? pic : '' })), 'ready'); v.how === 'home' ? ask(p.who, [{ k: 'addr', q: 'To which address?', hint: 'Address', ok: Care.text }], {}, end, () => jobs('ready')) : end({}); }, () => jobs('ready')), () => jobs('ready')),
    rent: () => who('On rent', p => ask(p.who, [{ k: 'what', q: 'Which item?', hint: 'Item', ok: Care.text, picks: pickOf(['Wheelchair', 'Walker', 'Oxygen machine', 'Hospital bed', 'Nebuliser']) }, Object.assign({}, DAY, { q: 'Return by which day?', picks: plus([7, 15, 30]) })], {}, v => saved(Care.job('rent', Object.assign(v, p, { due: Orders.readDay(v.due) })), 'rent'), () => jobs('rent')), () => jobs('rent')),
    home: () => who('Service at home', p => ask(p.who, [{ k: 'what', q: 'Which service?', only: true, picks: pickOf(['Injection', 'Dressing', 'BP check', 'Lab sample']) }, Object.assign({}, DAY, { q: 'On which day?', picks: plus([1, 2, 3]) }), { k: 'when', q: 'What time?', only: true, picks: () => WHEN.map(([k, w]) => [w, w, null, 'wh-' + k]) }, { k: 'addr', q: 'To which address?', hint: 'Address', ok: Care.text }], {}, v => saved(Care.job('home', Object.assign(v, p, { due: Orders.readDay(v.due) })), 'home'), () => jobs('home')), () => jobs('home')),
    old: () => who('Old medicines back', p => ask(p.who, [{ k: 'what', q: 'Which medicines came back?', hint: 'Old tablets, syrup', ok: Care.text }, { k: 'qty', q: 'How many?', hint: '5', num: true, ok: v => /^\d{1,4}$/.test(v) && +v > 0 }], {}, v => saved(Care.job('old', Object.assign(v, p)), 'old'), () => jobs('old')), () => jobs('old'))
  };
  function cheap(name) {
    if (!name) { ask(t('Lower price'), [{ k: 'm', q: 'Which medicine?', hint: 'Medicine', ok: Care.text }], {}, async v => { await App.meds(); cheap(Say.en(v.m)); }, home); return; }
    const r = Care.cheaper(name), each = v => '₹' + v.toFixed(2);
    if (!r.found) { reply('Not in the medicine list', [['Back', home, 'back'], ['Lower price', () => cheap(), 'cheap2']]); return; }
    if (Stock.norm(r.found.name) !== Stock.norm(name)) { screen([h('p', { class: 'q', id: 'q' }, t('Which medicine?')), Stock.bank(name).slice(0, 12).map(b => row(b.name, [raw([b.company, b.strength].filter(Boolean).join(' · '))], '', () => cheap(b.name)))], [['Back', home, 'back']]); return; }
    screen([h('p', { class: 'q', id: 'q', 'data-raw': '' }, r.found.name), h('div', { class: 'count' }, h('span', { 'data-raw': '' }, r.found.salt + (r.base ? ' · ' + each(r.base) : ''))), ['H', 'H1', 'X'].includes(r.found.mark) && r.list.length > 0 && warn('Ask the doctor before changing the brand'), !r.clear ? nothing('The strength is not clear in the list, so no substitutes are shown') : r.list.length ? [count('Cheaper in your shop, for one', r.list.length), r.list.slice(0, 20).map(x => row(x.b.name, [raw(x.b.company), t('In stock') + ' ' + x.x.item.qty], each(x.x.each)))] : nothing('No cheaper brand in your shop')], [['Back', home, 'back']], ['Another medicine', () => cheap(), 'cheap2']);
  }

  /* a photo made small enough to keep */
  async function small(f) { try { const m = await createImageBitmap(f, { imageOrientation: 'from-image' }), k = Math.min(1, 1600 / Math.max(m.width, m.height)), c = document.createElement('canvas'); c.width = Math.round(m.width * k); c.height = Math.round(m.height * k); c.getContext('2d').drawImage(m, 0, 0, c.width, c.height); m.close(); return await new Promise(ok => c.toBlob(ok, 'image/jpeg', .8)); } catch (e) { return null; } }
  /* ---- 5. keep ready: a prescription photo is made smaller and stays on this phone ---- */
  async function take(files) {
    const f = [...files][0]; if (!f || !/^image\//.test(f.type || 'image/')) { toast('Choose a photo'); return; }
    const b = await small(f); if (!b) { toast('Could not read this photo. Type it here.'); return; }
    const key = 'rx-' + (Keep.own ? '' : 'sample-') + Date.now().toString(36); try { await Keep.putAll({ [key]: b }); } catch (e) { toast('Not saved. The phone memory may be full.'); return; } NEW.ready(key);
  }

  /* ---- 7. emergency ---- */
  const dial = (n, w) => h('a', { class: 'sos', id: 's-' + n, href: 'tel:' + n }, h('span', { class: 'e', 'aria-hidden': 'true' }, '📞'), h('b', {}, n), h('small', {}, t(w)));

  const per = f => () => who(f[0], p => f[1](p), home), pic = (...l) => l;
  App.part({ key: 'fam', title: 'Family health details', name: 'Family health', line: 'Save family documents, any time', pics: pic('📘', '👶', '🗄️'), color: 'sky', take: takeDocs, files: true, ask: 'Patient name or phone', words: s => { go('pat'); App.people(s, s); }, options: () => { docOf = null; sweep(); return [['Family documents', per(['Family documents', docsOf]), 'docs'], ['All patients', people, 'people'], ['One family', per(['Family', family]), 'ofam'], ['BP, sugar, weight', per(['Health book', book]), 'hbook'], ['Vaccination dates', shots, 'shots']]; } }, {
    Family: 'కుటుంబం', 'Family health details': 'కుటుంబ ఆరోగ్య వివరాలు', 'Family documents': 'కుటుంబ పత్రాలు', 'Save family documents, any time': 'కుటుంబ పత్రాలు ఎప్పుడైనా దాచుకోండి', 'Add a document': 'పత్రం చేర్చండి', 'Add a page': 'పేజీ చేర్చండి', 'Reports, prescriptions, any paper, on any day': 'రిపోర్టులు, ప్రిస్క్రిప్షన్లు, ఏ పత్రమైనా, ఎప్పుడైనా', 'The photos stay on this phone only. They are not in the backup file.': 'ఫోటోలు ఈ ఫోన్‌లోనే ఉంటాయి. బ్యాకప్ ఫైల్‌లో ఉండవు.', 'Whose paper is it?': 'ఇది ఎవరి పత్రం?', 'What is this paper?': 'ఇది ఏ పత్రం?', 'Which date is on the paper?': 'పత్రం మీద ఏ తేదీ ఉంది?', 'Write the day like 25/01/2026': 'తేదీ 25/01/2026 లాగా రాయండి', 'What do you call it?': 'దీని పేరు ఏమిటి?', 'Like discharge summary': 'ఉదా: డిశ్చార్జ్ సమ్మరీ', 'Lab report': 'ల్యాబ్ రిపోర్ట్', Prescription: 'ప్రిస్క్రిప్షన్', 'Scan or X-ray': 'స్కాన్ లేదా ఎక్స్‌రే', 'Hospital paper': 'హాస్పిటల్ పత్రం', 'Insurance paper': 'ఇన్సూరెన్స్ పత్రం', 'Medical bill': 'వైద్య బిల్లు', 'Other paper': 'వేరే పత్రం', pages: 'పేజీలు', 'Only the first 20 pages are kept': 'మొదటి 20 పేజీలు మాత్రమే ఉంచాం', 'Could not read this photo': 'ఈ ఫోటో చదవలేకపోయాం', 'One family': 'ఒక కుటుంబం', 'BP, sugar, weight': 'బీపీ, షుగర్, బరువు', 'Vaccination dates': 'టీకా తేదీలు', 'Health book': 'ఆరోగ్య పుస్తకం', BP: 'బీపీ', Sugar: 'షుగర్', Weight: 'బరువు', 'How much is it now?': 'ఇప్పుడు ఎంత ఉంది?', 'Write it like 130/80': '130/80 లాగా రాయండి', 'Check this number': 'ఈ సంఖ్య చూడండి', 'Which patient?': 'ఏ రోగి?', 'New patient': 'కొత్త రోగి', 'Take out of this family': 'ఈ కుటుంబం నుంచి తీసేయండి', 'Add family member': 'కుటుంబ సభ్యుడిని చేర్చండి', 'Write the names and dates from the card': 'కార్డులోని పేర్లు, తేదీలు రాయండి', 'Add a date': 'తేదీ చేర్చండి', 'Which vaccine is on the card?': 'కార్డులో ఏ టీకా ఉంది?', 'Vaccine name': 'టీకా పేరు', 'Choose patient': 'రోగిని ఎంచుకోండి', Call: 'ఫోన్ చేయండి', Saved: 'సేవ్ అయింది'
  });
  App.part({ key: 'safe', title: 'Safe medicine', pics: pic('⚠️', '🌞', '📦'), color: 'mint', ask: 'Batch', words: s => gotBatch(s), options: () => [['Allergy', per(['Allergy', allergy]), 'allergy'], ['How to take it', per(['How to take it', dose]), 'dose'], ['Monthly pack', per(['Monthly pack', pack]), 'mpack'], ['Bad batch', batch, 'badbatch']] }, {
    'Safe medicine': 'సురక్షితమైన మందు', Allergy: 'అలర్జీ', 'How to take it': 'ఎలా వేసుకోవాలి', 'Monthly pack': 'నెల మందుల ప్యాక్', 'Bad batch': 'చెడ్డ బ్యాచ్', 'Add allergy': 'అలర్జీ చేర్చండి', 'Which medicine does not suit?': 'ఏ మందు పడదు?', 'Like penicillin': 'ఉదా: penicillin', 'The bill will ask you before it is saved. It compares names only, so look yourself too.': 'బిల్లు సేవ్ చేసే ముందు అడుగుతుంది. పేర్లు మాత్రమే పోలుస్తుంది, మీరూ చూడండి.', 'After food': 'భోజనం తర్వాత', 'Before food': 'భోజనానికి ముందు', Morning: 'ఉదయం', Afternoon: 'మధ్యాహ్నం', Night: 'రాత్రి', Food: 'భోజనం', 'Write it from the prescription': 'ప్రిస్క్రిప్షన్ చూసి రాయండి', 'Read aloud': 'చదివి వినిపించండి', 'Add medicine': 'మందు చేర్చండి', 'How many: morning, afternoon, night?': 'ఎన్ని: ఉదయం, మధ్యాహ్నం, రాత్రి?', 'Write it like 1-0-1': '1-0-1 లాగా రాయండి', 'Before or after food?': 'భోజనానికి ముందా, తర్వాతా?', 'Not written': 'రాయలేదు', 'Written from the prescription. Ask us if anything is not clear.': 'ప్రిస్క్రిప్షన్ చూసి రాసినది. అర్థం కాకపోతే మమ్మల్ని అడగండి.', 'Remind for the next pack': 'తర్వాతి ప్యాక్ గుర్తు చేయండి', 'Which batch number?': 'ఏ బ్యాచ్ నంబర్?', 'Who took it': 'ఎవరు తీసుకున్నారు', 'Bills without a name': 'పేరు లేని బిల్లులు', 'Still in the shop': 'ఇంకా షాపులో ఉన్నవి', 'Another batch': 'వేరే బ్యాచ్', 'Allergy is written for this patient. Give it?': 'ఈ రోగికి అలర్జీ రాసి ఉంది. ఇవ్వాలా?', 'Yes, give it': 'అవును, ఇవ్వండి', 'No, go back': 'వద్దు, వెనక్కి'
  });
  App.part({ key: 'want', title: 'Medicine not found', pics: pic('📝', '💎', '💰'), color: 'peach', ask: 'Medicine or patient', words: s => jobs('want', false, s), options: () => [['Waiting for medicine', () => jobs('want'), 'wants'], ['Rare drugs to order', () => { go('reg'); App.rare(); }, 'rare'], ['Lower price', () => cheap(), 'cheap']] }, {
    'Medicine not found': 'దొరకని మందు', 'Medicine or patient': 'మందు లేదా రోగి', 'Waiting for medicine': 'మందు కోసం చూస్తున్నవారు', 'Lower price': 'తక్కువ ధర', Waiting: 'వేచి ఉన్నారు', 'Told the patient': 'రోగికి చెప్పాను', 'I told the patient': 'రోగికి చెప్పాను', 'It is in stock now': 'ఇప్పుడు స్టాక్‌లో ఉంది', 'Cheaper in your shop, for one': 'మీ షాపులో తక్కువ ధర, ఒక్కటికి', 'No cheaper brand in your shop': 'మీ షాపులో తక్కువ ధర బ్రాండ్ లేదు', 'Another medicine': 'వేరే మందు', New: 'కొత్తది'
  });
  App.part({ key: 'forpt', title: 'Keep ready', pics: pic('📷', '🛵', '🧾'), color: 'mint', take, ask: 'Medicine or patient', words: s => jobs('ready', false, s), options: () => [['Prescription photo', () => App.plus(), 'rxphoto'], ['To pack and give', () => jobs('ready'), 'topackl'], ['See bills', () => { go('bill'); App.listView(); }, 'bills2']] }, {
    'Keep ready': 'సిద్ధంగా ఉంచండి', 'Prescription photo': 'ప్రిస్క్రిప్షన్ ఫోటో', 'To pack and give': 'ప్యాక్ చేసి ఇవ్వాల్సినవి', 'Pack it': 'ప్యాక్ చేయండి', Ready: 'సిద్ధం', 'It is ready': 'సిద్ధంగా ఉంది', 'Which medicines?': 'ఏ మందులు?', 'Pickup or delivery?': 'షాపులో తీసుకుంటారా, ఇంటికా?', 'Pickup at the shop': 'షాపులో తీసుకుంటారు', 'Delivery at home': 'ఇంటికి డెలివరీ', 'To which address?': 'ఏ చిరునామాకు?', How: 'ఎలా', 'This photo is on the other phone': 'ఈ ఫోటో వేరే ఫోన్‌లో ఉంది', 'Choose a photo': 'ఫోటో ఎంచుకోండి'
  });
  App.part({ key: 'athome', title: 'Care at home', pics: pic('🛏️', '💉', '♻️'), color: 'sky', ask: 'Patient name or phone', words: s => { const k = ['rent', 'home', 'old'].filter(x => Care.list(x, false, s).length)[0]; k ? jobs(k, false, s) : reply('Not found', [['Back', home, 'back']]); }, options: () => [['On rent', () => jobs('rent'), 'rent'], ['Service at home', () => jobs('home'), 'homes'], ['Old medicines back', () => jobs('old'), 'oldmed']] }, {
    'Care at home': 'ఇంట్లో సేవ', 'On rent': 'అద్దెకు ఇచ్చినవి', 'Service at home': 'ఇంటి దగ్గర సేవ', 'Old medicines back': 'పాత మందులు వాపస్', 'With the patient': 'రోగి దగ్గర ఉంది', 'Came back': 'తిరిగి వచ్చింది', 'It came back': 'తిరిగి వచ్చింది', 'To go': 'వెళ్లాలి', Done: 'అయింది', 'Kept apart': 'వేరుగా ఉంచాను', 'Given for safe disposal': 'సురక్షితంగా పారేయడానికి ఇచ్చాను', 'Which item?': 'ఏ వస్తువు?', Item: 'వస్తువు', Wheelchair: 'వీల్‌చైర్', Walker: 'వాకర్', 'Oxygen machine': 'ఆక్సిజన్ మెషీన్', 'Hospital bed': 'హాస్పిటల్ మంచం', Nebuliser: 'నెబ్యులైజర్', 'Return by which day?': 'ఏ రోజుకు తిరిగి ఇవ్వాలి?', 'Return by': 'తిరిగి ఇచ్చే రోజు', 'Which service?': 'ఏ సేవ?', Injection: 'ఇంజెక్షన్', Dressing: 'డ్రెస్సింగ్', 'BP check': 'బీపీ చెక్', 'Lab sample': 'ల్యాబ్ శాంపిల్', 'On which day?': 'ఏ రోజు?', 'What time?': 'ఏ సమయం?', Time: 'సమయం', Day: 'రోజు', 'Which medicines came back?': 'ఏ మందులు తిరిగి వచ్చాయి?', 'Old tablets, syrup': 'పాత మాత్రలు, సిరప్'
  });
  App.part({ key: 'sos', title: 'Emergency', pics: pic('📞'), color: 'peach', options: () => [], opens: () => screen([dial('108', 'Ambulance'), dial('112', 'Police, fire, any danger'), h('p', { class: 'note' }, t('The number opens in your phone. Press call there.'))], [['Back', () => App.inside('g-pat'), 'back']]) }, {
    Emergency: 'అత్యవసరం', Ambulance: 'అంబులెన్స్', 'Police, fire, any danger': 'పోలీస్, ఫైర్, ఏ ప్రమాదమైనా', 'The number opens in your phone. Press call there.': 'నంబర్ మీ ఫోన్‌లో తెరుచుకుంటుంది. అక్కడ కాల్ నొక్కండి.'
  });
  /* for one patient's own page (part-orders.js) */
  App.careOf = (p, back) => [['Family documents', () => { go('fam'); docsOf(p, () => { go('pat'); back(); }); }, 'p-docs'], ['Family', () => family(p, back), 'p-fam'], ['How to take it', () => dose(p, back), 'p-dose'], ['Allergy', () => allergy(p, back), 'p-allergy'], ['Health book', () => book(p, back), 'p-book'], ['Vaccination dates', () => shotsOf(p, back), 'p-shots']];
  /* the question on the bill */
  App.allergyAsk = (al, sig) => ({ k: 'alg', head: al.map(x => x.word + ' → ' + x.name).join(', '), q: 'Allergy is written for this patient. Give it?', only: true, picks: () => [['no', 'No, go back', null, 'alg-no'], [sig, 'Yes, give it', null, 'alg-yes']] });
}
