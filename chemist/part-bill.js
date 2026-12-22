/* Function 7: Billing */
{
  const { h, t, rs, day, screen, see } = App;
  const SHOP = 'Sample Medical Shop';
  const paper = b => h('section', { class: 'paper', id: 'paper' }, h('h2', {}, SHOP), h('p', {}, 'Bill ' + b.no + ' · ' + day(b.date)), Back.state(b) === 'cancel' && h('p', { class: 'void' }, 'CANCELLED'), (b.who || b.phone) && h('p', {}, [b.who, b.phone].filter(Boolean).join(' · ')), b.doctor && h('p', {}, 'Doctor: ' + b.doctor),
    h('table', {}, h('tbody', {}, b.lines.map(l => h('tr', {}, h('td', {}, h('b', {}, l.name), h('small', {}, l.from.map(f => [f.batch, f.exp && 'Exp ' + Stock.showExp(f.exp)].filter(Boolean).join(' ')).filter(Boolean).join(', '))), h('td', {}, l.qty + (l.unit === 'loose' ? ' tab' : '')), h('td', {}, l.amount.toFixed(2)))))),
    h('dl', {}, [['Total', b.gross], b.off && ['Discount ' + b.disc + '%', -b.off], b.round && ['Round off', b.round]].filter(Boolean).map(x => h('div', {}, h('dt', {}, x[0]), h('dd', {}, x[1].toFixed(2)))), h('div', { class: 'pay' }, h('dt', {}, 'To pay'), h('dd', {}, rs(b.total))), h('div', {}, h('dt', {}, 'GST ' + Bill.GST + '% inside'), h('dd', {}, b.gst.toFixed(2))), h('div', {}, h('dt', {}, 'Paid by'), h('dd', {}, { cash: 'Cash', upi: 'UPI', credit: 'Credit' }[b.pay])), Back.of(b.id).map(r => h('div', { class: 'back' }, h('dt', {}, (r.kind === 'cancel' ? 'Cancelled ' : 'Returned ') + r.no + ' · ' + day(r.date), h('small', {}, r.lines.map(q => b.lines[q.i].name + ': ' + App.amount(q.units, Stock.per(b.lines[q.i].from[q.j]))).join(', '))), h('dd', {}, (-r.total).toFixed(2))))));
  /* fresh = just saved: the bill to print and the next one; an opened old bill can be returned or cancelled */
  function show(b, fresh) {
    const own = !window.claude; /* print is blocked inside the preview. No share or copy: owner's rule of 21 Nov, no medicine bills on WhatsApp */
    screen([paper(b)], [own && ['Print', () => window.print(), 'print'],
      fresh === true && ['New bill', App.home, 'new'], see(), ...(fresh === true ? App.saleActs(b, () => show(b)).slice(1) : App.saleActs(b, () => show(b)))]);
  }
  App.part({
    key: 'bill', title: 'Billing', color: 'mint', saveLabel: 'Save bill', listLabel: 'See bills', unit: ['bill', 'bills'], samples: ['strip', 'box'],
    fields: ['name', 'qty', 'amount'], need: ['qty'], steps: ['name', 'qty', 'amount'], asks: { qty: 'How many?' }, whyBad: App.saleWhy, gone: App.saleGone, rx: true, headLast: true, blankHead: Bill.HEAD,
    head: [['who', 'Customer', 'text'], ['phone', 'Phone', 'tel'], ['disc', 'Discount %', 'money'], ['pay', 'Paid by', 'pick', '', [['cash', 'Cash'], ['upi', 'UPI'], ['credit', 'Credit']]]],
    items: Bill.list, get: Bill.get, check: Sale.check, checkHead: Bill.checkHead, save: Bill.save, auto: Sale.auto, fromText: Sale.fromText, fromPhoto: Sale.fromPhoto, readHead: () => Object.assign({ ask: {} }, Bill.HEAD),
    whole: d => !d.ask.name, foot: App.saleFoot, done: r => show(Bill.get(r.ids[0]), true), open: b => show(b),
    sums(list, m) { const s = Bill.sums(list, m); return h('div', { class: 'pays' }, h('span', {}, t('To pay')), h('b', {}, rs(s.total)), h('small', {}, t('GST inside') + ' ' + rs(s.gst))); },
    row: b => ({ name: b.who || t('Customer'), n: rs(b.total), lines: [b.no + ' · ' + day(b.date) + ' · ' + b.lines.length + ' ' + t(b.lines.length === 1 ? 'medicine' : 'medicines'), (b.pay === 'credit' || Back.state(b)) && h('span', {}, b.pay === 'credit' && h('span', { class: 'chip' }, t('Credit')), ' ', App.saleChip(b))].filter(Boolean) })
  }, { 'How many?': 'ఎన్ని?', Billing: 'బిల్లింగ్', 'Save bill': 'బిల్లు సేవ్', Customer: 'కస్టమర్', Phone: 'ఫోన్', 'Discount %': 'తగ్గింపు %', 'Paid by': 'చెల్లింపు', Cash: 'నగదు', Credit: 'అప్పు', 'To pay': 'చెల్లించాలి', 'GST inside': 'ఇందులో GST', Print: 'ప్రింట్', 'New bill': 'కొత్త బిల్లు' });
}
