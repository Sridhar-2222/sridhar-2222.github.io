/* Customer return and Cancel bill, opened from a saved sale or bill */
{
  const { h, t, rs, day, screen, reply, ask, choice, undoSave } = App;
  /* 25 tablets of a 10-tablet strip: "2 strips + 5 tablets" */
  App.amount = (u, per) => { const w = (k, one, many) => k + ' ' + t(k === 1 ? one : many); if (!(per > 1)) return w(u, 'pack', 'packs'); const s = Math.floor(u / per), l = u % per; return [s && w(s, 'strip', 'strips'), l && w(l, 'tablet', 'tablets')].filter(Boolean).join(' + ') || '0'; };
  /* how many of a medicine: All with one tap, or a number in strips or tablets. done(units) */
  App.howMany = (head, max, per, done, back, q) => {
    let unit = per > 1 && max < per ? 'loose' : 'pack'; const units = v => (v === 'all' ? max : /^\d+$/.test(v) ? +v * (unit === 'pack' ? per || 1 : 1) : 0);
    ask(head, [{ k: 'n', q: q || 'How many?', hint: 'How many?', num: true, mid: again => h('div', { class: 'mid' }, h('span', {}, App.amount(max, per)), per > 1 && max >= per && choice([['loose', 'Tablets'], ['pack', 'Strips']], unit, v => { unit = v; again(); })), picks: () => [['all', t('All') + ' · ' + App.amount(max, per), null, 'all']], ok: v => units(v) > 0 && units(v) <= max, bad: 'Not more than what is there' }], {}, v => done(units(v.n)), back);
  };
  const CHIP = { part: ['chip', 'Some returned'], return: ['chip', 'Returned'], cancel: ['chip expired', 'Cancelled'] };
  App.saleChip = s => { const c = CHIP[Back.state(s)]; return c ? h('span', { class: c[0] }, t(c[1])) : null; };
  /* what came back, under the sale */
  App.saleBacks = s => Back.of(s.id).map(b => h('div', { class: 'item' }, h('span', {}, h('b', {}, t(b.kind === 'cancel' ? 'Cancelled' : 'Returned') + ' · ' + b.no), h('small', {}, day(b.date) + (b.why ? ' · ' + t(b.why) : '')), b.lines.map(q => h('small', {}, s.lines[q.i].name + ': ' + App.amount(q.units, Stock.per(s.lines[q.i].from[q.j])))), !b.fit && h('small', {}, t('Not put in stock'))), h('span', { class: 'n' }, '− ' + rs(b.total))));
  /* the two buttons on a saved sale; after = where to go when he leaves */
  App.saleActs = (s, after) => (['return', 'cancel'].includes(Back.state(s)) ? [] : [['Customer return', () => returned(s, after), 'cust-return'], [s.kind === 'bill' ? 'Cancel bill' : 'Cancel sale', () => cancel(s, after), 'cancel-bill']]);
  const rowOf = (r, n, tap) => h(tap ? 'button' : 'div', { class: 'item', onclick: tap }, h('span', {}, h('b', {}, r.name), h('small', {}, [r.batch, r.exp && t('Exp') + ' ' + Stock.showExp(r.exp)].filter(Boolean).join(' · ')), r.hand && h('small', {}, t('Written by hand. Stock does not change'))), h('span', { class: 'n small' }, n));
  /* the last look: money to give back, and how */
  function last(s, m, words, rows, save, after, label) {
    let by = s.pay === 'upi' ? 'upi' : 'cash'; const how = h('div', { class: 'mid' }), draw = () => how.replaceChildren(h('span', {}, t('Give back by')), choice([['cash', 'Cash'], ['upi', 'UPI']], by, v => { by = v; draw(); })); draw();
    screen([h('p', { class: 'q', id: 'q' }, m.give > 0 ? t('Give back') + ' ' + rs(m.give) : t('No money to give back')), m.cut > 0 && h('div', { class: 'count' }, h('span', {}, t('Taken off the due')), h('b', {}, rs(m.cut))), m.give > 0 && how, h('p', { class: 'note' }, t(words)), rows], [['Back', after, 'back']],
      [label, () => { const r = save(m.give > 0 ? by : ''); if (!r.ok) { App.toast('Could not save. Try again.'); return; } const b = Back.get(r.ids[0]); reply([(s.no || s.lines[0].name) + ': ' + t(b.kind === 'cancel' ? 'Cancelled' : 'Return saved'), b.total - b.cut > 0 && t('Give back') + ' ' + rs(b.total - b.cut) + ' · ' + t(b.by === 'upi' ? 'UPI' : 'Cash'), b.cut > 0 && t('Taken off the due') + ' ' + rs(b.cut), b.fit ? 'Back in stock' : 'Not put in stock', !r.kept && 'Saved until you close this page'].filter(Boolean), [['Undo', undoSave, 'undo'], App.see()]); }, 'okback']);
  }
  function cancel(s, after) {
    ask(t(s.kind === 'bill' ? 'Cancel bill' : 'Cancel sale') + ' ' + (s.no || rs(s.total)), [{ k: 'why', q: 'Why?', hint: 'Why?', picks: () => [['Mistake in the bill', 'Mistake in the bill', null, 'why1'], ['Customer did not take it', 'Customer did not take it', null, 'why2']], ok: v => /[^\s\d]{2}/.test(v) }], {}, v => {
      const m = Back.money(s, Back.everything(s)); last(s, m, Back.rows(s).filter(r => r.left > 0).every(r => r.hand) ? 'These do not go back to stock' : 'All these go back to stock', Back.rows(s).filter(r => r.left > 0).map(r => rowOf(r, App.amount(r.left, r.per))), by => Back.cancel(s.id, { by, why: v.why }), after, s.kind === 'bill' ? 'Cancel bill' : 'Cancel sale');
    }, after);
  }
  function returned(s, after) {
    const rows = Back.rows(s).filter(r => r.left > 0), got = new Map(), lone = rows.length === 1;
    const many = r => App.howMany(r.name, r.left, r.per, u => { got.set(r, u); lone ? fit() : pick(); }, () => { got.delete(r); lone ? after() : pick(); }, 'How many came back?');
    function pick() { if (lone) { many(rows[0]); return; } screen([h('p', { class: 'q', id: 'q' }, t('Which medicine came back?')), rows.map(r => rowOf(r, (got.has(r) ? '✓ ' : '') + App.amount(got.get(r) || r.left, r.per), () => (got.has(r) ? (got.delete(r), pick()) : many(r))))], [['Back', after, 'back']], got.size ? ['Next', fit, 'gotnext'] : null); if (got.size) document.querySelectorAll('main .item').forEach((e, i) => { if (got.has(rows[i])) e.setAttribute('aria-pressed', 'true'); }); }
    const fit = () => ask(t('Customer return'), [{ k: 'fit', q: 'Can it be sold again?', only: true, picks: () => [['yes', 'Yes', null, 'fit-yes'], ['no', 'No', null, 'fit-no']] }], {}, v => {
      const picks = [...got].map(([r, units]) => ({ i: r.i, j: r.j, units })), m = Back.money(s, picks); last(s, m, v.fit === 'yes' && [...got].some(([r]) => !r.hand) ? 'These go back to stock' : 'These do not go back to stock', [...got].map(([r, u]) => rowOf(r, App.amount(u, r.per))), by => Back.save(s.id, picks, { by, fit: v.fit === 'yes' }), pick, 'Save return');
    }, pick);
    pick();
  }
  App.saleReturn = returned;
  App.words({ 'Customer return': 'కస్టమర్ తిరిగి ఇచ్చారు', 'Cancel bill': 'బిల్లు రద్దు', 'Cancel sale': 'అమ్మకం రద్దు', 'Some returned': 'కొన్ని తిరిగి వచ్చాయి', Returned: 'తిరిగి వచ్చింది', Cancelled: 'రద్దు', 'Not put in stock': 'స్టాక్‌లో పెట్టలేదు', 'Give back': 'తిరిగి ఇవ్వండి', 'Give back by': 'ఎలా ఇస్తారు?', 'No money to give back': 'డబ్బు ఇవ్వక్కర్లేదు', 'Taken off the due': 'బాకీలో తగ్గించాను', 'Return saved': 'తిరిగి వచ్చింది, సేవ్ అయింది', 'Back in stock': 'స్టాక్‌లో చేర్చాను', 'Could not save. Try again.': 'సేవ్ కాలేదు. మళ్లీ నొక్కండి.', 'Why?': 'ఎందుకు?', 'Mistake in the bill': 'బిల్లులో తప్పు', 'Customer did not take it': 'కస్టమర్ తీసుకోలేదు', 'All these go back to stock': 'ఇవన్నీ స్టాక్‌లోకి వెళ్తాయి', 'These go back to stock': 'ఇవి స్టాక్‌లోకి వెళ్తాయి', 'These do not go back to stock': 'ఇవి స్టాక్‌లోకి వెళ్లవు', 'How many came back?': 'ఎన్ని తిరిగి వచ్చాయి?', 'Which medicine came back?': 'ఏ మందు తిరిగి వచ్చింది?', 'Can it be sold again?': 'దీన్ని మళ్లీ అమ్మవచ్చా?', 'Save return': 'సేవ్ చేయండి', strip: 'స్ట్రిప్', strips: 'స్ట్రిప్‌లు', All: 'అన్నీ', 'Not more than what is there': 'ఉన్న దాని కన్నా ఎక్కువ రాయకండి', Returns: 'తిరిగి వచ్చినవి' });
}
