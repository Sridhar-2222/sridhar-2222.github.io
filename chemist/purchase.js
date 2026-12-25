/* Purchase bill rules (function 3). Same saved data as stock, in the list named "buys".
   A bill: { id, who, no, date, total, lines: [{ item, name, strength, pack, batch, exp, qty, free, rate, mrp }], at } */
(function (root) {
  'use strict';
  const Stock = root.Stock, n = Stock.norm, bills = () => Stock.book('buys');
  const money = v => (v === '' || v == null ? '' : +v), sum = l => Math.round(l.reduce((a, d) => a + (+d.qty || 0) * (+d.rate || 0), 0) * 100) / 100;
  const HEAD = { who: '', no: '', date: '', total: '', gstin: '', gst: '' };
  /* the lower part of a trade bill: a line for each GST class (GST 5% ... total GST) and the final box (total, discount, SGST payable, CGST payable, credit or debit note, grand total).
     gst: from the final box; else from the class lines; '' when it is not there or the two do not agree */
  const nums = s => (s.match(/\d[\d,]*\.\d{2}\b/g) || []).map(x => +x.replace(/,/g, '')), last = l => l[l.length - 1];
  function boxOf(L) {
    const o = { total: '', gst: '' }, part = { sgst: [], cgst: [], igst: [] }, pay = { sgst: [], cgst: [], igst: [] }, cls = [];
    L.forEach(s => {
      const v = nums(s), c = /(?:^|\s|class)\s*(?:i?gst|class)\s*@?\s*(\d{1,2}(?:\.\d+)?)\s*%?/i.exec(s); if (!v.length) return;
      if (/grand\s*to|net\s*(?:amt|amount|payable)|bill\s*(?:amt|amount|total)|amount\s*payable/i.test(s)) o.total = last(v);
      const w = (s.match(/\b(?:sgst|utgst|cgst|igst)\b/gi) || []).map(x => x.toLowerCase().replace('utgst', 'sgst'));
      if (new Set(w).size === 1) (/payable|total|amt|amount/i.test(s) ? pay : part)[w[0]].push(last(v)); else if (!w.length && c && v.length >= 3) { /* two equal halves and their sum; words of the box beside it may stand on the same line */ let k = -1; for (let i = 2; i < v.length && k < 0; i++) if (Math.abs(v[i - 1] - v[i - 2]) < 0.02 && Math.abs(v[i] - v[i - 1] - v[i - 2]) < 0.03) k = i; cls.push(k < 0 ? last(v) : v[k]); }
    });
    const add = l => l.reduce((a, x) => a + x, 0), r2 = x => Math.round(x * 100) / 100, sum = q => (q.igst.length ? r2(add(q.igst) + add(q.sgst) + add(q.cgst)) : q.sgst.length && q.cgst.length ? r2(add(q.sgst) + add(q.cgst)) : ''), a = sum(pay), b = a === '' ? sum(part) : a, t = cls.length ? r2(add(cls)) : '';
    o.gst = b !== '' && t !== '' && Math.abs(b - t) > 0.05 ? '' : b !== '' ? b : t; return o;
  }
  /* the bill's own details from the words above and below the table */
  function head(page) { return page.paper && page.table && page.table.rows.length ? headPaper(page) : headText(page); }
  /* the same from a photo of a printed bill (trade.js). The total and the GST count as sure only when they agree with the medicines on the bill */
  const FIRM = /pharma|agenc|distribut|medic[ao]l|enterprise|surgical|trader|drug|scientific|health|stockist|associates|remedies|life\s?care/i;
  function headPaper(page) {
    const T = page.table.rows, h = headText(page), W = [].concat.apply([], page.words), all = W.map(w => w.t), r2 = v => Math.round(v * 100) / 100, me = root.Gst ? n(root.Gst.shop().name || '') : '';
    /* the seller: a firm's name above the table, the part of the line before a wide gap */
    h.who = ''; h.ask.who = true; const tall = page.lines.map(l => l.h).sort((a, b) => a - b)[page.lines.length >> 1]; let top = 0;
    page.lines.slice(0, Math.max(6, page.lines.length >> 1)).forEach(l => { const seg = [[]]; l.words.forEach((w, i) => { const p = l.words[i - 1]; if (p && w.x0 - p.x1 > tall * 2.2) seg.push([]); seg[seg.length - 1].push(w); }); seg.forEach(g => { const s = g.map(w => w.t).join(' ').replace(/\b(gst|tax|cash|credit)?\s*(invoice|bill|memo)\b.*$/i, '').replace(/[^\w\s&.\-]/g, ' ').replace(/\s+/g, ' ').trim(), k = (s.match(new RegExp(FIRM.source, 'gi')) || []).length; if (!k || s.length < 6 || /^(for|to)\b/i.test(s) || (me && n(s).includes(me)) || /goods|terms|section|bank/i.test(s)) return; const v = k * 10 + Math.min(20, g.reduce((a, w) => a + w.h, 0) / g.length / tall * 8); if (v > top) { top = v; h.who = s.slice(0, 40); } }); });
    /* the date beside the word Date, never one in the future */
    const now = new Date().toISOString().slice(0, 10), D = []; page.lines.forEach(l => { const q = /\b(\d{1,2})\s?[\/\-.]\s?(\d{1,2})\s?[\/\-.]\s?(20\d\d)\b/g; let m; while ((m = q.exec(l.text))) if (+m[2] <= 12 && +m[2] && +m[1] <= 31 && +m[1]) { const v = m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2), b = l.text.slice(0, m.index); if (v <= now && v > (+now.slice(0, 4) - 2) + '') D.push({ v, s: /inv[a-z]*\s*date\W*$/i.test(b) ? 3 : /due|l\.?r|order/i.test(b.slice(-14)) ? 0 : /date|dt\b/i.test(b) ? 2 : 1 }); } });
    D.sort((a, b) => b.s - a.s); h.date = D.length ? D[0].v : ''; if (D.length && (D[0].s < 2 || D.some(d => d.s === D[0].s && d.v !== D[0].v))) h.ask.date = true; if (h.no && !W.some(w => w.c >= 85 && String(w.t).toUpperCase().replace(/[^A-Z0-9\/\-]/g, '').replace(/^NO/, '') === h.no)) h.ask.no = true; /* sure when the paper gave this one word clearly */
    /* the amounts of the medicines, and the GST on them, must lead to the printed total */
    const full = T.every(o => o.none || o.amt > 0), S = r2(T.reduce((a, o) => a + (+o.amt || 0), 0)), rated = T.every(o => o.none || o.gst != null), G = rated ? r2(T.reduce((a, o) => a + (+o.amt || 0) * o.gst / 100, 0)) : null, V = []; all.concat(page.lines.map(l => l.text)).forEach(s => { (String(s).match(/\d[\d,]*\.\s?\d{2}(?!\d)/g) || []).forEach(x => V.push(+x.replace(/[,\s]/g, ''))); (String(s).match(/\b\d{2,6} 00\b/g) || []).forEach(x => V.push(+x.slice(0, -3))); });
    const near = (v, d) => V.filter(x => Math.abs(x - v) <= d).sort((a, b) => Math.abs(a - v) - Math.abs(b - v))[0]; delete h.ask.total; delete h.ask.gst;
    const tries = [G, h.gst].concat([5, 12, 18].map(k => r2(S * k / 100))).filter(g => g !== null && g !== '' && (g > 0 || G === 0 || (g === 0 && G === null))); let sure = false;
    if (full) for (const g of tries) { const t = near(S + g, .99), seen = near(g, .03) !== undefined || near(g / 2, .03) !== undefined; if (t !== undefined && t > 0 && (seen || g === G)) { h.total = t; h.gst = near(g, .03) !== undefined ? near(g, .03) : r2(g); sure = seen; if (!seen) h.ask.gst = true; break; } }
    if (!sure && h.total !== '' && !h.ask.gst || (full && G && !sure)) if (full && G > 0 && !h.ask.gst) { h.total = Math.round(S + G); h.gst = near(G, .03) !== undefined ? near(G, .03) : G; h.ask.total = true; h.far = true; if (near(G, .03) === undefined && near(G / 2, .03) === undefined) h.ask.gst = true; sure = true; } /* the total itself could not be read: what it should be, to be checked */
    if (!sure && !(full && h.ask.gst && near(S + h.gst, .99) !== undefined)) { const x = boxOf(page.lines.map(l => l.text)); h.total = x.total && x.total >= S ? x.total : ''; h.gst = x.gst > 0 ? x.gst : ''; if (h.total !== '') h.ask.total = true; if (h.gst !== '') h.ask.gst = true; }
    h.round = h.total !== '' && h.gst !== '' && full && Math.abs(h.total - S - h.gst) < 1 ? r2(h.total - S - h.gst) : ''; return h;
  }
  function headText(page) {
    const L = (page.rows && page.rows.length ? page.rows : page.lines || []).map(l => l.text), all = L.join('\n'), h = Object.assign({ ask: {} }, HEAD); let m;
    const top = L.slice(0, 8).filter(t => /[a-z]{4}/i.test(t) && !/invoice|bill\s*no|gst|phone|ph\b|d\.?l\.?\s*no|date|cash|original|copy|medicine|item|product|qty/i.test(t))[0];
    if (top) { h.who = top.replace(/[^\w\s&.\-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40); h.ask.who = true; }
    if ((m = /(?:invoice|inv|bill)\s*\.?\s*(?:no|number|num|#)\s*\.?\s*[:\-#]?\s*([a-z0-9][a-z0-9\/\-]{1,18})/i.exec(all)) && /\d/.test(m[1])) h.no = m[1].toUpperCase();
    if ((m = /\b(\d{1,2})\s?[\/\-.]\s?(\d{1,2})\s?[\/\-.]\s?(20\d\d|\d\d)\b/.exec(all)) && +m[2] <= 12 && +m[1] <= 31) h.date = (m[3].length === 2 ? '20' + m[3] : m[3]) + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
    const T = L.filter(t => /total|net\s*(amt|amount|payable)|bill\s*amount|payable/i.test(t)).map(t => (t.match(/\d[\d,]*\.\d{2}/g) || []).map(x => +x.replace(/,/g, ''))).flat();
    if (T.length) h.total = Math.max.apply(null, T);
    const box = boxOf(L); if (box.total && !(h.total > box.total * 1.6)) h.total = box.total; else if (h.total && (box.total || box.gst !== '')) h.ask.total = true; if (box.gst !== '' && (h.total === '' || box.gst < h.total * 0.3)) h.gst = box.gst;
    if (root.Gst) { const g = root.Gst.findGstin(all).filter(x => x !== root.Gst.shop().gstin); if (g.length === 1) h.gstin = g[0]; } /* two numbers on a bill are his and ours */
    return h;
  }
  /* the GST printed on the bill wins; when the app's own sum is the same to a few paise, the sum by rate is kept */
  function taxFor(lines, o, printed) { const x = root.Gst.buy(lines, o); return printed === '' || printed == null || ((x.how === 'match' || x.how === 'inside') && Math.abs(x.tax - printed) < 0.05) ? x : root.Gst.buy(lines, Object.assign({}, o, { typed: +printed })); }
  const need = d => (+d.qty || 0) + (+d.free || 0);
  /* what will happen to stock */
  function match(d) {
    const x = Stock.same(d), others = Stock.list().filter(i => i !== x && n(i.name) === n(d.name));
    return { item: x, from: x ? x.qty : 0, to: (x ? x.qty : 0) + need(d), other: others.reduce((a, i) => a + i.qty, 0), known: !!(x || others.length), oldMrp: !x && d.mrp !== '' && others.length && others[0].mrp !== '' && +others[0].mrp !== +d.mrp ? others[0].mrp : null };
  }
  const sign = l => l.map(d => n(d.name) + ':' + d.qty).sort().join('|');
  /* not = the bill that is being changed now */
  function twice(h, list, not) { const no = n(h.no), who = n(h.who); return bills().filter(b => b.id !== not && (no ? n(b.no) === no && (!who || !n(b.who) || n(b.who) === who) : b.date === h.date && +b.total === +h.total && sign(b.lines) === sign(list)))[0] || null; }
  /* the medicines and the GST do not lead to the total on the bill */
  function odd(list, m) { const s = sum(list), g = +m.gst || 0, full = list.every(d => +d.rate > 0 && +d.qty > 0); return +m.total > 0 && g > 0 && full && Math.abs(s + g - m.total) >= 1 && Math.abs(s - m.total) >= 1 || (!g && +m.total > 0 && s > 0 && full && list.every(d => d.photo != null) && ![0, 5, 12, 18].some(k => Math.abs(s * (1 + k / 100) - m.total) <= 1 + s * 0.002)); }
  function check(d) { const b = Stock.check(Object.assign({}, d, { how: 'add' })); if (+d.qty < 1) b.qty = true; ['rate', 'free'].forEach(k => { if (d[k] !== '' && d[k] != null && !(+d[k] >= 0 && +d[k] <= 200000)) b[k] = true; }); if (Number.isNaN(d.rate) || Number.isNaN(d.free)) b.rate = true; return b; }
  function checkHead(h, list) { const b = {}; if (!h.date) b.date = true; if (h.total === '' ? list.some(d => d.rate === '' || d.rate == null) : !(+h.total > 0)) b.total = true; if (h.gstin && root.Gst && !root.Gst.okGstin(h.gstin)) b.gstin = true; if (h.gst !== '' && h.gst != null && !(+h.gst >= 0 && +h.gst <= (h.total === '' ? sum(list) : +h.total) * 0.3)) b.gst = true; return b; }
  /* what one pack really cost: its share of the bill total, free packs counted; null when its price is missing */
  function costs(list, total) { const all = sum(list), full = list.every(d => +d.rate > 0), part = full && all > 0 && total / all > 0.7 && total / all < 1.3 ? total / all : 1; return list.map(d => (+d.rate > 0 ? d.rate * part * d.qty / need(d) : null)); }
  const r4 = v => Math.round(v * 10000) / 10000, per = d => Stock.per(d) || 1;
  /* bought medicines leave the shortage list; tells how many left it */
  function unshort(S, d) { let u = 0; (S.short || []).forEach(s => { if (n(s.name) === n(d.name)) { u = Math.max(u, Math.min(s.qty, need(d))); s.qty -= need(d); } }); S.short = (S.short || []).filter(s => s.qty > 0); return u; }
  /* what was printed on the bill's own line: GST %, HSN, discount and the price before it, maker */
  const paper = d => { const o = {}; ['gst', 'hsn', 'dis', 'list', 'mfg', 'pts'].forEach(k => { if (d[k] != null && d[k] !== '') o[k] = d[k]; }); if (o.list && Math.abs(o.list * (1 - (o.dis || 0) / 100) - d.rate) > 0.006) { delete o.list; delete o.dis; } return o; };
  const lineOf = (x, d, cost, more) => Object.assign({ item: x.id, name: x.name, strength: x.strength, pack: x.pack, batch: d.batch || '', exp: d.exp || '', qty: +d.qty, free: money(d.free), rate: money(d.rate), mrp: money(d.mrp), cost }, paper(d), more);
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
      if (root.Gst) b.tax = taxFor(b.lines, { total: b.total, date: b.date, who: b.who, gstin: h.gstin }, h.gst);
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
    const typed = h.gst !== undefined && h.gst !== null ? h.gst : b.tax && b.tax.how === 'typed' && h.total !== '' && +h.total === b.total ? b.tax.tax : ''; /* the GST he wrote from the paper stays, unless the total changed */
    const total = h.total === '' ? sum(list) : +h.total, paid = root.Acc ? root.Acc.paidOn('out', id) + (root.Dist ? root.Dist.creditOn(id) : 0) : 0; if (total < paid - 0.004) return { ok: false, bad, head: { total: true }, why: 'You have already paid more than this' };
    const p = planChange(b, list); if (p.why) return { ok: false, bad: p.bad, why: p.why };
    const { kept } = Stock.change(S => {
      const at = new Date().toISOString(), oldC = costs(b.lines, b.total), C = costs(list, total), row = i => S.items.filter(x => x.id === i)[0], from = b.lines.map(l => row(l.item));
      if (Stock.touch) Stock.touch(b); (b.was = b.was || []).push({ at, why: String(h.why || '').trim(), who: b.who, no: b.no, date: b.date, total: b.total, lines: b.lines });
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
        const lone = l && only[d.ln] && (!old || old === from[d.ln]); if (lone) (S.sales || []).forEach(s => s.lines.forEach(q => q.from.forEach(f => { if (f.item === l.item) { f.item = x.id; if (c !== null) f.cost = c / per(d); if (Stock.touch) Stock.touch(s); } })));
        b.lines.push(lineOf(x, d, c, { first: l ? !!lone : !old, short: unshort(S, d) }));
      });
      /* a batch written wrongly before, now empty, leaves the stock list */
      from.forEach((x, k) => { if (x && !Stock.units(x) && !b.lines.some(l => l.item === x.id) && !S.buys.some(q => q !== b && q.lines.some(z => z.item === x.id))) S.items = S.items.filter(i => i !== x); });
      Object.assign(b, { who: String(h.who || '').trim(), no: String(h.no || '').trim(), date: h.date, total }); if (root.Gst) b.tax = taxFor(b.lines, { total, date: h.date, who: b.who, gstin: h.gstin }, typed);
    });
    return { ok: true, kept, ids: [id] };
  }
  /* the saved bill as a list to correct */
  const toChange = b => b.lines.map((l, ln) => Object.assign(Stock.blank(), { name: l.name, strength: l.strength || '', pack: l.pack || '', batch: l.batch || '', exp: l.exp || '', qty: l.qty, free: l.free, rate: l.rate, mrp: l.mrp }, paper(l), { ln, skip: { name: 1, strength: 1, pack: 1, qty: 1, mrp: 1, exp: 1, batch: 1, rate: 1 } }));
  const list = q => { q = n(q); return bills().filter(b => !q || n(b.who + b.no).includes(q) || b.lines.some(l => n(l.name).includes(q))).sort((a, b) => (b.date + b.at < a.date + a.at ? -1 : 1)); };
  root.Purchase = { boxOf, odd, toChange, change, HEAD, head, match, twice, check, checkHead, save, list, sum, get: id => bills().filter(b => b.id === id)[0] };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Purchase;
})(typeof window !== 'undefined' ? window : globalThis);
