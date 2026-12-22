/* Function 9: Accounts */
{
  const { h, t, rs, day, screen, reply, home, ask, undoSave, toast, saleLine } = App;
  const today = () => Sale.today(), month = () => today().slice(0, 7), M = v => (Acc.money(v) === null || !(Acc.money(v) > 0) ? '' : v), any = v => Acc.money(v) !== null;
  const opts = () => [['Today', () => one(today()), 'today'], ['This month', months, 'month'], ['Dues', dues, 'dues'], ['Add expense', () => expense(), 'expense'], ['Close the day', close, 'closeday'], App.books && ['Books', App.books, 'books']].filter(Boolean);
  const row = (id, name, small, n, go) => h(go ? 'button' : 'div', { class: 'item', id: id && 'a-' + id, onclick: go }, h('span', {}, h('b', {}, t(name)), small && h('small', {}, small)), h('span', { class: 'n' }, n));
  const payRow = back => p => row('', p.what || t('Money'), [day(p.date), t(p.by === 'upi' ? 'UPI' : 'Cash'), p.off ? t('Cancelled') : p.was && t('Changed')].filter(Boolean).join(' · '), rs(p.amount), () => entry(p.id, back));
  /* one expense or payment; it can be corrected, and the old value stays with it */
  function entry(id, back) {
    const p = Acc.get(id), name = p.what || t('Money'), out = r => { if (!r.ok) { toast(r.why || 'Fill this first'); return; } if (r.same) { entry(id, back); return; } const x = Acc.get(id); done(x.off ? name + ': ' + t('Cancelled') : x.what + ': ' + rs(x.amount) + ' ' + t('saved'), r); };
    const again = () => entry(id, back);
    screen([h('p', { class: 'q', id: 'q' }, name), row('', p.off ? 'Cancelled' : p.by === 'upi' ? 'UPI' : 'Cash', day(p.date), rs(p.amount)), (p.was || []).slice().reverse().map(w => row('', t('Before') + ': ' + (w.what || t('Money')), [day(w.at.slice(0, 10)), t(w.by === 'upi' ? 'UPI' : 'Cash'), t(w.why)].join(' · '), rs(w.amount)))], [['Back', back, 'back'],
      !p.off && ['Change', () => ask(name, [App.WHY1, p.kind === 'expense' && { k: 'what', q: 'What was the money spent on?', hint: 'Tea, rent, electricity', ok: x => /[^\s\d]{2}/.test(x) }, { k: 'amount', q: 'How much?', hint: '₹', num: true, ok: M }, BY].filter(Boolean), { what: p.what, amount: p.amount }, v => out(Acc.fix(id, v)), again), 'changepay'],
      !p.off && ['Cancel this entry', () => ask(name + ' ' + rs(p.amount), [App.WHY1], {}, v => out(Acc.fix(id, { drop: true, why: v.why })), again), 'droppay']]);
  }
  App.WHY1 = { k: 'why', q: 'Why?', hint: 'Why?', picks: () => [['Typing mistake', 'Typing mistake', null, 'why1'], ['Written twice', 'Written twice', null, 'why2']], ok: v => /[^\s\d]{2}/.test(v) };
  const saleRow = s => row('', s.who || s.lines[0].name + (s.lines.length > 1 ? ' + ' + (s.lines.length - 1) : ''), [s.no, Back.state(s) && t({ part: 'Some returned', return: 'Returned', cancel: 'Cancelled' }[Back.state(s)]), day(s.date), t({ cash: 'Cash', upi: 'UPI', credit: 'Credit' }[s.pay || 'cash'])].filter(Boolean).join(' · '), rs(s.total), () => screen([h('section', { class: 'card plain' }, h('h2', {}, [s.no, s.who, day(s.date)].filter(Boolean).join(' · ')), h('p', { class: 'sum' }, rs(s.total)), s.off ? h('p', {}, t('Discount') + ' ' + rs(s.off)) : null), s.lines.map(saleLine)], [['Back', () => one(s.date), 'back']]));
  const buyRow = b => row('', b.who || t('Distributor'), [b.no, day(b.date), b.lines.length + ' ' + t('medicines')].filter(Boolean).join(' · '), rs(b.total));
  const byName = l => { const o = []; l.forEach(p => { const k = Stock.norm(p.what), x = o.filter(q => q.k === k)[0]; if (x) { x.sum += p.amount; x.l.push(p); } else o.push({ k, what: p.what, sum: p.amount, l: [p] }); }); return o.sort((a, b) => b.sum - a.sum); };
  /* the same expense added up; a tap shows each one */
  function groups(l, back) { screen([h('div', { class: 'count' }, h('span', {}, t('Expenses') + ' · ' + l.length), h('b', {}, rs(l.reduce((a, x) => a + x.amount, 0)))), l.length ? byName(l).map(g => row('', g.what, g.l.length > 1 ? String(g.l.length) : '', rs(g.sum), () => records('Expenses', g.l, payRow(() => groups(l, back)), () => groups(l, back)))) : h('div', { class: 'say' }, t('Nothing here'))], [['Back', back, 'back']]); }
  function records(name, l, draw, back) { screen([h('div', { class: 'count' }, h('span', {}, t(name) + ' · ' + l.length), h('b', {}, rs(l.reduce((a, x) => a + (x.total == null ? x.amount : x.total), 0)))), l.length ? l.map(draw) : h('div', { class: 'say' }, t('Nothing here'))], [['Back', back, 'back']]); }
  /* the five totals; each opens the records it was added from */
  function totals(s, back) {
    return [s.wrong.length ? h('div', { class: 'say warn' }, t('These do not match') + ': ' + s.wrong.map(x => x.no || x.id).join(', ')) : null,
      row('sales', 'Sales', [s.nSales + ' ' + t(s.nSales === 1 ? 'bill' : 'bills'), s.cash && t('Cash') + ' ' + rs(s.cash), s.upi && 'UPI ' + rs(s.upi), s.credit && t('Credit') + ' ' + rs(s.credit)].filter(Boolean).join(' · '), rs(s.sales), () => records('Sales', s.list.sales, saleRow, back)),
      s.back > 0 && row('back', 'Returns', '', '− ' + rs(s.back), () => records('Returns', s.list.back, b => row('', b.who || b.bill || b.no, [b.no, b.bill, day(b.date), b.total > b.cut && t(b.by === 'upi' ? 'UPI' : 'Cash')].filter(Boolean).join(' · '), rs(b.total)), back)),
      row('buys', 'Purchase', s.nBuys + ' ' + t(s.nBuys === 1 ? 'bill' : 'bills'), rs(s.buys), () => records('Purchase', s.list.buys, buyRow, back)), row('exp', 'Expenses', '', rs(s.expense), () => groups(s.list.expense, back)),
      s.got > 0 && row('got', 'Money received', '', rs(s.got), () => records('Money received', s.list.got, payRow(back), back)), s.taken > 0 && row('taken', 'Taken off for returned goods', '', rs(s.taken), () => records('Taken off for returned goods', s.list.taken, u => row('', u.who, [u.no, u.name, day(u.date)].join(' · '), rs(u.amount)), back)), s.paid > 0 && row('paid', 'Money paid', '', rs(s.paid), () => records('Money paid', s.list.paid, payRow(back), back)),
      s.profit !== null ? row('profit', s.profit < 0 ? 'Loss' : 'Profit', t('Before GST'), rs(Math.abs(s.profit))) : row('profit', 'Profit not complete', t('Buying price missing') + ': ' + s.gone.map(g => g.name).join(', '), '?', () => prices(s.gone, back))];
  }
  function prices(l, back) { ask('', l.map(g => ({ k: g.item, head: g.name + (g.pack ? ' (' + g.pack + ')' : ''), q: 'What did one pack cost you?', hint: '₹', num: true, ok: M })), {}, v => { l.forEach(g => Acc.setCost(g.item, v[g.item])); back(); }, back); }
  function one(d) {
    const s = Acc.sums(d), c = Acc.closed(d);
    screen([h('p', { class: 'q', id: 'q' }, d === today() ? t('Today') : day(d)), c && h('div', { class: 'say' + (c.changed || c.diff ? ' warn' : '') }, c.changed ? t('Changed after closing. Close it again.') : t('Closed') + ' · ' + diff(c.diff)), totals(s, () => one(d))], [...opts().filter(o => !(d === today() && o[2] === 'today')), d !== today() && ['Close this day', () => close(d), 'closethis']]);
  }
  function months() {
    const m = month(), s = Acc.sums(m + '-01', m + '-31');
    screen([h('p', { class: 'q', id: 'q' }, t('This month')), totals(s, months), h('div', { class: 'count' }, h('span', {}, t('Days'))), Acc.days(m).map(d => { const x = Acc.sums(d), c = Acc.closed(d); return row('', day(d), t(!c ? 'Not closed' : c.changed ? 'Changed after closing. Close it again.' : 'Closed'), rs(x.net), () => one(d)); })], opts().filter(o => o[2] !== 'month'));
  }
  const BY = { k: 'by', q: 'Cash or UPI?', only: true, picks: () => [['cash', 'Cash', null, 'by-cash'], ['upi', 'UPI', null, 'by-upi']] };
  const done = (w, r) => reply([w, !r.kept && 'Saved until you close this page'].filter(Boolean), [['Undo', undoSave, 'undo'], ...opts()]);
  function expense(v) {
    const qs = [{ k: 'what', q: 'What was the money spent on?', hint: 'Tea, rent, electricity', ok: x => /[^\s\d]{2}/.test(x) }, { k: 'amount', q: 'How much?', hint: '₹', num: true, ok: M }, BY], ready = v ? qs.filter(q => !v[q.k]) : qs;
    ask(t('Expense') + (v ? ': ' + [v.what, v.amount && rs(Acc.money(v.amount))].filter(Boolean).join(' ') : ''), ready, v, x => { const r = Acc.pay('expense', x.what, x.amount, x.by); if (!r.ok) { toast('Fill this first'); return; } done(x.what + ': ' + rs(Acc.money(x.amount)) + ' ' + t('saved'), r); }, home);
  }
  const GS = g => ({ sent: 'Waiting for the answer', agreed: 'Accepted', refused: 'Not accepted', done: 'Kept for the next bill' })[g.state];
  /* goods returned to a distributor: his answer changes the due only when the chemist taps it */
  function sentBack(id, from) {
    const g = Dist.ret(id), can = Dist.canUse(g), end = (w, r) => { if (r.ok) done(g.name + ': ' + w, r); else sentBack(id, from); };
    screen([h('p', { class: 'q', id: 'q' }, g.name), row('', g.who, [g.no, day(g.date), App.amount(g.units, Stock.per(g)), g.batch].filter(Boolean).join(' · '), g.amount ? rs(g.amount) : g.value ? rs(g.value) : ''), h('div', { class: 'say' }, h('p', {}, t(GS(g)) + (g.why ? ': ' + t(g.why) : '')), g.state === 'agreed' && !can ? h('p', {}, t('Nothing is due now. It is kept for the next bill.')) : null)],
      [['Back', from || dues, 'back'], g.state === 'refused' && ['Discard', () => end(t('Discard'), Dist.goods(id, 'thrown')), 'throw'], (g.state === 'refused' || g.state === 'sent') && ['Put back in stock', () => end(t('Back in stock'), Dist.goods(id, 'stock')), 'putback']],
      g.state === 'agreed' || (g.state === 'done' && can > 0) ? [can > 0 ? t('Take off the due') + ' ' + rs(can) : 'Keep for the next bill', () => { const r = Dist.useCredit(id); end(can > 0 ? rs(can) + ' ' + t('taken off the due') : t('Kept for the next bill'), r); }, 'usecredit'] : null);
  }
  App.sentBack = sentBack; App.backState = GS;
  function dues() { const back = Dist.open();
    const part = (kind, title) => { const l = Acc.due(kind); return [h('div', { class: 'count' }, h('span', {}, t(title)), h('b', {}, rs(Acc.owed(kind)))), l.length ? l.map(d => row('', d.who || t(kind === 'in' ? 'Customer' : 'Distributor'), [d.no, day(d.date), d.left < d.total && t('of') + ' ' + rs(d.total)].filter(Boolean).join(' · '), rs(d.left), () => settle(kind, d))) : h('div', { class: 'say' }, t('Nothing here'))]; };
    screen([part('in', 'To receive'), part('out', 'To pay to distributors'), back.length ? [h('div', { class: 'count' }, h('span', {}, t('Returned to distributors') + ' · ' + back.length)), back.map(g => row('', g.name, [g.who, g.no, t(GS(g))].join(' · '), g.amount ? rs(Dist.left(g) || g.amount) : '', () => sentBack(g.id)))] : null], opts().filter(o => o[2] !== 'dues'));
  }
  function settle(kind, d) {
    ask(d.who || d.no, [{ k: 'amount', q: kind === 'in' ? 'How much did you receive?' : 'How much did you pay?', hint: '₹', num: true, ok: v => M(v) && Acc.money(v) <= d.left, bad: 'This is more than what is due' }, BY], { amount: d.left }, v => { const r = Acc.pay(kind, d.who, v.amount, v.by, d.ref); if (r.ok) done(d.who + ': ' + rs(Acc.money(v.amount)) + ' ' + t('saved'), r); }, dues);
  }
  const diff = n => (n === 0 ? t('Cash matches') : t(n < 0 ? 'Cash is less by' : 'Cash is more by') + ' ' + rs(Math.abs(n)));
  function close(d, had) {
    d = typeof d === 'string' ? d : today(); const c = Acc.closed(d), p = Acc.last(d), open = had != null ? had : c ? c.open : p ? p.count : null, name = d === today() ? t('Close the day') : day(d);
    ask(name, [open === null && { k: 'open', q: 'How much cash was there in the morning?', hint: '₹', num: true, ok: any }, { k: 'count', q: 'Count the cash. How much is there now?', hint: '₹', num: true, ok: any }].filter(Boolean), { open }, v => {
      const s = Acc.sums(d), o = Acc.money(v.open), w = Acc.should(d, o), n = Acc.money(v.count), x = Math.round((n - w) * 100) / 100;
      screen([h('p', { class: 'q', id: 'q' }, diff(x)), row('open', 'Cash in the morning', '', rs(o)), row('in', 'Cash came in', '', '+ ' + rs(s.cashIn)), row('out', 'Cash went out', '', '- ' + rs(s.cashOut)), row('should', 'Cash that should be there', '', rs(w)), row('count', 'Cash you counted', '', rs(n)), s.upiNet ? row('upi', 'UPI', '', rs(s.upiNet)) : null],
        [['Count again', () => close(d, o), 'again'], x !== 0 && ['Add expense', () => expense(), 'expense']], ['Close the day', () => { const r = Acc.close(d, v.open, v.count); if (r.ok) done(name === day(d) ? day(d) + ': ' + t('Closed') : [t('Closed') + ' · ' + diff(x)][0], r); }, 'okclose']);
    }, home);
  }
  App.part({
    key: 'acc', title: 'Accounts', color: 'sky', ask: 'Expense, like tea 20', options: opts,
    words(said) { const m = /(\d[\d,]*(?:\.\d{1,2})?)/.exec(said), what = said.replace(m ? m[0] : '', ' ').replace(/\b(rs|rupees|inr)\b\.?|₹/gi, ' ').replace(/\s+/g, ' ').trim(); expense({ what: /[^\s\d]{2}/.test(what) ? what : '', amount: m ? m[1] : '' }); }
  }, { 'Returned to distributors': 'డిస్ట్రిబ్యూటర్‌కు తిరిగి పంపినవి', 'Waiting for the answer': 'జవాబు రావాలి', Accepted: 'ఒప్పుకున్నారు', 'Not accepted': 'ఒప్పుకోలేదు', 'Kept for the next bill': 'తర్వాతి బిల్లుకు ఉంది', 'Nothing is due now. It is kept for the next bill.': 'ఇప్పుడు బాకీ లేదు. తర్వాతి బిల్లులో తగ్గుతుంది.', 'Put back in stock': 'స్టాక్‌లో పెట్టండి', 'taken off the due': 'బాకీలో తగ్గింది', 'Take off the due': 'బాకీలో తగ్గించండి', 'Keep for the next bill': 'తర్వాతి బిల్లుకు ఉంచండి', 'Taken off for returned goods': 'తిరిగి పంపినందుకు తగ్గింది', 'Not bought from me': 'నా దగ్గర కొనలేదు', 'Too late to return': 'తిరిగి ఇచ్చే గడువు దాటింది', Change: 'మార్చండి', 'Cancel this entry': 'దీన్ని రద్దు చేయండి', 'Written twice': 'రెండుసార్లు రాశాను', Accounts: 'లెక్కలు', 'Expense, like tea 20': 'ఖర్చు, ఉదా: టీ 20', 'This month': 'ఈ నెల', Dues: 'బాకీలు', 'Add expense': 'ఖర్చు రాయండి', 'Close the day': 'ఈ రోజు ముగించండి', 'Close this day': 'ఈ రోజు ముగించండి', Expenses: 'ఖర్చులు', Expense: 'ఖర్చు', 'Money received': 'వచ్చిన బాకీ', 'Money paid': 'చెల్లించిన బాకీ', Profit: 'లాభం', Loss: 'నష్టం', 'Before GST': 'GST తీయక ముందు', 'Profit not complete': 'లాభం పూర్తిగా తెలియదు', 'Buying price missing': 'కొన్న ధర లేదు', 'What did one pack cost you?': 'ఒక ప్యాక్ ఎంతకు కొన్నారు?', 'These do not match': 'ఇవి సరిపోలేదు', Closed: 'ముగించారు', 'Not closed': 'ముగించలేదు', 'Changed after closing. Close it again.': 'ముగించాక మారింది. మళ్లీ ముగించండి.', Days: 'రోజులు', 'Cash or UPI?': 'నగదా, UPIనా?', 'What was the money spent on?': 'దేనికి ఖర్చు చేశారు?', 'Tea, rent, electricity': 'టీ, అద్దె, కరెంటు', 'How much?': 'ఎంత?', 'To receive': 'మీకు రావాలి', 'To pay to distributors': 'డిస్ట్రిబ్యూటర్‌కు ఇవ్వాలి', of: 'మొత్తం', 'How much did you receive?': 'మీకు ఎంత వచ్చింది?', 'How much did you pay?': 'మీరు ఎంత ఇచ్చారు?', 'This is more than what is due': 'ఇది బాకీ కన్నా ఎక్కువ', 'Cash matches': 'నగదు సరిపోయింది', 'Cash is less by': 'నగదు తక్కువ', 'Cash is more by': 'నగదు ఎక్కువ', 'How much cash was there in the morning?': 'ఉదయం నగదు ఎంత ఉంది?', 'Count the cash. How much is there now?': 'నగదు లెక్కపెట్టండి. ఇప్పుడు ఎంత ఉంది?', 'Cash in the morning': 'ఉదయం నగదు', 'Cash came in': 'వచ్చిన నగదు', 'Cash went out': 'వెళ్లిన నగదు', 'Cash that should be there': 'ఉండాల్సిన నగదు', 'Cash you counted': 'మీరు లెక్కపెట్టినది', 'Count again': 'మళ్లీ లెక్క', Money: 'డబ్బు' });
}
