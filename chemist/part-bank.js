/* Data bank (owner, 22 Dec 2026: "Where is data bank?"): type a name, see the company, the strength and the H / H1 / X mark. Only reads the medicine list (meds.js); no prices, because the bank's prices are not shown in this app. */
{
  const { h, t, screen, reply, home, go } = App; const STEP = 25; let q = '', n = STEP;
  const own = name => (Stock.book('sched')[0] || {})[Stock.norm(name)], mark = m => { const s = own(m.name); return s === 'no' ? '' : s || m.mark; };
  const says = k => (k === '?' ? 'The medicine list is not sure' : k === 'H' ? 'Prescription needed' : k ? 'Prescription needed, write in the register' : 'No special mark');
  const chips = m => m.banned && h('span', { class: 'chip expired' }, t('On the banned list'));
  const what = m => [m.strength, m.form].filter(Boolean).join(' · ');
  const row = m => h('button', { class: 'item', 'data-id': m.id, onclick: () => one(m) }, h('span', {}, h('b', { 'data-raw': '' }, m.name), h('small', { 'data-raw': '' }, m.company || t('Company not known')), what(m) && h('small', { 'data-raw': '' }, what(m)), m.banned && h('small', {}, chips(m))), h('span', { class: 'n mark' }, mark(m) || '–'));
  function list(s, more) {
    q = s; n = more ? n + STEP : STEP; const l = Stock.bank(q), me = h('div', { class: 'me', 'data-raw': '' }, q);
    if (!l.length) { screen([me, h('div', { class: 'say', id: 'reply' }, Stock.ready() ? t('Not in the medicine list') : t('Medicine list did not open. Try again.'))], [['Close', home, 'close']]); return; }
    screen([me, h('div', { class: 'count' }, h('span', {}, t('Medicines') + ' · ' + l.length)), l.slice(0, n).map(row)], [l.length > n && ['Show more', () => { const y = scrollY; list(q, true); scrollTo(0, y); }, 'more'], ['Close', home, 'close']]);
  }
  function one(m) {
    const k = mark(m), dl = (a, b, raw) => b && h('div', {}, h('dt', {}, t(a)), h('dd', raw ? { 'data-raw': '' } : {}, b)), have = Stock.list(m.name).reduce((a, x) => a + x.qty, 0);
    screen([h('section', { class: 'card plain rec' }, h('h2', { 'data-raw': '' }, m.name), m.banned && h('p', {}, chips(m)), h('dl', {}, dl('Company', m.company || t('Company not known'), true), dl('Medicine inside', m.salt, true), dl('Strength', m.strength, true), dl('Type', m.form, true), dl('Schedule', (k && k !== '?' ? k + ' · ' : '') + t(says(k))), dl('In stock', String(have))))], [['Back', () => list(q), 'back'], ['Close', home, 'close']]);
  }
  App.part({ key: 'bank', title: 'Data bank', color: 'sky', ask: 'Type medicine', options: () => [], typed: (name, said) => list(said || name), again: () => (q ? list(q) : home()) }, {
    'Data bank': 'డేటా బ్యాంక్', Medicines: 'మందులు', 'Show more': 'మరిన్ని చూడండి', Company: 'కంపెనీ', 'Company not known': 'కంపెనీ తెలియదు', 'Medicine inside': 'అందులో ఉన్న మందు', Type: 'రకం', 'No special mark': 'ప్రత్యేక గుర్తు లేదు', 'Prescription needed, write in the register': 'చీటీ కావాలి, రిజిస్టర్‌లో రాయండి', 'On the banned list': 'నిషేధిత జాబితాలో ఉంది'
  });
}
