/* Function 8: Special drug register */
{
  const { h, t, day, screen, reply, home, ask, rxAsk } = App;
  const how = r => r.qty + ' ' + t(r.unit === 'loose' ? (r.qty === 1 ? 'tablet' : 'tablets') : r.qty === 1 ? 'pack' : 'packs'), WHAT = { patient: "Patient's name", doctor: "Doctor's name", docAt: "Doctor's address" };
  const backOf = r => App.amount(r.back.reduce((a, b) => a + b.units, 0), r.back[0].per);
  const own = () => !window.claude && ['Print', () => window.print(), 'print'];
  const row = r => h('button', { class: 'item' + (r.off ? ' none' : ''), 'data-id': r.id, onclick: () => one(r.id) }, h('span', {}, h('b', {}, r.name), h('small', {}, r.no + ' · ' + day(r.date) + ' · ' + how(r)), h('small', {}, r.patient + ' · ' + r.doctor), r.off ? h('small', {}, h('span', { class: 'chip expired' }, t('Cancelled'))) : r.back && h('small', {}, h('span', { class: 'chip' }, t('Returned') + ' ' + backOf(r)))), h('span', { class: 'n' }, r.kind));
  const opts = () => { const m = Reg.missing().length; return [['Make bill', () => App.go('bill'), 'mkbill'], m > 0 && [t('Details missing') + ' (' + m + ')', missing, 'missing'], ['Special drugs in stock', have, 'reghave'], App.rare && [t('Rare drugs to order') + (Rare.list().length ? ' (' + Rare.list().length + ')' : ''), () => App.rare(), 'rare'], ['See register', () => list(), 'reglist'], ['H1', () => list('', 'H1'), 'r-h1'], ['X', () => list('', 'X'), 'r-x']]; };
  function list(q, kind, said) {
    const l = Reg.list(q).filter(r => !kind || r.kind === kind);
    screen([said && h('div', { class: 'me' }, said), h('div', { class: 'count' }, h('span', {}, t('Register') + (kind ? ' ' + kind : '') + ' · ' + l.length)), l.length ? l.map(row) : h('div', { class: 'say' }, t('Nothing here'))], [...opts(), l.length > 0 && own(), ['Close', home, 'close']]);
  }
  /* which special drugs are in the shop now, and how many (owner's note, 22 Dec 2026) */
  function have() {
    const l = Stock.list().map(x => ({ x, k: Reg.kind(x.name) })).filter(o => o.k === 'H1' || o.k === 'X');
    screen([h('div', { class: 'count' }, h('span', {}, t('Special drugs in stock') + ' · ' + l.length)), l.length ? l.map(o => { const r = App.stockRow(o.x); r.firstChild.append(h('small', {}, h('span', { class: 'chip' }, t('Schedule') + ' ' + o.k))); return r; }) : h('div', { class: 'say' }, t('Nothing here'))], [...opts().filter(o => o && o[2] !== 'reghave'), ['Close', home, 'close']]);
  }
  function one(id) {
    const r = Reg.get(id), dl = (k, v) => h('div', {}, h('dt', {}, t(k)), h('dd', {}, v));
    screen([h('section', { class: 'card plain rec' }, h('h2', {}, r.name + ' ' + (r.strength || '')), r.off && h('p', {}, h('span', { class: 'chip expired' }, t('Cancelled') + ' ' + day(r.off.slice(0, 10)))),
      h('dl', {}, Reg.KEYS.map(k => h('div', {}, h('dt', {}, t(WHAT[k])), h('dd', {}, r[k]), r.was.filter(w => w.k === k).map(w => h('small', { class: 'old' }, t('Before') + ': ' + w.v + ' (' + day(w.at.slice(0, 10)) + ')')))), dl('Quantity', how(r)), r.back && r.back.map(b => dl('Returned', App.amount(b.units, b.per) + ' · ' + b.no + ' · ' + day(b.at.slice(0, 10)))), dl('Date', day(r.date)), dl('Schedule', r.kind), r.batch && dl('Batch', r.batch), r.exp && dl('Expiry', Stock.showExp(r.exp)), dl('Number', r.no)))],
      [!r.off && ['Correct this', () => fix(r), 'fix'], ['Back', () => list(), 'back']]);
  }
  const all = Reg.KEYS.map(k => ({ k }));
  function fix(r) { ask(r.name, rxAsk(all, r.name), r, v => { Reg.correct(r.id, v); one(r.id); }, () => one(r.id)); }
  function missing() {
    const l = Reg.missing();
    screen([h('div', { class: 'count' }, h('span', {}, t('Details missing') + ' · ' + l.length)), l.length ? l.map(m => h('button', { class: 'item', onclick: () => ask(m.line.name, rxAsk(all, m.line.name), { patient: m.who }, v => { Reg.add(m.sale, m.line.name, v); reply([m.line.name + ': ' + t('Written in the register')], opts()); }, missing) }, h('span', {}, h('b', {}, m.line.name), h('small', {}, day(m.date) + ' · ' + how(m.line)), m.who && h('small', {}, m.who)), h('span', { class: 'n' }, m.kind))) : h('div', { class: 'say' }, t('Nothing here'))], [...opts().filter(o => o && o[2] !== 'missing'), ['Close', home, 'close']]);
  }
  /* what a medicine is; he can say it himself */
  function medicine(name, said) {
    const k = Reg.kind(name), set = v => () => { Reg.setKind(name, v); medicine(name); }, l = Reg.list(name);
    screen([said && h('div', { class: 'me' }, said), h('div', { class: 'say', id: 'reply' }, h('p', {}, name + ': ' + (k ? t('Schedule') + ' ' + k : Reg.showH(name) ? 'Schedule H · ' + t('Prescription needed') : Stock.schedule(name) === '?' && Reg.unknown(name) ? t('The medicine list is not sure') : Reg.unknown(name) ? t('Not in the medicine list') : t('Not marked as special')))), l.map(row)], [...[['H', 'Schedule H'], ['H1', 'Schedule H1'], ['X', 'Schedule X']].filter(x => x[0] !== k).map(x => [x[1], set(x[0]), 'k-' + x[0]]), k && ['Not special', set('no'), 'k-no'], ['Close', home, 'close']]);
  }
  App.part({
    key: 'reg', title: 'Special drugs', color: 'purple', ask: 'Patient, doctor or medicine', options: opts,
    typed(name, said) { const s = said || name; if (Stock.known(name) || Stock.list(name).length) medicine((Stock.list(name)[0] || { name }).name, said); else list(s, '', s); }
  }, { 'The medicine list is not sure': 'మందుల జాబితాలో స్పష్టంగా లేదు', 'Special drugs in stock': 'స్టాక్‌లో ప్రత్యేక మందులు', 'Special drugs': 'ప్రత్యేక మందులు', 'Patient, doctor or medicine': 'రోగి, డాక్టర్ లేదా మందు', 'See register': 'రిజిస్టర్ చూడండి', Register: 'రిజిస్టర్', 'Details missing': 'వివరాలు లేవు', Cancelled: 'రద్దు', tablet: 'మాత్ర', pack: 'ప్యాక్', Number: 'నంబర్', Date: 'తేదీ', Schedule: 'షెడ్యూల్', 'Schedule H': 'షెడ్యూల్ H', 'Schedule H1': 'షెడ్యూల్ H1', 'Schedule X': 'షెడ్యూల్ X', Before: 'ఇంతకు ముందు', 'Correct this': 'సరిచేయండి', 'Not special': 'ప్రత్యేకం కాదు', 'Not marked as special': 'ప్రత్యేక మందు కాదు', 'Not in the medicine list': 'మందుల జాబితాలో లేదు' });
}
