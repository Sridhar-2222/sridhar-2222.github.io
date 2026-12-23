/* Make bill (owner, 23 Dec 2026, 8:24 AM: "take out mobile, make bills within the mobile, product name, batch number, MRP, selecting from purchase bills"; 8:25 AM: "Yes, add Make bill").
   Medicine, then its batch as cards (from the purchase bills), then how many, then the next medicine or Finish. The end is Billing's own page: customer, discount, paid by, save, print. Billing itself still takes the earliest expiry by itself.
   The list in hand is me.held, the same place where every unsaved list is kept, so it is still there after the app was closed. */
{
  const { h, t, rs, day, screen, ask, toast, go } = App, n = Stock.norm, $ = id => document.getElementById(id);
  const mine = () => (me.held ? me.held.drafts : []), keep = l => { me.held = l.length ? { drafts: l, meta: me.held ? me.held.meta : null } : null; };
  let queue = [];
  const count = (w, k) => h('div', { class: 'count' }, h('span', {}, t(w) + (k == null ? '' : ' · ' + k))), raw = w => h('span', { 'data-raw': '' }, w), leave = () => { queue = []; me.from ? App.inside(me.from.key) : App.plain(); };
  const many = (q, unit) => q + ' ' + t(unit === 'loose' ? (q === 1 ? 'tablet' : 'tablets') : q === 1 ? 'pack' : 'packs');
  /* what this list has already taken from a batch */
  const used = id => Sale.plan(mine()).flatMap(p => p.from).filter(f => f.item === id).reduce((a, f) => a + f.units, 0), free = x => Stock.units(x) - used(x.id);
  const leftOf = x => { const u = Math.max(0, free(x)), p = Stock.per(x); return p ? [Math.floor(u / p) > 0 && many(Math.floor(u / p), 'pack'), u % p > 0 && many(u % p, 'loose')].filter(Boolean).join(' + ') || '0' : many(u, 'pack'); };
  /* the purchase bills this batch came with, newest first */
  const bills = x => Purchase.list().filter(b => b.lines.some(l => l.item === x.id)).slice(0, 2);
  const facts = x => [x.batch ? t('Batch') + ' ' + x.batch : t('No batch number'), x.exp ? t('Exp') + ' ' + Stock.showExp(x.exp) : t('No expiry'), x.mrp !== '' && 'MRP ' + rs(x.mrp)].filter(Boolean).join(' · ');

  /* only on the sample app: two made-up purchase bills, so that there are batches to choose from */
  function sample() {
    const d = new Date(), ym = k => { const x = new Date(d.getFullYear(), d.getMonth() + k, 1); return x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2); }, row = (name, strength, pack, qty, rate, mrp, exp, batch) => Object.assign(Stock.blank(), { name, strength, pack, qty, rate, mrp, exp, batch });
    const put = (who, no, l) => Purchase.save(l, { who, no, date: Sale.today(), total: l.reduce((a, x) => a + x.qty * x.rate, 0) });
    put('Sample Agencies 1', 'S-101', [row('Dolo 650', '650 mg', '15 tablets', 6, 20, 30.9, ym(5), 'DL2401'), row('Pan 40', '40 mg', '15 tablets', 4, 110, 165, ym(14), 'PN7701')]); put('Sample Agencies 2', 'S-202', [row('Dolo 650', '650 mg', '15 tablets', 10, 21, 31.5, ym(20), 'DL2409'), row('Okacet 10', '10 mg', '10 tablets', 12, 12, 20, ym(16), 'OK3310')]);
    return () => { Stock.undo(); Stock.undo(); cart(); };
  }

  /* ---- the list so far ---- */
  function cart() {
    const l = mine(); if (!l.length) { screen([h('p', { class: 'q', id: 'q' }, t('Which medicine?')), h('div', { class: 'say' }, t('Type it, say it, or take a photo with +'))], [['Back', leave, 'back'], !Keep.own && !Purchase.list().length && ['Add sample purchase bills', () => { const r = sample(); cart(); toast('2 sample purchase bills added', r); }, 'mkbsample'], App.see()]); return; }
    const p = Sale.plan(l), sum = p.reduce((a, x) => a + x.amount, 0);
    screen([count('Medicines', l.length), l.map((d, i) => { const x = Stock.get(d.pick); return h('div', { class: 'item' + (p[i].short ? ' none' : '') }, h('span', {}, h('b', { 'data-raw': '' }, d.name), h('small', {}, x ? facts(x) : ''), h('small', {}, many(+d.qty, d.unit), p[i].short > 0 && [' ', h('span', { class: 'chip expired' }, t('Not enough in stock'))])), h('span', { class: 'n small' }, rs(p[i].amount)), h('button', { class: 'lite rm', 'aria-label': t('Remove'), onclick: () => { const was = l.slice(); keep(l.filter(q => q !== d)); cart(); toast('Removed', () => { keep(was); cart(); }); } }, '✕')); }), h('p', { class: 'total', id: 'cartsum' }, t('Total') + ' ', h('b', {}, rs(sum)))],
      [['Back', leave, 'back'], ['Next medicine', () => { $('say').focus(); }, 'nextitem']], ['Finish the bill', () => { queue = []; me.resume(); }, 'finish']);
  }

  /* ---- the medicine: what he typed, said or photographed ---- */
  const next = () => { const d = queue.shift(); d ? find(d) : cart(); };
  function find(d) {
    const all = Stock.list().filter(x => Stock.units(x) > 0), names = [...new Map(all.filter(x => n(x.name) === n(d.name)).map(x => [n(x.name), x.name])).values()], near = names.length ? names : [...new Map(Stock.list(d.name).filter(x => Stock.units(x) > 0).map(x => [n(x.name), x.name])).values()];
    if (near.length === 1) { batches(near[0], d); return; }
    if (near.length) { screen([h('p', { class: 'q', id: 'q' }, t('Which medicine?')), near.slice(0, 20).map(w => h('button', { class: 'item', onclick: () => batches(w, d) }, h('span', {}, h('b', { 'data-raw': '' }, w))))], [['Back', next, 'back']]); return; }
    screen([h('div', { class: 'what' }, h('div', {}, h('b', { 'data-raw': '' }, d.name))), h('p', { class: 'q', id: 'q' }, t('Not in stock'))], [['Back', next, 'back']], ['Add to shortage', () => { if (!Shortage.same(d)) Shortage.save([Object.assign(Stock.blank(), { name: d.name, strength: d.strength || '', qty: d.unit === 'pack' && +d.qty > 0 ? +d.qty : 1 })]); next(); toast(d.name + ': ' + t('added to shortage')); }, 'toshort3']);
  }

  /* ---- its batches: first to expire first; an expired one is shown, but cannot be taken ---- */
  function batches(name, d) {
    const good = Sale.batches({ name }, ''), old = Stock.list().filter(x => n(x.name) === n(name) && Stock.units(x) > 0 && Stock.state(x.exp) === 'expired'), several = new Set([...good, ...old].map(x => n(x.strength || ''))).size > 1;
    const card = (x, dead) => { const gone = !dead && free(x) < 1, off = dead || gone; return h(off ? 'div' : 'button', { class: 'item bat' + (off ? ' none' : ''), 'data-id': x.id, onclick: off ? null : () => howMany(x, d) }, h('span', {}, h('b', { 'data-raw': '' }, x.batch || t('No batch number')), several && x.strength && h('small', { 'data-raw': '' }, x.strength), h('small', {}, [x.exp ? t('Exp') + ' ' + Stock.showExp(x.exp) : t('No expiry'), x.mrp !== '' && 'MRP ' + rs(x.mrp), x.off && '-' + x.off + '%'].filter(Boolean).join(' · ')), h('small', {}, t('Left') + ': ' + leftOf(x)), bills(x).map(b => h('small', { class: 'frombill' }, raw([b.who, b.no, day(b.date)].filter(Boolean).join(' · ')))), dead ? h('small', {}, h('span', { class: 'chip expired' }, t('Expired'))) : Stock.state(x.exp) === 'soon' && h('small', {}, h('span', { class: 'chip' }, t('Expiring soon'))))); };
    screen([h('div', { class: 'what' }, h('div', {}, h('b', { 'data-raw': '' }, name))), h('p', { class: 'q', id: 'q' }, t(good.length ? 'Which batch?' : 'Only expired stock')), good.map(x => card(x)), old.map(x => card(x, true))], [['Back', next, 'back']]);
  }

  /* ---- how many ---- */
  function howMany(x, d) {
    const p = Stock.per(x), u = free(x), got = +d.qty > 0, top = v => (v.unit === 'loose' ? u : Math.floor(u / (p || 1)));
    ask(x.name, [p && u >= p && { k: 'unit', head: x.name, q: 'Strips or tablets?', only: true, picks: () => [['pack', 'Strips', null, 'u-pack'], ['loose', 'Tablets', null, 'u-tab']] }, { k: 'qty', head: x.name, q: 'How many?', hint: '1', num: true, ok: v => /^\d{1,5}$/.test(String(v).trim()) && +v > 0, bad: 'Fill this first' }].filter(Boolean), { unit: p && u < p ? 'loose' : 'pack', qty: got ? +d.qty : '' }, v => {
      if (+v.qty > top(v)) { howMany(x, d); toast('Not enough in stock'); return; }
      const l = mine().slice(), same = l.filter(q => q.pick === x.id && q.unit === v.unit)[0]; if (same) l[l.indexOf(same)] = Object.assign({}, same, { qty: +same.qty + +v.qty, amount: '', own: false }); else l.push(Object.assign(Stock.blank(), { name: x.name, strength: x.strength || '', qty: +v.qty, unit: v.unit, pick: x.id, amount: '' })); keep(l); next();
    }, () => batches(x.name, d));
  }

  /* a photo of a prescription, strip or list: only the names (and how many) are taken from it */
  async function take(files) {
    App.hold();
    screen([h('div', { class: 'say', id: 'reading' }, t('Reading photo'))], [['Back', cart, 'back']]); await App.meds(); const o = [];
    for (const f of files.slice(0, 5)) { try { const r = await Reader.read(f, () => { }, () => false); (r.pages || [r]).forEach(p => Sale.fromPhoto(p).forEach(d => { if (d.name && !o.some(q => n(q.name) === n(d.name))) o.push(d); })); } catch (e) { } if (!$('reading')) return; }
    if (!o.length) { cart(); toast('Could not read this photo. Type it here.'); return; } queue = o; next();
  }
  const me = Object.assign({}, App.billPart, { key: 'mkb', title: 'Make bill', also: undefined, color: 'mint', ask: 'Type medicine', take, files: true, samples: undefined, last: undefined,
    /* home of this function is the list itself */
    options: () => { queueMicrotask(() => { if (!$('main').childElementCount && document.body.classList.contains('work') && App.where()[1] === 'Make bill') cart(); }); return []; },
    words: s => { App.hold(); const l = Sale.fromText(s).filter(d => d.name); if (!l.length) { toast('Type the medicine name'); return; } queue = l; next(); } });
  App.part(me, { 'Make bill': 'బిల్లు చేయండి', 'Type it, say it, or take a photo with +': 'టైప్ చేయండి, చెప్పండి, లేదా + తో ఫోటో తీయండి', 'Finish the bill': 'బిల్లు పూర్తి చేయండి', 'Which batch?': 'ఏ బ్యాచ్?', 'Add sample purchase bills': 'నమూనా కొనుగోలు బిల్లులు చేర్చండి', '2 sample purchase bills added': '2 నమూనా కొనుగోలు బిల్లులు చేర్చాను', 'No batch number': 'బ్యాచ్ నంబర్ లేదు', 'Only expired stock': 'గడువు ముగిసిన స్టాక్ మాత్రమే ఉంది', Left: 'మిగిలినవి', 'Strips or tablets?': 'స్ట్రిప్‌లా, మాత్రలా?' });
}
