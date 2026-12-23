/* Data bank (owner, 22 Dec 2026: "Where is data bank?"; 5:03 PM: "where to find the drug, other details like substitute indications, uses, side effects, etc."): type a name, see the company, the strength and the H / H1 / X mark; a tap opens its details, substitutes, and uses.
   Uses come from guide.js: written by AI and not checked, so every one carries the mark "Not checked, for chemist only" (owner's yes, 5:05 PM). Never show them to patients or on the distributor's page. Side effects, interactions and precautions are not in the data bank yet: nothing may be written here from general knowledge.
   Only reads the medicine list (meds.js); no prices, because the bank's prices are not shown in this app. */
{
  const { h, t, screen, reply, home, go } = App; const STEP = 25; let q = '', n = STEP;
  const own = name => (Stock.book('sched')[0] || {})[Stock.norm(name)], mark = m => { const s = own(m.name); return s === 'no' ? '' : s || m.mark; };
  const says = k => (k === '?' ? 'The medicine list is not sure' : k === 'H' ? 'Prescription needed' : k ? 'Prescription needed, write in the register' : 'No special mark');
  const chips = m => m.banned && h('span', { class: 'chip expired' }, t('On the banned list'));
  const what = m => [m.strength, m.form].filter(Boolean).join(' · ');
  const row = m => h('button', { class: 'item', 'data-id': m.id, onclick: () => one(m) }, h('span', {}, h('b', { 'data-raw': '' }, m.name), h('small', { 'data-raw': '' }, m.company || t('Company not known')), what(m) && h('small', { 'data-raw': '' }, what(m)), m.banned && h('small', {}, chips(m))), h('span', { class: 'n mark' }, mark(m) || '–', h('i', { class: 'go', 'aria-hidden': 'true' })));
  /* from = where a list was opened from; Back goes there */
  let from = null; App.bankList = (s, back) => { from = back; list(s); };
  function list(s, more) {
    q = s; n = more ? n + STEP : STEP; const l = Stock.bank(q), me = h('div', { class: 'me', 'data-raw': '' }, q);
    const own = App.newRows(q), end = from ? ['Back', from, 'back'] : ['Close', home, 'close']; if (!l.length) { if (own.length) { screen([me, own], [end]); return; } screen([me, h('div', { class: 'say', id: 'reply' }, Stock.ready() ? t('Not in the medicine list') : t('Medicine list did not open. Try again.'))], [end]); return; }
    screen([me, own, h('div', { class: 'count' }, h('span', {}, t('Medicines') + ' · ' + l.length)), l.slice(0, n).map(row)], [l.length > n && ['Show more', () => { const y = scrollY; list(q, true); scrollTo(0, y); }, 'more'], end]);
  }
  /* uses and advice: a big file, opened only when somebody looks at a medicine */
  let guide = null; const uses = () => guide || (guide = new Promise(ok => document.head.append(h('script', { src: 'guide.js', onload: ok, onerror: () => { guide = null; ok(); } }))));
  const NOTE = 'Not checked, for chemist only', none = () => t('Not available yet'), title = (w, id, n) => h('div', { class: 'count', id }, h('span', {}, t(w) + (n == null ? '' : ' · ' + n)));
  /* each medicine inside by itself; Urdu has no words of its own yet, so English is shown and said so */
  function advice(m) {
    const L = document.documentElement.lang, k = { te: 2, hi: 3 }[L] || 1, G = window.GUIDE || {}, parts = m.salt.split(' + ').map(x => x.trim()).filter(Boolean);
    return parts.map(x => { const g = G[Stock.norm(x)] || G[Stock.norm(x.replace(/\(.*?\)/g, ''))]; return h('div', { class: 'item tell' }, h('span', {}, h('b', { 'data-raw': '' }, x), g ? [h('span', { class: 'say2', 'data-raw': '', dir: k === 1 ? 'ltr' : null, lang: k === 1 ? 'en' : null }, g[k]), h('small', {}, h('span', { class: 'chip' }, t(NOTE)), L === 'ur' && [' ', t('Only in English for now')])] : h('small', {}, none()))); });
  }
  let shown = 0, most = 10, back = null; App.bankOne = one; App.bankRow = (m, past) => { const b = row(m); if (past) b.onclick = () => one(m, past); return b; };
  async function one(m, past) {
    back = past || null; const mine = ++shown; most = 10; draw(m); scrollTo(0, 0); if (!window.GUIDE && !m.banned) { await uses(); if (mine === shown && document.getElementById('bankone')) { const y = scrollY; draw(m); scrollTo(0, y); } }
  }
  function draw(m) {
    const k = mark(m), dl = (a, b, raw) => b && h('div', {}, h('dt', {}, t(a)), h('dd', raw ? { 'data-raw': '' } : {}, b)), have = Stock.list(m.name).reduce((a, x) => a + x.qty, 0), last = Purchase.list(m.name).filter(b => b.who && b.lines.some(l => Stock.norm(l.name) === Stock.norm(m.name)))[0], g = Gst.of(m.name, Sale.today());
    const o = Stock.others(m.id), rx = ['H', 'H1', 'X'].includes(k), jump = id => () => document.getElementById(id).scrollIntoView({ behavior: 'smooth', block: 'start' });
    screen([back && back.top && h('p', { class: 'q', id: 'q' }, t(back.top)), h('section', { class: 'card plain rec', id: 'bankone' }, h('h2', { 'data-raw': '' }, m.name), m.banned && h('p', {}, chips(m)), h('dl', {}, dl('Company', m.company || t('Company not known'), true), dl('Medicine inside', m.salt, true), dl('Strength', m.strength, true), dl('Type', [m.form, m.rel].filter(Boolean).join(' · '), true), dl('Schedule', (k && k !== '?' ? k + ' · ' : '') + t(says(k))), dl('In stock', String(have)), last && dl('Last bought from', last.who, true), dl('GST', (g.rate == null ? '?' : g.rate + '%') + ' · HSN ' + g.hsn + (g.ask ? ' · ' + t(g.ask === 'rate' ? 'GST rate to check' : 'Same GST, HSN to check') : '')))),
      m.banned || m.doubt ? h('div', { class: 'say warn' }, t(m.banned ? 'On the banned list' : 'This medicine is being checked, so no substitutes')) : [
        title('Uses and advice', 'uses'), !window.GUIDE && guide ? h('div', { class: 'say' }, t('Opening')) : advice(m),
        title('Same medicine, other brands', 'subs', o.clear ? o.list.length : null), rx && o.list.length > 0 && h('div', { class: 'say warn' }, t('Ask the doctor before changing the brand')),
        !o.clear ? h('div', { class: 'say' }, t('The strength is not clear in the list, so no substitutes are shown')) : o.list.length ? o.list.slice(0, most).map(x => { const q = Stock.list(x.name).reduce((a, i) => a + i.qty, 0); return h('button', { class: 'item', 'data-id': x.id, onclick: () => one(x) }, h('span', {}, h('b', { 'data-raw': '' }, x.name), h('small', { 'data-raw': '' }, x.company || t('Company not known')), q > 0 && h('small', {}, h('span', { class: 'chip done' }, t('In stock') + ' ' + q))), h('span', { class: 'n mark' }, h('i', { class: 'go', 'aria-hidden': 'true' }))); }) : h('div', { class: 'say' }, t('No other brand in the list')),
        o.list.length > most && h('button', { class: 'lite', id: 'moresubs', onclick: () => { most += 25; const y = scrollY; draw(m); scrollTo(0, y); } }, App.pic('moresubs'), t('Show more')),
        ['Side effects', 'Do not mix with', 'Take care'].map(w => h('div', { class: 'item tell' }, h('span', {}, h('b', {}, t(w)), h('small', {}, none()))))]],
    [['Back', () => { shown++; back ? back.go() : list(q); }, 'back'], !m.banned && !m.doubt && [t('Other brands') + (o.clear ? ' (' + o.list.length + ')' : ''), jump('subs'), 'tosubs'], !m.banned && !m.doubt && ['Uses', jump('uses'), 'touses'], ['Close', () => { shown++; home(); }, 'close']], back && back.next);
  }
  App.part({ key: 'bank', title: 'Medicine information', color: 'sky', ask: 'Type medicine', top: 'Update your shop, train your staff', options: () => { q = ''; from = null; return App.newOpts(); }, typed: (name, said) => { from = null; list(said || name); }, again: () => (q ? list(q) : home()) }, {
    'Medicine information': 'మందుల సమాచారం', Medicines: 'మందులు', 'Show more': 'మరిన్ని చూడండి', Company: 'కంపెనీ', 'Company not known': 'కంపెనీ తెలియదు', 'Medicine inside': 'అందులో ఉన్న మందు', Type: 'రకం', 'No special mark': 'ప్రత్యేక గుర్తు లేదు', 'Prescription needed, write in the register': 'చీటీ కావాలి, రిజిస్టర్‌లో రాయండి', 'On the banned list': 'నిషేధిత జాబితాలో ఉంది', 'Not checked, for chemist only': 'చెక్ చేయలేదు, కెమిస్ట్ కోసం మాత్రమే', 'Not available yet': 'ఇంకా లేదు', 'Only in English for now': 'ఇప్పటికి ఇంగ్లీష్‌లో మాత్రమే', 'Last bought from': 'చివరిగా కొన్నది', 'This medicine is being checked, so no substitutes': 'ఈ మందును చూస్తున్నారు, అందుకే బదులు మందులు లేవు', 'Uses and advice': 'ఉపయోగాలు, సలహా', Uses: 'ఉపయోగాలు', Opening: 'తెరుస్తోంది', 'Same medicine, other brands': 'అదే మందు, వేరే బ్రాండ్లు', 'Other brands': 'వేరే బ్రాండ్లు', 'Ask the doctor before changing the brand': 'బ్రాండ్ మార్చే ముందు డాక్టర్‌ను అడగండి', 'The strength is not clear in the list, so no substitutes are shown': 'జాబితాలో శక్తి స్పష్టంగా లేదు, అందుకే బదులు మందులు చూపించలేదు', 'No other brand in the list': 'జాబితాలో వేరే బ్రాండ్ లేదు', 'Side effects': 'దుష్ప్రభావాలు', 'Do not mix with': 'వీటితో కలపకూడదు', 'Take care': 'జాగ్రత్తలు'
  });
}
