/* Function 7: Billing */
{
  const { h, t, rs, day, screen, see } = App;
  const SHOP = 'Sample Medical Shop';
  const paper = b => h('section', { class: 'paper', id: 'paper' }, h('h2', {}, SHOP), h('p', {}, t('Bill') + ' ' + b.no + ' · ' + day(b.date)), Back.state(b) === 'cancel' && h('p', { class: 'void' }, t('Cancelled')), (b.who || b.phone) && h('p', {}, [b.who, b.phone].filter(Boolean).join(' · ')), b.doctor && h('p', {}, t('Doctor') + ': ' + b.doctor),
    h('table', {}, h('tbody', {}, b.lines.map(l => h('tr', {}, h('td', {}, h('b', {}, l.name), h('small', {}, l.from.map(f => [f.batch, f.exp && t('Exp') + ' ' + Stock.showExp(f.exp)].filter(Boolean).join(' ')).filter(Boolean).join(', '))), h('td', {}, l.qty + (l.unit === 'loose' ? ' ' + t('tab') : '')), h('td', {}, l.amount.toFixed(2)))))),
    h('dl', {}, [[t('Total'), b.gross], b.off && [t('Discount') + ' ' + b.disc + '%', -b.off], b.round && [t('Round off'), b.round]].filter(Boolean).map(x => h('div', {}, h('dt', {}, x[0]), h('dd', {}, x[1].toFixed(2)))), h('div', { class: 'pay' }, h('dt', {}, t('To pay')), h('dd', {}, rs(b.total))), h('div', {}, h('dt', {}, t('GST inside') + ' ' + Bill.GST + '%'), h('dd', {}, b.gst.toFixed(2))), h('div', {}, h('dt', {}, t('Paid by')), h('dd', {}, t({ cash: 'Cash', upi: 'UPI', credit: 'Credit' }[b.pay]))), Back.of(b.id).map(r => h('div', { class: 'back' }, h('dt', {}, t(r.kind === 'cancel' ? 'Cancelled' : 'Returned') + ' ' + r.no + ' · ' + day(r.date), h('small', {}, r.lines.map(q => b.lines[q.i].name + ': ' + App.amount(q.units, Stock.per(b.lines[q.i].from[q.j]))).join(', '))), h('dd', {}, (-r.total).toFixed(2))))));
  /* the same bill for the printer: in his language, as on the screen; medicine names stay in English */
  const PAID = { cash: 'Cash', upi: 'UPI', credit: 'Credit' }, two = v => v.toFixed(2);
  const slip = b => ({
    key: 'bill:' + b.id + b.at, kind: 'bill', ref: b.id, no: b.no, who: b.who || '', title: SHOP, top: [t('Bill') + ' ' + b.no + ' · ' + day(b.date), [b.who, b.phone].filter(Boolean).join(' · '), b.doctor && t('Doctor') + ': ' + b.doctor], void: Back.state(b) === 'cancel' && t('Cancelled'),
    cols: ['Medicine', 'Batch', 'Expiry', 'Quantity', 'Amount'].map(t), rows: b.lines.map(l => { const q = l.qty + (l.unit === 'loose' ? ' ' + t('tab') : ''); return { name: l.name, sub: l.from.map(f => [f.batch, f.exp && t('Exp') + ' ' + Stock.showExp(f.exp)].filter(Boolean).join(' ')).filter(Boolean).join(', '), qty: q, amount: two(l.amount), cells: [l.from.map(f => f.batch).filter(Boolean).join(', '), l.from.map(f => f.exp && Stock.showExp(f.exp)).filter(Boolean).join(', '), q, two(l.amount)] }; }),
    sums: [[t('Total'), two(b.gross)], b.off && [t('Discount') + ' ' + b.disc + '%', two(-b.off)], b.round && [t('Round off'), two(b.round)], [t('To pay'), rs(b.total), true], [t('GST inside') + ' ' + Bill.GST + '%', two(b.gst)], [t('Paid by'), t(PAID[b.pay])], ...Back.of(b.id).map(r => [t(r.kind === 'cancel' ? 'Cancelled' : 'Returned') + ' ' + r.no + ' · ' + day(r.date), two(-r.total)])]
  });
  App.opener.bill = ['bill', (r, only) => { const b = Bill.get(r.ref); if (!b || 'bill:' + b.id + b.at !== r.key) return false; if (!only) show(b); }];
  /* fresh = just saved: the bill to print and the next one; an opened old bill can be returned or cancelled */
  function show(b, fresh) {
    /* print is blocked inside the preview. No share or copy: owner's rule of 21 Nov, no medicine bills on WhatsApp */
    screen([paper(b)], [App.print.can() && ['Print', () => App.print.start(slip(b), () => show(b, fresh)), 'print'], App.print.can() && ['Download PDF', () => App.print.pdf(slip(b), () => show(b, fresh)), 'bpdf'], App.print.send && ['Send bill', () => App.print.send(slip(b), () => show(b, fresh)), 'send'],
      fresh === true && ['New bill', App.home, 'new'], see(), ...(fresh === true ? App.saleActs(b, () => show(b)).slice(1) : App.saleActs(b, () => show(b)))]);
  }
  App.part({
    key: 'bill', title: 'Billing', color: 'mint', saveLabel: 'Save bill', listLabel: 'See bills', unit: ['bill', 'bills'], last: () => App.print.past('bill'),
    fields: ['name', 'qty', 'amount'], need: ['qty'], steps: ['name', 'qty', 'amount'], asks: { qty: 'How many?' }, whyBad: App.saleWhy, gone: App.saleGone, rx: true, headLast: true, blankHead: Bill.HEAD,
    head: [['who', 'Customer', 'text'], ['phone', 'Phone', 'tel'], ['disc', 'Discount %', 'money'], ['pay', 'Paid by', 'pick', '', [['cash', 'Cash'], ['upi', 'UPI'], ['credit', 'Credit']]]],
    items: Bill.list, get: Bill.get, check: Sale.check, checkHead: Bill.checkHead, save: Bill.save, auto: Sale.auto, fromText: Sale.fromText, fromPhoto: Sale.fromPhoto, readHead: () => Object.assign({ ask: {} }, Bill.HEAD),
    whole: d => !d.ask.name, foot: App.saleFoot, done: r => show(Bill.get(r.ids[0]), true), open: b => show(b),
    sums(list, m) { const s = Bill.sums(list, m); return h('div', { class: 'pays' }, h('span', {}, t('To pay')), h('b', {}, rs(s.total)), h('small', {}, t('GST inside') + ' ' + rs(s.gst))); },
    row: b => ({ name: b.who || t('Customer'), n: rs(b.total), lines: [b.no + ' · ' + day(b.date) + ' · ' + b.lines.length + ' ' + t(b.lines.length === 1 ? 'medicine' : 'medicines'), (b.pay === 'credit' || Back.state(b)) && h('span', {}, b.pay === 'credit' && h('span', { class: 'chip' }, t('Credit')), ' ', App.saleChip(b))].filter(Boolean) })
  }, { 'How many?': 'ఎన్ని?', Billing: 'బిల్లింగ్', 'Save bill': 'బిల్లు సేవ్', Customer: 'కస్టమర్', Phone: 'ఫోన్', 'Discount %': 'తగ్గింపు %', 'Paid by': 'చెల్లింపు', Cash: 'నగదు', Credit: 'అప్పు', 'To pay': 'చెల్లించాలి', 'GST inside': 'ఇందులో GST', Print: 'ప్రింట్', 'New bill': 'కొత్త బిల్లు', Bill: 'బిల్లు', Total: 'మొత్తం', Doctor: 'డాక్టర్', tab: 'మాత్రలు', capsules: 'క్యాప్సూళ్లు' });
}
