/* Reads a photo on the phone itself (Tesseract, files in ocr/). The photo is never sent anywhere.
   Reader.read(file, onProgress 0..1) -> {lines, rows, good}
   lines and rows: [{text, h, words: [{t, x0, x1, h, c}]}]; rows run across the whole photo; good = clear words */
(function (root) {
  'use strict';
  let worker = null, tell = null;
  const url = p => new URL(p, document.baseURI).href;
  const script = src => new Promise((ok, no) => { const e = document.createElement('script'); e.src = src; e.onload = ok; e.onerror = () => no(new Error('load ' + src)); document.head.appendChild(e); });
  const within = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('slow')), ms))]);
  function start() {
    if (!worker) worker = (async () => {
      if (!root.Tesseract) await script('ocr/tesseract.min.js');
      const o = { workerPath: url('ocr/w.js'), corePath: url('ocr'), langPath: url('ocr'), workerBlobURL: false, cacheMethod: 'none', gzip: true, logger: m => { if (tell && m.status === 'recognizing text') tell(m.progress); } };
      return within(root.Tesseract.createWorker('eng', 1, o), 120000);
    })().catch(e => { worker = null; throw e; });
    return worker;
  }
  async function open(file) {
    try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) {
      const u = URL.createObjectURL(file);
      try { return await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('photo')); i.src = u; }); } finally { setTimeout(() => URL.revokeObjectURL(u), 5000); }
    }
  }
  /* plain: grey with the light stretched, good for paper and boxes.
     even:  every spot compared with the spots around it, good for shiny foil and shadows.
     ink:   the same on the green part of the picture, softened, good for purple, blue or black printed batch and price on foil */
  function prepare(img, turn, max, how) {
    const W = img.naturalWidth || img.width, H = img.naturalHeight || img.height, k = Math.min(max / Math.max(W, H), Math.max(1, 1100 / Math.max(W, H)));
    const w = Math.round(W * k), h = Math.round(H * k), c = document.createElement('canvas'); c.width = turn % 180 ? h : w; c.height = turn % 180 ? w : h;
    const g = c.getContext('2d', { willReadFrequently: true }); g.translate(c.width / 2, c.height / 2); g.rotate(turn * Math.PI / 180); if (how === 'ink' && 'filter' in g) g.filter = 'blur(1.2px)';
    g.drawImage(img, -w / 2, -h / 2, w, h); g.setTransform(1, 0, 0, 1, 0, 0); return tone(c, g, how, Math.round(max / 45));
  }
  /* one part of the photo, close up: box is in shares of the turned photo, tilt straightens it, tall = wanted height of the letters */
  function part(img, turn, box, tilt, zoom, how, r, soft) {
    const W = img.naturalWidth || img.width, H = img.naturalHeight || img.height, tw = turn % 180 ? H : W, th = turn % 180 ? W : H, c = document.createElement('canvas');
    let k = zoom, bw = (box.x1 - box.x0) * tw, bh = (box.y1 - box.y0) * th; k = Math.min(k, 2400 / Math.max(bw, bh), Math.sqrt(1.5e6 / (bw * bh))); c.width = Math.max(40, Math.round(bw * k)); c.height = Math.max(40, Math.round(bh * k));
    const g = c.getContext('2d', { willReadFrequently: true }); if (soft && 'filter' in g) g.filter = 'blur(' + soft + 'px)';
    g.translate(c.width / 2, c.height / 2); g.rotate(-tilt); g.scale(k, k); g.translate(tw / 2 - (box.x0 + box.x1) / 2 * tw, th / 2 - (box.y0 + box.y1) / 2 * th); g.rotate(turn * Math.PI / 180); g.drawImage(img, -W / 2, -H / 2, W, H); g.setTransform(1, 0, 0, 1, 0, 0);
    return tone(c, g, how, r);
  }
  /* how much the lines of this part lean: the turn at which dark rows and light rows are furthest apart */
  function lean(img, turn, box, zoom) {
    let top = 0, at = 0; const score = d => { const c = part(img, turn, box, d * Math.PI / 180, zoom, 'ink', 16, 1), w = c.width, h = c.height, p = c.getContext('2d').getImageData(0, 0, w, h).data; let v = 0, was = 0;
      for (let y = Math.round(h * .1); y < h * .9; y++) { let n = 0; for (let x = Math.round(w * .1); x < w * .9; x++) if (p[(y * w + x) * 4] < 150) n++; v += (n - was) * (n - was); was = n; } return v; };
    for (let d = -14; d <= 14; d += 2) { const v = score(d); if (v > top) { top = v; at = d; } } [at - 1, at + 1].forEach(d => { const v = score(d); if (v > top) { top = v; at = d; } });
    return at * Math.PI / 180;
  }
  function tone(c, g, how, r) {
    const cw = c.width, ch = c.height, d = g.getImageData(0, 0, cw, ch), p = d.data, n = cw * ch, v = new Uint8ClampedArray(n);
    for (let i = 0; i < n; i++) v[i] = how === 'ink' ? p[i * 4 + 1] : (p[i * 4] * 77 + p[i * 4 + 1] * 150 + p[i * 4 + 2] * 29) >> 8;
    if (how === 'plain') {
      const hist = new Uint32Array(256); for (let i = 0; i < n; i++) hist[v[i]]++;
      let lo = 0, hi = 255, a = 0; while ((a += hist[lo]) < n * 0.01) lo++; a = 0; while ((a += hist[hi]) < n * 0.01) hi--;
      const s = 255 / Math.max(30, hi - lo); for (let i = 0; i < n; i++) p[i * 4] = p[i * 4 + 1] = p[i * 4 + 2] = Math.max(0, Math.min(255, (v[i] - lo) * s));
    } else {
      const S = new Float64Array((cw + 1) * (ch + 1)), at = (x, y) => S[y * (cw + 1) + x];
      for (let y = 0; y < ch; y++) { let a = 0; for (let x = 0; x < cw; x++) { a += v[y * cw + x]; S[(y + 1) * (cw + 1) + x + 1] = S[y * (cw + 1) + x + 1] + a; } }
      for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const x0 = Math.max(0, x - r), x1 = Math.min(cw, x + r), y0 = Math.max(0, y - r), y1 = Math.min(ch, y + r), i = y * cw + x, m = (at(x1, y1) - at(x1, y0) - at(x0, y1) + at(x0, y0)) / ((x1 - x0) * (y1 - y0)); p[i * 4] = p[i * 4 + 1] = p[i * 4 + 2] = Math.min(255, v[i] / Math.max(m, 12) * 205); }
    }
    g.putImageData(d, 0, 0); return c;
  }
  async function pass(w, canvas, mode) {
    await w.setParameters({ tessedit_pageseg_mode: mode, preserve_interword_spaces: '1' });
    const r = (await within(w.recognize(canvas), 120000)).data, lines = [];
    (r.lines || []).forEach(l => {
      const ws = l.words.filter(x => (x.confidence > 30 || /(0\d|1[0-2])[\/1lI|]20\d\d/.test(x.text)) && /[a-z0-9]/i.test(x.text)).map(x => ({ t: x.text.trim(), x0: x.bbox.x0, x1: x.bbox.x1, y0: x.bbox.y0, y1: x.bbox.y1, h: x.bbox.y1 - x.bbox.y0, c: x.confidence }));
      if (ws.length) lines.push(ws);
    });
    return lines;
  }
  const hit = (a, b) => { const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0); return w > 0 && h > 0 && w * h > 0.3 * Math.min((a.x1 - a.x0) * a.h, (b.x1 - b.x0) * b.h); };
  const line = ws => ({ text: ws.map(x => x.t).join(' '), h: Math.max.apply(null, ws.map(x => x.h)), y: Math.min.apply(null, ws.map(x => x.y0)), words: ws });
  /* second look: add only the words the first look missed */
  function merge(a, b) { const seen = a.flat(); return a.concat(b.map(l => l.filter(w => !seen.some(s => hit(s, w)))).filter(l => l.length)); }
  function page(lines) {
    const ls = lines.map(line).sort((a, b) => a.y - b.y);
    return { lines: ls, rows: rows(lines.flat()), good: lines.flat().filter(x => x.c > 60 && x.t.length > 2).length };
  }
  /* straight rows across the whole photo, for lists and bills: find the tilt that puts the most words level with each other */
  function rows(ws) {
    if (ws.length < 6) return [];
    const mid = ws.map(x => x.h).sort((a, b) => a - b)[ws.length >> 1]; let best = null;
    for (let k = -35; k <= 35; k++) {
      const s = k * 0.004, v = ws.map(w => ({ w, y: (w.y0 + w.y1) / 2 - s * (w.x0 + w.x1) / 2 })).sort((a, b) => a.y - b.y); let level = 0;
      for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length && v[j].y - v[i].y < mid * 0.25; j++) level += 1 - (v[j].y - v[i].y) / (mid * 0.25);
      level *= 1 - Math.abs(s); if (!best || level > best.level) best = { level, v };
    }
    const out = [[best.v[0]]]; for (let i = 1; i < best.v.length; i++) { if (best.v[i].y - best.v[i - 1].y > mid * 0.45) out.push([]); out[out.length - 1].push(best.v[i]); }
    /* a stray number a little above or below its row goes back into the gap it belongs to */
    const yOf = r => r.reduce((q, x) => q + x.y, 0) / r.length, free = (r, o) => r.every(x => o.every(y => x.w.x1 < y.w.x0 || x.w.x0 > y.w.x1));
    for (let i = out.length - 1; i >= 0; i--) {
      if (out[i].length > 2) continue; const near = [out[i - 1], out[i + 1]].filter(o => o && o.length > 2 && Math.abs(yOf(o) - yOf(out[i])) < mid && free(out[i], o)).sort((p, q) => Math.abs(yOf(p) - yOf(out[i])) - Math.abs(yOf(q) - yOf(out[i])))[0];
      if (near) { near.push(...out[i]); out.splice(i, 1); }
    }
    return out.map(r => line(r.map(x => x.w).sort((a, b) => a.x0 - b.x0)));
  }
  /* words that stand only on bills. Three of them: this is a bill, not a strip */
  const BILL = /^\W*(invoice|gst|gstin|hsn|amount|qty|quantity|rate|sgst|cgst|taxable|total|jurisdiction|distributors?|agencies|product|payable|terms|bill|cash|credit)\W*$/i;
  const billish = l => new Set(l.flat().filter(x => x.c > 55 && BILL.test(x.t)).map(x => x.t.toLowerCase().replace(/\W/g, ''))).size >= 3;
  /* a bill on paper: pulled straight, read whole, then its table twice more from close by, once without the ruled lines */
  async function paper(w, img, turn, tick) {
    const max = 3000, W = img.naturalWidth || img.width, H = img.naturalHeight || img.height, k = max / Math.max(W, H), c = document.createElement('canvas'); c.width = Math.round((turn % 180 ? H : W) * k); c.height = Math.round((turn % 180 ? W : H) * k);
    const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.translate(c.width / 2, c.height / 2); g.rotate(turn * Math.PI / 180); g.drawImage(img, -W * k / 2, -H * k / 2, W * k, H * k); g.setTransform(1, 0, 0, 1, 0, 0); tone(c, g, 'even', 50);
    const flat = root.Paper.flat(root.Paper.flat(c)), bare = root.Paper.unrule(root.Paper.band(flat, 0, flat.height, 1), 70), all = []; let rows, head = null;
    /* the first whole look must find the headings of the table; if not, look another way */
    for (const [from, mode] of [[bare, '6'], [flat, '6'], [bare, '4'], [bare, '11']]) { const l = (await tick(() => pass(w, from, mode))).flat(), r = root.Trade.follow(l), q = root.Trade.heading(r); if (!all.length || q) { all[0] = l; rows = r; head = q; } if (q) break; }
    if (head) {
      const inside = root.Trade.part(rows, head), L = root.Trade.level(inside), y0 = Math.max(0, head.y - head.h * 2.5 - Math.abs(L.s) / 2), y1 = Math.min(flat.height, Math.max.apply(null, inside.map(x => x.y1).concat(head.y + head.h * 6)) + head.h * 1.5 + Math.abs(L.s) / 2), z = 1.4;
      for (const from of [bare, flat]) { const l = await tick(() => pass(w, root.Paper.band(from, y0, y1, z, L), '6')); all.push(l.flat().map(x => { const X = (x.x0 + x.x1) / 2 / z, u = (X - L.x) / L.w, d = y0 + L.s * u + L.q * u * u; return Object.assign({}, x, { x0: x.x0 / z, x1: x.x1 / z, y0: x.y0 / z + d, y1: x.y1 / z + d, h: x.h / z }); })); }
    }
    const T = root.Trade.table(all), ls = (T ? T.lines : root.Trade.follow(all[0])).map(line); return { paper: true, turn, words: all, lines: ls, rows: ls, table: T, good: all[0].filter(x => x.c > 60 && x.t.length > 2).length };
  }
  /* one photo at a time: a pile of bills read in the background and a photo he takes meanwhile wait for each other */
  let line_ = Promise.resolve(); const read = (...a) => { const r = line_.then(() => readOne(...a)); line_ = r.catch(() => { }); return r; };
  async function readOne(file, onProgress, enough) {
    if (/pdf/i.test(file.type) || /\.pdf$/i.test(file.name || '')) return pdf(file, onProgress, enough);
    return look(await open(file), onProgress, enough);
  }
  /* Looks at the photo in more than one way and direction. page = the plain look (for bills and lists);
     page.looks = every look, so a price or date counts as sure only when two looks agree. */
  async function look(img, onProgress, enough) {
    const w = await start(); let n = 0, total = 11;
    const go = async (turn, max, how, mode) => { tell = p => onProgress && onProgress(Math.min(1, (n + p) / total)); const l = await pass(w, prepare(img, turn, max, how), mode); n++; return l; };
    const done = () => { page0.looks = looks; return enough && enough(page0); };
    const label = l => /m\.?\s?r\.?\s?p|exp|b\.?\s?no|batch/i.test(l.map(x => x.map(y => y.t).join(' ')).join('\n'));
    let first = await go(0, 1800, 'plain', '3'), page0 = page(first); const looks = [page0];
    /* a bill or a list: look once more for the numbers the first look missed */
    const bill = async t => { total = n + 3; const r = await paper(w, img, t, async f => { tell = p => onProgress && onProgress(Math.min(1, (n + p) / total)); const x = await f(); n++; return x; }); tell = null; return r; };
    /* the words stand on their side: the photo was taken sideways */
    const long = first.flat().filter(x => x.t.length > 3 && x.c > 55), aside = long.length > 8 && long.filter(x => x.y1 - x.y0 > (x.x1 - x.x0) * 1.3).length > long.length / 2;
    if (aside && root.Trade) { for (const t of [270, 90]) { const l = await go(t, 1800, 'even', '6'); if (billish(l)) return bill(t); } }
    const isBill = !aside && billish(first); if (isBill && done()) { tell = null; return page0; }
    if (isBill && root.Trade) { const r = await bill(0); if (r.table && r.table.rows.length) return r; n = 1; total = 11; }
    if (page0.rows.filter(r => /[a-z]{3}/i.test(r.text) && r.words.length > 3 && /\d\.\d\d\b|\b\d\d?\/\d\d\b/.test(r.text) && !/m\.?r\.?p|mfg|exp/i.test(r.text)).length >= 2) {
      if (!done()) { const was = page0; page0 = page(merge(first, await go(0, 1800, 'plain', '11'))); if (page0.good < was.good) page0 = was; looks[0] = page0; } done(); tell = null; return page0;
    }
    /* words of each direction, as shares of the turned photo */
    const W = img.naturalWidth || img.width, H = img.naturalHeight || img.height, found = { 0: [], 90: [], 180: [], 270: [] };
    const add = (t, l, max, tag) => { const k = Math.min(max / Math.max(W, H), Math.max(1, 1100 / Math.max(W, H))), tw = (t % 180 ? H : W) * k, th = (t % 180 ? W : H) * k, g = page(l); g.turn = t; g.tag = t + ' ' + tag; looks.push(g); l.forEach(x => x.forEach(y => found[t].push({ t: y.t, c: y.c, x0: y.x0 / tw, x1: y.x1 / tw, y0: y.y0 / th, y1: y.y1 / th, h: y.h / th }))); return l; };
    looks.pop(); add(0, first, 1800, 'plain'); page0 = looks[0]; const ev = add(0, await go(0, 1800, 'even', '3'), 1800, 'even'); if (root.Trade && !isBill && billish(ev)) return bill(0);
    let turn = null, mark = null, close = false; const inks = {};
    /* all four directions: the printed name and the stamped price often run different ways */
    for (const t of [0, 270, 90, 180]) { inks[t] = add(t, await go(t, 1400, 'ink', '6'), 1400, 'ink'); if (root.Trade && !isBill && billish(inks[t])) return bill(t); if (turn === null && label(inks[t])) { turn = t; mark = inks[t]; } if (done()) { tell = null; return page0; } if (t && best(found, STAMP) !== null && best(found, NAME) !== null) break; }
    /* the stamp close up: where price, date and batch words stand together */
    const st = best(found, STAMP), nm = best(found, NAME);
    if (st !== null) { const a = area(found[st], STAMP, st); if (a) for (const [how, size] of [['ink', 60], ['even', 44], ['ink', 44], ['even', 60]]) { await near(st, a, how, size); close = true; if (done()) break; } }
    if (!close && !done() && turn !== null) { add(turn, await go(turn, 1800, 'ink', '6'), 1800, 'ink'); if (!done()) add(turn, await go(turn, 1800, 'even', turn ? '3' : '6'), 1800, 'even'); }
    /* the printed side close up, for the name */
    if (!done() && nm !== null) { const a = area(found[nm], NAME, nm); if (a) for (const [how, size] of [['even', 40], ['ink', 52]]) { await near(nm, a, how, size); if (done()) break; } }
    /* price still not sure: go close to the word MRP and read only the numbers after it */
    const price = mark && !done() && mark.flat().filter(y => /m\.?r\.?p/i.test(y.t))[0];
    if (price) for (const how of ['ink', 'even']) { const text = await zoom(w, img, turn, price, how); n += 0.3; if (text) looks.push(page([[{ t: 'MRP Rs.', x0: 0, x1: 1, y0: 0, y1: 1, h: 1, c: 1 }, { t: text, x0: 2, x1: 3, y0: 0, y1: 1, h: 1, c: 1 }]])); if (done()) break; }
    if (!close && !done()) add(90, await go(90, 1800, 'even', '3'), 1800, 'even');
    done(); tell = null; return page0;
    async function near(t, a, how, size) { tell = p => onProgress && onProgress(Math.min(1, (n + p) / total)); const c = part(img, t, a.box, a.tilt, size / a.tall, how, Math.round(size * .85), size / 22), all = await pass(w, c, '6'); n++;
      /* a word cut by the edge of the close-up is not a word: half a price or batch must never count */
      const l = all.map(x => x.filter(y => (y.x0 > 3 || a.box.x0 <= 0) && (y.x1 < c.width - 3 || a.box.x1 >= 1))).filter(x => x.length); const g = page(l); g.turn = t; g.close = true; g.tag = t + ' near ' + how + size; looks.push(g); }
    /* a: where the words of one kind stand. Their middle, the words around it, and how much the lines lean */
    function area(ws, kind, t) {
      const tw = t % 180 ? H : W, th = t % 180 ? W : H, k = ws.filter(x => is(kind, x) && x.c > 30); if (!k.length) return null;
      const mid = (l, f) => l.map(f).sort((p, q) => p - q)[l.length >> 1], tall = mid(k, x => x.h * th), cx = mid(k, x => (x.x0 + x.x1) / 2 * tw), cy = mid(k, x => (x.y0 + x.y1) / 2 * th), far = tall * (kind === STAMP ? 11 : 22);
      const own = k.filter(x => Math.abs((x.x0 + x.x1) / 2 * tw - cx) < far && Math.abs((x.y0 + x.y1) / 2 * th - cy) < far), lo = f => Math.min.apply(null, own.map(f)), hi = f => Math.max.apply(null, own.map(f)), wide = kind === STAMP ? 6 : 5, high = kind === STAMP ? 4 : 6;
      const box = { x0: Math.max(0, lo(x => x.x0) - wide * tall / tw), x1: Math.min(1, hi(x => x.x1) + wide * tall / tw), y0: Math.max(0, lo(x => x.y0) - high * tall / th), y1: Math.min(1, hi(x => x.y1) + high * tall / th) };
      /* take in the whole line: words that stand next to these ones on either side */
      for (let i = 0; i < 6; i++) ws.forEach(x => { const m = (x.y0 + x.y1) / 2; if (x.c > 65 && x.t.length > 1 && x.h * th < tall * 2.5 && x.h * th > tall * .5 && m > lo(y => y.y0) - tall / th && m < hi(y => y.y1) + tall / th && x.x0 < box.x1 && x.x1 > box.x0) { box.x0 = Math.max(0, Math.min(box.x0, x.x0 - 5 * tall / tw)); box.x1 = Math.min(1, Math.max(box.x1, x.x1 + 5 * tall / tw)); } });
      return { box, tall, tilt: lean(img, t, box, 15 / tall) };
    }
  }
  const STAMP = /m\.?\s?r\.?\s?p|^e?xp|expiry|batch|^b\.?\s?n[o0]|mfg|mfd|^dates?$|^tabs?\b|taxes|^incl|\d\d?[\/1l|]?20[2-4]\d$/i, NAME = /^[a-z][a-z\-]{3,}\d*/i;
  const is = (kind, x) => kind.test(x.t) && (kind === STAMP || !STAMP.test(x.t) && !/^(all|inclusive|date)\b/i.test(x.t));
  /* the direction with the most words of this kind */
  function best(found, kind) { let top = null, n = 1.5; [0, 270, 90, 180].forEach(t => { const c = new Set(found[t].filter(x => x.c > (kind === NAME ? 60 : 30) && is(kind, x)).map(x => x.t.toLowerCase())).size; if (c > n) { n = c; top = t; } }); return top; }
  async function zoom(w, img, turn, x, how) {
    const max = Math.min(3800, Math.round(1400 * 46 / x.h)), k = max / 1400, big = prepare(img, turn, max, how), a = Math.max(0, Math.round(x.x0 * k)), y = Math.max(0, Math.round((x.y0 - x.h * 0.45) * k)), c = document.createElement('canvas');
    c.width = Math.max(8, Math.min(big.width - a, Math.round((x.x1 - x.x0 + x.h * 4) * k))); c.height = Math.min(big.height - y, Math.round(x.h * 1.9 * k)); c.getContext('2d').drawImage(big, -a, -y);
    await w.setParameters({ tessedit_pageseg_mode: '7', tessedit_char_whitelist: 'MRPRs.:0123456789' });
    try { return (await within(w.recognize(c), 60000)).data.text.trim().replace(/^[A-Za-z.: ]+/, ''); } finally { await w.setParameters({ tessedit_char_whitelist: '' }); }
  }
  /* PDF bills: use the words inside the file; a scanned page is read like a photo. -> {pages, shot} */
  async function pdfDoc(file) {
    if (!root.pdfjsLib) await script('pdf/pdf.min.js');
    root.pdfjsLib.GlobalWorkerOptions.workerSrc = url('pdf/pdf.worker.min.js');
    return within(root.pdfjsLib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise, 60000);
  }
  /* each page of a PDF as a picture, to be kept */
  async function sheets(file, most) {
    const doc = await pdfDoc(file), o = []; for (let i = 1; i <= Math.min(doc.numPages, most); i++) { const p = await doc.getPage(i), v = p.getViewport({ scale: 1 }), vv = p.getViewport({ scale: 1600 / Math.max(v.width, v.height) }), c = document.createElement('canvas'); c.width = vv.width; c.height = vv.height; await p.render({ canvasContext: c.getContext('2d'), viewport: vv }).promise; o.push(await new Promise(ok => c.toBlob(ok, 'image/jpeg', .8))); c.width = 1; }
    return { list: o, left: Math.max(0, doc.numPages - most) };
  }
  async function pdf(file, onProgress, enough) {
    const doc = await pdfDoc(file), pages = []; let shot = null;
    const n = Math.min(doc.numPages, 10);
    for (let i = 1; i <= n; i++) {
      const p = await doc.getPage(i), v = p.getViewport({ scale: 1 }), c = document.createElement('canvas'), k = 1800 / Math.max(v.width, v.height), vv = p.getViewport({ scale: k });
      const ws = [];
      (await p.getTextContent()).items.forEach(t => {
        if (!t.str.trim()) return; const x = t.transform[4], y = v.height - t.transform[5], hh = Math.hypot(t.transform[2], t.transform[3]) || 10, per = t.width / t.str.length; let m; const r = /\S+/g;
        while ((m = r.exec(t.str))) ws.push({ t: m[0], x0: x + m.index * per, x1: x + (m.index + m[0].length) * per, y0: y - hh, y1: y, h: hh, c: 100 });
      });
      const need = ws.length < 12;
      if (need || i === 1) { c.width = vv.width; c.height = vv.height; await p.render({ canvasContext: c.getContext('2d'), viewport: vv }).promise; if (i === 1) shot = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.7)); }
      if (need) pages.push(await look(c, q => onProgress && onProgress((i - 1 + q) / n), enough));
      else { const r = rows(ws); pages.push({ lines: r, rows: r, good: ws.length }); }
      if (onProgress) onProgress(i / n);
    }
    return { pages, shot };
  }
  /* large words anywhere on the paper, also away from the lines: the number stuck on a bill */
  const big = (file, turn, max) => { const r = line_.then(async () => (await pass(await start(), prepare(await open(file), turn || 0, max || 1400, 'plain'), '11')).flat()); line_ = r.catch(() => { }); return r; };
  root.Reader = { big, sheets, paper: async (f, t) => paper(await start(), await open(f), t || 0, g => g()), read, warm: () => start().catch(() => {}) };
})(window);
