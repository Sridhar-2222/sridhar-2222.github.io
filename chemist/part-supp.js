/* Distributors and suppliers, one box on the front page (owner, 25 Dec 2026: "There is no link for distributors and other suppliers here."). The list = those he wrote himself (S.rareby, the same store as in Rare drugs to order) and everybody on his bills and orders.
   A name that stands on a saved bill or order is not changed here; phone and what he supplies can be. "Distributor's page" is the page a distributor opens on his own phone (distributor.html). */
{
  const { h, t, rs, day, screen, home, go, ask, toast } = App, n = Stock.norm, raw = w => h('span', { 'data-raw': '' }, w), nothing = w => h('div', { class: 'say' }, t(w));
  const PART = [['name', 'Name', "What is the supplier's name?", 'Supplier'], ['phone', 'Phone', 'Phone number?', 'Phone'], ['what', 'What do they supply?', 'What do they supply?', 'Tablets, surgical, baby food']];
  function all() {
    const m = new Map(), at = w => { const k = n(w); if (!m.has(k)) m.set(k, { name: w, bills: 0, orders: 0, owe: 0, last: '' }); return m.get(k); };
    Rare.by().forEach(w => Object.assign(at(w.name), { id: w.id, phone: w.phone, what: w.what })); Purchase.list().forEach(b => { if (!b.who) return; const x = at(b.who); x.bills++; if (b.date > x.last) x.last = b.date; }); Orders.list('').forEach(o => { at(o.who).orders++; }); Acc.due('out').forEach(d => { if (d.who) at(d.who).owe += d.left; });
    return [...m.values()].sort((a, b) => (a.last < b.last ? 1 : a.last > b.last ? -1 : a.name.localeCompare(b.name)));
  }
  const get = name => all().filter(x => n(x.name) === n(name))[0];
  function list(q) {
    const l = all().filter(x => !q || n(x.name + (x.phone || '') + (x.what || '')).includes(n(q)));
    screen([q && h('div', { class: 'me', 'data-raw': '' }, q), h('div', { class: 'count' }, h('span', {}, t('Distributors and suppliers') + ' · ' + l.length)), l.length ? l.map(x => h('button', { class: 'item', 'data-who': x.name, onclick: () => one(x.name) }, h('span', {}, h('b', { 'data-raw': '' }, x.name), x.what && h('small', {}, raw(x.what)), h('small', {}, [x.bills > 0 && t('Bills') + ' ' + x.bills, x.owe > 0 && t('To pay') + ' ' + rs(x.owe)].filter(Boolean).join(' · ') || t('No bill yet'))), h('span', { class: 'n' }, h('i', { class: 'go', 'aria-hidden': 'true' })))) : nothing(q ? 'Nothing here' : 'Add your distributors and suppliers here')],
      [['Back', () => App.back(), 'back'], ["Distributor's page", page, 'dpage'], ...(App.links ? App.links.box() : [])], ['Add supplier', () => add(q), 'addby']);
  }
  function add() { ask(t('Suppliers'), PART.map(([k, , q, hint]) => ({ k, q, hint, may: k !== 'name', num: k === 'phone', ok: k === 'name' ? Rare.text : k === 'phone' ? Rare.phoneOk : null, bad: k === 'phone' ? 'Check this phone number' : undefined })).map(x => (x.ok ? x : (delete x.ok, x))), {}, v => { if (get(v.name)) { one(get(v.name).name); toast('Already on this list'); return; } const r = Rare.addBy(v); if (!r.ok) { toast('Fill this first'); return; } one(v.name.trim()); toast('Saved', () => { Stock.undo(); list(); }); }, () => list()); }
  function one(name) {
    const x = get(name); if (!x) { list(); return; } const again = () => one(name), fixed = x.bills > 0 || x.orders > 0;
    const change = ([k, , q, hint]) => ask(x.name, [{ k, q, hint, may: k !== 'name', num: k === 'phone', ...(k === 'name' ? { ok: Rare.text } : k === 'phone' ? { ok: Rare.phoneOk, bad: 'Check this phone number' } : {}) }], { [k]: x[k] || '' }, v => {
      if (k === 'name' && n(v.name) !== n(x.name) && get(v.name)) { again(); toast('Already on this list'); return; } const r = x.id ? Rare.editBy(x.id, { [k]: v[k] || '' }) : Rare.addBy({ name: x.name, phone: x.phone, what: x.what, [k]: v[k] || '' }); if (!r.ok) { toast('Fill this first'); return; } one(k === 'name' ? v.name.trim() : name); toast('Saved', () => { Stock.undo(); one(name); }); }, again);
    const row = p => { const v = x[p[0]], still = p[0] === 'name' && fixed, inn = [h('span', {}, h('small', {}, t(p[1])), v ? h('b', { 'data-raw': '' }, v) : h('b', { class: 'soft' }, t('Tap to write')), still && h('small', {}, t('This name is on your bills')))]; return still ? h('div', { class: 'item', id: 'ed-' + p[0] }, inn) : h('button', { class: 'item', id: 'ed-' + p[0], onclick: () => change(p) }, inn, h('span', { class: 'n small' }, t(v ? 'Change' : 'Add'))); };
    screen([h('p', { class: 'q', id: 'q', 'data-raw': '' }, x.name), h('div', { class: 'count' }, h('span', {}, [t('Bills') + ' ' + x.bills, x.owe > 0 && t('To pay') + ' ' + rs(x.owe), x.last && t('Last bill') + ' ' + day(x.last)].filter(Boolean).join(' · '))), PART.map(row)],
      [['Back', () => list(), 'back'], x.phone && ['Call', () => { location.href = 'tel:' + String(x.phone).replace(/[^\d+]/g, ''); }, 'call'], x.owe > 0 && ['Payments to make', () => { go('acc'); App.topay(); }, 'topay'], ['Return', () => go('dback'), 'dback'], x.id && !fixed && ['Remove', () => { Rare.dropBy(x.id); list(); toast('Removed', () => { Stock.undo(); list(); }); }, 'dropby']].filter(Boolean), ['New order', () => { go('order'); App.orderTo(x.name); }, 'neworder']);
  }
  App.supplier = one;
  function page() { const a = h('a', { href: 'distributor.html', target: '_blank', rel: 'noopener' }); document.body.append(a); a.click(); a.remove(); }
  App.part({ key: 'supp', title: 'Suppliers', also: 'Distributors and suppliers', color: 'mint', ask: 'Distributor or supplier', options: () => [], opens: () => list(), again: () => list(), words: s => list(s) }, {
    'Distributors and suppliers': 'డిస్ట్రిబ్యూటర్లు, సరఫరాదారులు', 'Distributor or supplier': 'డిస్ట్రిబ్యూటర్ లేదా సరఫరాదారు', 'What do they supply?': 'వీళ్ళు ఏం సరఫరా చేస్తారు?', 'Tablets, surgical, baby food': 'మాత్రలు, సర్జికల్, బేబీ ఫుడ్', 'Add your distributors and suppliers here': 'మీ డిస్ట్రిబ్యూటర్లను, సరఫరాదారులను ఇక్కడ చేర్చండి', 'No bill yet': 'ఇంకా బిల్లు లేదు', 'Last bill': 'చివరి బిల్లు', 'This name is on your bills': 'ఈ పేరు మీ బిల్లుల్లో ఉంది', "Distributor's page": 'డిస్ట్రిబ్యూటర్ పేజీ', 'Order, bill, return, all in one place.': 'ఆర్డర్, బిల్లు, వాపసు అన్నీ ఒకే చోట.', Distributors: 'డిస్ట్రిబ్యూటర్లు', 'Tap to write': 'రాయడానికి నొక్కండి'
  });
}
