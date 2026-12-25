/* Function 10: Orders and Patient support */
{
  const { h, t, day, screen, reply, home, ask, undoSave, toast, go } = App;
  const done = (w, more) => reply(w, [['Undo', undoSave, 'undo'], ...more]);
  const how = (q, u) => q + ' ' + t(u === 'loose' ? (q === 1 ? 'tablet' : 'tablets') : q === 1 ? 'pack' : 'packs');
  const line = (name, small, n, tap, on) => h(tap ? 'button' : 'div', { class: 'item', onclick: tap, 'aria-pressed': on == null ? null : String(on) }, h('span', {}, h('b', {}, name), [].concat(small).filter(Boolean).map(s => h('small', {}, s))), h('span', { class: 'n' }, n));
  const nothing = () => h('div', { class: 'say' }, t('Nothing here'));

  /* ---- orders ---- */
  const STATE = { sent: 'Waiting for the answer', full: 'All will come', short: 'Less will come', none: 'Not available', cancelled: 'Cancelled' };
  const opts = () => { const k = Orders.list('', true).length; return [['New order', fresh, 'neworder'], ['Open orders' + '', () => orders(true), 'openorders'], ['Old orders', () => orders(false), 'oldorders'], ...(App.links ? App.links.box() : [])].map(o => (o[2] === 'openorders' && k ? [t('Open orders') + ' (' + k + ')', o[1], o[2]] : o)); };
  const chip = o => h('span', { class: 'chip' + (Orders.reply(o) === 'full' ? ' done' : Orders.reply(o) === 'none' ? ' expired' : '') }, t(STATE[Orders.reply(o)]));
  function orders(isOpen, q, said) { const l = Orders.list(q, isOpen); screen([said && h('div', { class: 'me' }, said), h('div', { class: 'count' }, h('span', {}, t(isOpen == null ? 'Orders to distributor' : isOpen ? 'Open orders' : 'Old orders') + ' · ' + l.length)), l.length ? l.map(o => line(o.who, [o.no + ' · ' + day(o.date), chip(o)], String(o.lines.length), () => one(o.id))) : nothing()], opts()); }
  function fresh() {
    const all = Orders.wanted(), l = all.filter(s => s.left > 0); if (!l.length) { reply(all.length ? 'All shortages are already ordered' : 'Shortage list is empty', [['Shortage', () => go('short'), 'toshortlist'], ...opts().slice(1)]); return; }
    ask(t('New order'), [{ k: 'who', q: 'To which distributor?', hint: "Distributor's name", ok: v => /[^\s\d]{2}/.test(v), picks: () => Orders.distributors().map(w => [w, w]) }], {}, v => pick(v.who, l.map(s => ({ name: s.name, strength: s.strength, qty: s.left, on: true }))), home);
  }
  App.orderTo = who => { const l = Orders.wanted().filter(s => s.left > 0); if (!l.length) { fresh(); return; } pick(who, l.map(s => ({ name: s.name, strength: s.strength, qty: s.left, on: true }))); };
  function pick(who, l) {
    const n = l.filter(x => x.on).length;
    screen([h('p', { class: 'q', id: 'q' }, who), l.map(x => line((x.on ? '✓ ' : '') + x.name, x.strength, String(x.qty), () => { x.on = !x.on; pick(who, l); }, x.on))], [['Cancel', home, 'cancel']], ['Send order', () => { const r = Orders.send(who, l.filter(x => x.on)); if (!r.ok) { toast('Choose at least one medicine'); return; } done([who + ': ' + t('order sent'), n + ' ' + t(n === 1 ? 'medicine' : 'medicines'), Keep.own ? 'Nothing was sent. Print it, or give the PDF.' : 'Sample only. No message went out.'], [...paperOf(r.ids[0]), ...opts()]); }, 'sendorder']);
  }
  /* the order on paper: his shop's name, the medicines and how many. No price, no patient */
  const slip = o => { const s = Gst.shop(); return { key: 'ord:' + o.id, kind: 'ord', ref: o.id, no: o.no, who: o.who, title: s.name, top: [s.addr, s.phone && t('Phone') + ' ' + s.phone, s.dl && 'DL ' + s.dl, t('Order') + ' ' + o.no + ' · ' + day(o.date), o.who].filter(Boolean), cols: ['Medicine', 'Strength', 'Quantity'].map(t), rows: o.lines.map(l => ({ name: l.name, sub: l.strength || '', qty: String(l.qty), amount: '', cells: [l.strength || '', l.qty] })), sums: [[t('Medicines'), String(o.lines.length), true]] }; };
  /* the same as plain words, for a message he sends himself. Not to WhatsApp: the owner's rule for orders and bills, 21 Nov 2026 */
  const slipText = o => { const d = slip(o); return [d.title, ...d.top, '', ...o.lines.map((l, i) => (i + 1) + '. ' + [l.name, l.strength && !new RegExp('\\b' + parseFloat(l.strength) + '\\b').test(l.name) && l.strength].filter(Boolean).join(', ') + ' - ' + l.qty)].join('\n'); };
  const paperOf = id => { if (!App.print || !App.print.can() || !Orders.get(id)) return []; const d = slip(Orders.get(id)), back = () => one(id); return [['Print', () => App.print.start(d, back), 'print'], ['Download PDF', () => App.print.pdf(d, back), 'opdf'], App.print.send && ['Send PDF', () => App.print.send(d, back), 'osend'], ...App.wordsOut(slipText(Orders.get(id)))].filter(Boolean); };
  /* words to another person by his own phone: its message page, or in the Android app its share list without WhatsApp (owner, 23 Dec 2026, 7:30 PM: WhatsApp only for login, everything else in the app). A web page can't leave WhatsApp out of the share list, so there is no Share button there. Nothing goes by itself */
  const byApp = text => Phone.words(text, true).catch(e => { if (e.name !== 'AbortError') toast('It did not work'); });
  App.wordsOut = text => (!App.print || !App.print.can() ? [] : [window.Phone && ['Share', () => byApp(text), 'wshare'], ['SMS', () => { const a = h('a', { href: 'sms:?body=' + encodeURIComponent(text) }); document.body.append(a); a.click(); a.remove(); }, 'wsms']].filter(Boolean));
  App.opener.ord = ['order', (r, only) => { if (!Orders.get(r.ref)) return false; if (!only) one(r.ref); }];
  function one(id) {
    const o = Orders.get(id), st = Orders.reply(o), live = Orders.open(o);
    screen([h('p', { class: 'q', id: 'q' }, o.who), h('div', { class: 'count' }, h('span', {}, o.no + ' · ' + day(o.date)), chip(o)), o.lines.map(l => line(l.name, [l.strength, l.got !== null && l.got < l.qty && h('span', { class: 'chip' }, t('Short by') + ' ' + (l.qty - l.got))], l.got === null ? String(l.qty) : l.got + ' / ' + l.qty))],
      [['Back', () => orders(live), 'back'], ...(live ? paperOf(id) : []), live && ['Cancel order', () => { Orders.finish(id, 'cancelled'); done([o.who + ': ' + t('Cancelled')], opts()); }, 'cancelorder'], live && o.state === 'answered' && ['Change the answer', () => supply(o), 'answer']],
      !live ? null : o.state === 'sent' ? ['Write the answer', () => supply(o), 'answer'] : st === 'none' ? ['Close', () => { Orders.finish(id, 'closed'); done([o.who + ': ' + t('closed'), 'These stay in the shortage list'], opts()); }, 'got'] : ['Medicines came', () => { Orders.finish(id, 'closed'); done([o.who + ': ' + t('closed'), 'Now add the purchase bill'], [['Purchase', () => go('buy'), 'tobuy'], ...opts()]); }, 'got']);
  }
  function supply(o) { ask(o.who, o.lines.map((l, i) => ({ k: 'l' + i, head: l.name, q: 'How many will come?', hint: String(l.qty), num: true, ok: v => /^\d+$/.test(v) && +v <= l.qty, bad: 'More than you asked for', picks: () => [[String(l.qty), t('All') + ' ' + l.qty, null, 'all-' + i], ['0', 'None', null, 'none-' + i]] })), Object.assign({}, ...o.lines.map((l, i) => ({ ['l' + i]: l.got === null ? '' : l.got }))), v => { const r = Orders.answer(o.id, o.lines.map((l, i) => v['l' + i])); if (r.ok) one(o.id); else toast('Fill this first'); }, () => one(o.id)); }
  App.part({ key: 'order', title: 'Send to distributor', also: 'Orders', color: 'mint', ask: 'Distributor or medicine', options: opts, words: s => orders(null, s, s) }, {
    Orders: 'ఆర్డర్లు', 'Send to distributor': 'డిస్ట్రిబ్యూటర్‌కు పంపండి', 'Orders to distributor': 'డిస్ట్రిబ్యూటర్‌కు ఆర్డర్లు', 'Distributor or medicine': 'డిస్ట్రిబ్యూటర్ లేదా మందు', 'New order': 'కొత్త ఆర్డర్', 'Open orders': 'నడుస్తున్న ఆర్డర్లు', 'Old orders': 'పాత ఆర్డర్లు', 'Waiting for the answer': 'జవాబు రావాలి', 'All will come': 'అన్నీ వస్తాయి', 'Less will come': 'తక్కువ వస్తాయి', 'Not available': 'లేవు', 'Shortage list is empty': 'కొరత జాబితా ఖాళీగా ఉంది', 'All shortages are already ordered': 'కొరత మందులన్నీ ఆర్డర్ చేశారు', 'To which distributor?': 'ఏ డిస్ట్రిబ్యూటర్‌కు?', "Distributor's name": 'డిస్ట్రిబ్యూటర్ పేరు', 'Send order': 'ఆర్డర్ పంపండి', 'Choose at least one medicine': 'ఒక్క మందైనా ఎంచుకోండి', 'order sent': 'ఆర్డర్ పంపాను', 'Sample only. No message went out.': 'నమూనా మాత్రమే. ఎవరికీ సందేశం వెళ్లలేదు.', 'Short by': 'తక్కువ', 'Cancel order': 'ఆర్డర్ రద్దు', 'Write the answer': 'జవాబు రాయండి', 'Change the answer': 'జవాబు మార్చండి', 'Medicines came': 'మందులు వచ్చాయి', closed: 'ముగిసింది', 'Now add the purchase bill': 'ఇప్పుడు కొనుగోలు బిల్లు చేర్చండి', 'These stay in the shortage list': 'ఇవి కొరత జాబితాలో ఉంటాయి', 'How many will come?': 'ఎన్ని వస్తాయి?', 'More than you asked for': 'మీరు అడిగినదానికన్నా ఎక్కువ', All: 'అన్నీ', None: 'లేవు'
  });

  /* ---- patients and refills ---- */
  const late = x => x.due <= Sale.today(), popts = () => { const k = Orders.due().length; return [[t('Refills') + (k ? ' (' + k + ')' : ''), refills, 'refills']]; };
  const fillRow = x => line(x.who, [x.name + ' · ' + how(x.qty, x.unit), h('span', { class: 'chip' + (late(x) ? ' expired' : '') }, day(x.due))], '', () => fill(x));
  function refills() { const l = Orders.due(); screen([h('div', { class: 'count' }, h('span', {}, t('Refills') + ' · ' + l.length)), l.length ? l.map(fillRow) : nothing()], [['Back', () => people(), 'back']]); }
  function people(q, said, most = 80) {
    const l = Orders.patients(q); if (q && !l.length) { reply(['Not found', 'A patient comes here from his first bill'], popts(), said); return; }
    screen([said && h('div', { class: 'me' }, said), h('div', { class: 'count' }, h('span', {}, t('Patients') + ' · ' + l.length)), l.length ? l.slice(0, most).map(p => line(p.who, [p.phone, p.last && t('Last bill') + ' ' + day(p.last)], String(p.bills.length), () => person(p))) : nothing(), l.length > most && h('button', { class: 'lite', id: 'moresubs', onclick: () => { const y = scrollY; people(q, said, most + 80); scrollTo(0, y); } }, App.pic('moresubs'), t('Show more'))], popts());
  }
  function person(p0) {
    const p = (p0.bills ? p0 : Orders.patients(p0.who).filter(x => Orders.one(x, p0))[0]) || Object.assign({ bills: [] }, p0), f = Orders.due().filter(x => Orders.one(x, p));
    screen([h('p', { class: 'q', id: 'q' }, p.who), p.phone && h('div', { class: 'count' }, h('span', {}, p.phone)), f.map(fillRow), p.bills.length > 0 && h('div', { class: 'count' }, h('span', {}, t('Tap a medicine to note a refill'))), Orders.bought(p).map(m => line(m.name, [m.strength, how(m.qty, m.unit) + ' · ' + day(m.date)], '', () => note(p, m)))], [['Back', () => people(), 'back'], ['Edit', () => App.editPatient(p, q => person({ who: q.who, phone: q.phone })), 'edit'], ...App.careOf(p, () => person(p)), ...popts().slice(0, 1)]);
  }
  App.people = people;
  function note(p, m) {
    ask(p.who + ': ' + m.name, [{ k: 'qty', q: m.unit === 'loose' ? 'How many tablets next time?' : 'How many packs next time?', hint: String(m.qty), num: true, ok: v => /^\d+$/.test(v) && +v > 0 }, { k: 'due', q: 'By which day?', hint: 'DD/MM/YYYY', ok: v => !!Orders.readDay(v), bad: 'Write the day like 25/01/2027', picks: () => [10, 15, 30].map(k => [String(k), k + ' ' + t('days'), null, 'd' + k]) }], { qty: m.qty }, v => { const d = Orders.readDay(v.due), r = Orders.refill(p, m, v.qty, d); if (r.ok) done([p.who + ': ' + m.name, how(+v.qty, m.unit) + ' · ' + day(d), 'Refill noted'], popts()); }, () => person(p));
  }
  function fill(x) {
    const have = Shortage.inStock(x);
    screen([h('p', { class: 'q', id: 'q' }, x.who), line(x.name, [x.strength, how(x.qty, x.unit), t('In stock') + ': ' + have, h('span', { class: 'chip' + (late(x) ? ' expired' : '') }, day(x.due))], '')],
      [['Back', refills, 'back'], ['Edit', () => App.editFill(x, () => fill(Orders.refills().filter(y => y.id === x.id)[0] || x)), 'edit'], ['Not needed', () => { Orders.settle(x.id, 'dropped'); done([x.who + ': ' + x.name, 'closed'], popts()); }, 'drop'], ['Already given', () => { Orders.settle(x.id, 'given'); done([x.who + ': ' + x.name, 'closed'], popts()); }, 'given']],
      have > 0 ? ['Make bill', () => go('bill', [Object.assign(Stock.blank(), { name: x.name, strength: x.strength, qty: x.qty, unit: x.unit, amount: '' })], { who: x.who, phone: x.phone }), 'mkbill'] : ['Add to shortage', () => { const u = Shortage.same(x); if (!u) Shortage.save([Object.assign(Stock.blank(), { name: x.name, strength: x.strength, qty: x.unit === 'loose' ? 1 : x.qty })]); reply([x.name + ': ' + t(u ? 'already on the shortage list' : 'added to shortage')], popts()); }, 'toshort2']);
  }
  App.part({ key: 'pat', title: 'All patients', also: 'Patients', pics: ['👥', '🔔'], color: 'sky', ask: 'Patient name or phone', options: popts, opens: () => people(), words: s => people(s, s) }, {
    Patients: 'రోగులు', 'Patient name or phone': 'రోగి పేరు లేదా ఫోన్', Refills: 'మళ్లీ ఇవ్వాల్సినవి', 'All patients': 'అందరు రోగులు', 'Last bill': 'చివరి బిల్లు', 'A patient comes here from his first bill': 'మొదటి బిల్లు తర్వాత రోగి ఇక్కడ కనిపిస్తారు', 'Tap a medicine to note a refill': 'మళ్లీ ఇవ్వడానికి మందు నొక్కండి', 'How many tablets next time?': 'తర్వాత ఎన్ని మాత్రలు?', 'How many packs next time?': 'తర్వాత ఎన్ని ప్యాక్‌లు?', 'By which day?': 'ఏ రోజుకు?', 'Write the day like 25/01/2027': 'రోజు ఇలా రాయండి: 25/01/2027', days: 'రోజులు', 'Refill noted': 'రాసుకున్నాను', 'Not needed': 'అవసరం లేదు', 'Already given': 'ఇచ్చేశాను', 'Make bill': 'బిల్లు చేయండి', 'already on the shortage list': 'కొరత జాబితాలో ఉంది'
  });
}
