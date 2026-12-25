/* Old purchases and old sales from the billing program he used before (owner, 25 Dec 2026, 9:37 PM: "Bring them too"). An Excel or CSV list, one line for each medicine on a bill.
   They are records only: stock is never added to or taken from. They stay apart from the shop's own bills, under names of their own, so that saving a bill stays as quick as before:
   'old' = every line, opened only when a list comes in or goes out; 'oldsum' = one short record for each medicine, opened with the shop.
   A line that is there already does not go in twice, also when two lists overlap. Names of customers and patients are never kept. */
(function (root) {
  'use strict';
  const Stock = root.Stock, Sheet = root.Sheet, n = Stock.norm, plain = s => String(s == null ? '' : s).toLowerCase().replace(/[^a-z]/g, ''), text = c => String(c == null ? '' : c).trim(), r2 = v => Math.round(v * 100) / 100;
  const own = () => !!(root.Keep && root.Keep.own), KEY = () => (own() ? 'old' : 'old-sample'), today = () => root.Sale.today();

  /* ---- which column is which ---- */
  const NAME = 'itemname productname medicinename drugname nameofitem itemdescription productdescription nameoftheitem nameofproduct brandname medicine item product description descriptionofgoods particulars itemdesc prodname itname goods brand name';
  const WHO = 'supplier suppliername supplname distributor distributorname vendor vendorname agency agencyname purchasedfrom partyname party partyaccount accountname account ledger ledgername firm firmname', PERSON = 'customer customername custname cust patient patientname ptname buyer buyername consumer doctor doctorname drname mobile mobileno phone phoneno address';
  const HEAD = {
    name: NAME, date: 'billdate invoicedate invdate purchasedate purdate pdate saledate salesdate sdate vchdate voucherdate docdate trdate trndate transactiondate entrydate grndate billdt invdt vchdt dated date dt day',
    no: 'billno billnumber invoiceno invoicenumber invno vchno voucherno docno entryno purchaseno purno saleno grnno refno srno bill invoice vno', qty: 'purqty purchaseqty purchasedqty purchasequantity saleqty salesqty soldqty qtysold salequantity billedqty billqty issueqty issuedqty receivedqty recdqty rcvdqty quantity qty qnty totalqty totqty netqty nos units packs strips',
    free: 'free freeqty freequantity fqty schqty schemeqty bonus', rate: 'purchaserate purchaseprice purrate prate costprice costrate cost landingcost lcost netrate buyingprice purprice ptr rate', amount: 'amount amt netamount netamt lineamount itemamount totalamount totamt value netvalue taxableamount taxable total', batch: 'batchno batchnumber batch bno lotno lot btno'
  }, KEYS = { buy: ['name', 'date', 'qty', 'free', 'rate', 'who', 'no', 'batch'], sale: ['name', 'date', 'qty', 'amount', 'no', 'batch'] };
  const LOOK = {}; ['buy', 'sale'].forEach(k => { const L = LOOK[k] = {}; KEYS[k].forEach(c => (c === 'who' ? WHO : HEAD[c]).split(' ').forEach((w, i) => { if (!L[w]) L[w] = [c, i]; })); });
  const PEOPLE = new Set((PERSON + ' ' + WHO).split(' ')), BUYER = new Set(PERSON.split(' ')), SELLER = new Set('supplier suppliername supplname distributor distributorname vendor vendorname purchaserate purrate prate purqty purchaseqty purchasedate purdate'.split(' '));
  function heads(row, kind) { const c = {}; (row || []).forEach((v, i) => { if (typeof v !== 'string' || v.length > 40) return; const p = plain(v), h = LOOK[kind][p] || LOOK[kind][p.replace(/(rs|inr)$/, '')]; if (h && (!c[h[0]] || h[1] < c[h[0]][1])) c[h[0]] = [i, h[1]]; }); const o = {}; Object.keys(c).forEach(k => { o[k] = c[k][0]; }); return o; }
  /* the table: { rows, head, cols, left: headings that hold people and are not read, looks: 'buy' | 'sale' | '' } */
  function table(sheets, kind) {
    let top = null; sheets.forEach((s, i) => { for (let r = 0; r < Math.min(60, s.rows.length); r++) { const c = heads(s.rows[r], kind), v = Object.keys(c).length + (c.name != null) + (c.date != null) + Math.min(1, s.rows.length / 1e4); if (Object.keys(c).length >= 2 && (!top || v > top.v + .5)) top = { v, i, r, c }; } });
    if (!top) { const i = sheets.reduce((a, s, k) => (s.rows.length > sheets[a].rows.length ? k : a), 0), R = sheets[i] ? sheets[i].rows : []; top = { i, r: Math.max(0, R.findIndex(x => x.filter(y => text(y) !== '').length > 2)), c: {} }; }
    const s = sheets[top.i] || { rows: [] }, H = s.rows[top.r] || []; let rows = s.rows; for (let i = top.i + 1; i < sheets.length; i++) { const r = sheets[i].rows; let at = -1; for (let k = 0; k < Math.min(60, r.length); k++) if (JSON.stringify(heads(r[k], kind)) === JSON.stringify(top.c) && Object.keys(top.c).length > 1) { at = k; break; } if (at < 0 && sheets[i - 1].rows.length < 65000) break; rows = rows.concat(r.slice(at + 1)); }
    const w = H.filter(v => typeof v === 'string').map(plain), b = w.filter(x => SELLER.has(x)).length, c = w.filter(x => BUYER.has(x) || /^(sale|sold)/.test(x)).length; return { kind, rows, head: top.r, cols: top.c, left: kind === 'sale' ? H.map((v, i) => (typeof v === 'string' && PEOPLE.has(plain(v)) ? i : -1)).filter(i => i >= 0 && !Object.values(top.c).includes(i)) : [], looks: b > c ? 'buy' : c > b ? 'sale' : '' };
  }

  /* ---- days: 05/12/2026 is 5 December, unless the column itself shows that the month is written first ---- */
  const MON = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' '), p2 = v => ('0' + v).slice(-2), real = (y, m, d) => { y = +y; if (y < 100) y += 2000; const x = new Date(Date.UTC(y, m - 1, d)); return y >= 2000 && x.getUTCMonth() === m - 1 && x.getUTCDate() === +d ? y + '-' + p2(m) + '-' + p2(d) : null; };
  const parts = s => /^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{4}|\d{2})(?:[ T].*)?$/.exec(s);
  function order(D) { let dm = 0, md = 0; if (D.cols.date == null) return 'dmy'; for (let i = D.head + 1; i < D.rows.length; i++) { const m = parts(text(D.rows[i][D.cols.date])); if (!m) continue; if (+m[1] > 12) dm++; else if (+m[2] > 12) md++; } return md > dm ? 'mdy' : 'dmy'; }
  function day(c, how) {
    if (typeof c === 'number') return c > 36000 && c < 80000 ? new Date(Math.round((Math.floor(c) - 25569) * 864e5)).toISOString().slice(0, 10) : null; const s = text(c).replace(/\\/g, '/'); let m; if (!s) return '';
    if ((m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[ T].*)?$/.exec(s))) return real(m[1], +m[2], +m[3]); if ((m = parts(s))) return how === 'mdy' ? real(m[3], +m[1], +m[2]) : real(m[3], +m[2], +m[1]);
    if ((m = /^(\d{1,2})[-/. ]*([a-z]{3})[a-z]*[-/., ]*(\d{4}|\d{2})(?:[ T].*)?$/i.exec(s))) { const k = MON.indexOf(m[2].toLowerCase()); return k < 0 ? null : real(m[3], k + 1, +m[1]); } if ((m = /^(\d{2})(\d{2})(\d{4})$/.exec(s))) return real(m[3], +m[2], +m[1]); return null;
  }
  const amount = c => { if (typeof c === 'number') return r2(c); const s = text(c).replace(/(rs\.?|inr|₹|,|\s)/gi, '').replace(/\/-$/, ''), m = /^\((.*)\)$/.exec(s), v = m ? '-' + m[1] : s; return /^-?\d*\.?\d+$/.test(v) ? r2(+v) : NaN; };
  const WORD = /[a-z\u0900-\u0dff\u0600-\u06ff]/i;
  /* every line: [day, name, qty, free, rate or amount, who, bill no, batch]. A blank day, bill number or distributor is the one above it; a name that stands alone above its lines is theirs too. out = what was left out, and why */
  function lines(D) {
    const c = D.cols, how = order(D), T = today(), L = [], out = { day: 0, qty: 0 }, at = (r, k) => (c[k] == null ? '' : r[c[k]] == null ? '' : r[c[k]]); let date = '', no = '', who = '', name = '', a = '', b = ''; Sheet.names();
    for (let i = D.head + 1; i < D.rows.length; i++) {
      const r = D.rows[i]; if (!r || !r.length) continue; const raw = text(at(r, 'name')), q0 = text(at(r, 'qty')), d0 = at(r, 'date'), hasDay = text(d0) !== ''; if (!raw && !q0 && !hasDay) continue;
      if (raw && LOOK[D.kind][plain(raw)] && heads(r, D.kind).name != null) continue; if (/\btotal\b/i.test(raw) || r.some((v, k) => k < 4 && typeof v === 'string' && /^\W*(sub|grand|page|bill|day|net)?\s*total\b/i.test(v))) continue;
      let d = hasDay ? day(d0, how) : date; if (hasDay && d) { if (d !== date) no = ''; date = d; } if (text(at(r, 'no'))) no = text(at(r, 'no')).slice(0, 20); if (text(at(r, 'who'))) who = text(at(r, 'who')).replace(/\s+/g, ' ').slice(0, 60);
      if (q0 === '') { if (raw && WORD.test(raw)) name = raw; continue; } if (!raw && !hasDay) continue; /* a sum under the lines */ if (raw && !WORD.test(raw)) continue; if (raw) name = raw; if (!name) continue;
      let q, f = amount(at(r, 'free')); const m = /^(\d+(?:\.\d+)?)\s*\+\s*(\d+(?:\.\d+)?)$/.exec(q0); if (m) { q = +m[1]; f = +m[2]; } else { q = amount(at(r, 'qty')); if (Number.isNaN(q)) { const z = /^(-?\d+(?:\.\d+)?)\s*[a-z.]+$/i.exec(q0); q = z ? +z[1] : NaN; } } if (Number.isNaN(q) || (!q && !(f > 0))) { out.qty++; continue; }
      if (!d || d > T) { out.day++; continue; } const v = amount(at(r, D.kind === 'buy' ? 'rate' : 'amount')), t = Sheet.title(name.slice(0, 60)).name, batch = text(at(r, 'batch')).slice(0, 24); if (!a || d < a) a = d; if (!b || d > b) b = d;
      L.push([d, t, q, f > 0 ? f : 0, Number.isNaN(v) ? 0 : v, D.kind === 'buy' ? who : '', no, /^[-.0]*$/.test(batch) ? '' : batch]);
    }
    return { list: L, out, a, b, how };
  }

  /* ---- what is kept ---- */
  const blank = () => ({ v: 1, files: [], names: [], who: [], buy: [], sale: [] }); let S = new Map(), files = [], turn = 0;
  const all = async () => { try { const o = JSON.parse(await root.Keep.get(KEY()) || 'null'); return o && Array.isArray(o.buy) ? o : blank(); } catch (e) { return blank(); } };
  /* one record for each medicine: b = last purchase, r = buying price then, w = from whom, q = how many then; s = last sale, m = sold in each month */
  function sum(o) { const m = {}, of = i => { const k = n(o.names[i]); return m[k] || (m[k] = { n: o.names[i] }); }; o.buy.forEach(l => { const x = of(l[1]); if (l[2] > 0 && !(x.b > l[0])) { if (x.b !== l[0] || l[4]) { if (l[4]) x.r = l[4]; x.w = o.who[l[5]] || ''; x.q = l[2]; } x.b = l[0]; } x.t = (x.t || 0) + 1; }); o.sale.forEach(l => { const x = of(l[1]), k = l[0].slice(0, 7); if (l[2] > 0 && !(x.s > l[0])) x.s = l[0]; x.m = x.m || {}; x.m[k] = r2((x.m[k] || 0) + l[2]); }); return { v: 1, files: o.files, m }; }
  const use = s => { S = new Map(Object.entries((s && s.m) || {})); files = (s && s.files) || []; turn++; };
  async function start() { try { use(JSON.parse(await root.Keep.get(KEY() + 'sum') || 'null')); } catch (e) { use(null); } }
  let talk = null; try { if (root.BroadcastChannel && root.document) { talk = new root.BroadcastChannel('chemist.old'); talk.onmessage = () => { start(); }; } } catch (e) { }
  const fresh = async () => { await start(); if (talk) talk.postMessage('saved'); };
  async function write(o) { const s = sum(o), none = !o.files.length; await root.Keep.putAll({ [KEY()]: none ? null : JSON.stringify(o), [KEY() + 'sum']: none ? null : JSON.stringify(s) }); use(s); if (talk) talk.postMessage('saved'); }
  /* the same line = the same day, bill number, medicine, quantity and batch; when a list has it twice, twice is right */
  const same = (l, nm) => [l[0], l[6], n(nm), l[2], l[3], n(l[7])].join('|');
  async function plan(D) { const L = lines(D), o = await all(), had = new Map(), add = []; o[D.kind].forEach(l => { const k = same(l, o.names[l[1]]); had.set(k, (had.get(k) || 0) + 1); }); L.list.forEach(l => { const k = same(l, l[1]), c = had.get(k) || 0; if (c) had.set(k, c - 1); else add.push(l); }); const mine = new Set(Stock.list().map(x => n(x.name))), names = new Set(L.list.map(l => n(l[1]))); return { kind: D.kind, add, dup: L.list.length - add.length, all: L.list.length, out: L.out, a: L.a, b: L.b, how: L.how, names: names.size, known: [...names].filter(k => mine.has(k)).length, stock: mine.size }; }
  /* the buying price goes to a line of stock only where none is written and it fits the MRP; a line of the same batch first */
  function prices(add, id) {
    const by = new Map(), last = new Map(); add.forEach(l => { if (!(l[4] > 0) || !(l[2] > 0)) return; const k = n(l[1]), b = k + '|' + n(l[7]); if (l[7] && !(by.get(b) && by.get(b)[0] > l[0])) by.set(b, l); if (!(last.get(k) && last.get(k)[0] > l[0])) last.set(k, l); }); let done = 0, off = 0; const todo = Stock.list().filter(x => !(x.cost > 0) && last.has(n(x.name))); if (!todo.length) return { done, off };
    const set = todo.map(x => { const l = by.get(n(x.name) + '|' + n(x.batch)) || last.get(n(x.name)), c = l[4], m = +x.mrp; if (m > 0 && (c > m || c < m * .15)) { off++; return null; } done++; return [x.id, c]; }).filter(Boolean); if (set.length) Stock.change(s => { const m = new Map(set); s.items.forEach(x => { if (m.has(x.id)) { x.cost = m.get(x.id); x.costOld = id; if (Stock.touch) Stock.touch(x); } }); }); return { done, off };
  }
  async function put(P, file) {
    const o = await all(), id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5), at = (l, m, w) => { const k = w; if (!m.has(k)) { m.set(k, l.length); l.push(w); } return m.get(k); }, N = new Map(o.names.map((w, i) => [w, i])), W = new Map(o.who.map((w, i) => [w, i]));
    P.add.forEach(l => { o[P.kind].push([l[0], at(o.names, N, l[1]), l[2], l[3], l[4], l[5] ? at(o.who, W, l[5]) : -1, l[6], l[7], id]); }); o.files.push({ id, kind: P.kind, file: String(file || '').slice(0, 80), at: new Date().toISOString(), a: P.a, b: P.b, n: P.add.length }); await write(o); return { n: P.add.length, price: P.kind === 'buy' ? prices(P.add, id) : null };
  }
  async function remove(id) { const o = await all(); ['buy', 'sale'].forEach(k => { o[k] = o[k].filter(l => l[8] !== id); }); o.files = o.files.filter(f => f.id !== id); await write(o); if (Stock.list('').some(x => x.costOld === id)) Stock.change(s => s.items.forEach(x => { if (x.costOld === id) { x.cost = ''; delete x.costOld; if (Stock.touch) Stock.touch(x); } })); }
  const of = name => S.get(n(name)) || null, sold = (name, a, b) => { const x = of(name); let q = 0; if (x && x.m) Object.keys(x.m).forEach(k => { if (k >= a.slice(0, 7) && k <= b.slice(0, 7)) q += x.m[k]; }); return r2(q); };
  root.Old = { fresh, KEYS, heads, table, lines, day, order, plan, put, remove, start, sum, of, sold, each: f => S.forEach(f), files: () => files.slice(), turn: () => turn, _: { all, blank, use } };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Old;
})(typeof window !== 'undefined' ? window : globalThis);
