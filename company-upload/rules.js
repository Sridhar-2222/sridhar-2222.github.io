/* Rules shared by the page and its tests. No page code here.
   Uploaded text is only ever compared, never run or trusted. */
(function (root) {
const TYPES = {
  med: { name: 'Medicine', fields: [
    ['name', 'Brand', 1], ['salts', 'Salts', 1], ['strength', 'Strength', 0], ['form', 'Form', 0],
    ['pack', 'Pack', 1], ['rate', 'Rate', 0], ['mrp', 'MRP', 0], ['company', 'Company', 0]] },
  sur: { name: 'Surgical', fields: [
    ['name', 'Product', 1], ['size', 'Size', 0], ['kind', 'Type', 0], ['pack', 'Pack', 1],
    ['rate', 'Rate', 0], ['mrp', 'MRP', 0], ['company', 'Company', 0]] },
  baby: { name: 'Baby food', fields: [
    ['name', 'Product', 1], ['age', 'Age or stage', 0], ['pack', 'Pack', 1],
    ['rate', 'Rate', 0], ['mrp', 'MRP', 0], ['company', 'Company', 0]] },
  oth: { name: 'Other', fields: [
    ['name', 'Product', 1], ['kind', 'Type', 0], ['pack', 'Pack', 0],
    ['rate', 'Rate', 0], ['mrp', 'MRP', 0], ['company', 'Company', 0]] }
};
// Words companies write at the top of a column. Earlier words are stronger.
const HEAD = {
  name: ['brand name', 'brand', 'product name', 'name of product', 'name of the product', 'item name', 'medicine name', 'product', 'item', 'items', 'particulars', 'article', 'item description', 'product description', 'description', 'name'],
  salts: ['composition', 'compositions', 'salt', 'salts', 'salt name', 'generic name', 'generic', 'ingredients', 'ingredient', 'molecule', 'molecules', 'contents', 'content', 'formula'],
  strength: ['strength', 'dose', 'dosage', 'potency', 'power'],
  form: ['dosage form', 'form', 'product form'],
  pack: ['pack size', 'packing', 'pack', 'packaging', 'packing size', 'pkg', 'net weight', 'net wt', 'net qty', 'net quantity', 'weight', 'pcs per box', 'unit', 'uom', 'qty'],
  rate: ['ptr', 'net rate', 'rate', 'trade price', 'price to retailer', 'dealer price', 'billing rate', 'pts', 'price'],
  mrp: ['mrp', 'm r p', 'max retail price', 'maximum retail price', 'retail price'],
  size: ['size', 'sizes', 'gauge', 'dimension', 'dimensions', 'length'],
  kind: ['type', 'material', 'variety', 'category', 'group', 'segment', 'kind'],
  age: ['age', 'stage', 'age group', 'age or stage', 'suitable for', 'recommended age', 'months'],
  company: ['company', 'company name', 'manufacturer', 'mfg by', 'mfg', 'mfr', 'maker', 'marketed by', 'mkt by', 'division']
};
const str = v => v == null ? '' : String(v).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g, '').replace(/\s+/g, ' ').trim();
const nhead = v => str(v).toLowerCase().replace(/m\.\s*r\.\s*p\.?/g, 'mrp').replace(/\(.*?\)/g, ' ').replace(/[^a-z0-9 ]+/g, ' ')
  .replace(/\b(rs|inr|in|per|of|the|no)\b/g, ' ').replace(/\s+/g, ' ').trim();
const HEADN = {}; for (const f in HEAD) HEADN[f] = HEAD[f].map(nhead);

function headScore(field, h) {
  h = nhead(h); if (!h) return 0;
  const L = HEADN[field]; let i = L.indexOf(h);
  if (i >= 0) return 100 - i;
  for (i = 0; i < L.length; i++) if ((' ' + h + ' ').includes(' ' + L[i] + ' ') && L[i].length > 2) return 50 - i;
  return 0;
}
// Which row holds the column names? Real lists often start with an address.
function findHeader(rows) {
  let best = -1, bs = 0;
  for (let r = 0; r < Math.min(rows.length, 25); r++) {
    const used = {}; let s = 0;
    for (const c of rows[r]) { if (str(c).length > 40) continue;
      for (const f in HEAD) if (!used[f] && headScore(f, c) >= 60) { used[f] = 1; s++; break; } }
    if (s > bs) { bs = s; best = r; }
  }
  return bs >= 2 ? best : -1;
}
function mapColumns(type, head) {
  const c = [], map = {}, used = {};
  for (const [f] of TYPES[type].fields) head.forEach((h, i) => { const s = headScore(f, h); if (s) c.push([s, f, i]); });
  c.sort((a, b) => b[0] - a[0]);
  for (const [, f, i] of c) if (map[f] == null && !used[i]) { map[f] = i; used[i] = 1; }
  return map;
}
const RX = {
  med: /\b(tab|tabs|tablets?|caps?|capsules?|syr|syrup|susp|suspension|inj|injection|ointment|oint|vial|ampoule|softgel|sachet)\b|\d\s*(mg|mcg|iu)\b/i,
  sur: /\b(gloves?|gauze|bandages?|syringes?|needles?|catheters?|cannulas?|sutures?|cotton wool|cotton roll|absorbent cotton|face mask|masks?|surgical|iv set|infusion set|drapes?|gowns?|plaster|scalpel|blades?|dressings?|urine bag|foley|ryles|sterile|thermometer|nebuli[sz]er|crepe|pop)\b/i,
  baby: /\b(baby|babies|infants?|toddlers?|weaning|follow ?up formula|infant formula|cereals?|porridge|rusks?|puree|stage [1-4]|\d+\s*(to|-|–)?\s*\d*\s*(\+ ?)?months?)\b/i
};
function detectRow(text) {
  const h = ['med', 'sur', 'baby'].filter(t => RX[t].test(text));
  if (h.includes('sur') && h.includes('med') && !/\d\s*(mg|mcg|iu)\b/i.test(text)) return 'sur';
  return h.length === 1 ? h[0] : h.includes('baby') && !h.includes('sur') && !/\b(tab|tablets?|caps?|capsules?|syrup|drops|inj)\b/i.test(text) ? 'baby' : h[0] || '';
}
function detectType(head, body) {
  const n = { med: 0, sur: 0, baby: 0 };
  const R = body.slice(0, 200);
  for (const r of R) { const t = detectRow(r.map(str).join(' ')); if (t) n[t]++; }
  const s = {}; for (const t in n) s[t] = R.length ? n[t] / R.length : 0;
  if (head.some(h => headScore('salts', h) >= 60)) s.med += .3;
  if (head.some(h => headScore('age', h) >= 60)) s.baby += .3;
  const [t, v] = Object.entries(s).sort((a, b) => b[1] - a[1])[0];
  return v >= .3 ? t : 'oth';
}
// One sheet in: rows of cells. Out: the list a person can check.
function readSheet(name, rows) {
  rows = rows.map(r => r.map(str)).filter(r => r.some(Boolean));
  const w = Math.max(0, ...rows.map(r => r.length));
  rows.forEach(r => { while (r.length < w) r.push(''); });
  const hr = findHeader(rows);
  const top = hr > 0 ? rows.slice(0, hr).map(r => r.filter(Boolean).join(' ')) : [];
  let head = hr >= 0 ? rows[hr] : Array.from({ length: w }, (_, i) => 'Column ' + (i + 1));
  head = head.map((h, i) => h || 'Column ' + (i + 1));
  const body = hr >= 0 ? rows.slice(hr + 1) : rows;
  const type = detectType(head, body);
  return { name: str(name), head, body, top, type, map: mapColumns(type, head), noHead: hr < 0 };
}
const money = v => { const m = str(v).replace(/,/g, '').match(/^(?:rs\.?|inr|₹)?\s*(\d+(?:\.\d+)?)\s*(?:\/-?|rs\.?|only)?$/i); return m ? +(+m[1]).toFixed(2) : null; };

// Sheet + map -> products. Nothing is dropped: other columns go to x, heading rows are counted.
function toProducts(sh) {
  const F = TYPES[sh.type].fields.map(f => f[0]), used = new Set(F.map(f => sh.map[f]).filter(i => i != null));
  const out = [], heads = []; let group = '';
  for (const r of sh.body) {
    const filled = r.filter(Boolean);
    if (sh.head.length > 2 && filled.length === 1 && !/\d/.test(filled[0]) && filled[0].length < 40) { group = filled[0]; heads.push(group); continue; }
    if (sh.map.name != null && nhead(r[sh.map.name]) === nhead(sh.head[sh.map.name])) continue; // column names repeated on a new page
    const p = { n: out.length + 1, t: sh.type, x: {} };
    for (const f of F) if (sh.map[f] != null && r[sh.map[f]]) p[f] = r[sh.map[f]];
    r.forEach((v, i) => { if (v && !used.has(i)) { let k = sh.head[i]; while (p.x[k] != null) k += ' '; p.x[k] = v; } });
    if (group) p.g = group;
    if (sh.type === 'oth' && sh.other && !p.kind) p.kind = sh.other;
    out.push(p);
  }
  return { list: out, heads };
}

/* ---------- medicine checks ---------- */
const SALTTAIL = /\s+(hydrochloride|hcl|dihydrochloride|hydrobromide|hbr|sodium|potassium|calcium|maleate|fumarate|besylate|besilate|tartrate|bitartrate|succinate|phosphate|sulphate|sulfate|mesylate|acetate|trihydrate|dihydrate|monohydrate|anhydrous|magnesium|dihydrogen|proxetil|axetil|disodium|bromide|citrate|nitrate)$/;
const KEEPFIRST = /^(sodium|potassium|calcium|ammonium|magnesium|zinc|ferrous|ferric|aluminium|aluminum|disodium|copper|lithium|silver|barium|selenium|chromium|manganese|benzalkonium|ipratropium|tiotropium|glycopyrronium|cetrimonium|pancuronium)\b/;
let SYN = {};
function salt(s) {
  s = str(s).toLowerCase().replace(/^each .*?contains?:?/, ' ').replace(/\b(eq|equivalent|equiv)\b.*$/, ' ').replace(/\[.*?\]|\(.*?\)/g, ' ')
    .replace(/\d+(\.\d+)?\s*(mg|mcg|µg|gm|g|ml|iu|i\.u\.|%|w\/w|w\/v|million|billion|lakh|units?|cfu)?(\s*\/\s*\d*\s*(ml|g|gm))?(?![a-z0-9])/g, m => /^\d+$/.test(m) ? m : ' ')
    .replace(/\b(ip|bp|usp|i\.p\.|b\.p\.|as|sr|er|xr|q\.?s\.?|tablets?|capsules?|syrup)\b/g, ' ').replace(/[^a-z0-9\- ]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!/^(vitamin|coenzyme|omega|b)\b/.test(s)) s = s.replace(/\b\d+(\.\d+)?\b/g, ' ').replace(/\s+/g, ' ').trim();
  if (SYN[s]) return SYN[s];
  if (!KEEPFIRST.test(s)) { let p; do { p = s; s = s.replace(SALTTAIL, ''); if (SYN[s]) return SYN[s]; } while (p !== s); }
  return s;
}
const splitSalts = s => str(s).replace(/(\d),(?=\d{2,3}\b)/g, '$1').split(/\s*(?:\+|&|;|,|\band\b|\bwith\b|\s\/\s)\s*/i).map(salt).filter(Boolean);
const saltKey = s => [...new Set(splitSalts(s))].sort().join('+');
const nbrand = s => str(s).toLowerCase().replace(/\b(tablets?|tabs?|capsules?|caps?|syrup|injection|inj|suspension|cream|gel|ointment|drops?|mg|ml|soft|dt)\b/g, ' ').replace(/(\d)\s*(mg|ml|mcg)\b/g, '$1').replace(/[^a-z0-9]+/g, '');
const nmaker = s => str(s).toLowerCase().replace(/\b(pharmaceuticals?|pharma|laborator(y|ies)|labs?|limited|ltd|pvt|private|india|healthcare|life ?sciences?|industries|company|co|the|remedies|drugs?)\b/g, ' ').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const sameMaker = (a, b) => { a = nmaker(a); b = nmaker(b); return !!a && !!b && a.split(' ')[0] === b.split(' ')[0]; };
const STR = /\d+(?:\.\d+)?\s*(?:mg|mcg|µg|gm|g|iu|i\.u\.|%|million|billion|lakh)(?:\s*\/\s*\d*\s*(?:ml|g))?(?![a-z])/gi;
const FORMS = [['Tablet', /\btab(let)?s?\b|\bdt\b|\bmd\b/i], ['Capsule', /\bcap(sule)?s?\b|\bsoft ?gel/i], ['Injection', /\binj(ection)?s?\b|\bvials?\b|\bamp(oule)?s?\b/i],
  ['Syrup', /\bsyr(up)?s?\b|\bsusp(ension)?s?\b|\bdry syrup\b|\boral liquid\b|\bexpectorant\b/i], ['Drops', /\bdrops?\b/i], ['Cream', /\bcreams?\b/i], ['Ointment', /\boint(ment)?s?\b/i], ['Gel', /\bgels?\b/i],
  ['Lotion', /\blotions?\b/i], ['Powder', /\bpowders?\b|\bsachets?\b|\bgranules\b/i], ['Spray', /\bsprays?\b/i], ['Inhaler', /\binhalers?\b|\brespules?\b|\brotacaps?\b/i], ['Soap', /\bsoaps?\b/i], ['Shampoo', /\bshampoos?\b/i], ['Suppository', /\bsuppositor/i]];
const findForm = p => { for (const t of [p.form, p.name, p.pack, p.g, p.salts]) for (const [n, r] of FORMS) if (t && r.test(t)) return n; return ''; };
const findStrength = p => { if (p.strength) return p.strength; for (const t of [p.salts, p.name]) { const m = str(t).replace(/(\d),(?=\d{2,3}\b)/g, '$1').match(STR); if (m) return m.join(' + '); } const m = str(p.name).match(/(?:^|[\s\-])(\d+(?:\.\d+)?)\b/); return m ? m[1] + ' (from the name)' : ''; };

// Held names travel as number codes, so the public check list does not spell them out.
const code53 = s => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return 4294967296 * (2097151 & b) + (a >>> 0); };
let REF = { syn: {}, salts: {}, bans: [], single: {}, brands: [] }, HELD = new Set(), BR = new Map(), BANS = new Map(), SALTS = [];
function setRef(r) {
  REF = r; SYN = r.syn; HELD = new Set(r.heldcodes || (r.held || []).map(code53)); BR = new Map(); BANS = new Map();
  for (const [name, m, k] of r.brands) { const b = nbrand(name); if (!BR.has(b)) BR.set(b, []); BR.get(b).push([name, r.makers[m], r.keys[k]]); }
  for (const b of r.bans) { if (!BANS.has(b[0])) BANS.set(b[0], []); BANS.get(b[0]).push(b); }
  SALTS = Object.keys(r.salts);
}
function dist(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const c = [i]; let lo = i;
    for (let j = 1; j <= b.length; j++) { c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); if (c[j] < lo) lo = c[j]; }
    if (lo > max) return max + 1; p = c; }
  return p[b.length];
}
const nearest = s => { let b = '', d = 3; if (s.length < 5) return ''; for (const k of SALTS) { const x = dist(s, k, 2); if (x < d) { d = x; b = k; if (d === 1) break; } } return b; };

// The mixes and single medicines on our ban lists. 2023 and 2026 lists are official copies; 2018 and 2024 were read from news, so they are only a doubt.
function banCheck(p) {
  const key = saltKey(p.salts), S = key.split('+'), st = findStrength(p), n = (str(st).match(/\d+(\.\d+)?/g) || []).map(Number), form = findForm(p), nm = str(p.name + ' ' + (p.form || '')).toLowerCase();
  if (key === 'clavulanic acid+amoxicillin' || key === 'amoxicillin+clavulanic acid') {
    if (!n.length) return ['doubt', 'Amoxicillin + clavulanic acid: write the strength, one strength is banned'];
    return n.includes(250) && n.includes(62.5) ? ['doubt', 'This strength is on the 2018 ban list'] : null;
  }
  if (key === 'nimesulide') {
    if (n.some(v => v > 100)) return ['ban', 'Nimesulide above 100 mg is banned'];
    return n.includes(100) && form === 'Tablet' ? null : ['doubt', 'Nimesulide: strength or form needs a check'];
  }
  if (key === 'nimesulide+paracetamol') return n.some(v => v === 200) || /\b(dt|dispersible|md)\b/.test(nm) ? ['ban', 'Banned mix (2023 list)'] : ['doubt', 'Nimesulide + paracetamol: some forms are banned'];
  const H = BANS.get(key);
  if (H) { const o = H.find(h => h[1] === 'ban'); const h = o || H[0]; return [h[1], h[1] === 'ban' ? 'Banned mix (' + h[2] + ' list)' : h[2] === 'unapproved' ? 'Looks like a mix on the unapproved list' : 'Looks like a mix on the ' + h[2] + ' ban list']; }
  for (const s of S) if (REF.single[s]) return REF.single[s];
  return null;
}
/* Rule check of one list. who: 'company' or 'distributor'. Result per product: s = ok | doubt | ban | have, why = [words], note = [words] */
function check(list, who, by) {
  const seen = new Map();
  return list.map(p => {
    const why = [], note = []; let s = 'ok', form = '', st = '', sched = '';
    const doubt = w => { why.push(w); if (s === 'ok') s = 'doubt'; };
    const F = Object.fromEntries(TYPES[p.t].fields.map(f => [f[0], f]));
    const all = Object.values({ ...p, x: '' }).join(' ') + ' ' + Object.values(p.x || {}).join(' ');
    for (const f in F) if (F[f][2] && !p[f]) doubt(F[f][1] + (f === 'salts' ? ' not written' : ' not written'));
    if (p.t === 'med') {
      form = findForm(p); st = findStrength(p);
      if (p.salts && !st) doubt('Strength not written');
      if (!form) doubt('Tablet, syrup or other form not written');
      if (p.salts) {
        const S = splitSalts(p.salts);
        for (const x of S) if (REF.salts[x] == null) { const g = nearest(x); doubt(g ? `Salt “${x}” is not in our list. Is it ${g}?` : `Salt “${x}” is not in our list`); }
        const L = S.map(x => REF.salts[x]); sched = L.includes('X') ? 'X' : L.includes('H1') ? 'H1' : L.includes('H') ? 'H' : '';
        const b = banCheck(p); if (b) { why.unshift(b[1]); s = b[0] === 'ban' ? 'ban' : 'doubt'; }
      } else if (detectRow(all) && detectRow(all) !== 'med') doubt('Looks like ' + TYPES[detectRow(all)].name.toLowerCase() + ', not a medicine');
      if (p.name && s !== 'ban' && HELD.has(code53(nbrand(p.name)))) doubt('This brand name is held back or doubtful in our list');
      const M = BR.get(nbrand(p.name || ''));
      if (p.name && M && s !== 'ban') {
        const mk = p.company || (who === 'company' ? by : ''), k = saltKey(p.salts || '');
        const same = mk ? M.find(m => sameMaker(m[1], mk)) : null;
        if (same && k && same[2] !== k) doubt('We have this brand with other salts: ' + same[2].replace(/\+/g, ' + '));
        else if (same && s === 'ok') { s = 'have'; why.push('Already in the main list, same company'); }
        else if (!mk) { note.push('A brand with this name is in the main list (' + M[0][1] + ')'); }
        else if (!same) doubt('This brand name is in the main list under ' + M[0][1]);
      }
    } else if (/\d\s*(mg|mcg)\b/i.test(all) && /\b(tab|tablets?|caps?|capsules?|inj|injection|syrup)\b/i.test(all)) doubt('Looks like a medicine. Please send it in a medicine list');
    const m = money(p.mrp), r = money(p.rate);
    if (!p.mrp) note.push('MRP not given'); else if (m == null) note.push('MRP is not a clear number: ' + p.mrp.slice(0, 30)); else if (m <= 0 || m > 500000) doubt('MRP looks wrong: ' + m);
    if (p.rate && r == null) note.push('Rate is not a clear number: ' + p.rate.slice(0, 30));
    if (m && r && r > m) doubt(`Rate ${r} is more than MRP ${m}`);
    const k = [nbrand(p.name || '') || str(p.name), saltKey(p.salts || ''), p.strength, form, p.size, p.kind, p.age, p.pack].map(v => str(v).toLowerCase()).join('|');
    if (p.name) { if (seen.has(k)) doubt('Same as product ' + seen.get(k)); else seen.set(k, p.n); }
    const o = { s, why: [...why], note };
    if (form) o.form = form; if (st) o.st = st; if (sched) o.sched = sched; if (m != null) o.m = m; if (r != null) o.r = r;
    return o;
  });
}
const csvCell = v => { v = str(v); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
const api = { TYPES, str, readSheet, mapColumns, detectType, detectRow, toProducts, check, setRef, saltKey, splitSalts, salt, nbrand, money, csvCell, code53, setSyn: s => { SYN = s; }, brandHits: (q, lim) => { const q0 = q; q = nbrand(q); const o = []; if (q.length < 3) return o; for (const [k, v] of BR) if (k.startsWith(q)) { for (const b of v) { o.push(b); if (o.length >= lim) return o; } } const sk = saltKey(q0); if (!o.length && sk.length > 3) for (const v of BR.values()) for (const b of v) if (b[2] === sk) { o.push(b); if (o.length >= lim) return o; } return o; } };
if (typeof module !== 'undefined') module.exports = api; else root.CU = api;
})(this);
