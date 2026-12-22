/* Printing: which paper, settings with a preview, photos, printers, did it print, retry, PDF, a copy, and what was printed.
   A job is { doc } (a bill, an invoice, the print test) or { doc, photos }.
   doc = { key, kind: 'bill'|'inv'|'photo'|'test', ref, no, who, title, top: [text], void, cols: [wide columns], rows: [{ name, sub, qty, amount, cells: [cells after the name] }], sums: [[label, value, big]], notes: [text], test } */
{
  const { h, t, day, screen, toast, choice, home } = App, MM = 96 / 25.4, $ = id => document.getElementById(id);
  /* black on white, the phone's own letters (a picture made from the sheet has no others). All sizes in em: "Letter size" moves them together */
  const CSS = `.pr{box-sizing:border-box;margin:0;background:#fff;color:#000;font:400 12px/1.35 system-ui,Roboto,Arial,sans-serif;overflow-wrap:anywhere}.pr *{box-sizing:border-box;margin:0;padding:0}.pr h1{font-size:1.4em;line-height:1.3;text-align:center}.pr p{text-align:center}.pr .dup{font-weight:700;letter-spacing:.1em;border:1px solid #000;margin:3px 0;padding:1px}.pr table{width:100%;border-collapse:collapse;margin:.5em 0;border-top:1px dashed #000;border-bottom:1px dashed #000}.pr td,.pr th{padding:.25em 0 .25em .5em;text-align:right;vertical-align:top;font-variant-numeric:tabular-nums}.pr td:first-child,.pr th:first-child{text-align:left;padding-left:0}.pr td.n{white-space:nowrap;overflow-wrap:normal}.pr tr{break-inside:avoid}.pr .m{break-after:avoid}.pr .m td{padding-bottom:0}.pr .m td:first-child{width:99%}.pr .u td{padding-top:0;font-size:.92em}.pr .s{display:flex;justify-content:space-between;gap:.6em;break-inside:avoid}.pr .s b{white-space:nowrap;flex:none}.pr .s span{min-width:0}.pr .s:not(.big) b{font-weight:400}.pr .big{font-size:1.4em;font-weight:700;margin:2px 0}.pr .note{margin-top:.4em;font-size:.92em}.pr.a4 h1{font-size:1.7em}.pr.a4 th{border-bottom:1px solid #000;font-size:.92em}.pr.a4 td{border-bottom:1px solid #ccc;padding-block:.38em}.pr.a4 .sums{margin-left:auto;width:22em;max-width:100%}.pr .rule{display:flex;margin:.6em 0;border-left:1px solid #000}.pr .rule i{height:3mm;width:10mm;border-right:1px solid #000;border-bottom:1px solid #000}.pr .grey{display:flex;margin:.5em 0}.pr .grey i{flex:1;height:7mm}`, HIDE = '@media screen{#sheet{position:fixed;left:-9999px;top:0;visibility:hidden}}';
  function sheet(doc, pg, set, copy) {
    const a4 = !pg.narrow, s = h('section', { class: 'pr' + (a4 ? ' a4' : ''), lang: document.documentElement.lang }, h('h1', {}, doc.title), doc.top.filter(Boolean).map(x => h('p', {}, x)), doc.void && h('p', { class: 'dup' }, doc.void), copy && h('p', { class: 'dup' }, 'DUPLICATE'),
      doc.rows.length > 0 && h('table', {}, a4 && h('thead', {}, h('tr', {}, doc.cols.map(c => h('th', {}, c)))), h('tbody', {}, doc.rows.map(r => (a4 ? h('tr', {}, h('td', {}, r.name), r.cells.map(c => h('td', { class: 'n' }, c == null ? '' : String(c)))) : [h('tr', { class: r.sub ? 'm' : '' }, h('td', {}, h('b', {}, r.name)), h('td', { class: 'n' }, r.qty), h('td', { class: 'n' }, r.amount)), r.sub && h('tr', { class: 'u' }, h('td', { colspan: '3' }, r.sub))])))),
      doc.test && [h('div', { class: 'rule' }, Array.from({ length: Math.floor(pg.in / 10) }, () => h('i'))), h('div', { class: 'grey' }, ['#000', '#444', '#888', '#bbb', '#e5e5e5'].map(c => h('i', { style: 'background:' + c })))],
      h('div', { class: 'sums' }, doc.sums.filter(Boolean).map(x => h('div', { class: 's' + (x[2] ? ' big' : '') }, h('span', {}, x[0]), h('b', {}, x[1])))), (doc.notes || []).map(x => h('p', { class: 'note' }, x)));
    s.style.width = pg.in + 'mm'; s.style.fontSize = (a4 ? 13 : pg.in <= 50 ? 11.5 : 12) * set.size / 100 + 'px'; return s;
  }
  /* the sheet stays in the page, unseen, while the question stands: a phone's print screen reads it again when the paper is changed there */
  const clear = () => { document.querySelectorAll('#sheet img').forEach(i => URL.revokeObjectURL(i.src)); ['sheet', 'sheetcss'].forEach(i => { const e = $(i); if (e) e.remove(); }); document.body.classList.remove('sheeting'); };
  function hang(nodes) { clear(); const css = h('style', { id: 'sheetcss' }), box = h('div', { id: 'sheet', 'aria-hidden': 'true' }, nodes); css.textContent = CSS + HIDE; document.head.append(css); document.body.append(box); return css; }
  /* on a roll the page is as long as the bill; a narrower paper chosen in the print screen still fits */
  function lay(nodes, pg) {
    const css = hang(nodes), tall = Math.max(...nodes.map(n => Math.ceil(n.getBoundingClientRect().height / MM))) + pg.top * 2;
    css.textContent = CSS + HIDE + `@page{size:${pg.w}mm ${pg.h || Math.max(tall, pg.w + 1)}mm;margin:${pg.h ? pg.top + 'mm ' + pg.side + 'mm' : 0}}@media print{body.sheeting>*:not(#sheet){display:none!important}body.sheeting{display:block;min-height:0;margin:0;padding:0;background:#fff}body.sheeting #sheet{position:static;visibility:visible}#sheet>*{width:100%!important;max-width:${pg.in}mm;margin:0 auto!important;break-after:page}#sheet>*:last-child{break-after:auto}#sheet>.pr{padding:${pg.h ? 0 : pg.top - 1 + 'mm'} 0}#sheet>img{display:block;height:auto}}`;
    document.body.classList.add('sheeting');
  }
  addEventListener('beforeprint', () => { if (!$('printask')) clear(); });

  /* ---- the same pages for the preview, the PDF and the thermal printer. K = dots for one mm. Gives { cv, h } with h in mm, only the part inside the edges ---- */
  const canvas = (w, hh) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(hh)); const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); return [c, g]; };
  async function* pages(job, pg, set, copy, K) {
    const room = pg.h ? pg.h - pg.top * 2 : 0; if (job.photos) { yield* photoPages(job.photos, pg, set, K, room); return; }
    const s = sheet(job.doc, pg, set, copy); hang(s); const top = s.getBoundingClientRect(), W = top.width, H = Math.ceil(top.height), ends = [...s.querySelectorAll('h1,p,tr:not(.m),.s,.rule,.grey')].map(e => Math.ceil(e.getBoundingClientRect().bottom - top.top)), at = Print.cuts(ends, H, (room || 900) * MM), c = s.cloneNode(true); c.style.width = W + 'px'; clear();
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(W)}" height="${H}"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml"><style>${CSS.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</style>${new XMLSerializer().serializeToString(c)}</div></foreignObject></svg>`;
    const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await img.decode(); const k = K / MM;
    for (let i = 0; i + 1 < at.length; i++) { const part = at[i + 1] - at[i], [cv, g] = canvas(pg.in * K, part * k); g.setTransform(k, 0, 0, k, 0, -at[i] * k); g.drawImage(img, 0, 0); yield { cv, h: part / MM }; }
  }
  /* photos on a page: 1, 2, 4, 6 or 9. On a roll one photo takes its own length */
  async function* photoPages(list, pg, set, K, room) {
    let [cols, rows] = { 1: [1, 1], 2: [1, 2], 4: [2, 2], 6: [2, 3], 9: [3, 3] }[set.per]; if (room && pg.w > pg.h) [cols, rows] = [rows, cols]; const gap = set.per > 1 ? 3 : 0, cw = (pg.in - gap * (cols - 1)) / cols;
    for (let i = 0; i < list.length; i += set.per) {
      const some = list.slice(i, i + set.per), used = Math.ceil(some.length / cols), ch = room ? (room - gap * (rows - 1)) / rows : set.per === 1 ? Math.min(cw * some[0].h / some[0].w, cw * 3) : cw, tall = room || ch * used + gap * (used - 1), [cv, g] = canvas(pg.in * K, tall * K);
      for (let j = 0; j < some.length; j++) {
        const p = some[j], x = (j % cols) * (cw + gap), y = Math.floor(j / cols) * (ch + gap), whole = Math.min(cw / p.w, ch / p.h), z = set.fit === 'fill' ? Math.max(cw / p.w, ch / p.h) : set.fit === 'real' ? Math.min(25.4 / 300, whole) : whole, w = p.w * z, hh = p.h * z, b = await createImageBitmap(p.blob);
        g.save(); g.beginPath(); g.rect(x * K, y * K, cw * K, ch * K); g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(b, (x + (cw - w) / 2) * K, (y + (ch - hh) / 2) * K, w * K, hh * K); g.restore(); b.close();
      } yield { cv, h: tall };
    }
  }
  const blobOf = (cv, q) => new Promise((y, n) => cv.toBlob(v => (v ? y(v) : n(new Error('no picture'))), 'image/jpeg', q));
  const QUAL = { low: [6, .72], mid: [10, .9], high: [12.5, .95] };
  async function pdfOf(job, copy) {
    const set = Print.settings(), pg = Print.page(set, null), [K, q] = QUAL[set.quality], out = [];
    for await (const p of pages(job, pg, set, copy, K)) { const b = await blobOf(p.cv, q); out.push({ jpg: new Uint8Array(await b.arrayBuffer()), px: [p.cv.width, p.cv.height], mm: [pg.w, pg.h || p.h + pg.top * 2], box: [pg.side, pg.top, pg.in, p.h] }); p.cv.width = 1; }
    const all = []; for (let i = 0; i < (job.photos ? 1 : set.copies); i++) all.push(...out); return new Blob([Print.pdf(all)], { type: 'application/pdf' });
  }
  const bitsOf = (cv, photo, dark) => Print.dots(cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height, photo, dark);
  async function bytesOf(job, printer, copy) { const set = Print.settings(), pg = Print.page(set, printer), l = []; for await (const p of pages(job, pg, set, copy, pg.dots / pg.in)) { l.push(bitsOf(p.cv, !!job.photos, set.dark)); p.cv.width = 1; } return Print.escpos(l, set.copies, printer.paper === '80'); }
  function drawBits(b) { const [cv, g] = canvas(b.w, b.h), d = g.createImageData(b.w, b.h); for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) { const v = b.bits[y * b.line + (x >> 3)] & (128 >> (x & 7)) ? 0 : 255, i = (y * b.w + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); return cv; }

  /* ---- small helpers for the screens ---- */
  const boxes = l => h('div', { class: 'boxes', id: 'prboxes' }, l.filter(Boolean).map(([e, w, f, id]) => h('button', { type: 'button', class: 'opt', id, onclick: f }, h('span', { class: 'e', 'aria-hidden': 'true' }, e), h('span', {}, t(w))))), ask = (w, small, id) => [h('p', { class: 'q', id: 'q' }, w), small && h('p', { class: 'note', id }, small)], note = w => h('p', { class: 'note' }, t(w));
  const when = r => day(Acc.local(r.at)) + ', ' + new Date(r.at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }), size = p => (Print.SIZES[p] ? t(Print.SIZES[p].name) : p), SCREEN = "Phone's print screen";
  const save = (blob, name) => { if (!can()) { toast('Open the app from its own link to print'); return; } const url = URL.createObjectURL(blob), a = h('a', { href: url, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 600000); };
  const busy = (w, bar) => screen([h('div', { class: 'wait', id: 'prwait' }, bar && h('div', { class: 'bar' }, h('i', { id: 'prbar' })), h('small', {}, w))], []);
  const nameOf = doc => ({ bill: 'Bill-', inv: 'Invoice-', photo: '', test: '' })[doc.kind] + (doc.no.replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '') || doc.kind + '-' + String(doc.ref || '').replace(/\W+/g, ''));

  /* ---- one Print button. No answer yet: ask that first. Came out before: say so, and mark the next one ---- */
  const start = (doc, back) => begin({ doc }, back);
  function begin(job, back) { if (!can()) { toast('Open the app from its own link to print'); return; } const s = Print.state(job.doc.key); if (s === 'asked') did(job, back, Print.open(job.doc.key)); else if (s === 'yes') more(job, back); else out(job, back, false); }
  function more(job, back) { screen([...ask(job.doc.no + ': ' + t('this came out before'), when(Print.came(job.doc.key))), boxes([['📑', 'Print a copy', () => out(job, back, true), 'copy'], ['⚙️', 'Settings', () => tune(job, () => more(job, back)), 'tune']]), !job.photos && note('The copy is marked DUPLICATE')], [['Back', back, 'back']]); }
  function papers(then, back) { const p = Print.paper(); screen([...ask(t('Which paper?')), boxes([['📄', 'A4', 'a4'], ['🧾', '80 mm', '80'], ['🎫', '58 mm', '58'], ['📐', 'Own size', 'own']].map(([e, w, k]) => [p === k ? '✅' : e, w, () => { Print.paper(k); then(k); }, 'p-' + k]))], [['Back', back, 'back']]); }
  async function out(job, back, copy, screenOnly) {
    const printer = screenOnly ? null : Print.chosen(); if (printer) { direct(job, back, copy, printer); return; }
    if (!Print.paper()) { papers(k => (k === 'own' ? tune(job, back) : out(job, back, copy, screenOnly)), back); return; } if (typeof window.print !== 'function') { file(job, back, copy); return; }
    const set = Print.settings(), pg = Print.page(set, null), mark = copy && !job.photos; let nodes = [];
    if (job.photos) { busy(t('Preparing')); const w = $('prwait'); try { for await (const p of pages(job, pg, set, false, QUAL.mid[0])) { const i = h('img', { src: URL.createObjectURL(await blobOf(p.cv, .92)), alt: '' }); i.style.width = pg.in + 'mm'; await i.decode(); nodes.push(i); p.cv.width = 1; } } catch (e) { failed(job, back, copy, 'The photo could not be opened'); return; } if (!w.isConnected) return; const one = nodes; for (let i = 1; i < set.copies; i++) nodes = nodes.concat(one.map(x => x.cloneNode())); }
    else for (let i = 0; i < set.copies; i++) nodes.push(sheet(job.doc, pg, set, mark));
    lay(nodes, pg); const r = Print.log(job.doc, set.paper === 'own' ? pg.name : set.paper, 'print'); did(job, back, r); setTimeout(() => { if ($('printask')) try { window.print(); } catch (e) { } }, 80);
  }
  async function direct(job, back, copy, printer) {
    busy(t('Sending to') + ' ' + t(printer.name), true); const w = $('prwait'), r = Print.log(job.doc, printer.paper, 'print', printer.name);
    try { const got = await Wire.print(printer, () => bytesOf(job, printer, copy && !job.photos), v => { const b = $('prbar'); if (b) b.style.width = v * 100 + '%'; }); if (w.isConnected) did(job, back, r, got.paper); }
    catch (e) { clear(); Print.answer(r.id, 'no'); if (w.isConnected) failed(job, back, copy, Wire.why(e)); }
  }
  /* nothing is lost: the bill was saved before Print was tapped */
  function failed(job, back, copy, why) { screen([...ask(t(why)), !job.photos && job.doc.kind !== 'test' && note('The bill is saved. Nothing is lost.'), boxes([['🔁', 'Try again', () => out(job, back, copy), 'retry'], ['📄', 'Make a PDF', () => file(job, back, copy), 'aspdf'], ['📱', SCREEN, () => out(job, back, copy, true), 'byscreen'], ['🖨️', 'Printers', () => list(() => failed(job, back, copy, why)), 'printers']])], [['Back', back, 'back']]); }
  function did(job, back, r, paper) {
    const copy = r.copy > 0, end = s => { Print.answer(r.id, s); clear(); }, doc = job.doc;
    screen([...ask(t('Did it print?'), [doc.no, size(r.paper), r.via && t(r.via)].filter(Boolean).join(' · '), 'printask'), paper && h('div', { class: 'prev' }, drawBits(paper)), boxes([['✅', 'Yes, it came out', () => { end('yes'); back(); toast('Noted'); }, 'came'], ['🔁', 'No, try again', () => { end('no'); out(job, back, copy); }, 'retry'], ['📄', 'No printer, make a PDF', () => { end('no'); file(job, back, copy); }, 'aspdf'], ['⚙️', 'Settings', () => tune(job, () => did(job, back, r, paper), () => { end('no'); out(job, back, copy); }), 'tune']])], [['Back', back, 'back']]);
  }
  async function file(job, back, copy) {
    if (!can()) { toast('Open the app from its own link to print'); return; }
    if (!Print.paper()) { papers(k => (k === 'own' ? tune(job, back) : file(job, back, copy)), back); return; }
    busy(t('Making the PDF')); const w = $('prwait'), set = Print.settings(), name = nameOf(job.doc) + (copy && !job.photos ? '-duplicate' : '') + '.pdf', pg = Print.page(set, null);
    try {
      const b = await pdfOf(job, copy && !job.photos); if (!w.isConnected) return; Print.log(job.doc, set.paper === 'own' ? pg.name : set.paper, 'pdf'); save(b, name);
      screen([...ask(t('The PDF is ready'), name + ' · ' + pg.name), note(job.photos || job.doc.kind === 'test' ? 'Look in Downloads' : 'Look in Downloads. The bill is also saved here.'), boxes([['⬇️', 'Save the PDF again', () => save(b, name), 'pdfagain'], ['🖨️', 'Try the printer', () => out(job, back, copy), 'retry']])], [['Back', back, 'back']]);
    } catch (e) { clear(); if (w.isConnected) screen([...ask(t('The PDF could not be made here')), note('Tap Print and choose Save as PDF there'), boxes([['🖨️', 'Print', () => out(job, back, copy, true), 'retry']])], [['Back', back, 'back']]); }
  }

  /* ---- settings: every one of them changes the paper, and the preview is made by the same code as the paper ---- */
  let turn = 0, seen = null;
  async function preview(job, box) {
    const my = ++turn, set = Print.settings(), pr = Print.chosen(), pg = Print.page(set, pr); let first = null, n = 0;
    try { for await (const p of pages(job, pg, set, false, pr ? pg.dots / pg.in : pg.narrow ? 7 : 4.5)) { if (my !== turn) return; n++; if (first) { p.cv.width = 1; continue; } const K = p.cv.width / pg.in, [cv, g] = canvas(pg.w * K, (pg.h || p.h + pg.top * 2) * K); g.drawImage(pr ? drawBits(bitsOf(p.cv, !!job.photos, set.dark)) : p.cv, pg.side * K, pg.top * K); first = cv; if (job.photos) { n = Math.ceil(job.photos.length / set.per); break; } } } catch (e) { }
    if (my !== turn || !box.isConnected) return; if (first) { first.style.width = Math.min(100, Math.round(pg.w / 2.4)) + '%'; first.setAttribute('role', 'img'); first.setAttribute('aria-label', t('Preview')); } seen = first; box.replaceChildren(first || h('small', {}, t('No preview here')), h('small', {}, [pr ? pg.name + ' · ' + t(pr.name) : pg.name, n > 1 && n + ' ' + t('pages'), set.copies > 1 && set.copies + ' ' + t('copies')].filter(Boolean).join(' · ')));
  }
  function tune(job, back, go) {
    const set = Print.settings(), pr = Print.chosen(), all = Print.printers(), put = p => { Print.settings(p); const y = scrollY; tune(job, back, go); scrollTo(0, y); }, row = (w, ...kids) => h('div', { class: 'f w6 set' }, h('label', {}, t(w)), ...kids), pick = (w, k, l) => row(w, choice(l, set[k], v => put({ [k]: v })));
    const mm = (k, w) => { const i = h('input', { id: 'set-' + k, inputmode: 'numeric', autocomplete: 'off', 'aria-label': t(w) }); i.value = set[k]; i.addEventListener('change', () => { const v = +i.value.trim(); if (i.value.trim() === '' || !Print.good(k, v)) { toast(k === 'w' ? 'Width: 30 to 330 mm' : 'Height: 30 to 500 mm, or 0 for a roll'); i.value = set[k]; return; } put({ [k]: v }); }); return h('span', { class: 'mm' }, h('small', {}, t(w)), i); };
    const roll = !!Print.page(set, pr).dots || (set.paper === 'own' && !set.h), prev = h('div', { class: 'prev', id: 'preview', onclick: e => { if (e.currentTarget.classList.toggle('big')) scrollTo(0, 0); } }, seen || h('small', {}, t('Preparing')));
    prev.style.top = document.getElementById('top').getBoundingClientRect().height + 'px';
    screen([prev, h('section', { class: 'card sets' },
      all.length > 0 && row('Printer', choice([['', SCREEN], ...all.map(p => [p.id, p.name])], pr ? pr.id : '', v => { Print.choose(v); tune(job, back, go); })),
      !pr && row('Paper', choice([['a4', 'A4'], ['80', '80 mm'], ['58', '58 mm'], ['own', 'Own size']], set.paper || 'a4', v => put({ paper: v }))), !pr && set.paper === 'own' && row('Size in mm', h('div', { class: 'mms' }, mm('w', 'Width'), mm('h', 'Height'))),
      !roll && pick('Turn', 'turn', [['up', 'Upright'], ['side', 'Sideways']]), (!pr && !(roll && set.paper !== 'own')) && pick('Empty edge', 'edge', [['low', 'Small'], ['mid', 'Normal'], ['high', 'Big']]),
      job.photos ? [pick('Photos on one page', 'per', [1, 2, 4, 6, 9].map(n => [n, String(n)])), pick('Photo', 'fit', [['whole', 'Whole'], ['fill', 'Fill, edges cut'], ['real', 'Real size']])] : pick('Letters', 'size', [[80, 'Small'], [100, 'Normal'], [120, 'Big'], [140, 'Biggest']]),
      row('Copies', h('div', { class: 'step' }, h('button', { type: 'button', id: 'less', 'aria-label': '-', onclick: () => put({ copies: set.copies - 1 }) }, '−'), h('b', { id: 'copies' }, String(set.copies)), h('button', { type: 'button', id: 'plus1', 'aria-label': '+', onclick: () => put({ copies: set.copies + 1 }) }, '+'))),
      pr ? pick('Darkness', 'dark', [['low', 'Light'], ['mid', 'Normal'], ['high', 'Dark']]) : pick('PDF quality', 'quality', [['low', 'Small file'], ['mid', 'Normal'], ['high', 'Best']]))],
      [['Back', back, 'back'], ['PDF', () => file(job, back, Print.state(job.doc.key) === 'yes'), 'aspdf']], ['Print', go || (() => begin(job, back)), 'goprint']); preview(job, prev);
  }

  /* ---- printers ---- */
  function list(back) {
    const l = Print.printers(), now = Print.chosen(), again = () => list(back), line = (id, name, small, chip) => h('button', { class: 'item', 'data-id': id || 'screen', 'aria-pressed': String((now ? now.id : '') === id), onclick: () => { Print.choose(id); id ? one(id, back) : again(); } }, h('span', {}, h('b', {}, t(name)), small && h('small', {}, small), chip && h('small', {}, chip))), use = id => (now ? now.id : '') === id && h('span', { class: 'chip done' }, t('In use')), WAY = { ble: 'Bluetooth', spp: 'Bluetooth, paired', usb: 'USB cable', try: 'Shows the paper on this screen' };
    const find = [['📶', 'Bluetooth', 'ble'], ['🔗', 'Bluetooth, paired', 'spp'], ['🔌', 'USB cable', 'usb'], ['🧪', 'Sample printer', 'try']].filter(x => Wire.can[x[2]]()).map(([e, w, k]) => [e, w, () => add(k, back), 'add-' + k]);
    screen([h('div', { class: 'count' }, h('span', {}, t('Printers'))), line('', SCREEN, t('A4, Wi-Fi and other printers your phone knows'), use('')), l.map(p => line(p.id, p.name, t(WAY[p.way]) + ' · ' + size(p.paper), use(p.id))), h('div', { class: 'count' }, h('span', {}, t('Add a roll printer'))), boxes(find), note(find.length > 1 ? 'Your phone shows what is near. Not there? Pair it in phone settings, then use the paired button.' : 'Open this page in Chrome to add a Bluetooth or USB printer.'), note('A web page cannot find or reach a Wi-Fi roll printer by itself. Add it to the phone, then use the print screen.')], [['Back', back, 'back']]);
  }
  async function add(way, back) { let p; try { p = await Wire.add(way); } catch (e) { toast(Wire.why(e)); return; } screen([...ask(t('How wide is its paper?'), t(p.name)), boxes([['🎫', '58 mm', '58'], ['🧾', '80 mm', '80']].map(([e, w, k]) => [e, w, () => one(Print.keep(Object.assign(p, { paper: k })).id, back), 'roll-' + k]))], [['Back', () => list(back), 'back']]); }
  function one(id, back) { const p = Print.printers().filter(x => x.id === id)[0]; if (!p) { list(back); return; } const here = () => one(id, back); screen([...ask(t(p.name), size(p.paper) + ' · ' + t('In use')), boxes([['🧪', 'Print test', () => begin({ doc: test() }, here), 'test'], ['📏', p.paper === '80' ? 'Change to 58 mm' : 'Change to 80 mm', () => { Print.keep({ id, paper: p.paper === '80' ? '58' : '80' }); here(); }, 'width']]), note('If the letters are cut at the side, change the width.')], [['Back', () => list(back), 'back'], ['Remove', () => { Print.drop(id); list(back); }, 'drop']]); }
  const test = () => ({ key: 'test:' + Date.now(), kind: 'test', ref: 'test', no: t('Print test'), who: '', title: 'Print test · ప్రింట్ టెస్ట్', top: [day(Sale.today()), 'ABC abc 123 ₹456.70', 'క ఖ గ ఘ · శ్రీ · డోలో · మల్టీవిటమిన్'], cols: ['Medicine', 'Batch', 'Quantity', 'Amount'], rows: [{ name: 'Dolo 650', sub: 'SMP1 · Exp 06/2028', qty: '2', amount: '60.00', cells: ['SMP1', '2', '60.00'] }, { name: 'మల్టీవిటమిన్ సిరప్', sub: 'SMP2', qty: '1', amount: '85.50', cells: ['SMP2', '1', '85.50'] }], sums: [['Total · మొత్తం', '₹145.50', true]], notes: ['One box = 10 mm'], test: true });

  /* ---- photos ---- */
  let pics = [];
  async function take(files) {
    const l = [...files].filter(f => /^image\//.test(f.type)), room = 30 - pics.length; busy(t('Preparing')); const w = $('prwait'); let bad = files.length - l.length;
    for (const f of l.slice(0, room)) try { const b = await createImageBitmap(f); pics.push({ blob: f, url: URL.createObjectURL(f), w: b.width, h: b.height, name: f.name || '' }); b.close(); } catch (e) { bad++; }
    if (!w.isConnected) return; photos(); if (bad) toast(bad + ' ' + t('photo not opened')); else if (l.length > room) toast('Up to 30 photos at a time');
  }
  const label = (p, i) => 'photo-' + String(i + 1).padStart(2, '0') + ({ 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif', 'image/heic': '.heic' }[p.blob.type] || '.jpg');
  const photoJob = () => ({ photos: pics, doc: { key: 'photo:' + pics.map(p => p.name + p.blob.size).join('|'), kind: 'photo', ref: String(Date.now()), no: pics.length + ' ' + t(pics.length === 1 ? 'photo' : 'photos'), who: '' } });
  async function zipAll() { const f = []; for (let i = 0; i < pics.length; i++) f.push({ name: label(pics[i], i), bytes: new Uint8Array(await pics[i].blob.arrayBuffer()) }); save(new Blob([Print.zip(f)], { type: 'application/zip' }), 'photos.zip'); toast('Look in Downloads'); }
  async function each() { for (let i = 0; i < pics.length; i++) { save(pics[i].blob, label(pics[i], i)); await new Promise(r => setTimeout(r, 350)); } toast('Look in Downloads'); }
  function photos() {
    if (!pics.length) { screen([...ask(t('Print or save photos')), boxes([['📷', 'Take photo', App.takePhoto, 'cam1'], ['🖼️', 'Upload photos', () => App.pick('image/*'), 'up1'], ['🧪', 'Sample photos', samples, 'sample']])], [['Back', home, 'back']]); return; }
    screen([h('div', { class: 'count' }, h('span', {}, t('Photos') + ' · ' + pics.length)), h('div', { class: 'thumbs' }, pics.map((p, i) => h('span', {}, h('img', { src: p.url, alt: t('Photo') + ' ' + (i + 1) }), h('button', { type: 'button', 'aria-label': t('Remove') + ' ' + (i + 1), onclick: () => { URL.revokeObjectURL(p.url); pics.splice(i, 1); photos(); } }, '✕')))),
      boxes([['🖨️', 'Print', () => begin(photoJob(), photos), 'pprint'], ['⚙️', 'Settings', () => tune(photoJob(), photos), 'tune'], ['📄', 'One PDF', () => file(photoJob(), photos, false), 'ppdf'], pics.length > 1 ? ['🗂️', 'One ZIP', zipAll, 'pzip'] : null, ['⬇️', pics.length > 1 ? 'Each photo' : 'Save the photo', each, 'peach'], ['➕', 'Add photos', () => App.pick('image/*'), 'padd']])], [['Back', home, 'back'], ['Remove all', () => { pics.forEach(p => URL.revokeObjectURL(p.url)); pics = []; photos(); }, 'pclear']]);
  }
  async function samples() { try { const l = []; for (const n of ['strip', 'box', 'list']) { const b = await (await fetch('samples/' + n + '.jpg')).blob(); l.push(new File([b], n + '.jpg', { type: 'image/jpeg' })); } take(l); } catch (e) { toast('Sample photo did not open. Try again.'); } }

  /* ---- what was printed ---- */
  const CHIP = { asked: ['Not answered', ''], yes: ['Came out', 'done'], no: ['Did not print', 'expired'], pdf: ['PDF', ''] };
  /* show(ref) opens the bill, or gives false when it is gone */
  function history(kind, show, back, q) {
    const f = Stock.norm(q || ''), l = Print.list(kind).filter(r => !f || Stock.norm(r.no + r.who).includes(f)).slice(0, 100), again = () => history(kind, show, back, q);
    screen([q && h('div', { class: 'me' }, q), h('div', { class: 'count' }, h('span', {}, t('Print history') + ' · ' + l.length), h('b', {}, size(Print.paper()))), l.length ? l.map(r => h('button', { class: 'item', 'data-id': r.id, onclick: () => { if (show(r) === false) toast(r.kind === 'photo' || r.kind === 'test' ? 'Only noted here, nothing to open' : 'This bill was taken back'); } }, h('span', {}, h('b', {}, [r.no, r.who].filter(Boolean).join(' · ')), h('small', {}, when(r) + ' · ' + size(r.paper) + (r.via ? ' · ' + t(r.via) : '')), h('small', {}, h('span', { class: 'chip ' + CHIP[r.state][1] }, t(CHIP[r.state][0])), ' ', r.copy > 0 && h('span', { class: 'chip' }, t('Duplicate')))))) : h('div', { class: 'say' }, t('Nothing here'))], [['Settings', () => tune({ doc: test() }, again), 'tune'], ['Close', back, 'close']]);
  }
  const past = kind => Print.list(kind).length > 0 && ['Print history', () => history(kind, App.opener[kind][1], home), 'prints'];
  const any = r => { const o = App.opener[r.kind]; if (!o || o[1](r, true) === false) return false; App.go(o[0]); o[1](r); };
  const can = () => !window.claude; /* the private preview blocks printing and saving files */
  App.print = { start, past, can };
  App.part({ key: 'prn', title: 'Printing', color: 'mint', ask: 'Bill number', take, options: () => [['Photos', photos, 'photos'], ['Settings', () => tune({ doc: test() }, home), 'tune'], ['Printers', () => list(home), 'printers'], ['Print test', () => begin({ doc: test() }, home), 'test'], ['Print history', () => history('', any, home), 'prints']], words: s => history('', any, home, s) }, {
    Print: 'ప్రింట్', Printing: 'ప్రింటింగ్', 'Print history': 'ప్రింట్ చరిత్ర', 'Which paper?': 'ఏ పేపర్?', 'Did it print?': 'ప్రింట్ వచ్చిందా?', 'Yes, it came out': 'వచ్చింది', 'No, try again': 'రాలేదు, మళ్లీ', 'No printer, make a PDF': 'ప్రింటర్ లేదు, PDF చేయండి', Noted: 'రాసుకున్నాను', 'this came out before': 'ఇది ముందే ప్రింట్ వచ్చింది', 'Print a copy': 'ఇంకో కాపీ', 'The copy is marked DUPLICATE': 'కాపీపై DUPLICATE అని ఉంటుంది', 'Making the PDF': 'PDF తయారవుతోంది', 'The PDF is ready': 'PDF సిద్ధం', 'Look in Downloads. The bill is also saved here.': 'Downloads లో చూడండి. బిల్లు ఇక్కడ కూడా ఉంది.', 'Look in Downloads': 'Downloads లో చూడండి', 'Save the PDF again': 'PDF మళ్లీ సేవ్', 'Try the printer': 'ప్రింటర్ ప్రయత్నించండి', 'The PDF could not be made here': 'ఇక్కడ PDF చేయలేకపోయాను', 'Tap Print and choose Save as PDF there': 'ప్రింట్ నొక్కి అక్కడ Save as PDF ఎంచుకోండి', 'Not answered': 'జవాబు లేదు', 'Came out': 'వచ్చింది', 'Did not print': 'రాలేదు', Duplicate: 'కాపీ', 'This bill was taken back': 'ఈ బిల్లు ఇప్పుడు లేదు', Back: 'వెనుకకు', 'Nothing here': 'ఏమీ లేదు',
    Settings: 'సెట్టింగ్స్', Printers: 'ప్రింటర్లు', Printer: 'ప్రింటర్', 'Print test': 'ప్రింట్ టెస్ట్', Photos: 'ఫోటోలు', 'Bill number': 'బిల్లు నంబర్', "Phone's print screen": 'ఫోన్ ప్రింట్ స్క్రీన్', Paper: 'పేపర్', 'Own size': 'వేరే సైజు', 'Size in mm': 'సైజు (mm)', Width: 'వెడల్పు', Height: 'ఎత్తు', 'Width: 30 to 330 mm': 'వెడల్పు: 30 నుంచి 330 mm', 'Height: 30 to 500 mm, or 0 for a roll': 'ఎత్తు: 30 నుంచి 500 mm, రోల్ అయితే 0', Turn: 'తిప్పడం', Upright: 'నిలువు', Sideways: 'అడ్డం', 'Empty edge': 'ఖాళీ అంచు', Small: 'చిన్నది', Normal: 'మామూలు', Big: 'పెద్దది', Biggest: 'చాలా పెద్దది', 'Photos on one page': 'ఒక పేజీలో ఫోటోలు', Whole: 'మొత్తం', 'Fill, edges cut': 'నిండుగా, అంచులు పోతాయి', 'Real size': 'అసలు సైజు', Letters: 'అక్షరాలు', Copies: 'కాపీలు', copies: 'కాపీలు', pages: 'పేజీలు', Darkness: 'నలుపు', Light: 'తక్కువ', Dark: 'ఎక్కువ', 'PDF quality': 'PDF నాణ్యత', 'Small file': 'చిన్న ఫైల్', Best: 'చాలా బాగా', Preview: 'ముందు చూడండి', 'No preview here': 'ఇక్కడ చూపలేను', Preparing: 'తయారవుతోంది',
    'In use': 'వాడుతున్నది', 'A4, Wi-Fi and other printers your phone knows': 'A4, Wi-Fi, ఫోన్‌కు తెలిసిన ప్రింటర్లు', 'Add a roll printer': 'రోల్ ప్రింటర్ కలపండి', 'Bluetooth, paired': 'Bluetooth, జత చేసినది', 'USB cable': 'USB వైర్', 'Sample printer': 'నమూనా ప్రింటర్', 'Shows the paper on this screen': 'పేపర్ ఈ స్క్రీన్‌పై కనిపిస్తుంది', 'Your phone shows what is near. Not there? Pair it in phone settings, then use the paired button.': 'దగ్గర ఉన్నవి ఫోన్ చూపిస్తుంది. లేకపోతే ఫోన్ సెట్టింగ్స్‌లో జత చేసి, "జత చేసినది" నొక్కండి.', 'Open this page in Chrome to add a Bluetooth or USB printer.': 'Bluetooth, USB ప్రింటర్ కోసం ఈ పేజీ Chrome లో తెరవండి.', 'A web page cannot find or reach a Wi-Fi roll printer by itself. Add it to the phone, then use the print screen.': 'వెబ్ పేజీ Wi-Fi రోల్ ప్రింటర్‌ను వెతకలేదు, పంపలేదు. ఫోన్‌కు కలిపి ప్రింట్ స్క్రీన్ వాడండి.', 'How wide is its paper?': 'దాని పేపర్ ఎంత వెడల్పు?', 'Change to 58 mm': '58 mm కి మార్చండి', 'Change to 80 mm': '80 mm కి మార్చండి', 'If the letters are cut at the side, change the width.': 'పక్కన అక్షరాలు పోతే వెడల్పు మార్చండి.', Remove: 'తీసేయండి',
    'Sending to': 'పంపుతున్నాను:', 'The bill is saved. Nothing is lost.': 'బిల్లు సేవ్ అయి ఉంది. ఏమీ పోలేదు.', 'Try again': 'మళ్లీ ప్రయత్నించండి', 'Make a PDF': 'PDF చేయండి', 'The printer did not answer': 'ప్రింటర్ జవాబు ఇవ్వలేదు', 'No printer was chosen': 'ప్రింటర్ ఎంచుకోలేదు', 'The phone or computer did not allow it': 'ఫోన్ లేదా కంప్యూటర్ అనుమతించలేదు', 'This browser cannot do it': 'ఈ బ్రౌజర్‌లో కుదరదు', 'This Bluetooth thing is not a receipt printer': 'ఇది రసీదు ప్రింటర్ కాదు', 'This USB thing is not a receipt printer': 'ఇది రసీదు ప్రింటర్ కాదు', 'The photo could not be opened': 'ఫోటో తెరవలేకపోయాను',
    'Print or save photos': 'ఫోటోలు ప్రింట్ లేదా సేవ్', 'Upload photos': 'ఫోటోలు ఎంచుకోండి', 'Sample photos': 'నమూనా ఫోటోలు', 'One PDF': 'ఒకే PDF', 'One ZIP': 'ఒకే ZIP', 'Each photo': 'ఒక్కో ఫోటో', 'Save the photo': 'ఫోటో సేవ్', 'Add photos': 'ఫోటోలు కలపండి', 'Remove all': 'అన్నీ తీసేయండి', 'Open the app from its own link to print': 'ప్రింట్ కోసం యాప్‌ను దాని లింక్ నుంచి తెరవండి', photo: 'ఫోటో', photos: 'ఫోటోలు', 'photo not opened': 'ఫోటో తెరవలేదు', 'Up to 30 photos at a time': 'ఒకసారి 30 ఫోటోలు', 'Only noted here, nothing to open': 'ఇక్కడ రాసి ఉంది, తెరవడానికి ఏమీ లేదు'
  });
}
