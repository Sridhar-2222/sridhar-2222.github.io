/* The Print button's screens: which paper, did it print, retry, PDF, a copy, and what was printed.
   doc = { key, kind, ref, no, who, title, top: [text], void, cols: [A4 columns], rows: [{ name, sub, qty, amount, cells: [A4 cells after the name] }], sums: [[label, value, big]], notes: [text] } */
{
  const { h, t, day, screen, toast } = App, S = Print.SIZES, MM = 96 / 25.4;
  /* black on white, the phone's own letters (the PDF picture has no others) */
  const CSS = `.pr{box-sizing:border-box;margin:0;background:#fff;color:#000;font:400 12px/1.35 system-ui,Roboto,Arial,sans-serif;overflow-wrap:anywhere}.pr *{box-sizing:border-box;margin:0;padding:0}.pr h1{font-size:17px;text-align:center}.pr p{text-align:center}.pr .dup{font-weight:700;letter-spacing:.1em;border:1px solid #000;margin:3px 0;padding:1px}.pr table{width:100%;border-collapse:collapse;margin:6px 0;border-top:1px dashed #000;border-bottom:1px dashed #000}.pr td,.pr th{padding:3px 0 3px 6px;text-align:right;vertical-align:top;font-variant-numeric:tabular-nums}.pr td:first-child,.pr th:first-child{text-align:left;padding-left:0}.pr td.n{white-space:nowrap;overflow-wrap:normal}.pr tr{break-inside:avoid}.pr .m{break-after:avoid}.pr .m td{padding-bottom:0}.pr .m td:first-child{width:99%}.pr .u td{padding-top:0;font-size:11px}.pr .s{display:flex;justify-content:space-between;gap:8px;break-inside:avoid}.pr .s b{white-space:nowrap;flex:none}.pr .s span{min-width:0}.pr .s:not(.big) b{font-weight:400}.pr .big{font-size:17px;font-weight:700;margin:2px 0}.pr .note{margin-top:5px;font-size:11px}
.pr.a4{font-size:13px}.pr.a4 h1{font-size:22px}.pr.a4 th{border-bottom:1px solid #000;font-size:12px}.pr.a4 td{border-bottom:1px solid #ccc;padding-block:5px}.pr.a4 .sums{margin-left:auto;width:75mm}.pr.p58{font-size:11.5px}.pr.p58 h1{font-size:15px}`, HIDE = '@media screen{#sheet{position:fixed;left:-9999px;top:0;visibility:hidden}}';
  function sheet(doc, p, copy) {
    const a4 = p === 'a4';
    return h('section', { class: 'pr ' + (a4 ? 'a4' : 'p' + p), lang: document.documentElement.lang }, h('h1', {}, doc.title), doc.top.filter(Boolean).map(x => h('p', {}, x)), doc.void && h('p', { class: 'dup' }, doc.void), copy && h('p', { class: 'dup' }, 'DUPLICATE'),
      h('table', {}, a4 && h('thead', {}, h('tr', {}, doc.cols.map(c => h('th', {}, c)))), h('tbody', {}, doc.rows.map(r => (a4 ? h('tr', {}, h('td', {}, r.name), r.cells.map(c => h('td', { class: 'n' }, c == null ? '' : String(c)))) : [h('tr', { class: r.sub ? 'm' : '' }, h('td', {}, h('b', {}, r.name)), h('td', { class: 'n' }, r.qty), h('td', { class: 'n' }, r.amount)), r.sub && h('tr', { class: 'u' }, h('td', { colspan: '3' }, r.sub))])))),
      h('div', { class: 'sums' }, doc.sums.filter(Boolean).map(s => h('div', { class: 's' + (s[2] ? ' big' : '') }, h('span', {}, s[0]), h('b', {}, s[1])))), (doc.notes || []).map(x => h('p', { class: 'note' }, x)));
  }
  /* the sheet stays in the page, unseen, while the question stands: a phone's print screen reads it again when the paper is changed there */
  const clear = () => { ['sheet', 'sheetcss'].forEach(i => { const e = document.getElementById(i); if (e) e.remove(); }); document.body.classList.remove('sheeting'); };
  function lay(doc, p, copy) {
    clear(); const s = sheet(doc, p, copy), box = h('div', { id: 'sheet', 'aria-hidden': 'true' }, s), css = h('style', { id: 'sheetcss' }); s.style.width = S[p].in + 'mm'; css.textContent = CSS + HIDE; document.head.append(css); document.body.append(box); const tall = Math.ceil(s.getBoundingClientRect().height / MM) + 8;
    /* on a roll the page is as long as the bill; a narrower paper chosen in the print screen still fits */
    css.textContent = CSS + HIDE + (p === 'a4' ? '@page{size:A4;margin:10mm}' : `@page{size:${S[p].w}mm ${Math.max(tall, S[p].w + 1)}mm;margin:0}`) + `@media print{body.sheeting>*:not(#sheet){display:none!important}body.sheeting{display:block;min-height:0;margin:0;padding:0;background:#fff}body.sheeting #sheet{position:static;visibility:visible}body.sheeting #sheet .pr{width:100%!important;max-width:${S[p].in}mm;margin:0 auto;padding:${p === 'a4' ? 0 : '3mm'} 0}}`;
    document.body.classList.add('sheeting'); return s;
  }
  addEventListener('beforeprint', () => { if (!document.getElementById('printask')) clear(); });
  const boxes = l => h('div', { class: 'boxes', id: 'prboxes' }, l.filter(Boolean).map(([e, w, f, id]) => h('button', { type: 'button', class: 'opt', id, onclick: f }, h('span', { class: 'e', 'aria-hidden': 'true' }, e), h('span', {}, t(w))))), ask = (w, small, id) => [h('p', { class: 'q', id: 'q' }, w), small && h('p', { class: 'note', id }, small)];
  const when = r => day(Acc.local(r.at)) + ', ' + new Date(r.at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }), size = p => (S[p] ? S[p].name : '');

  /* one button. No answer yet: ask that first. Came out before: say so, and mark the next one */
  function start(doc, back) { const s = Print.state(doc.key); if (s === 'asked') did(doc, back, Print.open(doc.key)); else if (s === 'yes') more(doc, back); else out(doc, back, false); }
  function more(doc, back) { screen([...ask(doc.no + ': ' + t('this came out before'), when(Print.came(doc.key))), boxes([['📑', 'Print a copy', () => out(doc, back, true), 'copy'], ['📏', 'Paper size', () => papers(() => more(doc, back), () => more(doc, back)), 'papers']]), h('p', { class: 'note' }, t('The copy is marked DUPLICATE'))], [['Back', back, 'back']]); }
  function papers(then, back) { const p = Print.paper(); screen([...ask(t('Which paper?')), boxes([['📄', 'A4', 'a4'], ['🧾', '80 mm', '80'], ['🎫', '58 mm', '58']].map(([e, w, k]) => [p === k ? '✅' : e, w, () => { Print.paper(k); then(k); }, 'p-' + k]))], [['Back', back, 'back']]); }
  function out(doc, back, copy, size) {
    const p = size || Print.paper(); if (!p) { papers(k => out(doc, back, copy, k), back); return; } if (typeof window.print !== 'function') { file(doc, back, copy, p); return; }
    lay(doc, p, copy); const r = Print.log(doc, p, 'print'); did(doc, back, r); setTimeout(() => { if (document.getElementById('printask')) try { window.print(); } catch (e) { } }, 80);
  }
  function did(doc, back, r) {
    const copy = r.copy > 0, end = s => { Print.answer(r.id, s); clear(); };
    screen([...ask(t('Did it print?'), doc.no + ' · ' + size(r.paper), 'printask'), boxes([['✅', 'Yes, it came out', () => { end('yes'); back(); toast('Noted'); }, 'came'], ['🔁', 'No, try again', () => { end('no'); out(doc, back, copy); }, 'retry'], ['📄', 'No printer, make a PDF', () => { end('no'); file(doc, back, copy, r.paper); }, 'aspdf'], ['📏', 'Other paper', () => papers(k => { end('no'); out(doc, back, copy, k); }, () => did(doc, back, r)), 'papers']])], [['Back', back, 'back']]);
  }

  /* PDF: a picture of the same sheet, cut between lines */
  async function draw(doc, p, copy) {
    const s = lay(doc, p, copy), top = s.getBoundingClientRect(), W = top.width, H = Math.ceil(top.height), ends = [...s.querySelectorAll('h1,p,tr:not(.m),.s')].map(e => Math.ceil(e.getBoundingClientRect().bottom - top.top)), page = p === 'a4' ? 277 * MM : 3600, at = Print.cuts(ends, H, page), k = p === 'a4' ? 2.5 : 3, side = (S[p].w - S[p].in) / 2, edge = p === 'a4' ? 10 : 4;
    const c = s.cloneNode(true); c.style.width = W + 'px'; const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(W)}" height="${H}"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml"><style>${CSS.replace(/&/g, '&amp;').replace(/>/g, '&gt;')}</style>${new XMLSerializer().serializeToString(c)}</div></foreignObject></svg>`; clear();
    const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await img.decode(); const pages = [];
    for (let i = 0; i + 1 < at.length; i++) {
      const part = at[i + 1] - at[i], cv = document.createElement('canvas'); cv.width = Math.round(W * k); cv.height = Math.max(1, Math.round(part * k)); const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.setTransform(k, 0, 0, k, 0, -at[i] * k); g.drawImage(img, 0, 0);
      const b = await new Promise((y, n) => cv.toBlob(v => (v ? y(v) : n(new Error('no picture'))), 'image/jpeg', 0.9)); pages.push({ jpg: new Uint8Array(await b.arrayBuffer()), px: [cv.width, cv.height], mm: [S[p].w, p === 'a4' ? 297 : part / MM + edge * 2], box: [side, edge, S[p].in, part / MM] }); cv.width = 1;
    }
    return new Blob([Print.pdf(pages)], { type: 'application/pdf' });
  }
  async function file(doc, back, copy, p) {
    screen([h('div', { class: 'say wait' }, t('Making the PDF'))], []); const name = (doc.kind === 'bill' ? 'Bill-' : 'Invoice-') + (doc.no.replace(/[^\w-]+/g, '-') || doc.ref) + (copy ? '-duplicate' : '') + '.pdf';
    try {
      const url = URL.createObjectURL(await draw(doc, p, copy)), save = () => { const a = h('a', { href: url, download: name }); document.body.append(a); a.click(); a.remove(); }; setTimeout(() => URL.revokeObjectURL(url), 600000); Print.log(doc, p, 'pdf'); save();
      screen([...ask(t('The PDF is ready'), name + ' · ' + size(p)), h('p', { class: 'note' }, t('Look in Downloads. The bill is also saved here.')), boxes([['⬇️', 'Save the PDF again', save, 'pdfagain'], ['🖨️', 'Try the printer', () => out(doc, back, copy), 'retry']])], [['Back', back, 'back']]);
    } catch (e) { clear(); screen([...ask(t('The PDF could not be made here')), h('p', { class: 'note' }, t('Tap Print and choose Save as PDF there')), boxes([['🖨️', 'Print', () => out(doc, back, copy), 'retry']])], [['Back', back, 'back']]); }
  }

  const CHIP = { asked: ['Not answered', ''], yes: ['Came out', 'done'], no: ['Did not print', 'expired'], pdf: ['PDF', ''] };
  /* show(ref) opens the bill, or gives false when it is gone */
  function history(kind, show, back) {
    const l = Print.list(kind).slice(0, 100), again = () => history(kind, show, back);
    screen([h('div', { class: 'count' }, h('span', {}, t('Print history') + ' · ' + l.length), h('b', {}, size(Print.paper()))), l.length ? l.map(r => h('button', { class: 'item', 'data-id': r.id, onclick: () => { if (show(r) === false) toast('This bill was taken back'); } }, h('span', {}, h('b', {}, [r.no, r.who].filter(Boolean).join(' · ')), h('small', {}, when(r) + ' · ' + size(r.paper)), h('small', {}, h('span', { class: 'chip ' + CHIP[r.state][1] }, t(CHIP[r.state][0])), ' ', r.copy > 0 && h('span', { class: 'chip' }, t('Duplicate')))))) : h('div', { class: 'say' }, t('Nothing here'))], [['Paper size', () => papers(again, again), 'papers'], ['Close', back, 'close']]);
  }
  const past = (kind, show) => Print.list(kind).length > 0 && ['Print history', () => history(kind, show, App.home), 'prints'];
  App.print = { start, past, can: () => !window.claude }; /* the private preview blocks printing and saving files */
  App.words({
    Print: 'ప్రింట్', 'Print history': 'ప్రింట్ చరిత్ర', 'Paper size': 'పేపర్ సైజు', 'Which paper?': 'ఏ పేపర్?', 'Did it print?': 'ప్రింట్ వచ్చిందా?', 'Yes, it came out': 'వచ్చింది', 'No, try again': 'రాలేదు, మళ్లీ', 'No printer, make a PDF': 'ప్రింటర్ లేదు, PDF చేయండి', 'Other paper': 'వేరే పేపర్', Noted: 'రాసుకున్నాను', 'this came out before': 'ఇది ముందే ప్రింట్ వచ్చింది', 'Print a copy': 'ఇంకో కాపీ', 'The copy is marked DUPLICATE': 'కాపీపై DUPLICATE అని ఉంటుంది', 'Making the PDF': 'PDF తయారవుతోంది', 'The PDF is ready': 'PDF సిద్ధం', 'Look in Downloads. The bill is also saved here.': 'Downloads లో చూడండి. బిల్లు ఇక్కడ కూడా ఉంది.', 'Save the PDF again': 'PDF మళ్లీ సేవ్', 'Try the printer': 'ప్రింటర్ ప్రయత్నించండి', 'The PDF could not be made here': 'ఇక్కడ PDF చేయలేకపోయాను', 'Tap Print and choose Save as PDF there': 'ప్రింట్ నొక్కి అక్కడ Save as PDF ఎంచుకోండి', 'Not answered': 'జవాబు లేదు', 'Came out': 'వచ్చింది', 'Did not print': 'రాలేదు', Duplicate: 'కాపీ', 'This bill was taken back': 'ఈ బిల్లు ఇప్పుడు లేదు', Back: 'వెనుకకు', 'Nothing here': 'ఏమీ లేదు'
  });
}
