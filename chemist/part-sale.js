/* Function 4: Sales bill */
{
  const { h, t, rs, day, choice } = App;
  const left = l => l.qty + (l.loose ? ' + ' + l.loose + ' ' + t('tablets') : '');
  App.saleLine = l => h('div', { class: 'item' }, h('span', {}, h('b', {}, l.name), h('small', {}, l.qty + ' ' + t(l.unit === 'loose' ? (l.qty === 1 ? 'tablet' : 'tablets') : l.qty === 1 ? 'pack' : 'packs')), h('small', {}, l.from.map(f => [f.batch, f.exp && t('Exp') + ' ' + Stock.showExp(f.exp)].filter(Boolean).join(' · ')).filter(Boolean).join(', '))), h('span', { class: 'n' }, rs(l.amount)));
  App.saleFoot = (d, editing, again, list) => {
    if (!d.name) return null; const p = Sale.plan(list)[list.indexOf(d)];
    const own = d.pick && Stock.get(d.pick); return [own && own.name === d.name && h('span', { class: 'chip', id: 'mybatch', 'data-raw': '' }, [own.batch, own.exp && t('Exp') + ' ' + Stock.showExp(own.exp)].filter(Boolean).join(' · ') || own.name), h('span', {}, Stock.banned(d.name) && [h('span', { class: 'chip expired', id: 'banned' }, t('On the banned list. Check first')), h('br')], Stock.maybe(d.name) && [h('span', { class: 'chip expired', id: 'maybeban' }, t(App.banLine(d.name))), h('br')], Stock.notKids(d.name) && [h('span', { class: 'chip', id: 'notkids' }, t('Not for children below 4')), h('br')], Reg.showH(d.name) && [h('span', { class: 'chip', id: 'sch-h' }, 'Schedule H · ' + t('Prescription needed')), h('br')], p.none ? h('span', { class: 'chip expired' }, t('Not in stock')) : p.short ? h('span', { class: 'chip expired' }, t('Not enough in stock')) : t('Left in stock') + ': ' + left(p.left)), Sale.loose(d) && choice([['loose', 'Tablets'], ['pack', 'Strips']], d.unit, v => { d.unit = v; again('unit'); })];
  };
  App.saleGone = (d, list) => !!Sale.plan(list)[list.indexOf(d)].none;
  App.saleWhy = (d, list) => { const p = Sale.plan(list)[list.indexOf(d)]; return p.none ? 'Not in stock' : p.short ? 'Not enough in stock' : p.cap !== null && +d.amount > p.cap ? 'More than MRP' : 'Fill this first'; };
  /* a saved sale, with what can still be done to it */
  const show = s => App.screen([h('section', { class: 'card plain' }, h('h2', {}, [s.no, s.who, day(s.date)].filter(Boolean).join(' · ')), h('p', { class: 'sum' }, rs(s.total)), App.saleChip(s)), App.saleBacks(s), s.lines.map(App.saleLine)], [App.see(), ...App.saleActs(s, () => show(s))]);
  App.part({
    key: 'sale', title: 'Enter handwritten bills', name: 'Handwritten bills', apart: true, color: 'purple', saveLabel: 'Accept sale', listLabel: 'See sales', after: r => [rs(Sale.get(r.ids[0]).total), Reg.list().some(x => x.sale === r.ids[0]) && t('Written in the register')].filter(Boolean), unit: ['sale', 'sales'], samples: ['strip', 'box'],
    fields: ['name', 'qty', 'amount'], need: ['qty'], steps: ['name', 'qty', 'amount'], asks: { qty: 'How many were sold?' }, whyBad: App.saleWhy, gone: App.saleGone, rx: true,
    items: q => Sale.list(q), get: Sale.get, check: Sale.check, save: Sale.save, auto: Sale.auto, fromText: Sale.fromText, fromPhoto: Sale.fromPhoto,
    whole: d => !d.ask.name, foot: App.saleFoot,
    tool: () => h('span', {}, t('Today') + ' ', h('b', {}, rs(Sale.day(Sale.today())))),
    row: s => ({ name: s.lines[0].name + (s.lines.length > 1 ? ' + ' + (s.lines.length - 1) : ''), n: rs(s.total), lines: [day(s.date) + ' · ' + s.lines.length + ' ' + t(s.lines.length === 1 ? 'medicine' : 'medicines'), App.saleChip(s)].filter(Boolean) }),
    open: show
  }, { 'Enter handwritten bills': 'చేతితో రాసిన బిల్లులు ఎక్కించండి', 'Prescription needed': 'చీటీ కావాలి', 'On the banned list. Check first': 'నిషేధిత జాబితాలో ఉంది. ముందు చూడండి', 'How many were sold?': 'ఎన్ని అమ్మారు?', 'See sales': 'అమ్మకాలు చూడండి', 'Written in the register': 'రిజిస్టర్‌లో రాశాను', Sales: 'అమ్మకం', 'Accept sale': 'అమ్మకం సేవ్', sale: 'అమ్మకం', sales: 'అమ్మకాలు', Today: 'ఈ రోజు', 'Not in stock': 'స్టాక్‌లో లేదు', 'Not enough in stock': 'స్టాక్ సరిపోదు', 'Left in stock': 'మిగిలేది', 'More than MRP': 'MRP కన్నా ఎక్కువ', Tablets: 'మాత్రలు', Strips: 'స్ట్రిప్‌లు', packs: 'ప్యాక్‌లు' });
}
