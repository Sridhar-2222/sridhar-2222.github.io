/* Billing rules (function 7). A bill is a sale with customer details, kept in the same "sales" list, so stock and the day's total are right by themselves.
   Extra on a bill: { kind: 'bill', no, who, phone, pay: 'cash'|'upi'|'credit', disc, gross, gst, tax } ; tax is made by gst.js and stays with the bill */
(function (root) {
  'use strict';
  const Stock = root.Stock, Sale = root.Sale, Gst = root.Gst, r2 = v => Math.round(v * 100) / 100;
  const HEAD = { who: '', phone: '', disc: '', pay: 'cash', gstin: '', addr: '', pos: '' };
  function sums(list, h) {
    const gross = r2(list.reduce((a, d) => a + (+d.amount || 0), 0)), off = r2(gross * (+h.disc || 0) / 100), exact = r2(gross - off), total = Math.round(exact);
    const tax = Gst.sum(list, { disc: h.disc, date: Sale.today(), gstin: h.gstin, pos: h.pos }); return { gross, off, round: r2(total - exact), total, tax, gst: tax.tax };
  }
  function checkHead(h, list) { const b = {}; if (h.disc !== '' && h.disc != null && !(+h.disc >= 0 && +h.disc < 100)) b.disc = true; if (h.pay === 'credit' && !/[a-z]{2}/i.test(h.who || '')) b.who = true; if (h.phone && !/^\+?[\d\s\-]{10,15}$/.test(h.phone)) b.phone = true; if (h.gstin && Gst.shop().kind === 'regular' && !Gst.okGstin(h.gstin)) b.gstin = true; return b; }
  function save(list, h) {
    const bad = list.map(d => Sale.check(d, false, list)), hb = checkHead(h, list), w = Sale.plan(list);
    if (hb.gstin) return { ok: false, bad, head: hb, why: 'This GST number is not right' };
    if (!list.length || Object.keys(hb).length || bad.some(b => Object.keys(b).length)) return { ok: false, bad, head: hb, why: w.some(x => x.none) ? 'Not in stock' : w.some(x => x.short) ? 'Not enough in stock' : bad.some(b => b.amount) && list.every(d => +d.amount > 0) ? 'More than MRP' : '' };
    const al = root.Care ? root.Care.clash({ who: h.who || (list[0].rx || {}).patient || '', phone: h.phone }, list) : [], sig = al.map(x => x.word + ':' + x.name).join('|'); if (al.length && h.alg !== sig) return { ok: false, bad, askHead: ['alg'], alg: al, sig }; /* an allergy written for this patient: he decides, once for this list */
    const rx = Sale.rxOf(list, h), g = root.Reg && root.Reg.gate(list, rx); if (g) return g;
    const s = sums(list, h), who = String(h.who || rx.patient || '').trim(), ask = Gst.need(Object.assign({}, h, { who }), s.total); if (ask.length) return { ok: false, bad, askHead: ask };
    const had = h.gstin ? Gst.buyer(h.gstin) : null, sh = Gst.shop(); Object.assign(s.tax, { gstin: h.gstin ? Gst.tidy(h.gstin) : '', addr: String(h.addr || (had && had.addr) || '').trim(), shop: { name: sh.name, addr: sh.addr, gstin: sh.gstin, dl: sh.dl, phone: sh.phone, state: sh.state, terms: sh.terms || '' } }); if (sh.kind !== 'regular') s.tax.gstin = '';
    const { kept, r } = Stock.change(S => { const id = Sale.post(S, list, { kind: 'bill', ...(String(h.code || '').trim() ? { code: String(h.code).trim() } : {}), no: Gst.number(S, sh.pre, Sale.today()), tax: s.tax, who: who || (had && had.who) || '', phone: String(h.phone || (had && had.phone) || '').trim(), pay: h.pay || 'cash', disc: +h.disc || 0, gross: s.gross, off: s.off, round: s.round, gst: s.gst, total: s.total, doctor: String(rx.doctor || '').trim() }); if (h.quick) (S.rand || []).forEach(x => { if (x.id === h.quick) { x.state = 'done'; x.to = id; if (Stock.touch) Stock.touch(x); } }); /* the proper bill of a quick bill: counted once */ return id; });
    return { ok: true, kept, ids: [r] };
  }
  const list = q => Sale.list(q).filter(s => s.kind === 'bill');
  const money = v => (Math.round(v * 100) / 100).toFixed(2);
  /* the bill as plain words, to copy or share */
  function words(b, shop) {
    const d = b.date.split('-').reverse().join('/');
    return [shop, 'Bill ' + b.no + '   ' + d, b.who && 'Customer: ' + b.who, b.doctor && 'Doctor: ' + b.doctor, '', ...b.lines.map((l, i) => (i + 1) + '. ' + l.name + '  ' + l.qty + (l.unit === 'loose' ? ' tablets' : l.qty === 1 ? ' pack' : ' packs') + '  Rs. ' + money(l.amount) + (l.from[0] && l.from[0].batch ? '\n   Batch ' + l.from.map(f => f.batch).join(', ') : '') + (l.from[0] && l.from[0].exp ? '  Exp ' + Stock.showExp(l.from[0].exp) : '')), '', 'Total: Rs. ' + money(b.gross), b.off ? 'Discount ' + b.disc + '%: Rs. ' + money(b.off) : '', b.round ? 'Round off: Rs. ' + money(b.round) : '', 'To pay: Rs. ' + money(b.total), b.gst ? 'GST inside this price: Rs. ' + money(b.gst) : '', 'Paid by: ' + { cash: 'Cash', upi: 'UPI', credit: 'Credit' }[b.pay]].filter((x, i, a) => x || (x === '' && a[i - 1] !== '')).join('\n');
  }
  root.Bill = { HEAD, sums, checkHead, save, list, words, get: Sale.get };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Bill;
})(typeof window !== 'undefined' ? window : globalThis);
