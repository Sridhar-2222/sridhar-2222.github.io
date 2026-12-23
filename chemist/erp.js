/* Accounting link (function 12), test only. Turns each saved record into the request our ERPNext gateway takes, and keeps a test book inside the app.
   S.erp: { sent: { ref: { at, amount, lines } } } ; nothing here talks to the internet */
(function (root) {
  'use strict';
  const Stock = root.Stock, r2 = v => Math.round((v + (v < 0 ? -1e-9 : 1e-9)) * 100) / 100 + 0, Gst = root.Gst, BANK = 'UPI and Card';
  const EXP = [[/rent|అద్దె/i, 'Office Rent'], [/salar|wage|staff|జీతం/i, 'Salary'], [/electric|current|power|water|phone|internet|కరెంటు/i, 'Utility Expenses']], expense = w => (EXP.filter(x => x[0].test(w))[0] || [0, 'Miscellaneous Expenses'])[1];
  const place = by => (by === 'upi' ? BANK : 'Cash'), mode = by => (by === 'upi' ? 'UPI' : 'Cash');
  /* ERPNext makes a bill a whole rupee and puts the rest in Round Off */
  const whole = v => { const w = Math.round(v); return { w, off: r2(w - v) }; };
  const party = s => (s.who || 'Customer') + (s.phone ? ' ' + String(s.phone).replace(/\D/g, '').slice(-4) : '');
  const L = (acc, dr, cr) => ({ acc, dr: r2(dr || 0), cr: r2(cr || 0) });
  /* a corrected bill or payment gets a new number, so the first one can be reversed in the accounts and the right one entered; nothing is overwritten */
  const ver = (x, keys) => { const w = x.was || [], v = w.filter((o, i) => keys.some(k => o[k] !== (w[i + 1] || x)[k])).length; return x.id + (v ? '-' + (v + 1) : ''); }, buyRef = b => 'ch-' + ver(b, ['who', 'no', 'date', 'total']), payRef = p => 'ch-' + ver(p, ['what', 'amount', 'by']);
  /* GST as it stands on each bill (gst.js). One item code for each rate, so that the accounts know the rate; the paise a bill was rounded by go to Round Off.
     A sale: T = its tax. gross = what the items add up to before that rounding */
  const code = (w, rate) => 'CH-' + w + '-' + String(rate).replace('.', '_'), taxed = T => T && T.kind === 'regular' && T.by && T.by.length > 0;
  const soldItems = (T, total, sign) => (taxed(T) ? T.by.map(x => ({ item: code('SOLD', x.rate), qty: sign, rate: r2(x.taxable + x.c + x.s + x.i) })) : [{ item: code('SOLD', 0), qty: sign, rate: total }]);
  const soldNums = (T, total) => { const g = taxed(T), tax = g ? r2(T.c + T.s + T.i) : 0, gross = g ? r2(T.taxable + tax) : total; return { g, tax, gross, net: r2(gross - tax), off: r2(total - gross) }; };
  const more = T => Object.assign({}, taxed(T) && T.inter ? { inter: true, place: T.pos } : {});
  /* a purchase: only GST that may be counted now (gst.js hold) goes to Input GST; else it stays in the cost */
  const bought = b => { const x = Gst.buyTax(b), ok = !Gst.hold(b) && x.tax > 0; return { ok, x, tax: ok ? x.tax : 0 }; };
  function entries() {
    const o = [], sales = Stock.book('sales'), buys = Stock.book('buys');
    buys.forEach(b => {
      const { w, off } = whole(b.total), ref = buyRef(b), bad = [], g = bought(b); if (!b.who) bad.push('Distributor name missing'); if (!(b.total > 0)) bad.push('Bill total missing');
      o.push({ ref, src: 'Purchase', what: b.who, no: b.no, date: b.date, amount: b.total, bad, paise: { 'To pay to distributors': off }, lines: [L('Cost of Goods Sold', r2(b.total - g.tax)), g.tax ? L('Input GST', g.tax) : null, off ? (off > 0 ? L('Round Off', off) : L('Round Off', 0, -off)) : null, L('Creditors: ' + b.who, 0, w)].filter(Boolean),
        req: [['party', Object.assign({ party_type: 'Supplier', name: b.who }, g.x.gstin ? { gstin: g.x.gstin } : {})], ['purchase', Object.assign({ ref, supplier: b.who, bill_no: b.no || ref, date: b.date, gst: g.ok, items: g.ok ? g.x.by.map(x => ({ item: code('BOUGHT', x.rate), qty: 1, rate: x.taxable })) : [{ item: code('BOUGHT', 0), qty: 1, rate: b.total }] }, g.ok && g.x.inter ? { inter: true } : {}, g.ok && g.x.round ? { round: g.x.round } : {})]] });
    });
    sales.forEach(s => {
      const ref = 'ch-' + s.id, by = s.pay || 'cash', who = by === 'credit' ? party(s) : 'Walk-in Customer', { w, off } = whole(s.total), T = Gst.tax(s), N = soldNums(T, s.total), by2 = by === 'credit' ? 'To receive' : by === 'upi' ? 'UPI' : 'Cash', R = r2(w - N.gross), bad = []; if (by === 'credit' && !s.who) bad.push('Customer name missing'); if (!(s.total > 0)) bad.push('Bill total missing');
      const req = [['sale', Object.assign({ ref, date: s.date, customer: who, gst: N.g, tax_inclusive: true, paid: by !== 'credit', items: soldItems(T, s.total, 1) }, more(T), by === 'upi' ? { mode: 'UPI', deposit_to: BANK } : {})]]; if (by === 'credit') req.unshift(['party', Object.assign({ party_type: 'Customer', name: who }, T.gstin ? { gstin: T.gstin } : {})]);
      o.push({ ref, src: 'Sales', what: by === 'credit' ? s.who : '', no: s.no || '', date: s.date, amount: s.total, bad, paise: { Sales: r2(-N.off), [by2]: off }, lines: [L(by === 'credit' ? 'Debtors: ' + who : place(by), w), L('Sales', 0, N.net), N.tax ? L('Output GST', 0, N.tax) : null, R ? (R > 0 ? L('Round Off', 0, R) : L('Round Off', -R)) : null].filter(Boolean), req });
    });
    /* a return is a credit note on its bill; money given back is a payment to that customer */
    Stock.book('backs').forEach(b => {
      const s = sales.filter(x => x.id === b.sale)[0], ref = 'ch-' + b.id, bad = []; if (!s) return; const credit = s.pay === 'credit', who = credit ? party(s) : 'Walk-in Customer', T = b.tax || null, N = soldNums(T, b.total), by2 = b.by === 'upi' ? 'UPI' : 'Cash', { w, off } = credit ? { w: b.total, off: 0 } : whole(b.total), give = r2(w - b.cut), R = r2(w - N.gross);
      const req = [['sale', Object.assign({ ref, date: b.date, customer: who, gst: N.g, tax_inclusive: true, paid: false, return_against: 'ch-' + s.id, items: soldItems(T, b.total, -1) }, more(T))]]; if (give > 0) { req.push(['payment', { ref: ref + '-pay', date: b.date, party_type: 'Customer', party: who, amount: give, mode: mode(b.by) }]); if (b.by === 'upi') req.push(['expense', { ref: ref + '-bank', date: b.date, amount: give, account: 'Cash', paid_from: BANK, note: 'Given back by UPI' }]); }
      o.push({ ref, src: 'Returns', what: s.who || '', no: [b.no, s.no].filter(Boolean).join(' · '), date: b.date, amount: b.total, bad, paise: { Sales: N.off, [by2]: r2(-off) }, lines: [give > 0 ? L(place(b.by), 0, give) : null, b.cut > 0 ? L('Debtors: ' + who, 0, b.cut) : null, L('Sales', N.net), N.tax ? L('Output GST', N.tax) : null, R ? (R > 0 ? L('Round Off', R) : L('Round Off', 0, -R)) : null].filter(Boolean), req });
    });
    Stock.book('pays').filter(p => p.amount > 0).forEach(p => {
      const ref = payRef(p), base = { ref, date: p.date, amount: p.amount }, e = { ref, src: { expense: 'Expenses', in: 'Money received', out: 'Money paid' }[p.kind], what: p.what, no: '', date: p.date, amount: p.amount, bad: [] };
      if (p.kind === 'expense') { const a = expense(p.what); e.lines = [L(a, p.amount), L(place(p.by), 0, p.amount)]; e.req = [['expense', Object.assign(base, { account: a, paid_from: place(p.by), note: p.what })]]; }
      else {
        const src = (p.kind === 'in' ? sales : buys).filter(x => x.id === p.ref)[0], who = p.kind === 'in' ? src && party(src) : src && src.who; if (!src) e.bad.push('Its bill is not there'); const against = [p.kind === 'in' ? 'Sales Invoice' : 'Purchase Invoice', p.kind === 'in' || !src ? 'ch-' + p.ref : buyRef(src)];
        if (p.kind === 'in') { e.lines = [L(place(p.by), p.amount), L('Debtors: ' + who, 0, p.amount)]; e.req = [['receipt', Object.assign(base, { party: who, against, mode: mode(p.by) }, p.by === 'upi' ? { to_account: BANK } : {})]]; }
        else { e.lines = [L('Creditors: ' + who, p.amount), L(place(p.by), 0, p.amount)]; e.req = [['payment', Object.assign(base, { party: who, against, mode: mode(p.by) })]]; if (p.by === 'upi') e.req.push(['expense', { ref: ref + '-bank', date: p.date, amount: p.amount, account: 'Cash', paid_from: BANK, note: 'Paid by UPI' }]); }
      }
      o.push(e);
    });
    /* money taken off by a distributor for returned goods: a debit note on his bill, by value */
    root.Acc.credits().forEach(u => {
      const src = buys.filter(b => b.id === u.ref)[0], ref = 'ch-' + u.id, g = src ? bought(src) : { ok: false }, rate = g.ok ? Gst.of(u.name, src.date).rate || 0 : 0, y = g.ok ? Gst.split(u.amount, rate, g.x.inter) : null, tax = y ? r2(y.c + y.s + y.i) : 0; o.push({ ref, src: 'Returned goods', what: u.who, no: u.no, date: u.date, amount: u.amount, bad: src ? [] : ['Its bill is not there'], lines: [L('Creditors: ' + u.who, u.amount), L('Cost of Goods Sold', 0, r2(u.amount - tax)), tax ? L('Input GST', 0, tax) : null].filter(Boolean),
        req: [['purchase', { ref, supplier: u.who, bill_no: u.no, date: u.date, gst: tax > 0, stock: false, return_against: src ? buyRef(src) : '', items: [{ item: code('BOUGHT', rate), qty: -1, rate: r2(u.amount - tax) }] }]] });
    });
    /* debit and credit must be the same */
    o.forEach(e => { if (Math.abs(e.lines.reduce((a, l) => a + l.dr - l.cr, 0)) > 0.004) e.bad.push('Debit and credit differ'); });
    return o.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  }
  /* ERPNext with India Compliance takes 6 numbers or more. 300490 is only for the test book: penicillins and antibiotics have other codes, so an accountant must settle this before real books (23 Dec 2026) */
  const HSN = '300490';
  /* accounts that must be there first; safe to repeat */
  const setup = () => [['account', { name: BANK, parent: 'Bank Accounts', root_type: 'Asset', account_type: 'Bank' }], ['mode', { name: 'UPI' }], ...['SOLD', 'BOUGHT'].map(k => Gst.RATES.map(q => ['item', { code: code(k, q), name: (k === 'SOLD' ? 'Medicines sold' : 'Medicines bought') + ', GST ' + q + '%', stock: false, gst: q, hsn: HSN }])).flat()];
  const box = () => (Stock.book('erp')[0] || { sent: {} });
  function status() {
    const now = entries(), sent = box().sent, open = r => sent[r] && !sent[r].back;
    return { ready: now.filter(e => !open(e.ref) && !e.bad.length), wrong: now.filter(e => !open(e.ref) && e.bad.length).concat(now.filter(e => open(e.ref) && Math.abs(sent[e.ref].amount - e.amount) > 0.004).map(e => Object.assign(e, { bad: ['Changed after sending'] }))), sent: now.filter(e => open(e.ref)), back: Object.keys(sent).filter(r => !sent[r].back && !now.some(e => e.ref === r)) };
  }
  /* puts what is ready in the test book; one number is entered once */
  function send() {
    const st = status(), at = new Date().toISOString(); if (!st.ready.length && !st.back.length) return { ok: true, n: 0, back: 0, kept: true };
    const { kept } = Stock.change(S => { S.erp = S.erp && S.erp.length ? S.erp : [{ sent: {} }]; const b = S.erp[0].sent; st.ready.forEach(e => { b[e.ref] = { at, src: e.src, amount: e.amount, lines: e.lines, paise: e.paise || {} }; }); st.back.forEach(r => { b[r].back = at; }); }); return { ok: true, n: st.ready.length, back: st.back.length, kept };
  }
  /* documents to reverse in ERPNext for entries that are not valid any more: money first, then the bill */
  const DOC = { Purchase: ['Purchase Invoice'], 'Returned goods': ['Purchase Invoice'], Sales: ['Payment Entry-pay', 'Sales Invoice'], Returns: ['Journal Entry-bank', 'Payment Entry-pay', 'Sales Invoice'], Expenses: ['Journal Entry'], 'Money received': ['Payment Entry'], 'Money paid': ['Journal Entry-bank', 'Payment Entry'] };
  const backs = () => { const s = box().sent; return status().back.concat(Object.keys(s).filter(r => s[r].back)).map(r => DOC[s[r].src].map(d => { const k = d.split('-'); return [k[0], r + (k[1] ? '-' + k[1] : '')]; })).flat(); };
  /* balance of each account in the test book */
  function book() { const o = {}, s = box().sent; Object.keys(s).filter(r => !s[r].back).forEach(r => s[r].lines.forEach(l => { o[l.acc] = r2((o[l.acc] || 0) + l.dr - l.cr); })); return o; }
  function compare() {
    const b = book(), sum = f => r2(Object.keys(b).filter(f).reduce((a, k) => a + b[k], 0)), A = root.Acc.sums('0000', '9999'), off = b['Round Off'] || 0, all = Object.values(box().sent).filter(x => !x.back);
    const rows = [['Sales', A.net, -sum(k => k === 'Sales' || k === 'Output GST')], ['Purchase', r2(A.buys - A.taken), r2((b['Cost of Goods Sold'] || 0) + (b['Input GST'] || 0))], ['Expenses', A.expense, sum(k => ['Office Rent', 'Salary', 'Utility Expenses', 'Miscellaneous Expenses'].includes(k))], ['To receive', root.Acc.owed('in'), sum(k => /^Debtors/.test(k))], ['To pay to distributors', root.Acc.owed('out'), -sum(k => /^Creditors/.test(k))], ['Cash', r2(A.cashIn - A.cashOut), b.Cash || 0], ['UPI', A.upiNet, b[BANK] || 0]].map(r => ({ name: r[0], app: r2(r[1]), book: r2(r[2]), diff: r2(r[2] - r[1]) }));
    /* the only difference allowed is the paise ERPNext rounds, worked out entry by entry */
    const paise = {}; all.forEach(x => { if (x.paise) { Object.keys(x.paise).forEach(k => { paise[k] = r2((paise[k] || 0) + x.paise[k]); }); return; } const o = x.lines.filter(l => l.acc === 'Round Off')[0]; if (!o) return; const k = x.src === 'Purchase' ? 'To pay to distributors' : /^Debtors/.test(x.lines[0].acc) ? 'To receive' : x.lines[0].acc === BANK ? 'UPI' : 'Cash'; paise[k] = r2((paise[k] || 0) + (x.src === 'Purchase' ? o.dr - o.cr : o.cr - o.dr)); });
    rows.forEach(r => { r.round = paise[r.name] || 0; r.ok = Math.abs(r.diff - r.round) < 0.005; });
    return { rows, off, even: Math.abs(sum(() => true)) < 0.005 };
  }
  root.Erp = { backs, entries, setup, status, send, book, compare };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Erp;
})(typeof window !== 'undefined' ? window : globalThis);
