/* Rare drugs to order, opened from Special drugs. Rules in rare.js */
{
  const { h, t, day, screen, reply, home, ask, undoSave, toast, go } = App, STATE = { wanted: ['Not ordered', ' expired'], ordered: ['Ordered', ''], came: ['Came, give it', ' done'], given: ['Given', ' done'], off: ['Cancelled', ''] };
  const packs = k => k + ' ' + t(k === 1 ? 'pack' : 'packs'), chip = x => { const s = STATE[Rare.state(x)]; return h('span', { class: 'chip' + s[1] }, t(s[0])); }, nothing = () => h('div', { class: 'say' }, t('Nothing here')), back = () => go('reg');
  const line = (b, small, n, tap) => h(tap ? 'button' : 'div', { class: 'item', onclick: tap }, h('span', {}, h('b', { 'data-raw': '' }, b), small.filter(Boolean).map(s => h('small', {}, s))), h('span', { class: 'n small' }, n));
  const row = x => line(x.name, [x.no + ' · ' + day(x.date), h('span', { 'data-raw': '' }, x.who), [chip(x), !x.rx && [' ', h('span', { class: 'chip' }, t('Prescription not seen'))]]], packs(x.qty), () => one(x.id));
  const opts = () => [['Back', back, 'back'], ['Suppliers', suppliers, 'rareby'], Rare.list('', true).length > 0 && ['Finished', () => list('', true), 'rareold']];
  function list(q, old) { const l = Rare.list(q, old); screen([h('div', { class: 'count' }, h('span', {}, t(old ? 'Finished' : 'Rare drugs to order') + ' · ' + l.length)), l.length ? l.map(row) : nothing()], old ? [['Back', () => list(), 'back']] : opts(), ['New request', fresh, 'newrare']); }
  const PHONE = { k: 'phone', q: 'Phone number?', hint: 'Phone', num: true, may: true, ok: Rare.phoneOk, bad: 'Check this phone number' };
  const done = (w, r, id) => reply([w, !r.kept && 'Saved until you close this page'].filter(Boolean), [['Undo', undoSave, 'undo'], id && ['Open', () => one(id), 'openrare'], ['Rare drugs to order', () => list(), 'rare']].filter(Boolean));
  function fresh() {
    ask(t('Rare drugs to order'), [{ k: 'name', q: 'Which medicine?', hint: 'Name and strength', ok: Rare.text }, { k: 'qty', q: 'How many packs?', hint: '1', num: true, ok: v => /^\d{1,4}$/.test(v) && +v > 0 }, { k: 'who', q: "What is the patient's name?", hint: "Patient's name", ok: Rare.text }, PHONE, { k: 'rx', q: 'Did you see the prescription?', only: true, picks: () => [['yes', 'Yes', null, 'rx-yes'], ['no', 'Not yet', null, 'rx-no']] }], {}, v => { const r = Rare.add(v); if (r.ok) done(v.name + ': ' + t('noted for') + ' ' + v.who, r, r.ids[0]); else toast('Fill this first'); }, () => list());
  }
  function one(id) {
    const x = Rare.get(id); if (!x) { list(); return; } const s = Rare.state(x), dl = (k, v) => v && h('div', {}, h('dt', {}, t(k)), h('dd', { 'data-raw': '' }, v)), act = f => () => { const r = f(id); if (r.ok) one(id); else toast(r.why || 'Fill this first'); };
    screen([h('section', { class: 'card plain rec' }, h('h2', { 'data-raw': '' }, x.name), h('p', {}, chip(x), !x.rx && [' ', h('span', { class: 'chip' }, t('Prescription not seen'))]), Rare.refused(x) && h('p', {}, h('span', { 'data-raw': '' }, x.from), ': ' + t('Not available')), h('dl', {}, h('div', {}, h('dt', {}, t('Quantity')), h('dd', {}, packs(x.qty))), dl("Patient's name", x.who), dl('Phone', x.phone), s !== 'wanted' && dl('Supplier', x.from), dl('Number', x.no + ' · ' + day(x.date))))],
      [['Back', () => list('', s === 'given' || s === 'off'), 'back'], !x.rx && ['Prescription seen', act(Rare.seen), 'rxseen'], !['given', 'off'].includes(s) && ['Cancel', () => { const r = Rare.off(id); if (r.ok) done(x.name + ': ' + t('Cancelled'), r); }, 'rareoff'], s === 'came' && ['Purchase', () => go('buy'), 'tobuy']],
      s === 'wanted' ? ['Order it', () => who(x), 'rareorder'] : s === 'ordered' ? ['It came', act(Rare.came), 'rarecame'] : s === 'came' ? ['Given to the patient', act(Rare.given), 'raregiven'] : null);
  }
  /* his own suppliers first, then the distributors he buys from */
  function who(x) {
    const l = [...Rare.by().map(w => w.name), ...Orders.distributors()].filter((w, i, a) => a.findIndex(q => Stock.norm(q) === Stock.norm(w)) === i).slice(0, 6);
    ask(x.name, [{ k: 'who', q: 'From which supplier?', hint: 'Supplier', ok: Rare.text, picks: () => l.map(w => [w, w]) }], {}, v => { const r = Rare.order(x.id, v.who); if (r.ok) done([v.who + ': ' + x.name + ', ' + packs(x.qty)][0], r, x.id); }, () => one(x.id));
  }
  function suppliers() {
    const l = Rare.by(); screen([h('div', { class: 'count' }, h('span', {}, t('Suppliers') + ' · ' + l.length)), l.length ? l.map(w => line(w.name, [w.what && h('span', { 'data-raw': '' }, w.what), w.phone], '', () => screen([line(w.name, [w.what && h('span', { 'data-raw': '' }, w.what), w.phone], '')], [['Back', suppliers, 'back'], ['Remove', () => { Rare.dropBy(w.id); suppliers(); toast('Removed', () => { Stock.undo(); suppliers(); }); }, 'dropby']]))) : nothing()], [['Back', () => list(), 'back']],
      ['Add supplier', () => ask(t('Suppliers'), [{ k: 'name', q: "What is the supplier's name?", hint: 'Supplier', ok: Rare.text }, PHONE, { k: 'what', q: 'Which drugs does he supply?', hint: 'Cancer, kidney, blood', may: true }], {}, v => { const r = Rare.addBy(v); if (r.ok) suppliers(); else toast('Fill this first'); }, suppliers), 'addby']);
  }
  App.rare = list;
  App.words({ 'Rare drugs to order': 'అరుదైన మందుల ఆర్డర్', 'New request': 'కొత్త మందు రాయండి', Suppliers: 'సరఫరాదారులు', Supplier: 'సరఫరాదారు', Finished: 'పూర్తయినవి', 'Which medicine?': 'ఏ మందు?', 'Name and strength': 'పేరు, శక్తి', 'Phone number?': 'ఫోన్ నంబర్?', 'Check this phone number': 'ఈ ఫోన్ నంబర్ చూడండి', 'Did you see the prescription?': 'ప్రిస్క్రిప్షన్ చూశారా?', 'Not yet': 'ఇంకా లేదు', 'Prescription not seen': 'ప్రిస్క్రిప్షన్ చూడలేదు', 'Prescription seen': 'ప్రిస్క్రిప్షన్ చూశాను', 'noted for': 'రాసుకున్నాను:', 'Came, give it': 'వచ్చింది, ఇవ్వాలి', Given: 'ఇచ్చారు', 'Order it': 'ఆర్డర్ చేయండి', 'It came': 'వచ్చింది', 'Given to the patient': 'రోగికి ఇచ్చాను', 'From which supplier?': 'ఏ సరఫరాదారు నుంచి?', 'Add supplier': 'సరఫరాదారుని కలపండి', "What is the supplier's name?": 'సరఫరాదారు పేరు ఏమిటి?', 'Which drugs does he supply?': 'ఏ మందులు ఇస్తారు?', 'Cancer, kidney, blood': 'క్యాన్సర్, కిడ్నీ, రక్తం' });
}
