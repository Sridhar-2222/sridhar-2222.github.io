/* GST sums for Chemist Tech Book (1 Jan 2027). No screen code, no medicine list. Taken from chemist-app/gst.js, with its two ERP lessons of 23 Dec:
   HSN has at least 6 numbers, and the tax is added up for each rate and rounded once for the whole bill.
   NOT CHECKED BY AN ACCOUNTANT: every paper made from this says "test". */
(function (root) {
  'use strict';
  const r2 = v => Math.round((v + (v < 0 ? -1e-9 : 1e-9)) * 100) / 100 + 0;
  const STATES = { '01': 'Jammu and Kashmir', '02': 'Himachal Pradesh', '03': 'Punjab', '04': 'Chandigarh', '05': 'Uttarakhand', '06': 'Haryana', '07': 'Delhi', '08': 'Rajasthan', '09': 'Uttar Pradesh', '10': 'Bihar', '11': 'Sikkim', '12': 'Arunachal Pradesh', '13': 'Nagaland', '14': 'Manipur', '15': 'Mizoram', '16': 'Tripura', '17': 'Meghalaya', '18': 'Assam', '19': 'West Bengal', '20': 'Jharkhand', '21': 'Odisha', '22': 'Chhattisgarh', '23': 'Madhya Pradesh', '24': 'Gujarat', '26': 'Dadra and Nagar Haveli and Daman and Diu', '27': 'Maharashtra', '29': 'Karnataka', '30': 'Goa', '31': 'Lakshadweep', '32': 'Kerala', '33': 'Tamil Nadu', '34': 'Puducherry', '35': 'Andaman and Nicobar Islands', '36': 'Telangana', '37': 'Andhra Pradesh', '38': 'Ladakh' };
  const RATES = [0, 5, 18, 40], HSN = '300490'; /* 300490 is only a start: the distributor's bill or the accountant gives the right one */
  const AZ = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  /* GST number: 2 state digits, 10 of the PAN, 1, Z and a check letter worked out from the other 14 */
  const checkOf = s => { let sum = 0; for (let i = 0; i < 14; i++) { const p = AZ.indexOf(s[i]) * (i % 2 ? 2 : 1); sum += Math.floor(p / 36) + p % 36; } return AZ[(36 - sum % 36) % 36]; };
  const tidy = v => String(v || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
  const okGstin = v => { const s = tidy(v); return /^\d\d[A-Z]{5}\d{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/.test(s) && !!STATES[s.slice(0, 2)] && checkOf(s) === s[14]; };
  const findGstin = t => [...new Set((String(t || '').toUpperCase().match(/\d\s?\d\s?(?:[A-Z]\s?){5}(?:\d\s?){4}[A-Z]\s?[0-9A-Z]\s?Z\s?[0-9A-Z]/g) || []).map(tidy).filter(okGstin))];
  const okHsn = v => /^\d{6}(\d\d)?$/.test(String(v || '').replace(/\s/g, ''));
  /* a 4 number code from a bill is not enough for the accounts: 3004 becomes 300490 */
  const hsn6 = v => { const s = String(v || '').replace(/\D/g, ''); return s.length >= 8 ? s.slice(0, 8) : s.length >= 6 ? s.slice(0, 6) : s === '3004' ? HSN : s.length >= 4 ? s.slice(0, 4) + '90' : ''; };
  /* financial year, April to March: 26-27 */
  const fy = d => { const y = +d.slice(0, 4), a = +d.slice(5, 7) >= 4 ? y : y - 1; return ('0' + a % 100).slice(-2) + '-' + ('0' + (a + 1) % 100).slice(-2); };
  /* the next number of a series in this year, from the papers already there */
  const next = (pre, d, used) => { const k = pre + '/' + fy(d) + '/', m = used.reduce((a, x) => (x && x.startsWith(k) ? Math.max(a, +x.slice(k.length) || 0) : a), 0) + 1; return k + ('000' + m).slice(m > 9999 ? -5 : -4); };

  /* lines [{ net, g, h }]: net = what is paid, GST inside. Gives each line its value before GST and its tax; the tax is worked out once for each rate of the bill */
  function sum(lines, inter) {
    const add = (l, k) => r2(l.reduce((a, x) => a + x[k], 0)), L = lines.map(x => { const raw = x.net - x.net * 100 / (100 + x.g), h = r2(raw / 2), i = r2(raw); return { h: x.h, g: x.g, net: r2(x.net), c: inter ? 0 : h, s: inter ? 0 : h, i: inter ? i : 0, tv: 0 }; });
    L.forEach(x => { x.tv = r2(x.net - x.c - x.s - x.i); });
    const K = inter ? ['i'] : ['c', 's'];
    [...new Set(L.map(l => l.g))].filter(g => g > 0).forEach(g => { const l = L.filter(x => x.g === g), net = l.reduce((a, x) => a + x.net, 0), raw = net - net * 100 / (100 + g), t = r2(inter ? raw : raw / 2), big = l.reduce((a, x) => (x.net > a.net ? x : a)); K.forEach(k => { big[k] = r2(big[k] + t - add(l, k)); }); big.tv = r2(big.net - big.c - big.s - big.i); });
    /* the accounts round CGST once for the whole bill: the paise left over stand on the rate with the most tax */
    const G = [...new Set(L.map(l => l.g))].filter(g => g > 0); if (G.length > 1) { const raw = g => { const n = L.filter(x => x.g === g).reduce((a, x) => a + x.net, 0); return n - n * 100 / (100 + g); }, all = G.reduce((a, g) => a + raw(g), 0), top = G.reduce((a, g) => (raw(g) > raw(a) ? g : a)), big = L.filter(x => x.g === top).reduce((a, x) => (x.net > a.net ? x : a)); K.forEach(k => { big[k] = r2(big[k] + r2(inter ? all : all / 2) - add(L, k)); }); big.tv = r2(big.net - big.c - big.s - big.i); }
    const by = [...new Set(L.map(l => l.g))].sort((a, b) => a - b).map(g => { const l = L.filter(x => x.g === g); return { g, net: add(l, 'net'), tv: add(l, 'tv'), c: add(l, 'c'), s: add(l, 's'), i: add(l, 'i') }; });
    const o = { inter: !!inter, lines: L, by, net: add(by, 'net'), tv: add(by, 'tv'), c: add(by, 'c'), s: add(by, 's'), i: add(by, 'i') }; o.tax = r2(o.c + o.s + o.i); return o;
  }
  /* a purchase: lines [{ v (before GST), g }], total = what the bill says. how: 'match' prices are before GST, 'inside' GST is inside, 'check' does not fit */
  function bought(lines, total, inter) {
    const by = [...new Set(lines.map(l => l.g))].sort((a, b) => a - b).map(g => ({ g, v: lines.filter(l => l.g === g).reduce((a, l) => a + l.v, 0) })), T = by.reduce((a, q) => a + q.v, 0), X = by.reduce((a, q) => a + q.v * q.g / 100, 0), near = Math.max(2, T * .002);
    const how = !(total > 0) || Math.abs(T + X - total) <= near ? 'match' : Math.abs(T - total) <= near ? 'inside' : 'check';
    const l = by.map(q => { const v = r2(how === 'inside' ? q.v * 100 / (100 + q.g) : q.v), t = v * q.g / 100, h = r2(t / 2); return { g: q.g, tv: v, c: inter ? 0 : h, s: inter ? 0 : h, i: inter ? r2(t) : 0 }; }), add = k => r2(l.reduce((a, x) => a + x[k], 0));
    const o = { how, inter: !!inter, by: l, tv: add('tv'), c: add('c'), s: add('s'), i: add('i') }; o.tax = r2(o.c + o.s + o.i); return o;
  }
  /* rule 46A and 49: the name of the paper */
  const title = T => { if (!T || T.kind === 'none') return 'Bill'; if (T.kind === 'composition') return 'Bill of supply'; const z = T.lines.filter(l => !l.g).length; return z === T.lines.length ? 'Bill of supply' : z && !T.cust ? 'Invoice cum bill of supply' : 'Tax invoice'; };

  const W1 = 'Zero One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve Thirteen Fourteen Fifteen Sixteen Seventeen Eighteen Nineteen'.split(' '), W10 = '0 0 Twenty Thirty Forty Fifty Sixty Seventy Eighty Ninety'.split(' ');
  const say = v => (v < 20 ? W1[v] : v < 100 ? W10[Math.floor(v / 10)] + (v % 10 ? ' ' + W1[v % 10] : '') : v < 1000 ? W1[Math.floor(v / 100)] + ' Hundred' + (v % 100 ? ' ' + say(v % 100) : '') : [[1e7, 'Crore'], [1e5, 'Lakh'], [1e3, 'Thousand']].filter(x => v >= x[0]).slice(0, 1).map(x => say(Math.floor(v / x[0])) + ' ' + x[1] + (v % x[0] ? ' ' + say(v % x[0]) : ''))[0]);
  const words = v => { const p = Math.round(Math.abs(v) * 100), r = Math.floor(p / 100), q = p % 100; return 'Rupees ' + say(r) + (q ? ' and ' + say(q) + ' Paise' : '') + ' only'; };

  root.Tax = { r2, STATES, RATES, HSN, okGstin, checkOf, tidy, findGstin, okHsn, hsn6, fy, next, sum, bought, title, words };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Tax;
})(typeof window !== 'undefined' ? window : globalThis);
