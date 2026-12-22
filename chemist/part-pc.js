/* Function 11: the received invoices, made for the shop computer. Reads the same purchase bills; saves nothing of its own but which ones were opened here. */
{
  const { h, t, rs, day, screen, home } = App;
  const KEY = Keep.key('chemist.seen'); let seen = []; try { seen = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { }
  const wide = () => matchMedia('(min-width:900px)').matches, left = b => (Acc.due('out').filter(d => d.ref === b.id)[0] || { left: 0 }).left;
  const fresh = () => Purchase.list().filter(b => !seen.includes(b.id + b.at)).length;
  let now = { kind: 'date', q: '', id: null };
  const opts = () => { const k = fresh(); return [[t('By date') + (k ? ' (' + k + ' ' + t('new') + ')' : ''), () => list('date'), 'bydate'], ['By distributor', () => list('who'), 'bywho'], ['Not paid', () => list('due'), 'notpaid'], App.print.past('inv')].filter(Boolean); };
  const amount = l => (l.rate === '' ? '' : (l.qty * l.rate).toFixed(2));
  function sheet(b) {
    const due = left(b), n = b.lines.reduce((a, l) => a + l.qty + (+l.free || 0), 0);
    return h('section', { class: 'paper inv', id: 'invoice' }, h('h2', {}, b.who || t('Distributor')), h('p', {}, [b.no, day(b.date)].filter(Boolean).join(' · ')), h('div', { class: 'wide' }, h('table', {}, h('thead', {}, h('tr', {}, ['Medicine', 'Pack', 'Batch', 'Expiry', 'Quantity', 'Free', 'Rate', 'MRP', 'Amount'].map(x => h('th', {}, t(x))))), h('tbody', {}, b.lines.map(l => h('tr', {}, [h('b', {}, l.name), App.pk(l.pack), l.batch, Stock.showExp(l.exp), l.qty, l.free || '', l.rate === '' ? t('Buying price pending') : (+l.rate).toFixed(2), l.mrp === '' ? '' : (+l.mrp).toFixed(2), amount(l)].map(c => h('td', {}, c == null ? '' : c))))))),
      h('dl', {}, h('div', {}, h('dt', {}, b.lines.length + ' ' + t('medicines')), h('dd', {}, n)), h('div', { class: 'pay' }, h('dt', {}, t('Bill total')), h('dd', {}, rs(b.total))), h('div', {}, h('dt', {}, t(due ? 'Still to pay' : 'Paid')), h('dd', {}, due ? rs(due) : '✓'))));
  }
  /* the same invoice for the printer: all columns on A4, two short lines for each medicine on a roll */
  const slip = b => {
    const due = left(b), T = x => t(x), two = v => (v === '' || v == null ? '' : (+v).toFixed(2));
    return { key: 'inv:' + b.id + b.at, kind: 'inv', ref: b.id, no: b.no || day(b.date), who: b.who || '', title: b.who || t('Distributor'), top: [[b.no, day(b.date)].filter(Boolean).join(' · ')], cols: ['Medicine', 'Pack', 'Batch', 'Expiry', 'Quantity', 'Free', 'Rate', 'MRP', 'Amount'].map(T),
      rows: b.lines.map(l => ({ name: l.name, sub: [App.pk(l.pack), l.batch, l.exp && t('Exp') + ' ' + Stock.showExp(l.exp), l.rate !== '' && t('Rate') + ' ' + two(l.rate), l.mrp !== '' && 'MRP ' + two(l.mrp)].filter(Boolean).join(' · '), qty: l.qty + (l.free ? '+' + l.free : ''), amount: amount(l), cells: [App.pk(l.pack), l.batch, l.exp && Stock.showExp(l.exp), l.qty, l.free || '', two(l.rate), two(l.mrp), amount(l)] })),
      sums: [[b.lines.length + ' ' + t('medicines'), String(b.lines.reduce((a, l) => a + l.qty + (+l.free || 0), 0))], [t('Bill total'), rs(b.total), true], [t(due ? 'Still to pay' : 'Paid'), due ? rs(due) : rs(b.total)]] };
  };
  App.opener.inv = ['pc', (r, only) => { const b = Purchase.get(r.ref); if (!b || 'inv:' + b.id + b.at !== r.key) return false; if (!only) open(b.id); }];
  const press = id => App.print.start(slip(Purchase.get(id)), () => open(id));
  function open(id) { const b = Purchase.get(id); if (!b) return; if (!seen.includes(b.id + b.at)) { seen.push(b.id + b.at); try { localStorage.setItem(KEY, JSON.stringify(seen.slice(-2000))); } catch (e) { } } now.id = id; if (wide()) list(now.kind, now.q, id); else screen([sheet(b)], [['Back', () => list(now.kind, now.q), 'back'], App.print.can() && ['Print', () => press(id), 'print']]); }
  function list(kind, q, id) {
    now = { kind, q: q || '', id: id || null }; let l = Purchase.list(q); if (kind === 'due') l = l.filter(b => left(b) > 0); if (kind === 'who') l = l.slice().sort((a, b) => (a.who || '').localeCompare(b.who || ''));
    if (wide() && !id && l.length) { now.id = id = l[0].id; seen.includes(l[0].id + l[0].at) || setTimeout(() => now.id === id && open(id), 0); }
    let last = null; const rows = l.map(b => { const g = kind === 'who' ? b.who : null, head = g !== null && g !== last; last = g; const k = left(b); return [head && h('div', { class: 'count' }, h('span', {}, g || t('Distributor')), h('b', {}, rs(l.filter(x => x.who === g).reduce((a, x) => a + x.total, 0)))), h('button', { class: 'item', 'data-id': b.id, 'aria-current': String(b.id === id), onclick: () => open(b.id) }, h('span', {}, h('b', {}, b.who || t('Distributor')), h('small', {}, [b.no, day(b.date)].filter(Boolean).join(' · ')), (k > 0 || !seen.includes(b.id + b.at)) && h('small', {}, !seen.includes(b.id + b.at) && h('span', { class: 'chip done' }, t('New')), ' ', k > 0 && h('span', { class: 'chip' }, t('Not paid')))), h('span', { class: 'n' }, rs(b.total)))]; });
    const body = [h('div', { class: 'count' }, h('span', {}, t('Invoices') + ' · ' + l.length), h('b', {}, rs(l.reduce((a, b) => a + b.total, 0)))), l.length ? rows : h('div', { class: 'say' }, t('Nothing here'))];
    screen([q && h('div', { class: 'me' }, q), wide() && l.length ? h('div', { class: 'two' }, h('div', {}, body), sheet(Purchase.get(id))) : body], [...opts(), App.print.can() && wide() && l.length > 0 && ['Print', () => press(now.id), 'print'], ['Close', home, 'close']]);
  }
  App.part({ key: 'pc', title: 'Invoices', color: 'sky', ask: 'Name, number or medicine', options: opts, words: s => list('date', s), again: () => document.getElementById('invoice') || document.querySelector('main .item') ? (now.id && !wide() ? open(now.id) : list(now.kind, now.q, now.id)) : home() }, {
    Rate: 'ధర', Invoices: 'వచ్చిన బిల్లులు', 'Name, number or medicine': 'పేరు, నంబర్ లేదా మందు', 'By date': 'తేదీ ప్రకారం', 'By distributor': 'డిస్ట్రిబ్యూటర్ ప్రకారం', 'Not paid': 'చెల్లించనివి', new: 'కొత్తవి', New: 'కొత్తది', Amount: 'మొత్తం', 'Bill total': 'బిల్లు మొత్తం', 'Still to pay': 'ఇంకా ఇవ్వాలి', Paid: 'చెల్లించారు'
  });
}
