/* Functions 5 and 6: go through a list and decide for each medicine */
{
  const { h, t, rs, screen, stockRow, home } = App;
  const NAME = { return: 'Return', discard: 'Discard', discount: 'Discount', keep: 'Keep', clear: 'Clear', first: 'Sell first', review: 'Mark for review', fill: 'Fill expiry' };
  /* c: { key, title, color, why, lists: [[id, words]], get(id), acts(x) -> [kinds], note(x) } */
  function review(c, words) {
    let now = c.lists[0][0];
    const lists = () => c.lists.map(l => [l[1], () => open(l[0]), 'x-' + l[0]]);
    const row = (x, tap) => { const r = stockRow(x, tap); if (c.tag && c.tag(x)) r.firstChild.append(h('small', {}, h('span', { class: 'chip done' }, t(c.tag(x))))); if (c.note) r.firstChild.append(h('small', {}, c.note(x))); return r; };
    function open(id, said, most = 120) {
      now = id; const l = c.get(id), name = (c.lists.filter(x => x[0] === id)[0] || [0, c.name && c.name(id)])[1];
      screen([said && h('div', { class: 'say', id: 'reply' }, h('p', {}, said)), h('div', { class: 'count' }, h('span', {}, t(name) + ' · ' + l.length), h('b', {}, rs(Marks.total(l)))), c.foot && c.foot() > 0 && h('div', { class: 'count', id: 'nodate' }, h('span', {}, t('Purchase date not known') + ' · ' + c.foot())), l.length ? l.slice(0, most).map(x => row(x, () => one(x.id))) : h('div', { class: 'say' }, h('p', {}, t((c.empty && c.empty(id)) || 'Nothing here'))), l.length > most && h('button', { class: 'lite', id: 'moresubs', onclick: () => { const y = scrollY; open(id, '', most + 120); scrollTo(0, y); } }, App.pic('moresubs'), t('Show more'))],
        [said && ['Undo', () => { Stock.undo(); open(id); }, 'undo'], ...lists().filter(x => x[2] !== 'x-' + id), ['What I marked', marked, 'marked']]);
    }
    function one(id) {
      const x = Stock.get(id), go = (k, pct, u, to) => { const r = Marks.mark(id, k, c.why, pct, u, to); if (!r.ok) App.toast(r.why || 'Fill this first'); else open(now, x.name + ': ' + t(NAME[k]) + (k === 'discount' ? ' ' + pct + '%' : k === 'fill' ? ' ' + Stock.showExp(pct) : '') + (u ? ' · ' + App.amount(u, Stock.per(x)) : '') + (to ? ' · ' + to : '')); };
      /* a return goes to the distributor who sold it; asked only when the app does not know */
      const send = (k, u) => { if (k !== 'return') { go(k, 0, u); return; } const s = Dist.seller(id); if (s) { go(k, 0, u, s.who); return; } App.ask(x.name + ': ' + t('Return'), [{ k: 'who', q: 'To which distributor?', hint: "Distributor's name", may: true, ok: v => !v || Dist.okText(v), picks: () => Orders.distributors().map(w => [w, w]) }], {}, v => go(k, 0, u, v.who), () => one(id)); };
      /* how many of them; one pack needs no question */
      const some = (k, pct) => { const u = Stock.units(x); if (u < 2) { pct ? go(k, pct) : send(k); } else App.howMany(x.name + ': ' + t(NAME[k]) + (pct ? ' ' + pct + '%' : ''), u, Stock.per(x), v => (pct ? go(k, pct, v) : send(k, v)), () => one(id)); };
      const fill = () => App.ask(x.name, [{ k: 'exp', q: 'What is the expiry?', hint: 'MM/YYYY', num: true, ok: v => !!Stock.readExp(v), bad: 'Write month and year, like 06/2028' }], {}, v => go('fill', Stock.readExp(v.exp)), () => one(id));
      const cut = () => screen([row(x)], [...[10, 20, 30, 50].map(p => [p + '%', () => some('discount', p)]), ['Back', () => one(id), 'back']]);
      screen([row(x)], [...c.acts(x).map(k => [NAME[k], () => (k === 'discount' ? cut() : k === 'fill' ? fill() : ['return', 'discard', 'clear'].includes(k) ? some(k) : go(k)), k]), ['Back', () => open(now), 'back']]);
    }
    function marked() {
      const l = Marks.list(c.why);
      screen([l.length ? l.map(m => h('div', { class: 'item' }, h('span', {}, h('b', {}, m.name), h('small', {}, [m.batch, m.exp && t('Exp') + ' ' + Stock.showExp(m.exp), App.amount(m.qty * (Stock.per(m) || 1) + (m.loose || 0), Stock.per(m))].filter(Boolean).join(' · ')), h('small', {}, h('span', { class: 'chip' }, t(NAME[m.kind]) + (m.pct ? ' ' + m.pct + '%' : '')))), h('span', { class: 'n' }, rs(m.value)))) : h('div', { class: 'say' }, t('Nothing here'))], [...lists(), ['Close', home, 'close']]);
    }
    (App.lists = App.lists || {})[c.key] = open; /* Ask my shop opens the list of the period that was asked */
    App.part({
      key: c.key, title: c.title, color: c.color, options: lists,
      typed(name, said) { const l = Stock.list(name).filter(x => Stock.units(x) > 0); screen([said && h('div', { class: 'me' }, said), l.length ? l.map(x => row(x, () => one(x.id))) : h('div', { class: 'say', id: 'reply' }, h('p', {}, name + ': ' + t('Not in stock')))], lists()); }
    }, words);
  }
  review({
    key: 'exp', title: 'Expiry', color: 'peach', why: 'expiry', lists: [['expired', 'Already expired'], ['soon', 'Expiring soon'], ['missing', 'Expiry missing'], ['all', 'All expiry dates']],
    get: k => (/^m\d+$/.test(k) ? Marks.till(+k.slice(1)) : Marks.expiry(k)), name: k => t('Expiring') + ' · ' + App.span(+k.slice(1)), tag: x => x.mk && NAME[x.mk],
    acts: x => ({ expired: ['return', 'discard', 'review'], none: ['fill', 'review', 'keep'] }[Stock.state(x.exp)] || ['first', 'discount', 'return', 'keep', 'review', 'discard'])
  }, { 'Already expired': 'గడువు ముగిసినవి', 'All expiry dates': 'అన్ని గడువులు', 'Expiry missing': 'గడువు రాయనివి', 'Sell first': 'ముందు అమ్మండి', 'Mark for review': 'తర్వాత చూడాలి', 'Fill expiry': 'గడువు రాయండి', 'Write month and year, like 06/2028': 'నెల, సంవత్సరం రాయండి: 06/2028', Keep: 'ఉంచు', 'Nothing here': 'ఏమీ లేదు', 'What I marked': 'నేను గుర్తించినవి', Return: 'తిరిగి పంపు', Discard: 'పారేయి', Discount: 'తగ్గింపు', Back: 'వెనుకకు' });
  review({
    key: 'slow', title: 'Non-moving', color: 'sky', why: 'slow', lists: [['12', '1 year'], ['6', '6 months']],
    get: k => Marks.slow(+k), name: k => App.span(+k), foot: () => Marks.undated().length, empty: () => (Marks.undated().length ? 'No purchase date is known yet, so this cannot be told now' : ''), acts: () => ['keep', 'return', 'clear'], note: x => t('Last bought') + ' ' + App.day(Marks.bought(x))
  }, { 'Non-moving': 'కదలనివి', '6 months': '6 నెలలు', '1 year': '1 సంవత్సరం', Keep: 'ఉంచు', Clear: 'తీసేయి' });
}
