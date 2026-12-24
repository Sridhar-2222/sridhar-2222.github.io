/* One spoken or typed line becomes a filled bill (owner, 23 Dec 2026, 10:14 AM: "enable a default model for the chemist to just speak out. Ascaryl expectorant, 1 bottle, 79 MRP, expiry 12/2027, and a default bill will be raised, and selecting batch number from the available purchase details").
   parse(text): the lines he said { said, name, qty, unit, mrp, exp, disc }. resolve(line, name, free): where it goes: { to: 'own' } from his purchases, { to: 'temp' } on the temporary bill, or { to: 'check', why } for him to look at.
   Voice typing writes names as they sound, so names are compared by sound. A name that is not sure is never chosen for him, and a batch is never guessed */
(function (root) {
  'use strict';
  const Stock = root.Stock, Sale = root.Sale, n = Stock.norm;
  const UNIT = 'bottles?|strips?|tablets?|tabs?|tablet|capsules?|caps?|tubes?|packs?|packets?|boxe?s?|pcs|pieces?|vials?|injections?|ampoules?|sachets?|nos?', LOOSE = /^(tab|cap)/i, NUM = '(\\d+(?:\\.\\d{1,2})?)';
  const FORM = /^(tab|tabs|tablet|tablets|cap|caps|capsule|capsules|syrup|syp|syrups|gel|cream|oint|ointment|inj|injection|drops|susp|suspension|mg|ml|mcg)$/i, FILL = /\b(and|next|then|also|the|each|for|please|add|give|medicine|date|is|of|with|one more|now|bill|make|price|rate)\b/gi;
  const two = v => (v < 10 ? '0' : '') + v;
  function parse(raw) {
    let s = String(raw || ''); if (root.Say && root.Say.indic(s)) s = root.Say.en(s); s = Stock._.digits(s.replace(/(\d),(?=\d{3}\b)/g, '$1')).replace(/\bm\s*\.?\s*r\s*\.?\s*p\b\.?/gi, 'mrp').replace(/\/-/g, ' ').replace(/\bper\s?cent\b|\bpercent(age)?\b/gi, '%').replace(/[;\n]+/g, ' , ');
    const put = (k, v) => ' \u0001' + k + ':' + v + '\u0002 ';
    /* expiry: 12/2027, 12 2027, 122027, December 2027, before or after the word */
    const my = '(?:(\\d{1,2})\\s*(?:[\\/\\-.]|\\bby\\b|\\bslash\\b|\\s)\\s*(20\\d\\d|\\d\\d)\\b|(\\d{2})(20\\d\\d)\\b|([a-z]{3,9})[.,]?\\s*(20\\d\\d|\\d\\d)\\b)', W = '(?:exp(?:iry|iring|ires|iration)?|expairy|expire|valid)\\b\\.?(?:\\s*(?:date|on|is|till|up ?to|by|of|in))*\\s*[:\\-]?\\s*', MON = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
    const date = (a, b, c, d, e, f) => { const m = a ? +a : c ? +c : MON.indexOf(String(e || '').slice(0, 3).toLowerCase()) + 1, y = +(b || d || f); return m >= 1 && m <= 12 ? (y < 100 ? 2000 + y : y) + '-' + two(m) : ''; };
    s = s.replace(new RegExp('\\b' + W + my, 'gi'), (x, ...a) => { const v = date(...a); return v ? put('e', v) : x; }).replace(new RegExp('\\b(\\d{1,2})\\s*[\\/\\-]\\s*(20\\d\\d)\\b(?:\\s*(?:is\\s*)?(?:exp\\w*))?', 'gi'), (x, a, b) => { const v = date(a, b); return v ? put('e', v) : x; }).replace(/\bexp(iry|ires)?\b\.?(\s*date)?/gi, ' ');
    /* MRP: "79 MRP" or "MRP 79" */
    for (let g = 0; g < 40; g++) { const m = /\bmrp\b/i.exec(s); if (!m) break; const a = s.slice(0, m.index), z = s.slice(m.index + 3), f = new RegExp('^\\s*(?:is|of|rs\\.?|₹|rupees|:|-)*\\s*' + NUM + '(?!\\d|\\.\\d|\\s*(?:%|(?:' + UNIT + ')\\b))\\s*(?:rs\\b\\.?|rupees?\\b)?', 'i').exec(z), b = new RegExp('(?:rs\\.?|₹)?\\s*' + NUM + '\\s*(?:rs\\.?|rupees?|₹)?\\s*$', 'i').exec(a); if (f) s = a + put('m', f[1]) + z.slice(f[0].length); else if (b) s = a.slice(0, b.index) + put('m', b[1]) + z; else s = a + ' ' + z; }
    s = s.replace(new RegExp('(?:\\b(?:discount|less)\\b)\\s*(?:is|of|:)?\\s*' + NUM + '\\s*%?|' + NUM + '\\s*%?\\s*(?:discount|off|less)\\b', 'gi'), (x, a, b) => put('d', a || b)).replace(new RegExp('(\\u0002[\\s,]*)' + NUM + '\\s*%', 'g'), (x, a, b) => a + put('d', b));
    s = s.replace(new RegExp('(?:\\brs\\b\\.?|₹)\\s*' + NUM + '|' + NUM + '\\s*(?:rs\\b\\.?|rupees?\\b|₹)', 'gi'), (x, a, b) => put('m', a || b));
    s = s.replace(new RegExp('\\b(?:qty|quantity)\\b\\s*[:\\-]?\\s*(\\d{1,4})\\b|\\b(\\d{1,4})\\s*(' + UNIT + ')\\b(?:\\s*of\\s*\\d+)?', 'gi'), (x, a, b, u) => put('q', (a || b) + '|' + (u ? (LOOSE.test(u) ? 'loose' : 'pack') : '')));
    /* pieces in the order he said them: a new name after a number starts the next line */
    const o = []; let c = null, first = false; const fresh = () => { c = { said: '', name: '' }; o.push(c); };
    s.split(/(\u0001[^\u0002]*\u0002)/).forEach(p => {
      const m = /^\u0001(\w+):(.*)\u0002$/.exec(p);
      if (m) { const k = { e: 'exp', m: 'mrp', d: 'disc', q: 'qty' }[m[1]]; if (!c) { fresh(); first = true; } else if (first && k === 'qty' && c.name && c.qty != null) fresh(); if (c[k] == null) { if (k === 'qty') { const q = m[2].split('|'); c.qty = +q[0]; if (q[1]) c.unit = q[1]; } else c[k] = k === 'exp' ? m[2] : +m[2]; } return; }
      p.split(',').forEach(q => { const w = q.replace(FILL, ' ').replace(/[^\w\s.\-+\/&%]/g, ' ').replace(/\s+/g, ' ').trim(); if (!w) return; if (!/[a-z]{2}/i.test(w)) { if (/^\d{1,4}$/.test(w) && c && c.name && c.qty == null) c.qty = +w; return; } if (!c || c.name) fresh(); c.name = w; });
    });
    o.forEach(x => { x.said = x.name; }); const l = o.filter(x => x.name); return { list: l, clear: l.length > 1 || l.some(x => x.mrp != null || x.exp || x.unit || x.disc != null) };
  }

  /* ---- names by sound ---- */
  const sound = w => { w = w.toLowerCase(); if (/^\d/.test(w)) return w; if (w.length < 3) return w; return w.replace(/ph/g, 'f').replace(/ck/g, 'k').replace(/sch|sh/g, 's').replace(/ch/g, 'c').replace(/th/g, 't').replace(/([dbkgj])h/g, '$1').replace(/c(?=[eiy])/g, 's').replace(/[cq]/g, 'k').replace(/x/g, 'ks').replace(/z/g, 's').replace(/w/g, 'v').replace(/[aeiouyh]/g, '').replace(/(.)\1+/g, '$1') || w[0]; };
  const cut = s => String(s).replace(/\(.*?\)/g, ' ').replace(/([a-z])(\d)/gi, '$1 $2').replace(/(\d)([a-z])/gi, '$1 $2').split(/[^a-z0-9.]+/i).filter(w => w && w !== '.'), toks = s => { const w = cut(s), k = w.filter((x, i) => !i || !FORM.test(x)); return k.map(sound); }, lead = s => (cut(s)[0] || '').toLowerCase();
  const far = (a, b) => { const d = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const q = d[j]; d[j] = Math.min(q + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } } return d[b.length]; };
  let idx = null, at = null;
  function index() { const l = Stock.brands(); if (idx && at === l.length) return idx; idx = new Map(); at = l.length; const seen = new Set(); l.forEach(x => { const k = n(x); if (seen.has(k)) return; seen.add(k); const q = toks(x); if (!q.length) return; const a = idx.get(q[0]) || []; a.push({ name: x, t: q, w: lead(x) }); idx.set(q[0], a); }); return idx; }
  /* 5 the same words, 4 his words are the start of the longer name, 2 a letter in the first word differs, 1 the first word only */
  function level(a, b) { const nums = l => l.filter(w => /^\d/.test(w)).join(' '), head = a[0] === b[0], close = !head && a[0].length > 3 && far(a[0], b[0]) === 1; if (!head && !close) return 0; if (nums(a) && nums(a) !== nums(b)) return 0; const rest = a.slice(1), inb = rest.every(w => b.slice(1).some(q => q === w || (w.length > 2 && q.startsWith(w)) || (q.length > 2 && w.startsWith(q)))); if (!inb) return head ? 1 : 0; return head ? (a.length === b.length && rest.every((w, i) => w === b[i + 1]) ? 5 : 4) : 2; }
  const own = () => [...new Map(Stock.list().filter(x => Sale.batches({ name: x.name, strength: x.strength }, '').length).map(x => [n(x.name), x.name])).values()].map(x => ({ name: x, t: toks(x), w: lead(x), own: true }));
  /* the sound is only the hard letters, so the whole word must look alike too: Ascaryl and Ascoril do, Sucral and Ascoril do not */
  const like = (a, x) => far(a, x.w) <= Math.max(1, Math.floor(Math.max(a.length, x.w.length) * 0.45));
  /* the names that fit what he said: { sure, name, own } or { list: up to 3 } */
  function names(said) {
    const a = toks(said), k = n(said), W = lead(said), rank = x => (like(W, x) ? level(a, x.t) : 0); if (!a.length) return { list: [] };
    const I = index(), mine = own().map(x => Object.assign(x, { v: rank(x) })).filter(x => x.v), M = new Set(mine.map(x => n(x.name))), all = []; (I.get(a[0]) || []).forEach(x => all.push(x)); if (a[0].length > 3) I.forEach((l, q) => { if (q !== a[0] && Math.abs(q.length - a[0].length) < 2 && far(q, a[0]) === 1) all.push(...l); });
    const bank = all.filter(x => !M.has(n(x.name))).map(x => ({ name: x.name, v: rank(x) })).filter(x => x.v), by = (x, y) => y.v - x.v || (n(y.name) === k) - (n(x.name) === k) || far(n(x.name), k) - far(n(y.name), k) || x.name.length - y.name.length; mine.sort(by); bank.sort(by);
    const full = l => l.filter(x => x.v === 5), kin = l => l.filter(x => x.v === 4), one = l => { const f = full(l); return f.length === 1 ? f[0] : f.length && n(f[0].name) === k ? f[0] : null; };
    const F = one(mine); if (F && !kin(mine).length && (n(F.name) === k || !full(bank).some(x => n(x.name) === k))) return { sure: true, name: F.name, own: true };
    const G = one(bank); if (!full(mine).length && !kin(mine).length && G && !kin(bank).length) return { sure: true, name: G.name };
    if (!mine.some(x => x.v > 1) && G && a.length > 1 && true) return { sure: true, name: G.name };
    const l = []; [full(mine), kin(mine), full(bank).slice(0, 2), mine.filter(x => x.v === 2), kin(bank), bank.filter(x => x.v === 2), mine.filter(x => x.v === 1), bank.filter(x => x.v === 1)].forEach(g => g.forEach(x => { if (l.length < 3 && !l.some(q => n(q.name) === n(x.name))) l.push(x); })); return { list: l };
  }

  /* ---- where the line goes. free(x) = what is still free in a batch ---- */
  function resolve(it, name, free) {
    const x = Object.assign({ qty: 1 }, it.qty == null ? {} : { qty: it.qty }), disc = it.disc != null && it.disc >= 0 && it.disc <= 20 ? it.disc : 0; let N = name;
    if (!N) {
      let g = names(it.name); const m = /^(.*\D)\s+(\d{1,3})$/.exec(it.name); /* "dolo 650 2": the last number is how many */
      if (!g.sure && it.qty == null && m) { const q = names(m[1]); if (q.sure || !g.list.length) { g = q; x.qty = +m[2]; it = Object.assign({}, it, { name: m[1], qty: x.qty }); } }
      if (!g.sure) { const f = g.list.filter(q => q.own && q.v >= 4 && match(q.name, it).length); if ((it.mrp != null || it.exp) && f.length === 1 && g.list.filter(q => q.own && q.v >= 4).length === 1) return own1(f[0].name); return { to: 'check', why: 'name', names: g.list.map(q => q.name), it }; } N = g.name;
    }
    if (it.disc != null && !disc && it.disc !== 0) return { to: 'check', why: 'disc', name: N, it };
    if (Sale.batches(near(N), '').length) return own1(N);
    const w = (q => (q && !q.ask ? q : null))(Stock.price(N)), pack = w ? w.pack : '', mrp = it.mrp != null ? it.mrp : w ? w.mrp : null, unit = it.unit || 'pack', per = Stock.per({ pack }); const h = { name: N, qty: x.qty, unit, hand: { batch: '', exp: it.exp || '', mrp, disc, pack: unit === 'loose' ? pack : it.mrp == null && w ? w.pack : '', ...(it.mrp == null && w ? { list: true } : {}) } };
    if (it.exp && Stock.state(it.exp) === 'expired') return { to: 'check', why: 'expired', name: N, it, line: h }; if (mrp == null || !(mrp > 0) || (unit === 'loose' && !per)) return { to: 'check', why: 'fill', name: N, it, line: h }; return { to: 'temp', line: h };
    function own1(name) {
      const s = near(name), B = Sale.batches(s, ''), M = match(name, it), per = Stock.per(B[0]), unit = it.unit === 'loose' && per ? 'loose' : 'pack', need = q => x.qty * (unit === 'loose' ? 1 : Stock.per(q) || 1); if (it.unit === 'loose' && !per) return { to: 'check', why: 'stock', name, it };
      const line = { name: s.name, strength: s.strength || '', qty: x.qty, unit, disc, mk: true };
      if (it.mrp == null && !it.exp) return free(B[0]) >= need(B[0]) ? { to: 'own', line } : B.reduce((a, q) => a + free(q), 0) >= need(B[0]) ? { to: 'check', why: 'next', name, it } : { to: 'check', why: 'stock', name, it };
      if (!M.length) return { to: 'check', why: 'batch', name, it }; const p = M.filter(q => free(q) >= need(q))[0]; return p ? { to: 'own', line: Object.assign(line, { pick: p.id }) } : { to: 'check', why: B.reduce((a, q) => a + free(q), 0) >= need(M[0]) ? 'next' : 'stock', name, it };
    }
  }
  const near = name => { const x = Stock.list().filter(q => n(q.name) === n(name) && Sale.batches({ name: q.name, strength: q.strength }, '').length)[0]; return x ? { name: x.name, strength: x.strength } : { name, strength: '' }; };
  /* his batches with the MRP and the expiry he said, the earliest expiry first. 79 fits 79.00 and 78.60, as people say it */
  const match = (name, it) => Sale.batches(near(name), '').filter(q => (it.mrp == null || (+q.mrp > 0 && (Number.isInteger(it.mrp) ? Math.abs(q.mrp - it.mrp) < 1 : Math.abs(q.mrp - it.mrp) < 0.011))) && (!it.exp || q.exp === it.exp));
  root.Spoken = { parse, names, resolve, match, sound }; if (typeof module !== 'undefined' && module.exports) module.exports = root.Spoken;
})(typeof window !== 'undefined' ? window : globalThis);
