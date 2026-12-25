/* Rules behind three pages of the box "H drugs ready" (owner, 23 Dec 2026, 4:37 PM: "drug inspector related stock"; 4:44 PM: "What about data about drug authorities? ... All our agents have already pulled up a lot of data").
   Where the words come from: the Gaps sheet (rows marked Filled) and the Official_Bans sheet of drug-bank/Bharose_Channelized_Data_19Dec2026.xlsx, and ChatGPT's evidence file of 23 Dec 2026 in the workstation.
   ChatGPT says it read the government pages; nobody here checked them a second time. So every page says: check with the drug office. functions/42 lists the rows used and left out.
   Saved with the shop: S.insp = [{ [check]: day }], S.lic = [{ id, no, date, next, paid: [{ upto, at }] }], S.ban = [{ [name]: 'yes' | 'no' }] */
(function (root) {
  'use strict';
  const Stock = root.Stock, n = Stock.norm, today = () => root.Sale.today(), pad = v => ('0' + v).slice(-2);
  const change = f => Stock.change(f).kept, one = (S, k) => { S[k] = S[k] && S[k].length ? S[k] : [{}]; return S[k][0]; };

  /* ---- inspector ready: his own tick list, not a government form. [key, words, the page in the app that helps] ---- */
  const CHECKS = [['lic', 'Licence and fee receipt are in the shop', 'lic'], ['book', 'Stamped inspection book (Form 35) is in the shop'], ['rph', 'Pharmacist is there when prescription medicines are given'], ['cert', "Pharmacist's certificate is where customers can see it"], ['buys', 'Purchase bills are in date order, from licensed sellers', 'buys'], ['rx', "H, H1, X only on a doctor's prescription"], ['h1', 'H1 register is written, kept 3 years', 'reg'],
    ['x', 'Only for X licence: X stock locked, register written, prescription copy kept 2 years'], ['exp', 'Expired stock is kept apart, marked "Not for sale"', 'exp'], ['store', 'Medicines are stored as the pack says'], ['cold', 'Fridge is at 2 to 8 °C, for insulin and vaccines', '', 'Writing the temperature every day is a good habit'], ['ban', 'No banned medicine on the shelf', 'ban'], ['samp', 'No physician samples on the shelf', '', 'Drugs Rules, rule 65(18)'], ['memo', 'My bills show shop name, address, licence number, bill number, medicine, quantity', 'memo'], ['clean', 'Shop, shelves and fridge are clean']];
  /* the points that have a paper: its photo stays on this phone and goes in the backup. S.inspic = [{ [check]: photo }] */
  const PAPER = ['lic', 'book', 'cert', 'h1', 'memo'], pics = () => Stock.book('inspic')[0] || {};
  const ticks = () => Stock.book('insp')[0] || {};
  const Insp = { CHECKS, PAPER, pics, pic: (k, v) => change(S => { const o = one(S, 'inspic'); if (v) o[k] = v; else delete o[k]; }), ticks, done: () => CHECKS.filter(c => ticks()[c[0]]).length, tick: k => change(S => { const o = one(S, 'insp'); if (o[k]) delete o[k]; else o[k] = today(); }), clear: () => change(S => { S.insp = [{}]; }) };

  /* ---- my licence: the fee is due before each 5 years from the day of issue end; late = 2 percent more for each month or part, up to 6 months; after that the licence is treated as cancelled (rule 63, G.S.R. 1337(E) of 2017) ---- */
  const YEARS = 5, LATE = 6, real = d => { const x = new Date(d + 'T00:00:00Z'); return !isNaN(x) && x.toISOString().slice(0, 10) === d; };
  const move = (d, y, m) => { const t = +d.slice(0, 4) * 12 + +d.slice(5, 7) - 1 + (y || 0) * 12 + (m || 0), yy = Math.floor(t / 12), mm = t % 12, last = new Date(Date.UTC(yy, mm + 1, 0)).getUTCDate(); return yy + '-' + pad(mm + 1) + '-' + pad(Math.min(+d.slice(8), last)); };
  const gap = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5), MON = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
  /* 01/03/2022, 1.3.22, 1 march 2022, 01032022 */
  function read(s) {
    s = String(s || '').trim().toLowerCase(); let m = /^(\d{1,2})[\s\/.\-]+(\d{1,2})[\s\/.\-]+(\d{4}|\d{2})$/.exec(s) || /^(\d{2})(\d{2})(\d{4})$/.exec(s), w = /^(\d{1,2})[\s\/.\-]*([a-z]{3})[a-z]*[\s\/.,\-]*(\d{4}|\d{2})$/.exec(s); if (w && MON.includes(w[2])) m = [0, w[1], MON.indexOf(w[2]) + 1, w[3]];
    if (!m) return ''; const y = +m[3] < 100 ? 2000 + +m[3] : +m[3], d = y + '-' + pad(m[2]) + '-' + pad(m[1]); return y >= 1950 && y <= 2060 && real(d) ? d : '';
  }
  const issued = s => { const d = read(s); return d && d <= today() ? d : ''; };
  /* the end of the 5 years that run today, and the one before it */
  const ends = d => { let k = 1; while (move(d, k * YEARS) < today()) k++; return { next: move(d, k * YEARS), last: k > 1 ? move(d, (k - 1) * YEARS) : '' }; };
  /* that last day went by less than 6 months ago: only he knows if the fee is paid */
  const unsure = d => { const e = ends(d); return e.last && move(e.last, 0, LATE) >= today() ? e.last : ''; };
  function state(x) {
    const left = gap(today(), x.next); if (left >= 0) return { k: left <= 7 ? 7 : left <= 30 ? 30 : left <= 90 ? 90 : 'ok', left, next: x.next };
    let m = 1; while (move(x.next, 0, m) < today()) m++; return m > LATE ? { k: 'over', left, next: x.next } : { k: 'late', left, next: x.next, months: m, more: m * 2, till: move(x.next, 0, LATE) };
  }
  const lics = () => Stock.book('lic').slice().sort((a, b) => (a.next < b.next ? -1 : 1)), lic = id => Stock.book('lic').filter(x => x.id === id)[0];
  function addLic(v) {
    const no = String(v.no || '').trim().slice(0, 80), date = issued(v.date); if (!/[a-z\d]{2}/i.test(no) || !date) return { ok: false }; const w = unsure(date), next = w && v.paid === 'no' ? w : ends(date).next;
    const { kept, r } = Stock.change(S => { const x = { id: 'L' + (S.nextLic = (S.nextLic || 0) + 1), no, date, next, paid: [] }; (S.lic = S.lic || []).push(x); return x.id; }); return { ok: true, kept, id: r };
  }
  const paidLic = id => { if (!lic(id)) return { ok: false }; return { ok: true, kept: change(S => { const x = S.lic.filter(q => q.id === id)[0]; x.paid.push({ upto: x.next, at: today() }); let k = 1; while (move(x.date, k * YEARS) <= x.next) k++; x.next = move(x.date, k * YEARS); }) }; };
  const dropLic = id => change(S => { S.lic = (S.lic || []).filter(x => x.id !== id); });
  /* told once at 90, once at 30, then every day from 7 days before until he says it is paid */
  const KEY = root.Keep ? root.Keep.key('chemist.lictold') : 'chemist.lictold', ls = { get: () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }, set: v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { } } };
  const mark = x => { const s = state(x); return s.k === 'ok' ? '' : s.k === 90 || s.k === 30 ? x.next + ':' + s.k : today(); };
  const Lic = { list: lics, get: lic, add: addLic, paid: paidLic, drop: dropLic, state, read, issued, unsure, ends, move, due: () => { const told = ls.get(); return lics().filter(x => mark(x) && told[x.id] !== mark(x)); }, told: () => { const o = {}; lics().forEach(x => { o[x.id] = mark(x); }); ls.set(o); } };

  /* ---- banned medicines. Only these 17 mixtures, with exactly this strength and form, say "On the banned list"; every other mark of the medicine list says "Check". A brand name alone never says banned:
     he compares with the strip and answers himself. The list of 2016 is not used alone. ---- */
  const B = [['Ammonium Chloride + Bromhexine + Dextromethorphan + Menthol', '100mg + 8mg + 10mg + 5mg per 5ml', 'Syrup', '2400', 2023], ['Ammonium Chloride + Bromhexine + Dextromethorphan + Menthol', '50mg + 4mg + 5mg + 2.5mg', 'Expectorant', '2400', 2023], ['Ammonium Chloride + Chlorpheniramine + Dextromethorphan + Guaifenesin', '100mg + 2.5mg + 5mg + 50mg per 5ml', 'Oral suspension', '2401', 2023],
    ['Ammonium Chloride + Chlorpheniramine + Dextromethorphan + Guaifenesin', '60mg + 2.5mg + 10mg + 50mg per 5ml', 'Syrup', '2401', 2023], ['Ammonium Chloride + Chlorpheniramine + Dextromethorphan + Guaifenesin', '60mg + 2mg + 5mg + 25mg per 5ml', 'Syrup', '2401', 2023], ['Dextromethorphan + Chlorpheniramine + Guaifenesin + Ammonium Chloride', '10mg + 2mg + 50mg + 60mg/5ml', 'Syrup', '2401', 2023], ['Bromhexine + Dextromethorphan + Ammonium Chloride', '4mg + 5mg + 50mg', 'Syrup', '2399', 2023],
    ['Bromhexine + Dextromethorphan + Ammonium Chloride', '8mg + 10mg + 100mg', 'Syrup', '2399', 2023], ['Chlorpheniramine + Ammonium Chloride + Sodium Citrate + Menthol', '4mg + 125mg + 55mg + 1mg per 5ml', 'Syrup', '2406', 2023], ['Chlorpheniramine + Codeine', '4mg + Phosphate 10mg/5ml', 'Syrup', '2398', 2023], ['Chlorpheniramine + Codeine + Menthol', '4mg + 10mg + 1.5mg per 5ml', 'Syrup', '2404', 2023], ['Salbutamol + Etofylline + Bromhexine', '', 'Tablet', '2407', 2023],
    ['Salbutamol + Etofylline + Bromhexine', '1mg + 50mg + 4mg per 5ml', 'Syrup', '2407', 2023], ['Amoxycillin + Cloxacillin + Lactobacillus + Serratiopeptidase', '250mg + 250mg + 60 million spores + 10mg', 'Capsule', '3081', 2026], ['Amoxycillin + Cloxacillin + Lactobacillus + Serratiopeptidase', '500mg + 250mg + 60 million spores + 10mg', 'Capsule', '3081', 2026], ['Phenobarbitone + Phenytoin', '30mg + 100mg', 'Tablet', '2405', 2023], ['Phenobarbitone + Phenytoin', '50mg + 100mg', 'Tablet', '2405', 2023]];
  const id3 = (a, b, c) => [a, b, c].map(n).join('|'), LISTED = new Map(B.map(x => [id3(x[0], x[1], x[2]), 'S.O. ' + x[3] + '(E), ' + x[4]]));
  const said = name => (Stock.book('ban')[0] || {})[n(name)] || '';
  /* { kind: 'listed' | 'check' | '', order, why, kids, salt, strength, form, known } */
  function look(name) { const m = Stock.med(name); if (!m) return { kind: '', known: false }; const o = LISTED.get(id3(m.salt, m.strength, m.form)), w = !o && Stock.whyHeld(name); return { kind: o ? 'listed' : w || Stock.held(name) ? 'check' : '', order: o || (w && w.order) || '', why: w || null, kids: Stock.notKids(name), salt: m.salt, strength: m.strength, form: m.form, known: true }; }
  /* what is in his stock now: one line for each medicine */
  function stock() {
    const seen = new Map(); Stock.list().forEach(x => { if (!(Stock.units(x) > 0)) return; const k = n(x.name); if (seen.has(k)) seen.get(k).items.push(x); else seen.set(k, Object.assign({ name: x.name, items: [x], said: said(x.name) }, look(x.name))); });
    const all = [...seen.values()], R = x => (x.said === 'yes' ? 0 : x.kind === 'listed' ? 1 : 2);
    return { list: all.filter(x => x.said !== 'no' && (x.kind || x.said === 'yes')).sort((a, b) => R(a) - R(b) || a.name.localeCompare(b.name)), no: all.filter(x => x.said === 'no'), unknown: all.filter(x => !x.known && !x.said) };
  }
  const Ban = { look, stock, said, say: (name, v) => change(S => { const o = one(S, 'ban'); if (v) o[n(name)] = v; else delete o[n(name)]; }), LISTED };
  Object.assign(root, { Insp, Lic, Ban }); if (typeof module !== 'undefined' && module.exports) module.exports = { Insp, Lic, Ban };
})(typeof window !== 'undefined' ? window : globalThis);
