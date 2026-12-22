/* Purchase bill rules (function 3). Same saved data as stock, in the list named "buys".
   A bill: { id, who, no, date, total, lines: [{ item, name, strength, pack, batch, exp, qty, free, rate, mrp }], at } */
(function (root) {
  'use strict';
  const Stock = root.Stock, n = Stock.norm, bills = () => Stock.book('buys');
  const money = v => (v === '' || v == null ? '' : +v), sum = l => Math.round(l.reduce((a, d) => a + (+d.qty || 0) * (+d.rate || 0), 0) * 100) / 100;
  const HEAD = { who: '', no: '', date: '', total: '', gstin: '' };
  /* the bill's own details from the words above and below the table */
  function head(page) {
    const L = (page.rows && page.rows.length ? page.rows : page.lines || []).map(l => l.text), all = L.join('\n'), h = Object.assign({ ask: {} }, HEAD); let m;
    const top = L.slice(0, 8).filter(t => /[a-z]{4}/i.test(t) && !/invoice|bill\s*no|gst|phone|ph\b|d\.?l\.?\s*no|date|cash|original|copy|medicine|item|product|qty/i.test(t))[0];
    if (top) { h.who = top.replace(/[^\w\s&.\-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40); h.ask.who = true; }
    if ((m = /(?:invoice|inv|bill)\s*\.?\s*(?:no|number|num|#)\s*\.?\s*[:\-#]?\s*([a-z0-9][a-z0-9\/\-]{1,18})/i.exec(all)) && /\d/.test(m[1])) h.no = m[1].toUpperCase();
    if ((m = /\b(\d{1,2})\s?[\/\-.]\s?(\d{1,2})\s?[\/\-.]\s?(20\d\d|\d\d)\b/.exec(all)) && +m[2] <= 12 && +m[1] <= 31) h.date = (m[3].length === 2 ? '20' + m[3] : m[3]) + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
    const T = L.filter(t => /total|net\s*(amt|amount|payable)|bill\s*amount|payable/i.test(t)).map(t => (t.match(/\d[\d,]*\.\d{2}/g) || []).map(x => +x.replace(/,/g, ''))).flat();
    if (T.length) h.total = Math.max.apply(null, T);
    if (root.Gst) { const g = root.Gst.findGstin(all).filter(x => x !== root.Gst.shop().gstin); if (g.length === 1) h.gstin = g[0]; } /* two numbers on a bill are his and ours */
    return h;
  }
  const need = d => (+d.qty || 0) + (+d.free || 0);
  /* what will happen to stock */
  function match(d) {
    const x = Stock.same(d), others = Stock.list().filter(i => i !== x && n(i.name) === n(d.name));
    return { item: x, from: x ? x.qty : 0, to: (x ? x.qty : 0) + need(d), other: others.reduce((a, i) => a + i.qty, 0), known: !!(x || others.length), oldMrp: !x && d.mrp !== '' && others.length && others[0].mrp !== '' && +others[0].mrp !== +d.mrp ? others[0].mrp : null };
  }
  const sign = l => l.map(d => n(d.name) + ':' + d.qty).sort().join('|');
  /* not = the bill that is being changed now */
  function twice(h, list, not) { const no = n(h.no), who = n(h.who); return bills().filter(b => b.id !== not && (no ? n(b.no) === no && (!who || !n(b.who) || n(b.who) === who) : b.date === h.date && +b.total === +h.total && sign(b.lines) === sign(list)))[0] || null; }
  function check(d) { const b = Stock.check(Object.assign({}, d, { how: 'add' })); if (+d.qty < 1) b.qty = true; ['rate', 'free'].forEach(k => { if (d[k] !== '' && d[k] != null && !(+d[k] >= 0 && +d[k] <= 200000)) b[k] = true; }); if (Number.isNaN(d.rate) || Number.isNaN(d.free)) b.rate = true; return b; }
  function checkHead(h, list) { const b = {}; if (!h.date) b.date = true; if (h.total === '' ? list.some(d => d.rate === '' || d.rate == null) : !(+h.total > 0)) b.total = true; if (h.gstin && root.Gst && !root.Gst.okGstin(h.gstin)) b.gstin = true; return b; }
  /* what one pack really cost: its share of the bill total, free packs counted; null when its price is missing */
  function costs(list, total) { const all = sum(list), full = list.every(d => +d.rate > 0), part = full && all > 0 && total / all > 0.7 && total / all < 1.3 ? total / all : 1; return list.map(d => (+d.rate > 0 ? d.rate * part * d.qty / need(d) : null)); }
  const r4 = v => Math.round(v * 10000) / 10000, per = d => Stock.per(d) || 1;
  /* bought medicines leave the shortage list; tells how many left it */
  function unshort(S, d) { let u = 0; (S.short || []).forEach(s => { if (n(s.name) === n(d.name)) { u = Math.max(u, Math.min(s.qty, need(d))); s.qty -= need(d); } }); S.short = (S.short || []).filter(s => s.qty > 0); return u; }
  const lineOf = (x, d, cost, more) => Object.assign({ item: x.id, name: x.name, strength: x.strength, pack: x.pack, batch: d.batch || '', exp: d.exp || '', qty: +d.qty, free: money(d.free), rate: money(d.rate), mrp: money(d.mrp), cost }, more);
  function save(list, h) {
    if (h.fix) return change(h.fix, list, h);
    const sent = h.from && root.Dist ? root.Dist.bill(h.from) : null; if (h.from) { if (!sent || sent.state !== 'sent') return { ok: false, bad: [], why: 'The distributor took this bill back' }; h = Object.assign({}, h, { who: sent.who }); }
    const bad = list.map(check), hb = checkHead(h, list);
    if (hb.gstin) return { ok: false, bad, head: hb, why: 'This GST number is not right' };
    if (!list.length || Object.keys(hb).length || bad.some(b => Object.keys(b).length)) return { ok: false, bad, head: hb };
    if (twice(h, list)) return { ok: false, bad, head: { no: true }, why: 'This bill is already saved' };
    const { kept, r } = Stock.change(S => {
      const b = { id: 'P' + (S.nextBuy = (S.nextBuy || 0) + 1), who: String(h.who || '').trim(), no: String(h.no || '').trim(), date: h.date, total: h.total === '' ? sum(list) : +h.total, at: new Date().toISOString(), lines: [] }, C = costs(list, b.total);
      list.forEach((d, i) => {
        const old = Stock.same(d), was = old ? old.qty : 0, had = old && old.cost > 0 ? old.cost : 0, c = C[i], x = Stock.receive(Object.assign({}, d, { qty: need(d), how: 'add' }), 'buy');
        if (c !== null) x.cost = r4(had && was > 0 ? (had * was + c * need(d)) / (was + need(d)) : c);
        b.lines.push(lineOf(x, d, c, { first: !old, short: unshort(S, d) }));
      });
      if (root.Gst) b.tax = root.Gst.buy(b.lines, { total: b.total, date: b.date, who: b.who, gstin: h.gstin });
      (S.buys = S.buys || []).push(b); if (sent) root.Dist.accepted(S, sent.id, b.id); return b.id;
    });
    return { ok: true, kept, ids: [r] };
  }
  /* what a change does to stock. Each old line is taken out as far as it is still there; what is already sold or gone stays gone, and is taken from the new number. Nothing may go below zero.
     d.ln = which old line a changed line was */
  function planChange(b, list) {
    const have = {}, short = b.lines.map(l => { const x = Stock.get(l.item), want = need(l) * per(l); if (have[l.item] == null) have[l.item] = x ? Stock.units(x) : 0; const take = Math.min(have[l.item], want); have[l.item] -= take; return { take, gone: want - take }; });
    const bad = list.map(() => ({})); let why = '';
    list.forEach((d, i) => {
      const l = b.lines[d.ln], g = l ? short[d.ln].gone : 0; if (!g) return;
      if (n(l.name) !== n(d.name)) { bad[i].name = true; why = why || 'Some of this is already sold, so the name cannot change'; }
      else if (per(l) !== per(d)) { bad[i].pack = true; why = why || 'Some of this is already sold, so the pack cannot change'; }
      else if (need(d) * per(d) < g) { bad[i].qty = true; why = why || 'More than this is already sold or gone from stock'; }
    });
    b.lines.forEach((l, k) => { if (!list.some(d => d.ln === k) && short[k].gone) why = why || 'A medicine that is already sold cannot be left out'; });
    return { short, bad, why };
  }
  function change(id, list, h) {
    const b = bills().filter(x => x.id === id)[0]; if (!b) return { ok: false, bad: [], why: 'Its bill is not there' };
    const bad = list.map(check), hb = checkHead(h, list); if (!list.length || Object.keys(hb).length || bad.some(x => Object.keys(x).length)) return { ok: false, bad, head: hb };
    if (twice(h, list, id)) return { ok: false, bad, head: { no: true }, why: 'This bill is already saved' };
    const typed = b.tax && b.tax.how === 'typed' && h.total !== '' && +h.total === b.total ? b.tax.tax : ''; /* the GST he wrote from the paper stays, unless the total changed */
    const total = h.total === '' ? sum(list) : +h.total, paid = root.Acc ? root.Acc.paidOn('out', id) + (root.Dist ? root.Dist.creditOn(id) : 0) : 0; if (total < paid - 0.004) return { ok: false, bad, head: { total: true }, why: 'You have already paid more than this' };
    const p = planChange(b, list); if (p.why) return { ok: false, bad: p.bad, why: p.why };
    const { kept } = Stock.change(S => {
      const at = new Date().toISOString(), oldC = costs(b.lines, b.total), C = costs(list, total), row = i => S.items.filter(x => x.id === i)[0], from = b.lines.map(l => row(l.item));
      (b.was = b.was || []).push({ at, why: String(h.why || '').trim(), who: b.who, no: b.no, date: b.date, total: b.total, lines: b.lines });
      const only = b.lines.map(l => l.first && !S.buys.some(q => q !== b && q.lines.some(z => z.item === l.item)) && b.lines.filter(z => z.item === l.item).length === 1);
      b.lines.forEach((l, k) => {
        const x = from[k], u = x ? Stock.units(x) : 0, t = p.short[k].take;
        if (x && t) { const was = x.qty; if (x.cost > 0 && oldC[k] !== null && u > t) x.cost = r4(Math.max(0, x.cost * u - oldC[k] * t) / (u - t)); Stock.setUnits(x, u - t); Stock.note('fix', x, was); }
        if (l.short) { const s = (S.short = S.short || []).filter(z => n(z.name) === n(l.name))[0]; if (s) s.qty += l.short; else S.short.push({ id: 'S' + (S.nextShort = (S.nextShort || 0) + 1), name: l.name, strength: l.strength || '', qty: l.short, at }); }
      });
      const oldL = b.lines; b.lines = [];
      list.forEach((d, i) => {
        const l = oldL[d.ln], add = need(d) * per(d) - (l ? p.short[d.ln].gone : 0), old = Stock.same(d), u = old ? Stock.units(old) : 0, had = old && old.cost > 0 ? old.cost : 0, c = C[i], x = Stock.receive(Object.assign({}, d, { qty: 0, how: 'add' }), 'fix'), was = x.qty;
        Stock.setUnits(x, u + add); if (add) Stock.note('fix', x, was);
        if (c !== null) x.cost = r4(had && u > 0 ? (had * u + c * add) / (u + add) : c);
        if (l && from[d.ln] && from[d.ln] !== x && n(x.name) === n(l.name)) { x.sold = from[d.ln].sold || x.sold || ''; if (!old) x.since = from[d.ln].since; }
        /* this bill was the only one for this batch: the sales made from it get the right cost, and a return goes to the corrected batch. What the sale says stays */
        const lone = l && only[d.ln] && (!old || old === from[d.ln]); if (lone) (S.sales || []).forEach(s => s.lines.forEach(q => q.from.forEach(f => { if (f.item === l.item) { f.item = x.id; if (c !== null) f.cost = c / per(d); } })));
        b.lines.push(lineOf(x, d, c, { first: l ? !!lone : !old, short: unshort(S, d) }));
      });
      /* a batch written wrongly before, now empty, leaves the stock list */
      from.forEach((x, k) => { if (x && !Stock.units(x) && !b.lines.some(l => l.item === x.id) && !S.buys.some(q => q !== b && q.lines.some(z => z.item === x.id))) S.items = S.items.filter(i => i !== x); });
      Object.assign(b, { who: String(h.who || '').trim(), no: String(h.no || '').trim(), date: h.date, total }); if (root.Gst) b.tax = root.Gst.buy(b.lines, { total, date: h.date, who: b.who, gstin: h.gstin, typed });
    });
    return { ok: true, kept, ids: [id] };
  }
  /* the saved bill as a list to correct */
  const toChange = b => b.lines.map((l, ln) => Object.assign(Stock.blank(), { name: l.name, strength: l.strength || '', pack: l.pack || '', batch: l.batch || '', exp: l.exp || '', qty: l.qty, free: l.free, rate: l.rate, mrp: l.mrp, ln, skip: { name: 1, strength: 1, pack: 1, qty: 1, mrp: 1, exp: 1, batch: 1, rate: 1 } }));
  const list = q => { q = n(q); return bills().filter(b => !q || n(b.who + b.no).includes(q) || b.lines.some(l => n(l.name).includes(q))).sort((a, b) => (b.date + b.at < a.date + a.at ? -1 : 1)); };
  root.Purchase = { toChange, change, HEAD, head, match, twice, check, checkHead, save, list, sum, get: id => bills().filter(b => b.id === id)[0] };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Purchase;
})(typeof window !== 'undefined' ? window : globalThis);
