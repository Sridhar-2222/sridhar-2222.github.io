/* The parts behind the five boxes of the front page (owner, 23 Dec 2026, 4:37 PM): not billed list, real profit, salaries; and doors to pages that are inside other functions. Rules in reg.js (notBilled) and acc.js (salary, real) */
{
  const { h, t, rs, day, screen, ask, toast, go } = App, $ = id => document.getElementById(id), T = () => Sale.today();
  const auto = (title, f) => () => { queueMicrotask(() => { if (!$('main').childElementCount && document.body.classList.contains('work') && App.where()[1] === title) f(); }); return []; };
  const leave = p => () => (p.from ? App.inside(p.from.key) : App.plain()), raw = s => h('span', { 'data-raw': '' }, s);
  const none = w => h('div', { class: 'say' }, t(w || 'Nothing here'));

  /* ---- doors ---- */
  App.part({ key: 'bills', title: 'See bills', color: 'mint', options: () => [], opens: () => { go('mkb'); App.listView(); } });
  App.part({ key: 'rarep', title: 'Rare drugs to order', color: 'purple', options: () => [], opens: () => { go('reg'); App.rare(); } });
  if (App.door && !Keep.own) App.part({ key: 'loops3', title: 'Three loops', color: 'sky', options: () => [], opens: () => { location.href = 'loops.html'; } });

  /* ---- bought, not billed ---- */
  let only = '';
  const days = n => (n ? n + ' ' + t(n === 1 ? 'day' : 'days') : t('Today'));
  function list() {
    const all = Reg.notBilled(), l = all.filter(x => !only || x.kind === only), kinds = ['X', 'H1', 'H', '?'].filter(k => all.some(x => x.kind === k));
    screen([h('div', { class: 'count' }, h('span', {}, t('Bought, not billed') + ' · ' + l.length)), kinds.length > 1 && h('div', { class: 'seg', id: 'nbk' }, ['', ...kinds].map(k => h('button', { type: 'button', 'aria-pressed': String(only === k), onclick: () => { only = k; list(); } }, k ? raw(k) : t('All')))),
      l.length ? l.slice(0, 300).map(x => h('button', { class: 'item', 'data-id': x.id, onclick: () => one(x.id) }, h('span', {}, h('b', { 'data-raw': '' }, x.name), h('small', {}, day(x.date) + ' · ' + App.amount(x.units, x.per)), h('small', {}, h('span', { class: 'chip' }, days(x.days)))), h('span', { class: 'n', 'data-raw': '' }, x.kind))) : none('No H, H1 or X medicine is waiting')],
      [['Back', leave(B), 'back'], !all.length && !Keep.own && !Purchase.list().length && ['Add sample purchase bills', () => { const r = App.sampleBuys(); list(); toast('2 sample purchase bills added', () => { r(); list(); }); }, 'nbsample'], ['See register', () => { go('reg'); const b = $('reglist'); if (b) b.click(); }, 'reglist']]);
  }
  function one(id) {
    const x = Reg.notBilled().filter(q => q.id === id)[0]; if (!x) { list(); return; } const dl = (k, v) => v && h('div', {}, h('dt', {}, t(k)), h('dd', { 'data-raw': '' }, v));
    screen([h('section', { class: 'card plain rec' }, h('h2', { 'data-raw': '' }, x.name + (x.strength && !x.name.includes(x.strength.split(' ')[0]) ? ' ' + x.strength : '')), h('p', {}, h('span', { class: 'chip' }, x.kind === '?' ? t('H, H1 or X? Not known') : t('Schedule') + ' ' + x.kind)), h('dl', {}, dl('Not billed yet', App.amount(x.units, x.per)), dl('Came', App.amount(x.came, x.per)), dl('Bought on', day(x.date) + ' · ' + days(x.days)), dl('Distributor', [x.who, x.no].filter(Boolean).join(' · ')), dl('Batch', x.batch), dl('Expiry', x.exp && Stock.showExp(x.exp)))), h('div', { class: 'say' }, t(x.kind === '?' ? 'Look at the strip and choose' : 'Make a bill only for a medicine that was really sold'))],
      x.kind === '?' ? [['Back', list, 'back'], ...[['H', 'Schedule H'], ['H1', 'Schedule H1'], ['X', 'Schedule X'], ['no', 'Not special']].map(([k, w]) => [w, () => { Reg.setKind(x.name, k); list(); toast('Saved', () => { Stock.undo(); list(); }); }, 'k-' + k])] : [['Back', list, 'back'], ['Make bill', () => go('mkb'), 'mkbill']], x.kind === '?' ? null : ['Count it on the shelf', () => { go('bst'); if (App.countItem) App.countItem(x.item); }, 'shelfcount']);
  }
  const B = { key: 'nobill', title: 'Bought, not billed', name: 'Not billed', color: 'purple', options: auto('Bought, not billed', list), typed(name, said) { const w = Stock.norm(said || name), x = Reg.notBilled().filter(q => Stock.norm(q.name).includes(w))[0]; if (x) one(x.id); else toast('Not found'); } };
  App.part(B, { 'Bought, not billed': 'కొన్నవి, బిల్లు కానివి', 'Not billed': 'బిల్లు కానివి', 'No H, H1 or X medicine is waiting': 'H, H1, X మందులు ఏవీ మిగల్లేదు', 'Not billed yet': 'ఇంకా బిల్లు కానివి', Came: 'వచ్చినవి', 'Bought on': 'కొన్న రోజు', 'H, H1 or X? Not known': 'H, H1, X? తెలియదు', 'Look at the strip and choose': 'స్ట్రిప్ చూసి ఎంచుకోండి', 'Make a bill only for a medicine that was really sold': 'నిజంగా అమ్మిన మందుకు మాత్రమే బిల్లు చేయండి', 'Count it on the shelf': 'షెల్ఫ్‌లో లెక్కించండి' });

  /* ---- my real profit ---- */
  let span = 'month';
  const range = () => { const d = T(), m = d.slice(0, 7); if (span === 'day') return [d, d]; if (span === 'month') return [m + '-01', m + '-31']; const x = new Date(+m.slice(0, 4), +m.slice(5) - 2, 1), p = x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2); return [p + '-01', p + '-31']; };
  function profit() {
    const r = Acc.real(...range()), minus = v => (v > 0 ? '− ' : '') + rs(v), row = (id, name, small, n, tap) => h(tap ? 'button' : 'div', { class: 'item', id, onclick: tap }, h('span', {}, h('b', {}, t(name)), small && h('small', {}, small)), h('span', { class: 'n small' }, n)), known = r.left !== null;
    screen([h('div', { class: 'seg', id: 'prspan' }, [['day', 'Today'], ['month', 'This month'], ['last', 'Last month']].map(([k, w]) => h('button', { type: 'button', 'aria-pressed': String(span === k), onclick: () => { span = k; profit(); } }, t(w)))),
      row('pr-sales', 'Sales', r.back > 0 ? t('Returns') + ' − ' + rs(r.back) : '', rs(r.net)), row('pr-cost', 'What the sold medicines cost you', known ? '' : t('Buying price missing') + ': ' + r.gone.map(g => g.name).slice(0, 3).join(', '), known ? minus(r.cost) : '?', known ? null : () => App.costs(r.gone, profit)),
      row('pr-exp', 'Expenses', '', minus(r.expense), () => App.payGroups(r.other, profit)), row('pr-sal', 'Salaries', '', minus(r.salary), () => App.payGroups(r.pays, profit)),
      h('section', { class: 'card plain', id: 'pr-left' }, h('h2', {}, t(!known ? 'Profit not complete' : r.left < 0 ? 'Loss' : 'My real profit')), h('p', { class: 'sum' }, known ? rs(Math.abs(r.left)) : '?'), h('p', {}, t(known ? 'Before GST' : 'Write the buying price to see it'))),
      r.quick > 0 && h('div', { class: 'say' }, t('Quick bills, not counted yet') + ': ' + rs(r.quick))], [['Back', leave(R), 'back'], ['Add expense', () => App.expense(null, saved), 'expense']], known ? ['Add salary', () => pay(profit), 'addpay'] : ['Write the buying price', () => App.costs(r.gone, profit), 'price']);
  }
  const saved = (w, r) => { profit(); toast(w, () => { Stock.undo(); profit(); }); };
  const R = { key: 'profit', title: 'My real profit', name: 'Real profit', color: 'mint', options: auto('My real profit', profit) };

  /* ---- salaries: an expense with the person's name ---- */
  const V = v => Acc.money(v) > 0, BY = { k: 'by', q: 'Cash or UPI?', only: true, picks: () => [['cash', 'Cash', null, 'by-cash'], ['upi', 'UPI', null, 'by-upi']] };
  function pay(back, who) {
    ask(t('Salary') + (who ? ': ' + who : ''), [!who && { k: 'who', q: 'Whose salary?', hint: 'Name', ok: v => /[^\s\d]{2}/.test(v), bad: 'Fill this first', picks: () => Acc.staff().slice(0, 6).map(w => [w, w]) }, { k: 'amount', q: 'How much?', hint: '₹', num: true, ok: V, bad: 'Fill this first' }, BY].filter(Boolean), who ? { who } : {}, v => { const r = Acc.salary(v.who || who, v.amount, v.by); if (!r.ok) { toast('Fill this first'); return; } back(); toast(t('Salary') + ': ' + (v.who || who) + ', ' + rs(Acc.money(v.amount)), () => { Stock.undo(); back(); }); }, back);
  }
  function salaries() {
    const m = T().slice(0, 7), l = Stock.book('pays').filter(p => Acc.isPay(p) && !p.off && p.date.slice(0, 7) === m).sort((a, b) => (a.at < b.at ? 1 : -1));
    screen([h('div', { class: 'count' }, h('span', {}, t('This month') + ' · ' + l.length), h('b', {}, rs(l.reduce((a, p) => a + p.amount, 0)))), l.length ? l.map(p => h('button', { class: 'item', 'data-id': p.id, onclick: () => App.onePay(p.id, salaries) }, h('span', {}, h('b', { 'data-raw': '' }, Acc.paidTo(p)), h('small', {}, [day(p.date), t(p.by === 'upi' ? 'UPI' : 'Cash')].join(' · '))), h('span', { class: 'n small' }, rs(p.amount)))) : none('Type a name and the salary: ravi 9000')], [['Back', leave(S), 'back']], ['Add salary', () => pay(salaries), 'addpay']);
  }
  const S = { key: 'pay', title: 'Salaries', color: 'peach', ask: 'Ravi 9000', options: auto('Salaries', salaries), words: s => { const o = Rand.split(Say.digits(s)), w = o.text && o.text[0].toUpperCase() + o.text.slice(1); if (!/[^\s\d]{2}/.test(w || '')) { toast('Fill this first'); return; } if (!o.amount) { pay(salaries, w); return; } ask(t('Salary') + ': ' + w + ', ' + rs(o.amount), [BY], {}, v => { const r = Acc.salary(w, o.amount, v.by); if (r.ok) { salaries(); toast(t('Salary') + ': ' + w + ', ' + rs(o.amount), () => { Stock.undo(); salaries(); }); } }, salaries); } };
  App.part(R, { 'Real profit': 'అసలు లాభం', 'What the sold medicines cost you': 'అమ్మిన మందుల కొన్న ధర', Salaries: 'జీతాలు', Salary: 'జీతం', 'Last month': 'పోయిన నెల', 'Write the buying price to see it': 'కొన్న ధర రాస్తే కనిపిస్తుంది', 'Write the buying price': 'కొన్న ధర రాయండి', 'Quick bills, not counted yet': 'త్వరిత బిల్లులు, ఇంకా లెక్కలోకి రాలేదు', 'Add salary': 'జీతం రాయండి', 'Whose salary?': 'ఎవరి జీతం?', 'Type a name and the salary: ravi 9000': 'పేరు, జీతం టైప్ చేయండి: రవి 9000', 'Ravi 9000': 'రవి 9000' });
  App.part(S);
}
