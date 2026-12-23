/* Closing stock by batch and the weekly count (owner, 23 Dec 2026, 10:19 AM: "the importance for the closing stock to show is remaining stock. Remaining stock in terms of batch number, quantity, and MRP"; 10:28 AM "Yes, build this"). Rules in batch.js */
{
  const { h, t, rs, day, screen, toast } = App, $ = id => document.getElementById(id), amt = (u, p) => App.amount(u, p), leave = () => (me.from ? App.inside(me.from.key) : App.plain());
  const total = l => { const p = l[0].per; return l.every(r => r.per === p) ? k => amt(l.reduce((a, r) => a + r[k], 0), p) : k => String(l.reduce((a, r) => a + r[k], 0)); };
  function page(q) {
    const l = Batch.products(typeof q === 'string' ? q : ''), some = l.some(x => x.left > 0);
    screen([!l.length ? h('div', { class: 'say' }, t('Not in stock')) : [h('div', { class: 'count' }, h('span', {}, t('Closing stock') + ' · ' + l.length)), l.slice(0, 300).map(x => h('button', { class: 'item', onclick: () => one(x.name) }, h('span', {}, h('b', { 'data-raw': '' }, x.name), h('small', {}, x.batches + ' ' + t(x.batches === 1 ? 'batch' : 'batches'))), h('span', { class: 'n small' }, x.mixed ? String(x.left) : x.left ? amt(x.left, x.per) : '0')))]], [['Back', leave, 'back']], some && ['Count a few', begin, 'countnow']);
  }
  /* one line for each batch: came, sold, left. They always add up to what the product has */
  function one(name) {
    const l = Batch.rows(name), cell = (k, v) => h('div', {}, h('dt', {}, t(k)), h('dd', {}, v)), T = total(l);
    screen([h('div', { class: 'what' }, h('div', {}, h('b', { 'data-raw': '' }, name))), l.map(r => h('section', { class: 'card plain bline' + (r.left > 0 ? '' : ' gone'), 'data-id': r.id }, h('h2', { 'data-raw': '' }, r.batch || t('No batch number')), h('p', {}, [r.exp ? t('Exp') + ' ' + Stock.showExp(r.exp) : t('No expiry'), +r.mrp > 0 && 'MRP ' + rs(r.mrp)].filter(Boolean).join(' · ')), h('dl', { class: 'csl' }, cell('Came', amt(r.came, r.per)), cell('Sold', amt(Math.max(0, r.sold), r.per)), cell('Left', amt(r.left, r.per))),
      r.other !== 0 && h('small', {}, t('Returned or corrected') + ': ' + (r.other > 0 ? '-' : '+') + amt(Math.abs(r.other), r.per)), Object.keys(r.as).map(b => h('small', {}, amt(r.as[b], r.per) + ' ' + t('given as batch') + ' ', h('span', { 'data-raw': '' }, b))))),
      l.length > 1 && h('section', { class: 'card plain bline all', id: 'btotal' }, h('h2', {}, t('Total')), h('dl', { class: 'csl' }, cell('Came', T('came')), cell('Sold', T('sold')), cell('Left', T('left'))))], [['Back', page, 'back'], l.some(r => r.left > 0) && ['Count this', () => run(l.filter(r => r.left > 0).map(r => r.id)), 'countone']]);
  }

  /* ---- the count: he writes what is on the shelf; the app's own number is not shown first ---- */
  const begin = () => run(Batch.pick(5));
  function run(ids) { let ok = 0, off = 0, k = 0; const step = () => { if (k >= ids.length) { end(ok, off); return; } shelf(ids[k], k + 1, ids.length, right => { right ? ok++ : off++; k++; step(); }, () => { k++; step(); }); }; step(); }
  function shelf(id, k, all, done, skip) {
    const x = Stock.get(id); if (!x) { skip(); return; } const p = Stock.per(x), inp = {}, f = (key, label) => { inp[key] = h('input', { id: 'c' + key, type: 'text', inputmode: 'numeric', maxlength: 5, autocomplete: 'off' }); inp[key].addEventListener('input', () => inp[key].parentNode.classList.remove('bad')); return h('div', { class: 'f' + (p ? '' : ' w6') }, h('label', { for: 'c' + key }, t(label)), inp[key]); };
    const save = () => { const a = Say.digits(inp.pack.value).trim(), b = p ? Say.digits(inp.loose.value).trim() : ''; if (!/^\d{1,5}$/.test(a) || (b && !/^\d{1,5}$/.test(b))) { inp.pack.parentNode.classList.add('bad'); toast('Fill this first'); inp.pack.focus(); return; } const r = Batch.count(id, +a, +b || 0); if (!r.ok) { toast('Could not save. Try again.'); return; } done(r.right); };
    screen([h('div', { class: 'count' }, h('span', {}, t('Count') + ' ' + k + ' / ' + all)), h('p', { class: 'q', id: 'q' }, t('How many are on the shelf?')), h('section', { class: 'takeb' }, h('small', { 'data-raw': '' }, x.name), h('b', { 'data-raw': '' }, x.batch || t('No batch number')), h('span', {}, x.exp ? t('Expiry') + ' ' + Stock.showExp(x.exp) : t('No expiry'))), h('section', { class: 'card', id: 'countcard' }, f('pack', p ? 'Strips' : 'Packs'), p > 0 && f('loose', 'Loose tablets'))], [['Back', page, 'back'], ['Skip', skip, 'skipcount']], ['Next', save, 'countok']);
    inp.pack.focus({ preventScroll: true }); typed = s => { const q = String(s).match(/\d+/g) || []; if (q[0]) inp.pack.value = q[0]; if (q[1] && p) inp.loose.value = q[1]; }; $('countcard').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); save(); } });
  }
  let typed = null;
  App.countItem = id => run([id]);
  function end(ok, off) { if (!ok && !off) { page(); return; } screen([h('div', { class: 'say' }, h('p', {}, t('Right') + ': ' + ok), h('p', {}, t('To check') + ': ' + off)), off > 0 && h('div', { class: 'say' }, t('Stock is not changed. Look again at the shelf, then decide'))], [['Back', page, 'back']], off > 0 && ['See what to check', () => App.go('rand'), 'seecheck']); }

  const me = { key: 'bst', title: 'Closing stock', color: 'mint', ask: 'Type medicine', options: () => { queueMicrotask(() => { if (!$('main').childElementCount && document.body.classList.contains('work') && App.where()[1] === 'Closing stock') page(); }); return []; }, words: s => { if ($('countcard')) { typed(Say.digits(s)); return; } page(Say.indic(s) ? Say.en(s) : s); } };
  App.part(me, { 'Closing stock': 'మిగిలిన స్టాక్', batch: 'బ్యాచ్', batches: 'బ్యాచ్‌లు', Came: 'వచ్చినవి', 'Returned or corrected': 'వాపసు లేదా సరిదిద్దినవి', 'given as batch': 'ఈ బ్యాచ్‌గా ఇచ్చారు:', 'Count a few': 'కొన్ని లెక్కించండి', 'Count this': 'ఇది లెక్కించండి', Count: 'లెక్క', 'How many are on the shelf?': 'షెల్ఫ్‌లో ఎన్ని ఉన్నాయి?', Right: 'సరిపోయినవి', 'Stock is not changed. Look again at the shelf, then decide': 'స్టాక్ మార్చలేదు. షెల్ఫ్ మళ్ళీ చూసి నిర్ణయించండి', 'See what to check': 'చూడాల్సినవి చూడండి' });
}
