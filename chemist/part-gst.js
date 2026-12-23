/* GST: shop details, each medicine's HSN and rate (rules in gst.js). The bill itself is in part-bill.js. Not checked by an accountant yet. */
{
  const { h, t, day, screen, reply, home, ask, toast, undoSave } = App;
  const KIND = { regular: 'GST registered', composition: 'Composition shop', none: 'Not registered' }, today = () => Sale.today(), text = v => /[^\s\d]{2}/.test(v || '');
  /* a state by its name or number; the shop's own and the neighbours are one tap */
  App.askState = q => ({ k: 'pos', q, hint: 'State', ok: v => !!Gst.stateOf(v), bad: 'Type the state name', picks: () => [...new Set([Gst.shop().state, '36', '37'])].map(c => [c, Gst.STATES[c], null, 'st-' + c]) });
  const opts = () => [['GST of the month', () => month(), 'gmonth'], ['Purchase GST to check', () => waiting(), 'gbuy'], ['Shop details', () => shop(), 'gshop'], ['Tax to check', () => check(), 'gask']];
  const dl = (a, b) => b && h('div', {}, h('dt', {}, t(a)), h('dd', { 'data-raw': '' }, b));
  /* ---- the shop ---- */
  function shop(w) {
    const s = Gst.shop();
    screen([w && h('div', { class: 'say' }, t(w)), h('section', { class: 'card plain rec' }, h('h2', { 'data-raw': '' }, s.name), h('dl', {}, dl('Address', s.addr), s.kind !== 'none' && dl('GST', t(KIND[s.kind])), s.kind !== 'none' && dl('GST number', s.gstin), s.kind !== 'none' && dl('State', Gst.STATES[s.state] + ' (' + s.state + ')'), dl('Drug licence', s.dl), dl('Phone', s.phone), dl('Terms', s.terms), dl('Next bill number', s.pre + '/' + Gst.fy(today()) + '/…')))], [w && ['Undo', () => { undoSave(); }, 'undo'], ['Close', home, 'close'], [s.kind === 'none' ? 'Add GST number' : 'Change GST', reg, 'greg']], ['Change', change, 'gchange']);
  }
  const put = (v, w) => { const r = Gst.setShop(v); if (!r.ok) { toast(r.why); shop(); return; } shop(w || 'Shop details saved'); };
  function change() {
    ask(t('Shop details'), [{ k: 'name', q: 'What is the shop name?', hint: 'Shop name', ok: text }, { k: 'addr', q: 'What is the shop address?', hint: 'Address', ok: text }, { k: 'dl', q: 'What are the drug licence numbers?', hint: 'Drug licence', may: true }, { k: 'phone', q: 'What is the shop phone number?', hint: 'Phone', num: true, may: true }, { k: 'pre', q: 'Which letters come before the bill number?', hint: 'Like B', ok: Gst.okPre, bad: '1 to 4 letters or numbers' }, { k: 'terms', q: 'What should be written under the bill?', hint: 'Terms', may: true }], Gst.shop(), v => put(v), () => shop());
  }
  /* GST only for the shop that wants it: never asked on the way to a bill */
  function reg() {
    ask(t('Shop details'), [{ k: 'kind', q: 'Is the shop registered for GST?', only: true, picks: () => Object.keys(KIND).map(k => [k, KIND[k], null, 'k-' + k]) }], {}, v => {
      const s = Object.assign({}, Gst.shop(), v); if (v.kind === 'none') { put(s); return; }
      ask(t('Shop details'), [{ k: 'gstin', q: 'What is the GST number?', hint: 'GST number', ok: Gst.okGstin, bad: 'This GST number is not right' }], s, x => put(Object.assign(s, x)), () => shop());
    }, () => shop());
  }
  /* ---- one medicine's GST ---- */
  const pc = r => (r == null ? '?' : r + '%'), WHY = { rate: 'GST rate to check', hsn: 'Same GST, HSN to check' };
  const row = name => { const x = Gst.of(name, today()); return h('button', { class: 'item', 'data-name': name, onclick: () => one(name) }, h('span', {}, h('b', { 'data-raw': '' }, name), h('small', {}, 'HSN ' + x.hsn), x.ask && h('small', {}, h('span', { class: 'chip' + (x.ask === 'rate' ? ' expired' : '') }, t(WHY[x.ask])))), h('span', { class: 'n' }, pc(x.rate))); };
  let from = null;
  function one(name, w) {
    const x = Gst.of(name, today()), m = Stock.med(name);
    screen([w && h('div', { class: 'say' }, t(w)), h('section', { class: 'card plain rec' }, h('h2', { 'data-raw': '' }, name), x.ask && h('p', {}, h('span', { class: 'chip' + (x.ask === 'rate' ? ' expired' : '') }, t(WHY[x.ask]))), h('dl', {}, dl('GST', pc(x.rate)), dl('HSN', x.hsn), m && dl('Medicine inside', m.salt), x.from && dl('From', day(x.from)), dl('Source', x.own ? t(x.src || 'Written by you') : x.src && 'GST ' + x.src)))], [w && ['Undo', undoSave, 'undo'], ['Back', () => (from ? from() : home()), 'back']], ['Change', () => fix(name), 'gfix']);
  }
  /* the rate of one medicine can change on a date: the old one stays for older bills */
  function fix(name) {
    const x = Gst.of(name, today()), d = today();
    ask(name, [{ k: 'rate', q: 'How much GST?', only: true, picks: () => Gst.RATES.map(r => [r, r + '%', null, 'r-' + r]) }, { k: 'hsn', q: 'What is the HSN code?', hint: 'HSN', num: true, ok: Gst.okHsn, bad: '4, 6 or 8 numbers' }, { k: 'from', q: 'From which day?', only: true, picks: () => [['2025-09-22', day('2025-09-22'), null, 'fromold'], [d, 'Today', null, 'fromtoday']] }], { hsn: x.hsn }, v => { const r = Gst.setTax(name, v); if (!r.ok) { toast('Fill this first'); return; } one(name, 'Saved'); }, () => one(name));
  }
  /* what is not sure: first the medicines in his stock, then how many in the whole list */
  function check() {
    from = check; const names = [...new Set(Stock.list().map(x => x.name))], l = names.map(k => ({ k, a: Gst.of(k, today()).ask })).filter(x => x.a).sort((a, b) => (a.a === b.a ? a.k.localeCompare(b.k) : a.a === 'rate' ? -1 : 1)), c = Gst.unsure();
    screen([h('div', { class: 'count' }, h('span', {}, t('In your stock') + ' · ' + l.length)), l.length ? l.map(x => row(x.k)) : h('div', { class: 'say' }, t('Nothing here')), h('div', { class: 'count' }, h('span', {}, t('Whole medicine list'))), h('div', { class: 'item' }, h('span', {}, h('b', {}, t(WHY.rate))), h('span', { class: 'n' }, String(c.rate))), h('div', { class: 'item' }, h('span', {}, h('b', {}, t(WHY.hsn))), h('span', { class: 'n' }, String(c.hsn)))], [['Close', home, 'close']]);
  }
  /* ---- one month: what he sold, what he bought, and the files for the accountant. An estimate, not a return ---- */
  const two = v => (v < 0 ? '−' : '') + '₹' + Math.abs(v).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), mon = m => m.slice(5) + '/' + m.slice(0, 4);
  const line = (id, name, small, n, go) => h(go ? 'button' : 'div', { class: 'item', id: 'g-' + id, onclick: go }, h('span', {}, h('b', {}, t(name)), small && h('small', {}, small)), h('span', { class: 'n' }, n));
  const parts = x => (x.i ? ['IGST ' + two(x.i)] : []).concat(x.c || !x.i ? ['CGST ' + two(x.c), 'SGST ' + two(x.s)] : []).join(' · '), bills = n => n + ' ' + t(n === 1 ? 'bill' : 'bills');
  function month(m) {
    m = m || today().slice(0, 7); const o = Gst.month(m), k = Gst.shop().kind, reg = k === 'regular', worth = l => App.rs(l.reduce((a, x) => a + x.total, 0)), again = () => month(m), any = o.bills.length + o.notes.length + o.buys.length + o.gone.length > 0;
    screen([h('div', { class: 'count' }, h('span', { id: 'gm' }, t('GST of the month') + ' · ' + mon(m))), !any ? h('div', { class: 'say' }, t('Nothing here')) : [
      line('out', 'Sales', bills(o.bills.length), worth(o.bills)), o.notes.length > 0 && line('back', 'Returns', '', '−' + worth(o.notes)), reg && line('tax', 'GST on sales', parts(o.out), two(o.out.tax)),
      line('buys', 'Purchase', bills(o.buys.length), worth(o.buys)), reg && line('in', 'GST paid on purchases', parts(o.in), two(o.in.tax)), reg && o.wait.length > 0 && line('wait', 'GST not counted yet', bills(o.wait.length), '›', () => waiting(m, again)),
      reg && o.ask > 0 && line('ask', 'GST rate to check', two(o.askValue), '›', check),
      reg ? h('div', { class: 'item' }, h('span', {}, h('b', {}, t(o.net < 0 ? 'More GST paid than collected' : 'GST to pay, about'))), h('b', { class: 'n', id: 'g-net' }, two(Math.abs(o.net)))) : h('p', { class: 'note' }, t(k === 'composition' ? 'Composition shop: your accountant works out the tax' : 'Your shop is not registered, so there is no GST here'))],
      h('p', { class: 'note' }, t('Only an estimate. Not checked by an accountant yet'))], [['Close', home, 'close'], Gst.months().length > 1 && ['Other month', other, 'gother']].filter(Boolean), any && App.print.can() ? ['Download for accountant', () => give(m), 'gzip'] : null);
  }
  const other = () => screen([h('p', { class: 'q', id: 'q' }, t('Which month?')), Gst.months().slice(0, 24).map(m => h('button', { class: 'item', 'data-m': m, onclick: () => month(m) }, h('span', {}, h('b', {}, mon(m))), h('span', { class: 'n' }, '›')))], [['Back', () => month(), 'back']]);
  function give(m) { const e = new TextEncoder(); App.print.give(new Blob([Print.zip(Gst.files(m).map(f => ({ name: f.name, bytes: e.encode(f.text) })))], { type: 'application/zip' }), 'GST-' + m + (Keep.own ? '-not-checked' : '-sample') + '.zip'); }
  /* purchase bills whose GST cannot be counted yet, each with its reason */
  function waiting(m, back) {
    if (Gst.shop().kind !== 'regular') { screen([h('div', { class: 'say' }, t('Your shop does not take GST back'))], [['Close', home, 'close']]); return; }
    const l = Purchase.list().filter(b => (!m || b.date.slice(0, 7) === m) && Gst.hold(b)), again = () => waiting(m, back);
    screen([h('div', { class: 'count' }, h('span', {}, t('GST not counted yet') + ' · ' + l.length)), l.length ? l.map(b => h('button', { class: 'item', 'data-id': b.id, onclick: () => App.opener.buyTax(b, again) }, h('span', {}, h('b', { 'data-raw': '' }, b.who || t('Distributor')), h('small', {}, [b.no, day(b.date)].filter(Boolean).join(' · ')), h('small', {}, h('span', { class: 'chip expired' }, t(Gst.hold(b))))), h('span', { class: 'n' }, App.rs(b.total)))) : h('div', { class: 'say' }, t('Nothing here'))], [back ? ['Back', back, 'back'] : ['Close', home, 'close']]);
  }
  function find(q) {
    from = () => find(q); const l = [...new Map(Stock.bank(q).map(m => [Stock.norm(m.name), m.name])).values()].slice(0, 25), own = [...new Set(Stock.list(q).map(x => x.name))].filter(x => !l.some(y => Stock.norm(y) === Stock.norm(x)));
    screen([h('div', { class: 'me', 'data-raw': '' }, q), own.concat(l).length ? own.concat(l).map(row) : h('div', { class: 'say', id: 'reply' }, t('Not in the medicine list'))], [['Close', home, 'close']]);
  }
  App.part({ key: 'gst', title: 'GST', line: 'GST billing', color: 'mint', ask: 'Type medicine', options: opts, typed: (name, said) => find(said || name) }, {
    'Add GST number': 'GST నంబర్ చేర్చండి', 'Change GST': 'GST మార్చండి', 'GST of the month': 'నెల GST', 'Purchase GST to check': 'చూడాల్సిన కొనుగోలు GST', 'GST on sales': 'అమ్మకాల మీద GST', 'GST paid on purchases': 'కొనుగోలుకు కట్టిన GST', 'GST not counted yet': 'ఇంకా లెక్కలోకి రాని GST', 'More GST paid than collected': 'వసూలు కంటే ఎక్కువ GST కట్టారు', 'GST to pay, about': 'కట్టాల్సిన GST, సుమారు', 'Composition shop: your accountant works out the tax': 'కంపోజిషన్ షాప్: పన్ను మీ అకౌంటెంట్ లెక్కిస్తారు', 'Your shop is not registered, so there is no GST here': 'మీ షాప్ రిజిస్టర్ కాలేదు, అందుకే ఇక్కడ GST లేదు', 'Only an estimate. Not checked by an accountant yet': 'ఇది అంచనా మాత్రమే. అకౌంటెంట్ ఇంకా చూడలేదు', 'Other month': 'వేరే నెల', 'Which month?': 'ఏ నెల?', 'Download for accountant': 'అకౌంటెంట్ కోసం డౌన్‌లోడ్', 'Your shop does not take GST back': 'మీ షాప్‌కు GST తిరిగి రాదు', 'Shop details': 'షాప్ వివరాలు', 'Tax to check': 'చూడాల్సిన GST', 'GST registered': 'GST రిజిస్టర్ అయింది', 'Composition shop': 'కంపోజిషన్ షాప్', 'Not registered': 'రిజిస్టర్ కాలేదు', State: 'రాష్ట్రం', 'Type the state name': 'రాష్ట్రం పేరు టైప్ చేయండి', 'GST number': 'GST నంబర్', 'Drug licence': 'డ్రగ్ లైసెన్స్', 'Next bill number': 'తర్వాతి బిల్లు నంబర్', 'What is the shop name?': 'షాప్ పేరు ఏమిటి?', 'Shop name': 'షాప్ పేరు', 'What is the shop address?': 'షాప్ చిరునామా ఏమిటి?', 'Is the shop registered for GST?': 'షాప్ GST రిజిస్టర్ అయిందా?', 'What is the GST number?': 'GST నంబర్ ఏమిటి?', 'What are the drug licence numbers?': 'డ్రగ్ లైసెన్స్ నంబర్లు ఏమిటి?', 'What is the shop phone number?': 'షాప్ ఫోన్ నంబర్ ఏమిటి?', 'What should be written under the bill?': 'బిల్లు కింద ఏమి రాయాలి?', 'Which letters come before the bill number?': 'బిల్లు నంబర్ ముందు ఏ అక్షరాలు?', 'Like B': 'B లాగా', '1 to 4 letters or numbers': '1 నుంచి 4 అక్షరాలు లేదా అంకెలు', 'These letters are used for returns': 'ఈ అక్షరాలు వాపసులకు వాడుతున్నాం', 'Shop details saved': 'షాప్ వివరాలు సేవ్ అయ్యాయి', 'GST rate to check': 'GST శాతం చూడాలి', 'Same GST, HSN to check': 'GST అదే, HSN చూడాలి', From: 'ఎప్పటి నుంచి', Source: 'ఆధారం', 'Written by you': 'మీరు రాసినది', 'How much GST?': 'GST ఎంత?', 'What is the HSN code?': 'HSN కోడ్ ఏమిటి?', '4, 6 or 8 numbers': '4, 6 లేదా 8 అంకెలు', 'From which day?': 'ఏ రోజు నుంచి?', 'In your stock': 'మీ స్టాక్‌లో', 'Whole medicine list': 'మొత్తం మందుల జాబితా', 'Medicine inside': 'అందులో ఉన్న మందు' });
}
