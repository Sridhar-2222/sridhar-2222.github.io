/* Expenses and Random bills in the Stock and expenses box (owner, 23 Dec 2026, 9:23 AM: "Can we add expenses into that? ... easy and important tool for the chemist to keep a record in one's place ... random, stock position which is unclear, and take use of it later"). Rules in rand.js */
{
  const { h, t, rs, day, screen, ask, toast, go } = App, $ = id => document.getElementById(id), home = () => App.home();
  const NAME = { quick: 'Quick bill', buy: 'Bought', sale: 'Sold', stock: 'Stock not clear', expense: 'Expense', unpaid: 'Unpaid bill', credit: 'Customer credit', other: 'Something else' }, EMOK = { buy: 'g-buy', sale: 'g-sold', stock: 'g-shop', expense: 'expense', unpaid: 'unpaid', credit: 'kcredit', other: 'kother' };
  const BY = { k: 'by', q: 'Paid by?', only: true, picks: () => [['cash', 'Cash'], ['upi', 'UPI']] }, tag = k => h('b', { class: 'tag t' + Rand.letter(k), 'data-raw': '' }, Rand.letter(k)), bare = title => () => { queueMicrotask(() => { if (!$('main').childElementCount && document.body.classList.contains('work') && App.where()[1] === title) (title === 'Expenses' ? spent : page)(); }); return []; };
  const leave = p => () => (p.from ? App.inside(p.from.key) : App.plain());
  let doing = null; /* an entry he is completing in its own page */

  /* ---- Random bills: the store box ---- */
  const chip = x => h('span', { class: 'chip' + (Rand.waits(x) ? '' : ' done') }, t(x.kind === 'credit' ? (Rand.waits(x) ? 'Not received yet' : 'Money received') : x.kind === 'unpaid' ? (x.state === 'check' ? 'Not paid yet' : 'Paid') : x.state === 'check' ? 'To check' : 'Done'));
  const row = x => h('button', { class: 'item', 'data-id': x.id, onclick: () => show(x.id) }, h('span', {}, h('b', {}, tag(x.kind), raw(x.kind === 'quick' ? x.lines.map(l => l.name).slice(0, 3).join(', ') : x.who || x.text || t('Photo'))), h('small', {}, [t(NAME[x.kind]), day(x.date), x.no].filter(Boolean).join(' · ')), h('small', {}, chip(x), x.pic && ' 📷')), h('span', { class: 'n small' }, x.amount ? rs(x.kind === 'credit' && Rand.waits(x) ? Rand.left(x) : x.amount) : ''));
  const raw = s => h('span', { 'data-raw': '' }, s);
  function page(q) {
    const l = Rand.list(typeof q === 'string' ? q : ''), T = typeof q === 'string' ? [] : Rand.temps(), w = l.filter(Rand.waits), d = l.filter(x => !Rand.waits(x));
    screen([!l.length && !T.length && [h('p', { class: 'q', id: 'q' }, t('What do you want to keep?')), h('div', { class: 'say' }, t('Any bill, expense, credit or note. Type it, say it, or take a photo with +'))],
      T.length > 0 && [h('div', { class: 'count' }, h('span', {}, t('Temporary items, purchase bill not entered') + ' · ' + T.length)), T.slice(0, 100).map(x => h(x.item ? 'button' : 'div', { class: 'item tmp', onclick: x.item ? () => match(x) : null }, h('span', {}, h('b', {}, tag('sale'), raw(x.line.name)), h('small', {}, [x.line.qty + ' ' + t(x.line.unit === 'loose' ? 'tab' : x.line.qty === 1 ? 'pack' : 'packs'), x.sale.no, day(x.sale.date)].filter(Boolean).join(' · ')), h('small', {}, h('span', { class: 'chip' + (x.item ? ' done' : '') }, t(x.item ? 'Its purchase bill has come' : 'Waiting for its purchase bill'))))))],
      w.length > 0 && [h('div', { class: 'count' }, h('span', {}, t('To check') + ' · ' + w.length)), w.slice(0, 200).map(row)], d.length > 0 && [h('div', { class: 'count' }, h('span', {}, t('Done') + ' · ' + d.length)), d.slice(0, 200).map(row)]], [['Back', leave(R), 'back']]);
  }
  function match(x) {
    const it = x.item; screen([h('p', { class: 'q', id: 'q' }, t('Take it out of this stock?')), h('div', { class: 'what' }, h('div', {}, h('b', { 'data-raw': '' }, x.line.name), h('span', {}, [t('Batch') + ' ' + (it.batch || '–'), it.exp && t('Exp') + ' ' + Stock.showExp(it.exp), t('Bill') + ' ' + (x.sale.no || '')].filter(Boolean).join(' · '))))], [['Back', page, 'back']], ['Yes, take it out', () => { const r = Rand.meet(x.sale.id, x.i); page(); toast(r.ok ? 'Stock and bill are matched' : 'Could not save. Try again.', r.ok && (() => { Stock.undo(); page(); })); }, 'meetok']);
  }
  /* he typed, said or photographed something: one tap says what it is */
  function what(o, id) {
    const pic = h('div', { class: 'shots one' }); if (o.pic) picture(o.pic, pic);
    screen([h('p', { class: 'q', id: 'q' }, t('What is it?')), (o.text || o.amount) && h('div', { class: 'what' }, h('div', {}, h('b', { 'data-raw': '' }, [o.text, o.amount && rs(o.amount)].filter(Boolean).join(' · ')))), o.pic && pic,
      h('div', { class: 'boxes', id: 'prboxes' }, ['buy', 'sale', 'stock', 'expense', 'unpaid', 'credit', 'other'].map(k => h('button', { type: 'button', class: 'opt', id: 'k-' + k, onclick: () => keep(Object.assign({}, o, { kind: k }), id) }, tag(k), App.emo(EMOK[k]), h('span', {}, t(NAME[k])))))], [['Back', page, 'back']]);
  }
  const TXT = { k: 'text', q: 'What is this bill for?', hint: 'Electricity, rent, tea', ok: v => /[^\s\d]{2}/.test(v), bad: 'Fill this first' }, AMT = { k: 'amount', q: 'How much?', hint: '₹', num: true, ok: v => !!Rand.money(v), bad: 'Fill this first' };
  const kept = (r, w) => { if (!r.ok) { toast('Could not save. Try again.'); return; } page(); toast(w, () => { Stock.undo(); page(); }); };
  function keep(o, id) {
    const put = v => { const x = Object.assign({}, o, v, { amount: Rand.money(v.amount == null ? o.amount : v.amount) || '' }); kept(id ? Rand.edit(id, { kind: x.kind, text: x.text || '', who: x.who || '', amount: x.amount }) : Rand.add(x), 'Kept in Random bills'); };
    if (o.kind === 'expense') { ask(t('Expense'), [!o.text && TXT, !o.amount && AMT, BY].filter(Boolean), { text: o.text, amount: o.amount }, v => { const r = Rand.expense(Object.assign({}, o, v), v.by, id); kept(r, 'Kept in Expenses'); }, page); return; }
    if (o.kind === 'credit' && (o.who || o.text) && o.amount) { put({ who: o.who || o.text, text: '' }); return; }
    if (o.kind === 'credit') { ask(t('Customer credit'), [!(o.who || o.text) && { k: 'who', q: 'Which customer?', hint: "Customer's name", ok: v => /[^\s\d]{2}/.test(v), bad: 'Fill this first' }, !o.amount && AMT].filter(Boolean), { who: o.who || o.text, amount: o.amount }, v => put({ who: v.who, text: '', amount: v.amount }), page); return; }
    if (o.kind === 'unpaid') { const qs = [!o.text && TXT, !o.amount && AMT].filter(Boolean); if (qs.length) { ask(t('Unpaid bill'), qs, { text: o.text, amount: o.amount }, put, page); return; } }
    put({});
  }
  async function picture(k, el) { let b = null; try { b = await Keep.get(k); } catch (e) { } if (!b || !el.isConnected && !document.body.contains(el)) await new Promise(r => setTimeout(r, 60)); if (!b) return; const u = URL.createObjectURL(b); el.replaceChildren(h('button', { 'aria-label': t('Make photo bigger'), onclick: e => e.currentTarget.classList.toggle('big') }, h('img', { src: u, alt: t('Your photo') }))); }
  /* a photo is made smaller and kept on this phone */
  async function small(f) { try { const b = await createImageBitmap(f, { imageOrientation: 'from-image' }), k = Math.min(1, 1800 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); b.close(); return await new Promise(ok => c.toBlob(x => ok(x || f), 'image/jpeg', .84)); } catch (e) { return f; } }
  async function take(files) {
    const l = []; for (const f of files.slice(0, 20)) { const k = 'rb-' + (Keep.own ? '' : 'sample-') + Date.now().toString(36) + l.length; try { await Keep.putAll({ [k]: await small(f) }); l.push(k); } catch (e) { toast('Not saved. The phone memory may be full.'); return; } }
    if (l.length === 1) { what({ pic: l[0] }); return; } Stock.group(() => l.forEach(k => Rand.add({ kind: 'other', pic: k }))); page(); toast(l.length + ' ' + t('photos kept'), () => { Stock.undo(); page(); });
  }
  const WHERE = { buy: 'buy', sale: 'mkb', stock: 'stock' };
  async function complete(x) { const b = x.pic ? await Keep.get(x.pic).catch(() => null) : null; doing = { id: x.id, keys: { buy: ['buy'], sale: ['mkb', 'bill', 'sale'], stock: ['stock'] }[x.kind] }; go(WHERE[x.kind]); if (b) App.photos([new File([b], 'photo.jpg', { type: b.type || 'image/jpeg' })]); else toast([x.text, x.amount && rs(x.amount)].filter(Boolean).join(' · '), null, 9000); }
  /* the page where he completed it has saved: the entry is done by itself */
  App.saved = (key, r) => { if (doing && doing.keys.includes(key)) { Rand.done(doing.id, r.ids && r.ids[0]); doing = null; } };
  function show(id) {
    const x = Rand.get(id); if (x.kind === 'quick') { App.quickShow(id); return; } const w = Rand.waits(x), pic = h('div', { class: 'shots one' }); if (x.pic) picture(x.pic, pic);
    const main = !w ? null : WHERE[x.kind] ? ['Complete it now', () => complete(x), 'complete'] : x.kind === 'unpaid' ? ['I paid', () => ask(x.text, [BY], {}, v => kept(Rand.expense(x, v.by, id), 'Kept in Expenses'), () => show(id)), 'ipaid'] : x.kind === 'credit' ? ['Money received', () => App.settle('in', Acc.due('in').filter(d => d.ref === id)[0], () => show(id)), 'gotit'] : ['Done', () => { Rand.done(id); page(); }, 'randone'];
    screen([h('section', { class: 'card plain rec' }, h('h2', {}, tag(x.kind), raw(x.who || x.text || t('Photo'))), h('p', { class: 'sum' }, x.amount ? rs(x.amount) : ''), h('p', {}, [t(NAME[x.kind]), day(x.date)].join(' · ')), h('p', {}, chip(x), x.kind === 'credit' && w && Rand.left(x) < x.amount && ' ' + t('Still due') + ': ' + rs(Rand.left(x)))), x.pic && pic], [['Back', page, 'back'], w && x.kind !== 'credit' && ['What is it?', () => what(x, id), 'whatis'], w && WHERE[x.kind] && ['Done', () => { Rand.done(id); page(); }, 'randone'], !(x.kind === 'expense' || (x.kind === 'unpaid' && !w)) && ['Remove', () => { Rand.off(id); page(); toast('Removed', () => { Stock.undo(); page(); }); }, 'randoff']], main);
  }
  const R = { key: 'rand', title: 'Random bills', color: 'purple', ask: 'Current bill 1200', take, files: false, options: bare('Random bills'), words: s => { const o = Rand.split(Say.digits(s)); o.text = o.text && o.text[0].toUpperCase() + o.text.slice(1); what(o); } };
  App.part(R, { 'Random bills': 'ఇతర బిల్లులు', 'Stock not clear': 'స్టాక్ స్పష్టంగా లేదు', 'Unpaid bill': 'కట్టని బిల్లు', 'Customer credit': 'కస్టమర్ అప్పు', 'Something else': 'మరొకటి', 'Not received yet': 'ఇంకా రాలేదు', 'Not paid yet': 'ఇంకా కట్టలేదు', 'What do you want to keep?': 'ఏం దాచుకోవాలి?', 'Any bill, expense, credit or note. Type it, say it, or take a photo with +': 'ఏ బిల్లు అయినా, ఖర్చు, అప్పు, నోట్. టైప్ చేయండి, చెప్పండి, లేదా + తో ఫోటో తీయండి', 'Temporary items, purchase bill not entered': 'తాత్కాలిక మందులు, కొనుగోలు బిల్లు రాయలేదు', 'Its purchase bill has come': 'కొనుగోలు బిల్లు వచ్చింది', 'Waiting for its purchase bill': 'కొనుగోలు బిల్లు కోసం వేచి ఉంది', 'Take it out of this stock?': 'ఈ స్టాక్ నుండి తీయాలా?', 'Yes, take it out': 'అవును, తీయండి', 'Stock and bill are matched': 'స్టాక్, బిల్లు సరిపోయాయి', 'What is it?': 'ఇది ఏమిటి?', 'What is this bill for?': 'ఈ బిల్లు దేనికి?', 'Electricity, rent, tea': 'కరెంటు, అద్దె, టీ', 'Kept in Random bills': 'ఇతర బిల్లుల్లో ఉంచాను', 'Kept in Expenses': 'ఖర్చుల్లో ఉంచాను', 'Which customer?': 'ఏ కస్టమర్?', 'photos kept': 'ఫోటోలు ఉంచాను', 'Complete it now': 'ఇప్పుడు పూర్తి చేయండి', 'Still due': 'ఇంకా రావాలి', 'Current bill 1200': 'కరెంటు బిల్లు 1200', Photo: 'ఫోటో' });

  /* ---- Expenses: this month's, and one line to add ---- */
  function spent() {
    const T = Sale.today(), l = Stock.book('pays').filter(p => p.kind === 'expense' && p.date.slice(0, 7) === T.slice(0, 7) && !p.off).sort((a, b) => (a.at < b.at ? 1 : -1)); const add = () => App.expense(null, after);
    screen([h('div', { class: 'count' }, h('span', {}, t('This month') + ' · ' + l.length), h('b', {}, rs(l.reduce((a, p) => a + p.amount, 0)))), l.length ? l.map(p => h('button', { class: 'item', 'data-id': p.id, onclick: () => App.onePay(p.id, spent) }, h('span', {}, h('b', {}, tag('expense'), raw(p.what)), h('small', {}, [day(p.date), t(p.by === 'upi' ? 'UPI' : 'Cash')].join(' · '))), h('span', { class: 'n small' }, rs(p.amount)))) : h('div', { class: 'say' }, t('Type or say it: tea 40'))], [['Back', leave(X), 'back']], ['Add expense', add, 'addx']);
  }
  const after = (w, r) => { spent(); toast(w, () => { Stock.undo(); spent(); }); };
  const X = { key: 'xpn', title: 'Expenses', color: 'peach', ask: 'Tea 40', options: bare('Expenses'), words: s => { const o = Rand.split(Say.digits(s)); App.expense({ what: /[^\s\d]{2}/.test(o.text) ? o.text : '', amount: o.amount || '' }, after); } };
  App.part(X, { 'Type or say it: tea 40': 'టైప్ చేయండి లేదా చెప్పండి: టీ 40', 'Tea 40': 'టీ 40', 'Stock and expenses': 'స్టాక్, ఖర్చులు' });
}
