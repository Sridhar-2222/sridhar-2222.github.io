/* The account books (Accounts > Books). Nothing is typed here twice: every line comes from the saved bills, purchases, returns and payments, so the books must agree with each other.
   A book = { key, name, sub, from, to, cols: [[heading, kind, width]], rows: [[cells]], total: [cells] or null, note }. kind: d date, s text, m money, q number, p percent.
   Only day to day books. No trial balance, profit and loss account or balance sheet: those come from the accounts program after an accountant's check.
   He adds only the opening money: S.open = [{ by: 'cash'|'upi', date, amount }] */
(function (root) {
  'use strict';
  const Stock = root.Stock, r2 = v => Math.round(v * 100) / 100, sum = (l, f) => r2(l.reduce((a, x) => a + (+f(x) || 0), 0)), n = Stock.norm;
  const Acc = () => root.Acc, Gst = () => root.Gst, sales = () => Stock.book('sales'), buys = () => Stock.book('buys'), backs = () => Stock.book('backs'), pays = () => Stock.book('pays').filter(p => !p.off);
  const later = (d, k) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + k); return Acc().local(x.toISOString()); }, end = m => later(later(m + '-28', 4).slice(0, 7) + '-01', -1);
  /* today, this month, last month, this financial year (April to March) */
  function period(k, now) {
    now = now || root.Sale.today(); const m = now.slice(0, 7); if (k === 'today') return { k, a: now, b: now }; if (k === 'month') return { k, a: m + '-01', b: end(m) };
    if (k === 'last') { const p = later(m + '-01', -1).slice(0, 7); return { k, a: p + '-01', b: end(p) }; } const y = +now.slice(5, 7) >= 4 ? +now.slice(0, 4) : +now.slice(0, 4) - 1; return { k: 'year', a: y + '-04-01', b: (y + 1) + '-03-31' };
  }
  const inside = (d, P) => d >= P.a && d <= P.b, by = (a, b) => (a.date === b.date ? ((a.at || '') < (b.at || '') ? -1 : 1) : a.date < b.date ? -1 : 1);
  /* voucher numbers: receipts, payments (expenses are payments too) and debit notes, each counted in its own series from 1 April */
  function vouchers() {
    const c = {}, no = (pre, d) => { const k = pre + '/' + Gst().fy(d); c[k] = (c[k] || 0) + 1; return k + '/' + ('000' + c[k]).slice(-4); };
    const l = Stock.book('pays').slice().sort(by).map(p => ({ id: p.id, no: no(p.kind === 'in' ? 'RV' : 'PV', p.date), kind: p.kind === 'in' ? 'receipt' : 'payment', date: p.date, at: p.at, who: p.what, amount: p.off ? 0 : p.amount, by: p.by, off: !!p.off, ref: p.ref, exp: p.kind === 'expense' }));
    const g = Stock.book('drets').filter(x => x.amount > 0 && (x.state === 'agreed' || x.state === 'done')).sort(by).map(x => ({ id: x.id, no: no('DN', x.date), kind: 'debit', date: x.date, at: x.at, who: x.who, amount: x.amount, ref: x.no, name: x.name, units: x.units, pack: x.pack, batch: x.batch, exp: x.exp, why: x.why }));
    return l.concat(g).sort(by);
  }
  const billNo = (kind, ref) => { const x = (kind === 'in' ? sales() : buys()).filter(b => b.id === ref)[0]; return x ? x.no || x.id : ''; };

  /* every entry of the shop in the order of days. dr, cr as an accountant writes the party's side */
  function entries() {
    const V = {}; vouchers().forEach(v => { V[v.id] = v.no; if (v.kind === 'debit') V[v.ref] = v.no; }); const o = [];
    sales().forEach(s => o.push({ date: s.date, at: s.at, what: s.who || 'Cash sale', type: 'Sales', no: s.no || s.id, dr: s.total, cr: 0 }));
    backs().forEach(b => o.push({ date: b.date, at: b.at, what: b.who || 'Cash sale', type: 'Credit note', no: b.no, dr: 0, cr: b.total }));
    buys().forEach(b => o.push({ date: b.date, at: b.at, what: b.who || 'Distributor', type: 'Purchase', no: b.no || b.id, dr: 0, cr: b.total }));
    pays().forEach(p => o.push({ date: p.date, at: p.at, what: p.what || (p.kind === 'in' ? 'Customer' : 'Distributor'), type: p.kind === 'in' ? 'Receipt' : 'Payment', no: V[p.id], dr: p.kind === 'in' ? 0 : p.amount, cr: p.kind === 'in' ? p.amount : 0 }));
    Acc().credits().forEach(c => o.push({ date: c.date, at: c.date + 'T23:59:59', what: c.who, type: 'Debit note', no: V[c.no] || c.no, dr: c.amount, cr: 0 }));
    return o.sort(by);
  }
  const plain = w => w, T = w => ({ t: w }); /* { t } = a word of the app, shown in his language */
  function dayBook(P) { const l = entries().filter(x => inside(x.date, P)); return { cols: [['Date', 'd', 11], ['Particulars', 's', 26], ['Voucher type', 's', 13], ['Voucher no', 's', 18], ['Debit (Dr)', 'm', 12], ['Credit (Cr)', 'm', 12]], rows: l.map(x => [x.date, ['Cash sale', 'Distributor', 'Customer'].includes(x.what) ? T(x.what) : x.what, T(x.type), x.no, x.dr || '', x.cr || '']), total: ['', T('Total'), '', '', sum(l, x => x.dr), sum(l, x => x.cr)] }; }

  /* money that came and went, in cash or by UPI (the bank) */
  function moves(w) {
    const V = {}; vouchers().forEach(v => { V[v.id] = v.no; if (v.kind === 'debit') V[v.ref] = v.no; }); const o = []; if (w === 'cash' && root.Rand) root.Rand.open().forEach(x => o.push({ date: x.date, at: x.at, what: T('Quick bill'), no: x.no, in: x.amount, out: 0 }));
    sales().filter(s => (s.pay || 'cash') === w).forEach(s => o.push({ date: s.date, at: s.at, what: s.who || T('Cash sale'), no: s.no || s.id, in: s.total, out: 0 })); backs().filter(b => b.by === w && b.total - b.cut > 0).forEach(b => o.push({ date: b.date, at: b.at, what: b.who || T('Returned'), no: b.no, in: 0, out: r2(b.total - b.cut) }));
    pays().filter(p => p.by === w).forEach(p => o.push({ date: p.date, at: p.at, what: p.what || T(p.kind === 'in' ? 'Customer' : 'Distributor'), no: V[p.id], in: p.kind === 'in' ? p.amount : 0, out: p.kind === 'in' ? 0 : p.amount })); return o.sort(by);
  }
  const opened = w => Stock.book('open').filter(x => x.by === w).pop() || null;
  /* the opening money he wrote stands for the morning of its day; before that day the book has no balance */
  function opening(w, a) { const o = opened(w), l = moves(w); if (!o) return { amount: sum(l.filter(x => x.date < a), x => x.in - x.out), said: false }; return { amount: r2(o.amount + (a >= o.date ? sum(l.filter(x => x.date >= o.date && x.date < a), x => x.in - x.out) : -sum(l.filter(x => x.date >= a && x.date < o.date), x => x.in - x.out))), said: true }; }
  function setOpen(w, date, amount) { const m = Acc().money(amount); if (m === null || !/^20\d\d-\d\d-\d\d$/.test(date) || !['cash', 'upi'].includes(w)) return { ok: false }; const { kept } = Stock.change(S => { S.open = (S.open || []).filter(x => x.by !== w).concat({ by: w, date, amount: m, at: new Date().toISOString() }); }); return { ok: true, kept, ids: [w] }; }
  function moneyBook(P, w) {
    const o = opening(w, P.a), l = moves(w).filter(x => inside(x.date, P)); let bal = o.amount; const rows = [[P.a, T('Opening balance'), '', '', '', bal]].concat(l.map(x => { bal = r2(bal + x.in - x.out); return [x.date, x.what, x.no, x.in || '', x.out || '', bal]; }));
    return { cols: [['Date', 'd', 11], ['Particulars', 's', 26], ['Voucher no', 's', 18], ['Receipts', 'm', 12], ['Payments', 'm', 12], ['Balance', 'm', 12]], rows, total: ['', T('Closing balance'), '', sum(l, x => x.in), sum(l, x => x.out), bal], note: o.said ? '' : 'Opening money is not written yet, so the balance starts from 0', open: o.amount, close: bal };
  }

  /* bills with their GST. A return stands as a minus line, so the total is the net sale */
  function salesBook(P) {
    const PAY = { cash: 'Cash', upi: 'UPI', credit: 'Credit' }, l = sales().filter(s => inside(s.date, P)).map(s => { const x = Gst().tax(s); return { date: s.date, at: s.at, no: s.no || s.id, who: s.who || T('Cash sale'), g: x.gstin || '', x, round: x.kind === 'regular' ? s.round || 0 : 0, total: s.total, pay: T(PAY[s.pay || 'cash']) }; })
      .concat(backs().filter(b => inside(b.date, P)).map(b => { const x = b.tax || { taxable: b.total, c: 0, s: 0, i: 0 }, k = v => r2(-v); return { date: b.date, at: b.at, no: b.no, who: b.who || T('Returned'), g: x.gstin || '', x: { taxable: k(x.taxable), c: k(x.c), s: k(x.s), i: k(x.i) }, round: k(x.round || 0), total: k(b.total), pay: T('Credit note') }; })).sort(by);
    return { cols: [['Date', 'd', 11], ['Bill number', 's', 17], ['Party', 's', 22], ['GSTIN', 's', 17], ['Value before GST', 'm', 12], ['CGST', 'm', 9], ['SGST', 'm', 9], ['IGST', 'm', 9], ['Round off', 'm', 8], ['Total', 'm', 12], ['Paid by', 's', 10]],
      rows: l.map(q => [q.date, q.no, q.who, q.g, q.x.taxable, q.x.c, q.x.s, q.x.i, r2(q.total - q.x.taxable - q.x.c - q.x.s - q.x.i), q.total, q.pay]), total: ['', T('Total'), '', '', sum(l, q => q.x.taxable), sum(l, q => q.x.c), sum(l, q => q.x.s), sum(l, q => q.x.i), sum(l, q => q.total - q.x.taxable - q.x.c - q.x.s - q.x.i), sum(l, q => q.total), ''] };
  }
  function buyBook(P) {
    const l = buys().filter(b => inside(b.date, P)).sort(by).map(b => { const x = Gst().buyTax(b), ok = x.how !== 'check'; return { b, x: ok ? x : { taxable: '', c: '', s: '', i: '', gstin: x.gstin }, ok }; }), round = q => (q.ok ? r2(q.b.total - q.x.taxable - q.x.c - q.x.s - q.x.i) : ''), ask = l.filter(q => !q.ok).length;
    return { cols: [['Date', 'd', 11], ['Bill number', 's', 17], ['Distributor', 's', 24], ['GSTIN', 's', 17], ['Value before GST', 'm', 12], ['CGST', 'm', 9], ['SGST', 'm', 9], ['IGST', 'm', 9], ['Round off', 'm', 8], ['Total', 'm', 12]], rows: l.map(q => [q.b.date, q.b.no || q.b.id, q.b.who || T('Distributor'), q.x.gstin || '', q.x.taxable, q.x.c, q.x.s, q.x.i, round(q), q.b.total]),
      total: ['', T('Total'), '', '', sum(l, q => q.x.taxable), sum(l, q => q.x.c), sum(l, q => q.x.s), sum(l, q => q.x.i), sum(l, round), sum(l, q => q.b.total)], note: ask ? 'GST of some bills is not known yet. It is left empty' : '', ask };
  }
  /* each medicine bought, with the names the trade uses. PTR = price to the retailer on the bill; net rate = what one pack really cost: its share of the bill total, free packs counted */
  function itemBook(P) {
    const l = []; buys().filter(b => inside(b.date, P)).sort(by).forEach(b => b.lines.forEach(x => l.push({ b, x }))); const val = q => r2((+q.x.qty || 0) * (+q.x.rate || 0));
    return { cols: [['Date', 'd', 11], ['Bill number', 's', 14], ['Distributor', 's', 20], ['Medicine', 's', 22], ['Company', 's', 11], ['Pack', 's', 11], ['Batch', 's', 12], ['Expiry', 'e', 8], ['HSN', 's', 9], ['Quantity', 'q', 7], ['Free', 'q', 6], ['Scheme', 's', 8], ['MRP', 'm', 9], ['PTR', 'm', 9], ['PTS', 'm', 9], ['Discount %', 'p', 8], ['GST %', 'p', 7], ['Net rate', 'm', 10], ['Amount', 'm', 12]],
      small: [0, 1, 3, 6, 7, 9, 10, 12, 13, 15, 16, 17, 18], rows: l.map(q => { const x = q.x, g = x.gst != null ? x.gst : Gst().of(x.name, q.b.date).rate; return [q.b.date, q.b.no || q.b.id, q.b.who || T('Distributor'), x.name + (x.strength && !x.name.includes(x.strength.split(' ')[0]) ? ' ' + x.strength : ''), x.mfg || Stock.maker(x.name), x.pack || '', x.batch || '', x.exp || '', x.hsn || '', x.qty, x.free || '', x.free ? x.qty + '+' + x.free : '', x.mrp, x.list || x.rate, x.pts || '', x.dis || '', g == null ? '' : g, x.cost == null ? '' : r2(x.cost), val(q) || '']; }),
      total: ['', T('Total'), '', '', '', '', '', '', '', sum(l, q => q.x.qty), sum(l, q => q.x.free), '', '', '', '', '', '', '', sum(l, val)] };
  }

  /* parties: distributors he owes, and customers who owe him. Cash sales are not a party's */
  function lines(kind) {
    const V = {}; vouchers().forEach(v => { V[v.id] = v.no; if (v.kind === 'debit') V[v.ref] = v.no; }); const o = [], put = (who, x) => o.push(Object.assign({ who: String(who || '').trim() }, x));
    if (kind === 'out') { buys().forEach(b => put(b.who, { date: b.date, at: b.at, what: 'Purchase', no: b.no || b.id, dr: 0, cr: b.total })); pays().filter(p => p.kind === 'out').forEach(p => { const b = buys().filter(x => x.id === p.ref)[0]; put(b ? b.who : p.what, { date: p.date, at: p.at, what: 'Payment', no: V[p.id], dr: p.amount, cr: 0 }); }); Acc().credits().forEach(c => { const b = buys().filter(x => x.id === c.ref)[0]; put(b ? b.who : c.who, { date: c.date, at: c.date + 'T23:59:59', what: 'Debit note', no: V[c.no] || c.no, dr: c.amount, cr: 0 }); }); }
    else { const S = sales().filter(s => s.pay === 'credit'), one = id => S.filter(s => s.id === id)[0]; S.forEach(s => put(s.who, { date: s.date, at: s.at, what: 'Sales', no: s.no || s.id, dr: s.total, cr: 0 })); if (root.Rand) root.Rand.credits().forEach(x => put(x.who, { date: x.date, at: x.at, what: 'Credit', no: x.id, dr: x.amount, cr: 0 })); pays().filter(p => p.kind === 'in').forEach(p => { const s = one(p.ref); put(s ? s.who : p.what, { date: p.date, at: p.at, what: 'Receipt', no: V[p.id], dr: 0, cr: p.amount }); }); backs().filter(b => b.cut > 0).forEach(b => { const s = one(b.sale); put(s ? s.who : b.who, { date: b.date, at: b.at, what: 'Credit note', no: b.no, dr: 0, cr: b.cut }); }); }
    return o.sort(by);
  }
  const AGE = [[0, 30], [31, 60], [61, 90], [91, 1e9]], days = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);
  /* each party's balance today, and how old the unpaid bills are */
  function parties(kind, now) {
    now = now || root.Sale.today(); const m = new Map(), D = Acc().due(kind); lines(kind).forEach(x => { const k = n(x.who), o = m.get(k) || { k, who: x.who, dr: 0, cr: 0, last: '' }; o.dr = r2(o.dr + x.dr); o.cr = r2(o.cr + x.cr); if (x.date > o.last) o.last = x.date; m.set(k, o); });
    return [...m.values()].map(o => { const l = D.filter(d => n(d.who) === o.k); return Object.assign(o, { left: r2(kind === 'in' ? o.dr - o.cr : o.cr - o.dr), age: AGE.map(([a, b]) => sum(l.filter(d => { const x = Math.max(0, days(d.date, now)); return x >= a && x <= b; }), d => d.left)) }); }).sort((a, b) => b.left - a.left || (a.who < b.who ? -1 : 1));
  }
  function partyBook(kind) { const l = parties(kind); return { cols: [[kind === 'in' ? 'Customer' : 'Distributor', 's', 26], ['0-30 days', 'm', 12], ['31-60 days', 'm', 12], ['61-90 days', 'm', 12], ['Over 90 days', 'm', 12], ['Total due', 'm', 13]], rows: l.map(o => [o.who || T(kind === 'in' ? 'Customer' : 'Distributor'), ...o.age.map(v => v || ''), o.left]), total: [T('Total'), ...[0, 1, 2, 3].map(i => sum(l, o => o.age[i])), sum(l, o => o.left)], keys: l.map(o => o.k) }; }
  /* one party's page. The side of the balance: Cr = he owes them, Dr = they owe him */
  function ledger(kind, k, P) {
    const all = lines(kind).filter(x => n(x.who) === k), who = (all[0] || { who: '' }).who, val = x => (kind === 'in' ? x.dr - x.cr : x.cr - x.dr), side = v => (v === 0 ? '' : v > 0 === (kind === 'in') ? ' Dr' : ' Cr'), open = sum(all.filter(x => x.date < P.a), val), l = all.filter(x => inside(x.date, P)); let bal = open;
    return { who, cols: [['Date', 'd', 11], ['Particulars', 's', 16], ['Voucher no', 's', 18], ['Debit (Dr)', 'm', 12], ['Credit (Cr)', 'm', 12], ['Balance', 'm', 13], ['Dr / Cr', 's', 6]], rows: [[P.a, T('Opening balance'), '', '', '', Math.abs(open), side(open).trim()]].concat(l.map(x => { bal = r2(bal + val(x)); return [x.date, T(x.what), x.no, x.dr || '', x.cr || '', Math.abs(bal), side(bal).trim()]; })), total: ['', T('Closing balance'), '', sum(l, x => x.dr), sum(l, x => x.cr), Math.abs(bal), side(bal).trim()], close: bal };
  }

  /* stock: how much there was, came, went and is left. Counted backwards from what is in the shop now, with every change since */
  const KIND = { buy: 'in', fix: 'in', sale: 'out', back: 'back', return: 'ret', dback: 'ret', discard: 'waste', clear: 'waste', count: 'hand' };
  function stock(P) {
    const from = Stock.flowFrom(), first = Acc().local(from), a = P.a > first ? P.a : first, m = new Map(), dayOf = x => Acc().local(x.t), row = (name, pack) => { const k = n(name) + '|' + n(pack), o = m.get(k) || { k, name, pack, now: 0, cost: 0, cu: 0, in: 0, out: 0, back: 0, ret: 0, waste: 0, hand: 0, after: 0 }; m.set(k, o); return o; };
    Stock.list().forEach(x => { const o = row(x.name, x.pack || ''), u = Stock.units(x); o.now += u; if (x.cost > 0) { o.cost += x.cost * u; o.cu += u; } });
    Stock.flow().forEach(f => { const d = dayOf(f), o = row(f.n, f.p); if (d > P.b) { o.after += f.d; return; } if (d < a) return; const k = KIND[f.k] || 'hand'; o[k] += f.d; if (f.c > 0 && !o.cu) o.c1 = f.c; });
    const l = [...m.values()].map(o => { const p = Stock.per({ pack: o.pack }) || 1, close = o.now - o.after, open = close - o.in - o.out - o.back - o.ret - o.waste - o.hand, c = o.cu ? o.cost / o.cu : o.c1 || null; return Object.assign(o, { p, open, close, value: close === 0 ? 0 : c == null ? null : r2(c * close / p) }); }).filter(o => o.open || o.close || o.in || o.out || o.back || o.ret || o.waste || o.hand).sort((x, y) => x.name.localeCompare(y.name));
    return { list: l, a, short: P.a < first, value: sum(l, o => o.value), unknown: l.filter(o => o.value === null).length };
  }
  function stockBook(P, show) {
    const s = stock(P), q = (o, v) => (v ? show(v, o.p) : '');
    return { cols: [['Medicine', 's', 24], ['Pack', 's', 12], ['Opening stock', 'q', 11], ['Bought', 'q', 11], ['Sold', 'q', 11], ['Customer returned', 'q', 11], ['Sent back', 'q', 11], ['Thrown away', 'q', 11], ['Changed by hand', 'q', 11], ['Closing stock', 'q', 11], ['Value', 'm', 12]], rows: s.list.map(o => [o.name, o.pack, q(o, o.open), q(o, o.in), q(o, -o.out), q(o, o.back), q(o, -o.ret), q(o, -o.waste), q(o, o.hand), q(o, o.close) || '0', o.value === null ? '' : o.value]), total: [T('Total'), '', '', '', '', '', '', '', '', '', s.value],
      from: s.a, note: s.short ? 'Counted from the day this app began to keep it' : '', more: s.unknown ? 'Buying price missing' : '', s };
  }
  /* the voucher list */
  function voucherBook(P) { const N = { receipt: 'Receipt', payment: 'Payment', debit: 'Debit note' }, l = vouchers().filter(v => inside(v.date, P)); return { cols: [['Date', 'd', 11], ['Voucher no', 's', 18], ['Voucher type', 's', 13], ['Party', 's', 26], ['For', 's', 18], ['Paid by', 's', 9], ['Amount', 'm', 12]], rows: l.map(v => [v.date, v.no, T(v.off ? 'Cancelled' : N[v.kind]), v.who, v.kind === 'debit' ? v.name : v.exp ? T('Expense') : billNo(v.kind === 'receipt' ? 'in' : 'out', v.ref), v.by ? T(v.by === 'upi' ? 'UPI' : 'Cash') : '', v.amount]), total: null, ids: l.map(v => v.id) }; }

  /* ---- a real Excel file: numbers stay numbers, text stays text (a name can never run as a formula) ---- */
  const esc = s => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const letter = i => (i > 25 ? letter(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + i % 26), serial = d => Math.round((Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) - Date.UTC(1899, 11, 30)) / 864e5);
  function sheetXml(b, head, word) {
    let r = 0; const cell = (v, kind, i, bold) => { const at = letter(i) + r; if (v && v.t !== undefined) v = word(v.t); if (v === '' || v == null) return bold ? `<c r="${at}" s="1"/>` : ''; if (kind === 'd' && /^\d{4}-\d\d-\d\d$/.test(v)) return `<c r="${at}" s="3"><v>${serial(v)}</v></c>`; if (kind === 'e' && /^\d{4}-\d\d$/.test(v)) v = v.slice(5) + '/' + v.slice(0, 4); if (typeof v === 'number') return `<c r="${at}" s="${kind === 'm' ? (bold ? 4 : 2) : bold ? 1 : 0}"><v>${v}</v></c>`; return `<c r="${at}" t="inlineStr" s="${bold ? 1 : 0}"><is><t xml:space="preserve">${esc(v)}</t></is></c>`; }, line = (c, bold) => { r++; return `<row r="${r}">${c.map((v, i) => cell(v, (b.cols[i] || [])[1], i, bold)).join('')}</row>`; };
    const top = head.map(x => line([x], true)).join(''), names = line(b.cols.map(c => c[0]).map(w => ({ t: w })), true), h = r, body = b.rows.map(x => line(x)).join(''), foot = b.total ? line(b.total, true) : '';
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="${h}" topLeftCell="A${h + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${b.cols.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c[2] + 2}" customWidth="1"/>`).join('')}</cols><sheetData>${top}${names}${body}${foot}</sheetData></worksheet>`;
  }
  /* list = [{ name, book, head: [lines on top] }] -> the parts of an .xlsx file for Print.zip */
  function xlsx(list, word) {
    const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', used = {}, tab = s => { let v = s.replace(/[\\\/?*\[\]:]/g, ' ').slice(0, 28); while (used[v]) v = v.slice(0, 26) + ' 2'; used[v] = 1; return v; }, R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', e = new TextEncoder(), f = (name, text) => ({ name, bytes: e.encode(text) });
    return [f('[Content_Types].xml', X + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + list.map((x, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('') + '</Types>'),
      f('_rels/.rels', X + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`),
      f('xl/workbook.xml', X + `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${R}"><sheets>` + list.map((x, i) => `<sheet name="${esc(tab(x.name))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('') + '</sheets></workbook>'),
      f('xl/_rels/workbook.xml.rels', X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + list.map((x, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('') + `<Relationship Id="rId${list.length + 1}" Type="${R}/styles" Target="styles.xml"/></Relationships>`),
      f('xl/styles.xml', X + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="4" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>')]
      .concat(list.map((x, i) => f(`xl/worksheets/sheet${i + 1}.xml`, sheetXml(x.book, x.head, word || plain))));
  }
  root.Books = { period, entries, dayBook, moneyBook, moves, opening, opened, setOpen, salesBook, buyBook, itemBook, parties, partyBook, ledger, lines, stock, stockBook, vouchers, voucherBook, billNo, xlsx };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Books;
})(typeof window !== 'undefined' ? window : globalThis);
