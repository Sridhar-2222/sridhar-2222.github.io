/* GST rules (functions 7 and 3, owner 22 Dec 2026: billing "like Marg GST software"). No screen code. SAMPLE DATA ONLY; an accountant has not checked it yet, so nothing here may be called ready for real bills.
   Same saved data as stock:
     S.shop  [{ name, addr, state, kind: 'regular'|'composition'|'none', gstin, dl, phone, pre }]
     S.hsn   [{ name, hsn, rate, from, at }]          what he or his distributor's bill said about one medicine; it wins over the list below
     S.series [{ key: 'B/26-27', n }]                  last number used in each series of a financial year
   Each new bill keeps its own copy in bill.tax, so a later change of shop, rate or list never changes an old bill:
     { kind, shop, gstin, addr, pos, inter, lines: [{ hsn, rate, net, taxable, c, s, i, ask }], by: [{ rate, taxable, c, s, i }], taxable, c, s, i, tax } */
(function (root) {
  'use strict';
  const Stock = root.Stock, r2 = v => Math.round((v + (v < 0 ? -1e-9 : 1e-9)) * 100) / 100 + 0, n = Stock.norm;

  /* ---------- states: GST state codes. UT = union territories without their own GST law: UTGST in place of SGST ---------- */
  const STATES = { '01': 'Jammu and Kashmir', '02': 'Himachal Pradesh', '03': 'Punjab', '04': 'Chandigarh', '05': 'Uttarakhand', '06': 'Haryana', '07': 'Delhi', '08': 'Rajasthan', '09': 'Uttar Pradesh', '10': 'Bihar', '11': 'Sikkim', '12': 'Arunachal Pradesh', '13': 'Nagaland', '14': 'Manipur', '15': 'Mizoram', '16': 'Tripura', '17': 'Meghalaya', '18': 'Assam', '19': 'West Bengal', '20': 'Jharkhand', '21': 'Odisha', '22': 'Chhattisgarh', '23': 'Madhya Pradesh', '24': 'Gujarat', '26': 'Dadra and Nagar Haveli and Daman and Diu', '27': 'Maharashtra', '29': 'Karnataka', '30': 'Goa', '31': 'Lakshadweep', '32': 'Kerala', '33': 'Tamil Nadu', '34': 'Puducherry', '35': 'Andaman and Nicobar Islands', '36': 'Telangana', '37': 'Andhra Pradesh', '38': 'Ladakh', '97': 'Other Territory' }, UT = ['04', '26', '31', '35', '38'];
  const half = state => (UT.includes(state) ? 'UTGST' : 'SGST');
  const stateOf = text => { const q = n(text); if (!q) return ''; if (/^\d\d?$/.test(q)) { const c = ('0' + q).slice(-2); return STATES[c] ? c : ''; } const l = Object.keys(STATES).filter(c => n(STATES[c]).startsWith(q)); return l.length === 1 || l.some(c => n(STATES[c]) === q) ? l.filter(c => n(STATES[c]) === q)[0] || l[0] : ''; };

  /* ---------- GST number: 2 state digits, 10 of the PAN, 1, Z, and a check letter worked out from the other 14 ---------- */
  const AZ = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const checkOf = s => { let sum = 0; for (let i = 0; i < 14; i++) { const p = AZ.indexOf(s[i]) * (i % 2 ? 2 : 1); sum += Math.floor(p / 36) + p % 36; } return AZ[(36 - sum % 36) % 36]; };
  const tidy = v => String(v || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
  const okGstin = v => { const s = tidy(v); return /^\d\d[A-Z]{5}\d{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/.test(s) && !!STATES[s.slice(0, 2)] && checkOf(s) === s[14]; };
  /* the numbers written in a text, like a distributor's bill */
  const findGstin = text => [...new Set((String(text || '').toUpperCase().match(/\d\s?\d\s?(?:[A-Z]\s?){5}(?:\d\s?){4}[A-Z]\s?[0-9A-Z]\s?Z\s?[0-9A-Z]/g) || []).map(tidy).filter(okGstin))];

  /* ---------- the shop ---------- */
  const PAN = '36AAAAA0000A1Z', SAMPLE = { name: 'Sample Medical Shop', addr: 'Sample Road, Karimnagar', state: '36', kind: 'regular', gstin: PAN + checkOf(PAN), dl: 'TS/SAMPLE/20B, TS/SAMPLE/21B', phone: '', pre: 'B' };
  const OWN = { name: '', addr: '', state: '36', kind: 'none', gstin: '', dl: '', phone: '', pre: 'B' }, mine = () => !!(root.Keep && root.Keep.own), shop = () => Object.assign({}, mine() ? OWN : SAMPLE, Stock.book('shop')[0]);
  const okPre = v => /^[A-Za-z0-9]{1,4}$/.test(String(v || '').trim());
  function setShop(v) {
    const x = Object.assign({}, shop(), v); x.gstin = x.kind === 'none' ? '' : tidy(x.gstin); if (x.kind !== 'none') { if (!okGstin(x.gstin)) return { ok: false, why: 'This GST number is not right' }; x.state = x.gstin.slice(0, 2); }
    if (!/[^\s\d]{2}/.test(x.name || '') || !STATES[x.state] || !['regular', 'composition', 'none'].includes(x.kind) || !okPre(x.pre)) return { ok: false, why: 'Fill this first' };
    x.pre = String(x.pre).trim().toUpperCase(); if (x.pre === 'CN' || x.pre === 'R') return { ok: false, why: 'These letters are used for returns' }; ['name', 'addr', 'dl', 'phone', 'terms'].forEach(k => { x[k] = String(x[k] || '').trim(); }); x.terms = x.terms.slice(0, 300);
    const { kept } = Stock.change(S => { S.shop = [x]; }); return { ok: true, kept };
  }

  /* the amount in words, the Indian way */
  const W1 = 'Zero One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve Thirteen Fourteen Fifteen Sixteen Seventeen Eighteen Nineteen'.split(' '), W10 = '0 0 Twenty Thirty Forty Fifty Sixty Seventy Eighty Ninety'.split(' ');
  const say = v => (v < 20 ? W1[v] : v < 100 ? W10[Math.floor(v / 10)] + (v % 10 ? ' ' + W1[v % 10] : '') : v < 1000 ? W1[Math.floor(v / 100)] + ' Hundred' + (v % 100 ? ' ' + say(v % 100) : '') : [[1e7, 'Crore'], [1e5, 'Lakh'], [1e3, 'Thousand']].filter(x => v >= x[0]).slice(0, 1).map(x => say(Math.floor(v / x[0])) + ' ' + x[1] + (v % x[0] ? ' ' + say(v % x[0]) : ''))[0]);
  const inWords = v => { const p = Math.round(Math.abs(v) * 100), r = Math.floor(p / 100), q = p % 100; return 'Rupees ' + say(r) + (q ? ' and ' + say(q) + ' Paise' : '') + ' only'; };
  /* the GST of a paper, one line for each rate: what the medicines came to, the discount in it, the value before GST, the parts. gross = each line's amount before the bill's discount */
  function grid(T, gross) {
    const l = []; T.lines.forEach((x, i) => { let q = l.filter(k => k.rate === x.rate)[0]; if (!q) l.push(q = { rate: x.rate, total: 0, off: 0, taxable: 0, c: 0, s: 0, i: 0 }); const g = gross ? gross[i] : x.net; q.total += g; q.off += g - x.net; ['taxable', 'c', 's', 'i'].forEach(k => { q[k] += x[k]; }); });
    l.forEach(q => Object.keys(q).forEach(k => { q[k] = r2(q[k]); })); return l.sort((a, b) => a.rate - b.rate);
  }

  /* ---------- numbers: one after the other, new for each financial year (April to March), at most 16 letters (rule 46(b)) ---------- */
  const fy = date => { const y = +date.slice(0, 4), a = +date.slice(5, 7) >= 4 ? y : y - 1; return ('0' + a % 100).slice(-2) + '-' + ('0' + (a + 1) % 100).slice(-2); };
  function number(S, pre, date) { const dev = root.Share && root.Share.dev > 1 ? '-' + root.Share.dev : '', key = pre + dev + '/' + fy(date); /* each phone of a shared shop has its own series */ S.series = S.series || []; let x = S.series.filter(q => q.key === key)[0]; if (!x) S.series.push(x = { key, n: 0 }); x.n++; return key + '/' + ('000' + x.n).slice(x.n > 9999 ? -5 : -4); }

  /* ---------- what a medicine is for GST ----------
     Rates change by date: add a new line { from, rate, src } to a class, never change an old one. Before the first date the app does not know the rate and says so.
     Read on 22 Dec 2026: goods rates 9/2025 of 17 Sep 2025 (the Integrated Tax copy on courier.cbic.gov.in; central + state are half each) and the nil list 10/2025-Central Tax (Rate) (a copy on taxguru.in), both from 22 Sep 2025. The changes of 1 Nov 2026 (2 to 10/2026) name no medicine. */
  const D = '2025-09-22', one = (rate, src) => [{ from: D, rate, src }], CLASS = {
    drug: { hsn: '3004', r: one(5, '9/2025, S.No 226 and 234') }, nil: { hsn: '3004', r: one(0, '10/2025, S.No 113, Annexure I') }, pill: { hsn: '3006', r: one(0, '10/2025, S.No 115') }, serum: { hsn: '3002', r: one(5, '9/2025, S.No 231 and 232') },
    food: { hsn: '2106', r: one(5, '9/2025, S.No 145') }, skin: { hsn: '3304', r: one(18, '9/2025, Schedule II, S.No 61') }, hair: { hsn: '3305', r: one(5, '9/2025, S.No 245') }, paste: { hsn: '3306', r: one(5, '9/2025, S.No 246') }, mouth: { hsn: '3306', r: one(18, '9/2025, Schedule II, S.No 63') }, soap: { hsn: '3401', r: one(5, '9/2025, S.No 251') }
  };
  /* the 37 medicines of Annexure I */
  const NIL = 'Gene Therapy|Agalsidase Beta|Imiglucerase|Eptacog alfa|Onasemnogene abeparvovec|Asciminib|Mepolizumab|Pegylated Liposomal Irinotecan|Daratumumab|Teclistamab|Amivantamab|Alectinib|Risdiplam|Obinutuzumab|Polatuzumab vedotin|Entrectinib|Atezolizumab|Spesolimab|Velaglucerase Alpha|Agalsidase Alfa|Rurioctocog Alpha Pegol|Idursulphatase|Idursulfase|Alglucosidase Alfa|Laronidase|Olipudase Alfa|Tepotinib|Avelumab|Emicizumab|Belumosudil|Miglustat|Velmanase Alfa|Alirocumab|Evolocumab|Cystamine Bitartrate|C1 Inhibitor|CI Inhibitor|Inclisiran'.split('|').map(n);
  const FOOD = /vitamin|calcium|calcitriol|ferrous|ferric|iron\b|zinc|omega|dha\b|epa\b|protein|nutrition|biotin|folic|folate|cobalamin|lutein|collagen|probiotic|lactobac|lactic acid bac|saccharomyces|arginine|isoflavone|evening primrose|ginseng|cranberry|glucosamine|chondroitin|coenzyme|lycopene|antioxidant|amino acid|carnitine|spirulina|magnesium|selenium|shatavari|curcumin|dextrose|glucose/i;
  /* { cls, ask: '' | 'rate' | 'hsn' }: ask 'rate' = two rates are possible, 'hsn' = the rate is the same either way, only the code is open */
  function classify(name) {
    const m = Stock.med(name); if (!m) return { cls: 'drug', ask: 'rate' }; const salt = m.salt, w = name + ' ' + salt + ' ' + m.form, parts = salt.split(/ \+ | \/ /).map(n);
    if (parts.length === 1 && NIL.some(x => parts[0].startsWith(x))) return { cls: 'nil', ask: '' }; if (/cyst(e)?amine/i.test(salt)) return { cls: 'drug', ask: 'rate' };
    if (/cyproterone|ulipristal/i.test(salt)) return { cls: 'drug', ask: 'rate' }; if (/ormeloxifene/i.test(salt)) return { cls: 'pill', ask: 'rate' }; if (/levonorgestrel|desogestrel|norgestrel|drospirenone|gestodene|contracept/i.test(salt)) return { cls: 'pill', ask: '' };
    if (/vaccine|toxoid|immunoglobulin|antiserum|anti-?venom/i.test(w)) return { cls: 'serum', ask: '' }; if (/human albumin/i.test(salt)) return { cls: 'serum', ask: 'hsn' };
    if (!m.mark || m.mark === '?') {
      if (/sunscreen|\bspf\b|uv filter|cleanser|face wash|moistur|oatmeal|ceramide|arbutin|intimate wash|cosmetic/i.test(w)) return { cls: 'skin', ask: 'rate' };
      if (/mouth ?wash|mouth rinse|gargle|oral rinse/i.test(w)) return { cls: 'drug', ask: 'rate' }; if (/toothpaste/i.test(m.form)) return { cls: 'paste', ask: 'hsn' }; if (/shampoo/i.test(m.form)) return { cls: 'hair', ask: 'hsn' }; if (/^soap$/i.test(m.form)) return { cls: 'soap', ask: 'rate' };
      if (/glycolic|hydroquinone|kojic/i.test(salt)) return { cls: 'drug', ask: 'rate' }; if (/oral nano shot|tonic/i.test(m.form)) return { cls: 'food', ask: 'rate' }; if (FOOD.test(salt)) return { cls: 'drug', ask: 'hsn' };
    }
    return { cls: 'drug', ask: '' };
  }
  const said = (name, date) => Stock.book('hsn').filter(x => n(x.name) === n(name) && x.from <= date).sort((a, b) => (a.from < b.from ? 1 : a.from > b.from ? -1 : a.at < b.at ? 1 : -1))[0];
  /* { hsn, rate, ask, src, from } on that day; rate null when the app does not know */
  function of(name, date) {
    const s = said(name, date); if (s) return { hsn: s.hsn, rate: s.rate, ask: '', src: s.by || '', from: s.from, own: true };
    const c = classify(name), k = CLASS[c.cls], r = k.r.filter(x => x.from <= date).pop(); return r ? { hsn: k.hsn, rate: r.rate, ask: c.ask, src: r.src, from: r.from } : { hsn: k.hsn, rate: null, ask: 'rate', src: '', from: '' };
  }
  /* how many brands of the whole list are not sure */
  function unsure() { const o = { rate: 0, hsn: 0, all: 0 }; Stock.brands().forEach(b => { const a = classify(b).ask; o.all++; if (a) o[a]++; }); return o; }
  const RATES = [0, 5, 18, 40], okHsn = v => /^\d{4}(\d\d(\d\d)?)?$/.test(String(v || '').replace(/\s/g, ''));
  function setTax(name, v) { const hsn = String(v.hsn || '').replace(/\s/g, ''), rate = +v.rate; if (!okHsn(hsn) || v.rate === '' || v.rate == null || !RATES.includes(rate) || !/^\d{4}-\d\d-\d\d$/.test(v.from || '')) return { ok: false }; const { kept } = Stock.change(S => { (S.hsn = S.hsn || []).push({ name, hsn, rate, from: v.from, by: v.by || '', at: new Date().toISOString() }); }); return { ok: true, kept }; }

  /* ---------- the sum of a bill. Prices have GST inside (MRP); it is taken out line by line after the discount ----------
     half = central part and state part, always the same; the whole paise stay with the taxable value, so taxable + tax is exactly what he pays before rounding to a rupee */
  function split(net, rate, inter) { const raw = net - net * 100 / (100 + rate), h = r2(raw / 2), tax = inter ? r2(raw) : r2(h * 2); return { taxable: r2(net - tax), c: inter ? 0 : h, s: inter ? 0 : h, i: inter ? tax : 0 }; }
  /* the tax is worked out once for the whole paper, as accounting software does, not rounded on every line (ERP test, 23 Dec 2026: 555.00 at 5% is 26.42, not 26.44). The paise that differ stand on the biggest rate and its biggest line, so the lines still add up. What he pays does not change */
  function once(lines, inter) {
    const K = inter ? ['i'] : ['c', 's'], sum1 = (l, k) => l.reduce((a, x) => a + x[k], 0), G = [...new Set(lines.map(l => l.rate))].filter(r => r > 0).map(r => { const L = lines.filter(l => l.rate === r), net = sum1(L, 'net'), raw = net - net * 100 / (100 + r); return { L, raw, tax: r2(inter ? raw : raw / 2) }; }); if (!G.length) return lines;
    const big = G.reduce((a, g) => (g.raw > a.raw ? g : a)), all = G.reduce((a, g) => a + g.raw, 0); big.tax = r2(big.tax + r2(inter ? all : all / 2) - G.reduce((a, g) => a + g.tax, 0));
    G.forEach(g => { const l = g.L.reduce((a, x) => (x.net > a.net ? x : a)); K.forEach(k => { l[k] = r2(l[k] + g.tax - sum1(g.L, k)); }); l.taxable = r2(l.net - l.c - l.s - l.i); }); return lines;
  }
  const add = (l, k) => r2(l.reduce((a, x) => a + x[k], 0));
  function total(lines) { const by = []; lines.forEach(l => { let x = by.filter(q => q.rate === l.rate)[0]; if (!x) by.push(x = { rate: l.rate, taxable: 0, c: 0, s: 0, i: 0 }); ['taxable', 'c', 's', 'i'].forEach(k => { x[k] = r2(x[k] + l[k]); }); }); by.sort((a, b) => a.rate - b.rate); const o = { by, taxable: add(lines, 'taxable'), c: add(lines, 'c'), s: add(lines, 's'), i: add(lines, 'i') }; o.tax = r2(o.c + o.s + o.i); return o; }
  /* list = [{ name, amount }], o = { disc (%), date, gstin, pos } */
  function sum(list, o) {
    const sh = shop(), pos = o.pos || (okGstin(o.gstin) ? tidy(o.gstin).slice(0, 2) : sh.state), inter = sh.kind === 'regular' && pos !== sh.state, gross = r2(list.reduce((a, d) => a + (+d.amount || 0), 0)), exact = r2(gross - r2(gross * (+o.disc || 0) / 100)); let rest = exact;
    const lines = list.map((d, k) => { const net = k === list.length - 1 ? rest : r2((+d.amount || 0) * (100 - (+o.disc || 0)) / 100); rest = r2(rest - net); if (sh.kind !== 'regular') return { hsn: of(d.name, o.date).hsn, rate: 0, net, taxable: net, c: 0, s: 0, i: 0 }; const x = of(d.name, o.date), rate = x.rate == null ? 0 : x.rate; return Object.assign({ hsn: x.hsn, rate, net, ask: x.ask }, split(net, rate, inter)); }); if (sh.kind === 'regular') once(lines, inter);
    return Object.assign({ kind: sh.kind, pos, inter, lines }, total(lines));
  }
  /* rule 46(e): from this value an unregistered buyer's name, address and state must be on the bill */
  const BIG = 50000;
  /* what is still to be asked before this bill can be saved */
  function need(h, value) { const sh = shop(), l = []; if (sh.kind !== 'regular') return l; const g = tidy(h.gstin), had = g ? buyer(g) : null; if (g && !(h.who || (had && had.who))) l.push('who'); if (g ? !(h.addr || (had && had.addr)) : value >= BIG && !h.addr) l.push('addr'); if (!g && value >= BIG) { if (!h.who) l.push('who'); if (!h.pos) l.push('pos'); } return l; }
  /* a business customer written before, by his GST number */
  const buyer = g => { const s = Stock.book('sales').filter(x => x.tax && x.tax.gstin === tidy(g)).pop(); return s ? { who: s.who, addr: s.tax.addr, phone: s.phone } : null; };
  /* the tax of a saved sale; one saved before 22 Dec 2026, 5 PM is worked out the same way, as an ordinary bill in the shop's own state */
  const tax = s => s.tax || sum(s.lines, { disc: s.disc, date: s.date });
  /* the name on top of the paper */
  function title(t) { if (t.kind === 'composition') return 'Bill of supply'; if (t.kind === 'none') return 'Bill'; const free = t.lines.filter(l => !l.rate).length; return free === t.lines.length ? 'Bill of supply' : free && !t.gstin ? 'Invoice cum bill of supply' : 'Tax invoice'; }

  /* ---------- purchases: GST the shop paid ----------
     bill.tax of a purchase: { gstin, inter, how, by, taxable, c, s, i, tax, round }
     how: 'match' = the prices are before GST and the bill total agrees, 'inside' = the prices have GST inside, 'typed' = he wrote the amount printed on the bill, 'guess' = the total fits only with a discount, 'check' = it does not fit */
  const buys = () => Stock.book('buys');
  /* a distributor's GST number, as written on an earlier bill of his */
  const seller = who => { const b = buys().filter(x => x.tax && x.tax.gstin && n(x.who) === n(who) && n(who)).pop(); return b ? b.tax.gstin : ''; };
  function buy(list, o) {
    const g = okGstin(o.gstin) ? tidy(o.gstin) : seller(o.who), inter = !!g && g.slice(0, 2) !== shop().state, out = Object.assign({ gstin: g, inter, how: 'check', round: 0 }, total([])), by = []; let full = list.length > 0;
    list.forEach(d => { const x = d.gst != null && d.gst !== '' ? { rate: +d.gst } : of(d.name, o.date), v = (+d.qty || 0) * (+d.rate || 0); if (!(+d.rate > 0) || x.rate == null) { full = false; return; } let q = by.filter(k => k.rate === x.rate)[0]; if (!q) by.push(q = { rate: x.rate, v: 0 }); q.v += v; });
    const T = by.reduce((a, q) => a + q.v, 0), X = by.reduce((a, q) => a + q.v * q.rate / 100, 0), sum = +o.total || 0, near = Math.max(1, T * 0.002);
    const make = (how, val, tx) => { const l = by.map(q => { const v = r2(val(q)), t = tx ? tx(q) : v * q.rate / 100, h = r2(t / 2), i = r2(t); return { rate: q.rate, taxable: v, c: inter ? 0 : h, s: inter ? 0 : h, i: inter ? i : 0 }; }); Object.assign(out, { how }, total(l)); out.round = r2(sum - out.taxable - out.tax); return out; };
    if (o.typed != null && o.typed !== '') { if (!by.length || !X) { by.length = 0; by.push({ rate: 5, v: 1 }); } const W = by.reduce((a, q) => a + q.v * q.rate, 0), V = by.reduce((a, q) => a + q.v, 0); return make('typed', q => (sum - o.typed) * q.v / V, q => o.typed * q.v * q.rate / W); }
    if (!full || !(sum > 0)) return out; if (Math.abs(T + X - sum) <= near) return make('match', q => q.v); if (Math.abs(T - sum) <= near) return make('inside', q => q.v * 100 / (100 + q.rate));
    return sum < T + X && sum > 0.7 * (T + X) ? make('guess', q => q.v * sum / (T + X)) : out;
  }
  const buyTax = b => b.tax || buy(b.lines, { total: b.total, date: b.date, who: b.who });
  /* may this GST be taken off what the shop pays? '' = yes, else why not yet. The last word is the government's own list (GSTR-2B) and the accountant */
  const hold = b => { const x = buyTax(b); return shop().kind !== 'regular' ? 'Your shop does not take GST back' : !x.gstin ? 'Distributor GST number missing' : !String(b.no || '').trim() ? 'Bill number missing' : !['match', 'inside', 'typed'].includes(x.how) ? 'GST amount to check' : ''; };
  function setBuy(id, v) { const b = buys().filter(x => x.id === id)[0]; if (!b || (v.gstin && !okGstin(v.gstin))) return { ok: false }; const calc = v.typed === '' || v.typed == null; if (!calc && (!(+v.typed >= 0) || +v.typed > b.total * 0.3)) return { ok: false }; const { kept } = Stock.change(S => { const y = S.buys.filter(x => x.id === id)[0]; if (Stock.touch) Stock.touch(y); y.tax = buy(y.lines, { total: y.total, date: y.date, who: y.who, gstin: v.gstin, typed: calc ? '' : r2(+v.typed) }); }); return { ok: true, kept, ids: [id] }; }

  /* ---------- one month for the accountant ----------
     Sales by bill, credit notes beside them, both by rate and place; HSN list; first and last number of each series; purchases and the GST in them. Estimates only: the return itself is made by the accountant (later through ERPNext) */
  const LARGE = 100000; /* a bill to an unregistered buyer in another state above this is listed by itself */
  const plus = (l, key, base, x, sign) => { let q = l.filter(k => key(k) === key(base))[0]; if (!q) l.push(q = Object.assign({}, base, { taxable: 0, c: 0, s: 0, i: 0 })); ['taxable', 'c', 's', 'i'].forEach(k => { q[k] = r2(q[k] + sign * x[k]); }); return q; };
  const months = () => { const s = new Set([].concat(Stock.book('sales'), Stock.book('backs'), buys()).map(x => x.date.slice(0, 7))); s.add(root.Sale.today().slice(0, 7)); return [...s].sort().reverse(); };
  function month(m) {
    const inside = x => x.date.slice(0, 7) === m, sales = Stock.book('sales').filter(inside), backs = Stock.book('backs').filter(inside), one = id => Stock.book('sales').filter(s => s.id === id)[0], o = { m, bills: [], notes: [], place: [], hsn: [], docs: [], loose: 0, big: 0, ask: 0, askValue: 0 };
    const hsn = (T, x, u, q, value, sign) => { const h = plus(o.hsn, k => [k.b2b, k.hsn, k.rate, k.unit].join('|'), { b2b: !!T.gstin, hsn: x.hsn, rate: x.rate, unit: u, qty: 0, value: 0 }, x, sign); h.qty = r2(h.qty + sign * q); h.value = r2(h.value + sign * value); };
    const where = T => T.pos + '|' + T.inter;
    sales.forEach(s => {
      const T = tax(s), k = T.gstin ? 'b2b' : T.inter && s.total > LARGE ? 'large' : 'small'; o.bills.push({ id: s.id, no: s.no || '', date: s.date, who: s.who || '', gstin: T.gstin || '', pos: T.pos, inter: T.inter, total: s.total, taxable: T.taxable, c: T.c, s: T.s, i: T.i, by: T.by, k, title: title(T), round: s.round || 0 });
      if (!s.no) { o.loose++; if (s.total > 200) o.big++; } if (k === 'small') T.by.forEach(x => plus(o.place, q => q.w + '|' + q.rate, { w: where(T), pos: T.pos, inter: T.inter, rate: x.rate }, x, 1));
      T.lines.forEach((x, j) => { const l = s.lines[j]; hsn(T, x, l.unit === 'loose' ? 'TBS' : 'PAC', l.qty, x.net, 1); if (T.kind === 'regular' && of(l.name, s.date).ask === 'rate') { o.ask++; o.askValue = r2(o.askValue + x.net); } });
    });
    backs.forEach(b => {
      const s = one(b.sale); if (!s || !b.tax) return; const T = b.tax, large = !T.gstin && T.inter && s.total > LARGE; o.notes.push({ id: b.id, no: b.no, date: b.date, bill: s.no || '', billDate: s.date, who: b.who || '', gstin: T.gstin || '', pos: T.pos, inter: T.inter, total: b.total, taxable: T.taxable, c: T.c, s: T.s, i: T.i, by: T.by, k: T.gstin ? 'b2b' : large ? 'large' : 'small' });
      if (!T.gstin && !large) T.by.forEach(x => plus(o.place, q => q.w + '|' + q.rate, { w: where(T), pos: T.pos, inter: T.inter, rate: x.rate }, x, -1));
      T.lines.forEach(x => { const l = s.lines[x.at], P = b.lines.filter(q => q.i === x.at), u = P.reduce((a, q) => a + q.units, 0); hsn(T, x, l.unit === 'loose' ? 'TBS' : 'PAC', l.unit === 'loose' ? u : u / (Stock.per({ pack: l.from[0].pack }) || 1), x.net, -1); });
    });
    /* numbers used: 'B/26-27/0007' belongs to the series 'B/26-27' */
    const doc = (kind, l) => l.filter(x => x.no).forEach(x => { const q = /^(.*[\/-])(\d+)$/.exec(x.no) || [0, x.no, '0'], d = o.docs.filter(k => k.kind === kind && k.key === q[1])[0]; if (d) { d.n++; if (+q[2] < d.a) { d.a = +q[2]; d.from = x.no; } if (+q[2] > d.z) { d.z = +q[2]; d.to = x.no; } } else o.docs.push({ kind, key: q[1], n: 1, a: +q[2], z: +q[2], from: x.no, to: x.no }); }); doc('Bills', o.bills); doc('Credit notes', o.notes); o.docs.forEach(d => { d.gap = d.z - d.a + 1 - d.n; });
    o.hsn = o.hsn.filter(x => x.taxable || x.qty).sort((a, b) => (a.b2b === b.b2b ? (a.hsn + a.rate < b.hsn + b.rate ? -1 : 1) : a.b2b ? -1 : 1)); o.place.sort((a, b) => (a.w === b.w ? a.rate - b.rate : a.w < b.w ? -1 : 1));
    const K = ['taxable', 'c', 's', 'i'], both = (l, sign) => Object.fromEntries(K.map(k => [k, r2(sign * add(l, k))])), S = both(o.bills, 1), B = both(o.notes, 1); o.sales = S; o.back = B; o.out = Object.fromEntries(K.map(k => [k, r2(S[k] - B[k])])); o.out.tax = r2(o.out.c + o.out.s + o.out.i);
    /* purchases by the date on the bill */
    o.buys = buys().filter(inside).map(b => { const x = buyTax(b); return { id: b.id, no: b.no || '', date: b.date, who: b.who, gstin: x.gstin, inter: x.inter, how: x.how, total: b.total, taxable: x.taxable, c: x.c, s: x.s, i: x.i, by: x.by, hold: hold(b) }; });
    /* money a distributor took off for goods sent back: the GST in it is given up again */
    o.gone = (root.Acc ? root.Acc.credits() : []).filter(inside).map(u => { const b = buys().filter(x => x.id === u.ref)[0]; if (!b) return null; const x = buyTax(b), r = of(u.name, b.date).rate; return Object.assign({ who: u.who, no: u.no, bill: b.no, name: u.name, date: u.date, total: u.amount, hold: hold(b), rate: r || 0 }, split(u.amount, r || 0, x.inter)); }).filter(Boolean);
    const okB = both(o.buys.filter(b => !b.hold), 1), okG = both(o.gone.filter(b => !b.hold), 1), T = ['c', 's', 'i']; o.in = Object.fromEntries(K.map(k => [k, r2(okB[k] - okG[k])])); o.in.tax = r2(o.in.c + o.in.s + o.in.i); o.wait = o.buys.filter(b => b.hold); o.net = r2(o.out.tax - o.in.tax); o.each = Object.fromEntries(T.map(k => [k, r2(o.out[k] - o.in[k])])); return o;
  }
  /* the files for the accountant: plain tables that open in Excel. A cell that begins like a formula is made plain text */
  function files(m) {
    const o = month(m), sh = shop(), S = c => (STATES[c] ? c + '-' + STATES[c] : ''), D = d => d.split('-').reverse().join('-'), cell = v => { v = v == null ? '' : typeof v === 'number' ? String(v) : String(v); if (/^[=+\-@\t\r]/.test(v) && !/^-?\d+(\.\d+)?$/.test(v)) v = "'" + v; return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }, csv = rows => '\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n') + '\r\n';
    const rates = (l, f) => l.reduce((a, b) => a.concat(b.by.map(x => f(b).concat([x.rate, x.taxable, x.c, x.s, x.i]))), []), R = ['GST rate %', 'Taxable value', 'CGST', 'SGST or UTGST', 'IGST'];
    return [['1-read-first.csv', [[(mine() ? '' : 'Sample data. ') + 'Made by the Chemist App. NOT CHECKED BY AN ACCOUNTANT. Not a GST return.'], ['Shop', sh.name], ['GSTIN', sh.gstin], ['State', S(sh.state)], ['Kind', sh.kind], ['Month', m], [], ['', 'Taxable value', 'CGST', 'SGST or UTGST', 'IGST'], ['Sales', o.sales.taxable, o.sales.c, o.sales.s, o.sales.i], ['Credit notes', -o.back.taxable, -o.back.c, -o.back.s, -o.back.i], ['Sales after returns', o.out.taxable, o.out.c, o.out.s, o.out.i], ['Purchases with all details', o.in.taxable, o.in.c, o.in.s, o.in.i], ['Difference (estimate, before the rules on using credit)', '', o.each.c, o.each.s, o.each.i], [], ['Purchase bills with something missing', o.wait.length], ['Medicines sold whose GST rate is still to check', o.ask, o.askValue], ['Sales without a bill number', o.loose], ['of these above Rs 200', o.big]]],
      ['2-sales-bills.csv', [['Bill no', 'Date', 'Kind of paper', 'Customer', 'Customer GSTIN', 'Place of supply', 'Bill value', 'Round off', ...R]].concat(rates(o.bills, b => [b.no || '(no bill)', D(b.date), b.title, b.who, b.gstin, S(b.pos), b.total, b.round]))],
      ['3-credit-notes.csv', [['Credit note no', 'Date', 'For bill', 'Bill date', 'Customer', 'Customer GSTIN', 'Place of supply', 'Note value', ...R]].concat(rates(o.notes, b => [b.no, D(b.date), b.bill, D(b.billDate), b.who, b.gstin, S(b.pos), b.total]))],
      ['4-small-sales-by-place-and-rate.csv', [['Place of supply', 'Inside the state', ...R]].concat(o.place.map(x => [S(x.pos), x.inter ? 'No' : 'Yes', x.rate, x.taxable, x.c, x.s, x.i]))],
      ['5-hsn.csv', [['Buyer', 'HSN', 'Unit', 'Quantity', 'Value with GST', ...R]].concat(o.hsn.map(x => [x.b2b ? 'Business (B2B)' : 'Others (B2C)', x.hsn, x.unit, x.qty, x.value, x.rate, x.taxable, x.c, x.s, x.i]))],
      ['6-numbers-used.csv', [['Paper', 'From', 'To', 'Used', 'Numbers missing in between']].concat(o.docs.map(d => [d.kind, d.from, d.to, d.n, d.gap]))],
      ['7-purchases.csv', [['Distributor', 'GSTIN', 'Bill no', 'Date', 'Bill value', 'How the GST was found', 'Still missing', ...R]].concat(o.buys.reduce((a, b) => a.concat((b.by.length ? b.by : [{ rate: '', taxable: '', c: '', s: '', i: '' }]).map(x => [b.who, b.gstin, b.no, D(b.date), b.total, { match: 'Bill total agrees', inside: 'GST inside the prices', typed: 'Written from the bill', guess: 'Guess, check', check: 'Not known, check' }[b.how], b.hold, x.rate, x.taxable, x.c, x.s, x.i])), []))],
      ['8-goods-sent-back.csv', [['Distributor', 'Return no', 'For bill', 'Date', 'Medicine', 'Value', 'Still missing', ...R]].concat(o.gone.map(x => [x.who, x.no, x.bill, D(x.date), x.name, x.total, x.hold, x.rate, x.taxable, x.c, x.s, x.i]))]].map(([name, rows]) => ({ name, text: csv(rows) }));
  }

  root.Gst = { once, inWords, grid, seller, buy, buyTax, hold, setBuy, months, month, files, STATES, RATES, BIG, unsure, half, stateOf, okGstin, findGstin, tidy, shop, setShop, okPre, fy, number, classify, of, setTax, okHsn, split, total, sum, need, buyer, tax, title, checkOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Gst;
})(typeof window !== 'undefined' ? window : globalThis);
