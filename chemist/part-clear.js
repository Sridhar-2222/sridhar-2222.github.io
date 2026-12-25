/* Shortage clearance, customer return and return to a distributor, each opened from the buttons on top. No new rules: they use shortage.js, orders.js, back.js, marks.js and dist.js */
{
  const { h, t, rs, day, screen, reply, home, ask, go, undoSave } = App;
  const nothing = () => h('div', { class: 'say' }, t('Nothing here')), said = q => q && h('div', { class: 'me' }, q), head = (w, n) => h('div', { class: 'count' }, h('span', {}, t(w) + ' · ' + n));
  const line = (name, small, n, tap) => h(tap ? 'button' : 'div', { class: 'item', onclick: tap }, h('span', {}, h('b', {}, name), [].concat(small).filter(Boolean).map(s => h('small', {}, s))), h('span', { class: 'n' }, n));
  const has = (q, w) => !q || Stock.norm(w).includes(Stock.norm(q));

  /* ---- each shortage: how many needed, ordered, in stock; it leaves the list by the purchase bill or by his own tap ---- */
  const state = s => (Shortage.inStock(s) >= s.qty ? ['In stock now', ' done'] : s.left <= 0 ? ['Ordered', ''] : s.ordered ? ['Partly ordered', ''] : ['Not ordered', ' expired']);
  function clear(q) {
    const l = Orders.wanted().filter(s => has(q, s.name + s.strength));
    screen([said(q), head('Shortage clearance', l.length), l.length ? l.map(s => line(s.name, [[s.strength, t('In stock') + ' ' + Shortage.inStock(s), s.ordered && t('Ordered') + ' ' + s.ordered].filter(Boolean).join(' · '), h('span', { class: 'chip' + state(s)[1] }, t(state(s)[0]))], String(s.qty), () => one(s.id))) : nothing()], [['Close', home, 'close']]);
  }
  function one(id) {
    const s = Orders.wanted().filter(x => x.id === id)[0]; if (!s) { clear(); return; } const st = state(s)[0];
    const off = ['Take off the list', () => { Shortage.remove(id); reply(s.name + ': ' + t('taken off the shortage list'), [['Undo', undoSave, 'undo'], ['Shortage clearance', () => clear(), 'clearlist']]); }, 'offlist'], order = ['Order', () => { go('order'); document.getElementById('neworder').click(); }, 'toorder'], bill = ['Purchase bill', () => go('buy'), 'tobuy'], back = ['Back', () => clear(), 'back'];
    const main = st === 'In stock now' ? off : s.left > 0 ? order : bill;
    screen([h('p', { class: 'q', id: 'q' }, s.name), line(s.strength || s.name, [t('In stock') + ' ' + Shortage.inStock(s), t('Ordered') + ' ' + s.ordered, h('span', { class: 'chip' + state(s)[1] }, t(st))], String(s.qty))], [back, ...[order, bill, off].filter(x => x !== main && !(x === order && s.left <= 0))], main);
  }
  App.part({ key: 'clr', title: 'Shortage clearance', color: 'mint', ask: 'Type medicine', again: () => clear(), options: () => [['Shortages now', () => clear(), 'clearlist']], words: s => clear(s) }, {
    'Shortage clearance': 'కొరత తీర్చడం', 'Shortages now': 'ఇప్పటి కొరతలు', 'In stock now': 'స్టాక్‌లోకి వచ్చింది', 'Partly ordered': 'కొంత ఆర్డర్ చేశారు', 'Not ordered': 'ఆర్డర్ చేయలేదు', 'Take off the list': 'జాబితా నుంచి తీసేయండి', 'taken off the shortage list': 'కొరత జాబితా నుంచి తీసేశాను', 'Purchase bill': 'కొనుగోలు బిల్లు', Order: 'ఆర్డర్' });

  /* ---- ordered, but not on the distributor's bill ---- */
  const key = m => ({ id: m.id, i: m.i }), missRow = (m, tap) => line(m.name, [[m.who, m.no, day(m.date)].filter(Boolean).join(' · '), t('Ordered') + ' ' + m.qty + ' · ' + t('Came') + ' ' + m.got], String(m.miss), tap);
  const ways = () => [['Purchase bill', () => go('buy'), 'tobuy'], ['Order', () => go('order'), 'toorder']];
  function missing(q) {
    const l = Orders.missing().filter(m => has(q, m.name + m.who + m.no));
    screen([said(q), head('Not supplied', l.length), l.length ? l.map(m => missRow(m, () => missOne(m))) : h('div', { class: 'say' }, t('Everything you ordered came, or its bill is not entered yet'))], [...(l.length ? [] : ways()), ['Back', () => App.inside('g-buy'), 'back']], l.length ? ['Order from another distributor', () => elsewhere(l, () => missing(q)), 'reorder'] : null);
  }
  function missOne(m) { screen([h('p', { class: 'q', id: 'q' }, m.name), missRow(m)], [['Back', () => missing(), 'back'], ['Not needed', () => { const r = Orders.enough([key(m)]); if (r.ok) { missing(); App.toast('Saved', () => { Stock.undo(); missing(); }); } }, 'drop']], ['Order from another distributor', () => elsewhere([m], () => missOne(m)), 'reorder']); }
  function elsewhere(l, back) {
    const was = l.map(m => Stock.norm(m.who)); ask(t('Not supplied'), [{ k: 'who', q: 'To which distributor?', hint: "Distributor's name", ok: v => /[^\s\d]{2}/.test(v), picks: () => Orders.distributors().filter(w => !(was.every(x => x === was[0]) && Stock.norm(w) === was[0])).map(w => [w, w]) }], {}, v => {
      const r = Orders.again(l.map(key), v.who); if (!r.ok) { back(); return; } reply([v.who + ': ' + t('order sent'), l.length + ' ' + t(l.length === 1 ? 'medicine' : 'medicines'), Keep.own ? 'Nothing was sent. Print it, or give the PDF.' : 'Sample only. No message went out.'], [['Undo', undoSave, 'undo'], ['Open orders', () => { go('order'); document.getElementById('openorders').click(); }, 'openorders'], ['Not supplied', () => missing(), 'nosupl']]);
    }, back);
  }
  App.notSupplied = () => { go('nosup'); };
  App.part({ key: 'nosup', title: 'Check not supplied', color: 'peach', ask: 'Medicine or distributor', again: () => missing(), options: () => [], opens: () => missing(), words: s => missing(s) }, {
    'Check not supplied': 'రాని మందులు చూడండి', 'Not supplied': 'రాని మందులు', 'Order from another distributor': 'వేరే డిస్ట్రిబ్యూటర్‌కు ఆర్డర్', 'Everything you ordered came, or its bill is not entered yet': 'ఆర్డర్ చేసినవన్నీ వచ్చాయి, లేదా బిల్లు ఇంకా రాయలేదు', Came: 'వచ్చింది', 'Medicine or distributor': 'మందు లేదా డిస్ట్రిబ్యూటర్' });

  /* ---- a customer brings medicine back: choose his bill or sale ---- */
  function bills(q) {
    const l = Sale.list(q || '').filter(s => !['return', 'cancel'].includes(Back.state(s))).slice(0, 100);
    screen([said(q), h('p', { class: 'q', id: 'q' }, t('Which bill?')), l.length ? l.map(s => line(s.no || s.lines[0].name, [[s.who, day(s.date)].filter(Boolean).join(' · '), s.lines.map(x => x.name).join(', '), App.saleChip(s)], rs(s.total), () => App.saleReturn(s, () => bills(q)))) : nothing()], [['Close', home, 'close']]);
  }
  App.part({ key: 'cret', title: 'Customer return', color: 'peach', ask: 'Name, bill or medicine', options: () => [['Choose the bill', () => bills(), 'choosebill']], words: s => bills(s) }, { 'Which bill?': 'ఏ బిల్లు?', 'Choose the bill': 'బిల్లు ఎంచుకోండి', 'Name, bill or medicine': 'పేరు, బిల్లు లేదా మందు' });

  /* ---- goods back to a distributor ---- */
  const live = x => Stock.units(x) > 0, late = x => ['expired', 'soon'].includes(Stock.state(x.exp)), opts = () => [['New return', () => choose(), 'newback'], ['What was returned', () => gone(), 'backlist']];
  function choose(q) {
    const l = q ? Stock.list(q).filter(live) : [...Marks.expiry('expired'), ...Marks.expiry('soon'), ...Marks.slow(12).filter(x => !late(x))];
    screen([said(q), h('p', { class: 'q', id: 'q' }, t('Which medicine goes back?')), l.length ? l.map(x => App.stockRow(x, () => many(x, q))) : nothing()], [['Close', home, 'close']]);
  }
  function many(x, q) {
    const u = Stock.units(x), per = Stock.per(x), to = n => { const s = Dist.seller(x.id); if (s) save(x, n, s.who); else ask(x.name + ': ' + t('Return'), [{ k: 'who', q: 'To which distributor?', hint: "Distributor's name", ok: v => Dist.okText(v), picks: () => Orders.distributors().map(w => [w, w]) }], {}, v => save(x, n, v.who), () => choose(q)); };
    if (u < 2) to(u); else App.howMany(x.name + ': ' + t('Return'), u, per, to, () => choose(q));
  }
  function save(x, n, who) { const r = Marks.mark(x.id, 'return', late(x) ? 'expiry' : 'slow', 0, n, who); if (!r.ok) { App.toast(r.why || 'Fill this first'); return; } reply([x.name + ': ' + t('Return'), App.amount(n, Stock.per(x)) + ' · ' + who], [['Undo', undoSave, 'undo'], ...opts()]); }
  function gone(q) { const l = Dist.open().filter(g => has(q, g.name + g.who + g.no)); screen([said(q), head('Returned to distributors', l.length), l.length ? l.map(g => line(g.name, [g.who, [g.no, day(g.date), App.amount(g.units, Stock.per(g))].join(' · '), h('span', { class: 'chip' }, t(App.backState(g)))], g.amount ? rs(Dist.left(g) || g.amount) : '', () => App.sentBack(g.id, () => gone(q)))) : nothing()], opts()); }
  App.part({ key: 'dback', title: 'Return to distributor', color: 'sky', ask: 'Type medicine', options: opts, words: s => choose(s) }, { 'Return to distributor': 'డిస్ట్రిబ్యూటర్‌కు వాపసు', 'New return': 'కొత్త వాపసు', 'What was returned': 'వాపసు చేసినవి', 'Which medicine goes back?': 'ఏ మందు వాపసు పంపాలి?' });
}
