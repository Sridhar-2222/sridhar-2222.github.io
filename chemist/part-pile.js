/* Many purchase bills together, numbered 1 to 50 (rules in pile.js). The photos are read one after another while he does other work.
   The report has one box for each kind; a number in it is the number written on the paper. */
{
  const { h, t, rs, day, screen, ask, toast, home, go } = App, $ = id => document.getElementById(id), main = (id, w, f) => [w, f, id];
  const FIELD = { name: 'Medicine', pack: 'Pack', qty: 'Quantity', rate: 'Rate', mrp: 'MRP', exp: 'Expiry', batch: 'Batch', over: 'Rate is more than the MRP' }, HEADS = { no: 'Bill number', date: 'Bill date', total: 'Bill total ₹', gst: 'GST on the bill ₹', who: 'New distributor' };
  let tries = 0, hits = 0, asked = 0, running = false, part = 0, spent = [], lock = null, putting = '', redraw = null; /* asked = the number he is photographing now */
  const urls = new Set(), url = b => { const u = URL.createObjectURL(b); urls.add(u); return u; }, free = () => { urls.forEach(u => URL.revokeObjectURL(u)); urls.clear(); };
  /* a screen of this part. more = how to draw it once more when a photo has been read */
  const page = (mid, opts, big, more) => { if (!quiet) asked = 0; screen([h('i', { id: 'pile', hidden: true }), mid], opts, big); redraw = more || null; };
  const live = () => redraw && $('pile') && !document.querySelector('#ups:not([hidden])') && !($('say') && $('say').value);
  let quiet = false; const again = () => { const y = scrollY; quiet = true; try { redraw(); } finally { quiet = false; } scrollTo(0, y); };
  Pile.on(() => { if (live()) again(); });
  const chips = l => h('small', {}, l.flatMap((w, i) => [i ? ' ' : null, h('span', { class: 'chip' }, w)]));

  /* ---- photos in: made smaller, kept on this phone, then read ---- */
  async function shrink(f) {
    if (/pdf/i.test(f.type) || /\.pdf$/i.test(f.name || '')) return { photo: new Blob([await f.arrayBuffer()], { type: 'application/pdf' }), small: null };
    let b; try { b = await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch (e) { return { photo: f, small: null }; }
    const draw = (w, k, q, hh) => new Promise(ok => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = Math.round(w * k); c.height = Math.round(hh * k); g.imageSmoothingQuality = 'high'; g.drawImage(b, 0, 0, w, hh, 0, 0, c.width, c.height); c.toBlob(x => { c.width = 1; ok(x); }, 'image/jpeg', q); });
    const k = Math.min(1, 3000 / Math.max(b.width, b.height)), photo = k < 1 || f.size > 25e5 ? await draw(b.width, k, .88, b.height) : new Blob([await f.arrayBuffer()], { type: f.type || 'image/jpeg' }), small = await draw(b.width, Math.min(1, 720 / b.width), .72, Math.min(b.height, b.width * .55)); b.close(); return { photo, small };
  }
  /* the camera's order: by name when the names are alike (IMG_20261222_101500), else by time */
  function order(l) { const like = f => (f.name || '').replace(/\d+/g, '#'), one = l.every(f => like(f) === like(l[0]) && /\d/.test(f.name || '')); return l.slice().sort((a, b) => (one ? a.name.localeCompare(b.name, 'en', { numeric: true }) : a.lastModified - b.lastModified)); }
  async function take(files) {
    const no = files.length === 1 ? asked : 0; asked = 0; await Pile.load(); if (!Pile.now) { start(files); return; }
    const l = order(files), D = Pile.now, was = redraw; if (l.length + D.list.length > Pile.MOST * 2) { toast('Too many photos'); return; }
    for (let i = 0; i < l.length; i++) {
      putting = t('Keeping the photos') + ' ' + (i + 1) + ' / ' + l.length; if (!i) report(); else if ($('ppart')) $('ppart').textContent = putting;
      try { const x = await shrink(l[i]); if (Pile.now !== D) return; await Pile.add(x.photo, x.small, no); } catch (e) { putting = ''; report(); toast('Not saved. The phone memory may be full.'); return; }
      run();
    }
    putting = ''; if (no && was === adding) adding(); else if ($('pile')) report();
  }
  /* the printed number on the paper; not looked for again and again when he writes by pen */
  async function stuck(f, got, want) {
    let no = Pile.printed(got, want); if (no) { hits++; return no; } if (tries >= 3 && !hits) return 0; tries++;
    for (const max of [1800, 1400]) { no = Pile.printed({ words: [await Reader.big(f, got.turn, max)] }, want); if (no) { hits++; return no; } } return 0;
  }
  async function run() {
    if (running) return; running = Pile.busy = true; try { lock = await navigator.wakeLock.request('screen'); } catch (e) { }
    try {
      for (let e; (e = Pile.next());) {
        const D = Pile.now, from = Date.now(); part = 0; let got = null, small = null, no = 0; const f = await Pile.pic(e.k);
        if (f) try { await meds(); got = await Reader.read(f, p => { part = p; const b = $('pbar'); if (b) b.style.width = width(); }, () => false); if (got.shot) small = (await shrink(got.shot)).small; else if (!e.sure) no = await stuck(f, got, D.want); } catch (x) { console.warn('bill', x && x.message); }
        if (Pile.now !== D) continue; spent.push(Date.now() - from); await Pile.took(e.k, got, small, no);
      }
    } finally { running = Pile.busy = false; try { if (lock) lock.release(); } catch (e) { } lock = null; if (live()) again(); }
  }
  const meds = () => new Promise(ok => { const w = () => (Stock.ready() ? ok() : setTimeout(w, 300)); w(); });
  document.addEventListener('visibilitychange', async () => { if (!document.hidden && running && !(lock && !lock.released)) try { lock = await navigator.wakeLock.request('screen'); } catch (e) { } });
  const width = () => { const r = Pile.now.list.filter(e => !e.left), d = r.filter(e => e.st !== 'new').length; return Math.max(3, (d + part) / Math.max(1, r.length) * 100) + '%'; };
  function progress() {
    const l = Pile.now.list.filter(e => !e.left), d = l.filter(e => e.st !== 'new').length, left = l.length - d; if (!left && !putting) return null; const min = spent.length ? Math.ceil(left * spent.reduce((a, x) => a + x, 0) / spent.length / 60000) : 0;
    return h('div', { class: 'pread' }, h('b', { id: 'ppart' }, putting || t('Reading the bills') + ' ' + d + ' / ' + l.length), h('div', { class: 'bar' }, h('i', { id: 'pbar', style: 'width:' + width() })), h('small', {}, (min ? t('Minutes left') + ': ' + min + '. ' : '') + t('Keep the app open. You can do other work in it.')));
  }

  /* ---- a new pile ---- */
  function start(files) { ask(t('Many bills'), [{ k: 'n', q: 'How many bills?', hint: '50', num: true, ok: v => /^\d+$/.test(v) && +v >= 1 && +v <= Pile.MOST, bad: 'From 1 to 100', picks: () => [10, 20, 30, 50].map(x => [String(x), String(x), null, 'n-' + x]) }], {}, async v => { spent = []; tries = hits = 0; await Pile.begin(+v.n); if (files) take(files); else adding(); }, home); }
  const fresh = () => { const r = Pile.now && Pile.report(), open = r && r.ok.length + r.check.length + r.twice.length + r.wait.length; if (!open) { start(); return; } page([h('p', { class: 'q', id: 'q' }, t('Bills of the last pile are not in stock yet')), h('div', { class: 'say' }, t('Not in stock yet') + ': ' + open)], [['Back', report, 'back']], main('newpile', 'Start a new pile', start)); };
  const spare = () => { const here = new Set(Pile.now.list.filter(e => !e.of).map(e => e.no)); for (let i = 1; i <= Pile.now.want; i++) if (!here.has(i) && !Pile.now.none.includes(i)) return i; return 0; };
  const shoot = no => { asked = no; App.takePhoto(); }, upload = no => { asked = no || 0; App.pick('image/*'); };
  function adding() {
    const D = Pile.now, no = spare(), came = Pile.judge().length;
    page([h('p', { class: 'q', id: 'q' }, t('Write a number on each bill') + ': 1 - ' + D.want), h('div', { class: 'say' }, t('Write it big, on the top of the bill')), h('div', { class: 'count' }, h('span', {}, t('Photos')), h('b', {}, came + ' / ' + D.want)), progress()],
      [['Upload photos', () => upload(), 'pup'], came ? ['Report', report, 'preport'] : ['Print the numbers', sheet, 'pprint']], no && main('pshot', t('Take photo') + ': ' + no, () => shoot(no)), adding);
  }
  /* A4 with the numbers to cut and stick. The app reads the small line under the number by itself */
  async function sheet() {
    const n = Pile.now.want, W = 1240, H = 1754, files = [];
    for (let p = 0; p * 50 < n; p++) { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle'; const w = (W - 80) / 5, q = (H - 80) / 10; for (let i = 0; i < 50 && p * 50 + i < n; i++) { const x = 40 + (i % 5) * w, y = 40 + Math.floor(i / 5) * q; g.strokeStyle = '#999'; g.setLineDash([8, 8]); g.strokeRect(x, y, w, q); g.fillStyle = '#000'; const no = p * 50 + i + 1; g.font = '700 84px Arial, sans-serif'; g.fillText(String(no), x + w / 2, y + q * .36); g.font = '700 38px Arial, sans-serif'; g.fillText(Pile.stamp(no), x + w / 2, y + q * .79); } files.push(new File([await new Promise(ok => c.toBlob(ok, 'image/png'))], 'numbers-' + (p + 1) + '.png', { type: 'image/png' })); }
    go('prn'); App.printPics(files);
  }

  /* ---- the report ---- */
  const nos = l => Pile.short(l.map(r => r.no || r)), KIND = { miss: ['Missing', 'pmiss'], num: ['Check the numbers', 'pnum'], twice: ['Came twice', 'ptwice'], check: ['To check', 'pcheck'], ok: ['Okay', 'pok'], in: ['Now in stock', 'pin'] };
  function report() {
    free(); if (!Pile.now) { start(); return; } const r = Pile.report(), row = (k, l, tap, small) => l && l.length > 0 && h('button', { class: 'item' + (k === 'miss' || k === 'twice' ? ' none' : ''), id: 'p-' + k, onclick: tap }, App.emo(KIND[k][1]), h('span', {}, h('b', {}, t(KIND[k][0])), h('small', { 'data-raw': '' }, small || (Pile.now && !Pile.report().unsure ? nos(l) : ''))), h('span', { class: 'n' }, String(l.length)));
    const gone = r.miss.length, all = !gone && !r.wait.length && !r.ok.length && !r.check.length && !r.twice.length && !r.unsure && !r.miss.length;
    page([h('div', { class: 'count' }, h('span', {}, t('Bills') + ': ' + r.want), h('b', {}, t('Photos') + ': ' + r.came)), progress(), all && h('div', { class: 'say', id: 'reply' }, t('All the bills are in stock')),
      r.unsure && !putting && row('num', r.all.filter(x => !x.e.sure), numbers, gone > 0 ? t('Photos') + ' ' + r.came + ' / ' + r.want + '. ' + t('See where a number is left out') : t('Is the number on each paper right?')),
      !putting && (!r.unsure || r.miss.length > 0) && row('miss', r.unsure ? Array(r.miss.length).fill(0) : r.miss, r.unsure ? numbers : missing, r.unsure ? t('Check the numbers first') : null), row('twice', r.twice, () => list('twice')), row('check', r.check, () => list('check')), row('ok', r.ok, () => list('ok')), row('in', r.in, () => list('in'))],
      [r.came < r.want && ['Add photos', adding, 'padd'], ['New pile', fresh, 'pnew'], ['Close', home, 'close']], r.ok.length > 0 && main('paccept', t('Accept into stock') + ': ' + r.ok.length, accept), report);
  }
  function accept() { const r = Pile.accept(); App.reply([r.n + ' ' + t(r.n === 1 ? 'bill is in stock now' : 'bills are in stock now'), !r.kept && 'Saved until you close this page'].filter(Boolean), [['Undo', () => { Stock.undo(); report(); }, 'undo'], ['Report', report, 'preport']]); }
  const who = r => { const m = r.w && r.w.meta; return (m && m.who) || (r.st === 'in' && (Purchase.get(r.e.buy) || {}).who) || ''; };
  /* the doubts of one bill in few words */
  function why(r) {
    const o = [], d = r.doubt; if (r.st === 'fail') return [t('The photo could not be read')]; if (r.st === 'twice') return [r.twin ? t('Same bill as') + ' ' + Pile.get(r.twin).no : t('This bill is already saved')]; if (r.st === 'number') return [r.no2 ? t('Another paper has this number too') : t('The number is more than the bills')];
    if (!d) return o; if (d.odd) o.push(t('Does not add up')); if (d.lines.length) o.push(t('Medicine') + ' ' + Pile.short(d.lines.map(x => x.i))); d.head.forEach(k => o.push(t(HEADS[k]))); return o;
  }
  function list(k) {
    const l = Pile.report()[k], draw = () => list(k); if (!l.length) { report(); return; }
    page([h('div', { class: 'count' }, h('span', {}, t(KIND[k][0]) + ' · ' + l.length)), l.map(r => h('button', { class: 'item', 'data-k': r.k, 'data-no': r.no, onclick: () => one(r.k, k) }, h('span', { class: 'pno' }, String(r.no)), h('span', {}, h('b', {}, who(r) || t('Bill')), h('small', { 'data-raw': '' }, [r.w && r.w.meta.no, r.w && day(r.w.meta.date), r.w && r.w.lines.length + ' ' + t(r.w.lines.length === 1 ? 'medicine' : 'medicines')].filter(Boolean).join(' · ')), why(r).length > 0 && chips(why(r))), h('span', { class: 'n small' }, r.w && +r.w.meta.total > 0 ? rs(r.w.meta.total) : '')))],
      [['Back', report, 'back']], k === 'ok' && main('paccept', t('Accept into stock') + ': ' + l.length, accept), draw);
  }
  function missing() { const l = Pile.report().miss; if (!l.length) { report(); return; } page([h('p', { class: 'q', id: 'q' }, t('These numbers did not come')), l.map(no => h('button', { class: 'item', 'data-no': no, onclick: () => lost(no) }, h('span', { class: 'pno' }, String(no)), h('span', {}, h('b', {}, t('No photo of this bill')))))], [['Back', report, 'back']], null, missing); }
  function lost(no) { page([h('p', { class: 'q', id: 'q' }, t('Bill') + ' ' + no + ': ' + t('No photo of this bill'))], [['Back', missing, 'back'], ['Upload photo', () => upload(no), 'pup1'], ['There is no such bill', async () => { await Pile.none(no); missing(); }, 'pnone']], main('pshot', 'Take photo', () => shoot(no))); }
  /* the top of every paper, with the number the app thinks it has. Only a wrong one is tapped; those after it follow */
  async function numbers() {
    free(); const l = Pile.report().all, small = await Promise.all(l.map(r => Pile.pic(r.k, true)));
    page([h('p', { class: 'q', id: 'q' }, t('Is the number on each paper right?')), h('div', { class: 'say' }, t('Tap only a wrong one. The numbers after it change too.')), l.map((r, i) => h('button', { class: 'item ptop', 'data-k': r.k, 'data-no': r.no, onclick: () => number(r.k, numbers) }, small[i] ? h('img', { src: url(small[i]), alt: t('Your photo') }) : h('span', {}, who(r) || t('Bill')), h('span', { class: 'pno' }, String(r.no))))],
      [['Back', report, 'back']], main('pright', 'Yes, all are right', async () => { await Pile.sure(); report(); }));
  }
  function number(k, back) { const e = Pile.get(k); ask(t('Many bills'), [{ k: 'no', q: 'Which number is written on this paper?', hint: String(e.no), num: true, ok: v => /^\d+$/.test(v) && +v >= 1 && +v <= 999, bad: 'Fill this first', mid: () => { const box = h('div', { class: 'ptop' }); Pile.pic(k, true).then(b => b && box.append(h('img', { src: url(b), alt: t('Your photo') }))); return box; } }], {}, async v => { await Pile.set(k, +v.no); back(); }, back); }
  async function photosOf(w) { const o = []; for (const e of w.photos) { const b = await Pile.pic(e.k); if (b && /^image/.test(b.type)) o.push({ url: URL.createObjectURL(b), blob: true }); else { const s = await Pile.pic(e.k, true); if (s) o.push({ url: URL.createObjectURL(s), blob: true }); } } return o; }
  async function one(k, from) {
    const r = Pile.judge().filter(x => x.k === k)[0], back = () => (from ? list(from) : report()); if (!r) { report(); return; }
    if (r.st === 'in') { App.go('buy'); App.buyPart.open(Purchase.get(r.e.buy)); return; }
    const w = r.w || Pile.whole(r.e), bad = {}, pics = await photosOf(w); if (r.doubt) r.doubt.lines.forEach(x => { bad[x.i] = x.keys; }); pics.forEach(p => urls.add(p.url)); const m = w.meta, change = ['Change number', () => number(k, () => one(k, from)), 'pno'], out = ['Leave out', async () => { await Pile.leave(k); toast(t('Bill') + ' ' + r.no + ': ' + t('left out'), async () => { await Pile.leave(k, false); back(); }); back(); }, 'pleave'], other = r.no2 && ['Second page of the same bill', async () => { await Pile.page(k, r.no2); one(r.no2, from); }, 'ppage'];
    const fix = main('pcheck1', r.st === 'fail' ? 'Type the bill' : 'Check and accept', () => open(k));
    page([h('div', { class: 'count' }, h('span', {}, t('Bill') + ' ' + r.no)), pics.length > 0 && h('div', { class: 'shots' }, pics.map(s => h('button', { 'aria-label': t('Make photo bigger'), onclick: e => e.currentTarget.classList.toggle('big') }, h('img', { src: s.url, alt: t('Your photo') })))),
      h('section', { class: 'card plain' }, h('h2', {}, m.who || t('Distributor')), h('p', { 'data-raw': '' }, [m.no, day(m.date)].filter(Boolean).join(' · ')), +m.total > 0 && h('p', { class: 'sum' }, rs(m.total)), why(r).length > 0 && chips(why(r))),
      w.lines.map((d, i) => h('div', { class: 'item' + (bad[i + 1] ? ' none' : '') }, h('span', { class: 'pno' }, String(i + 1)), h('span', {}, h('b', {}, d.name || '?'), h('small', { 'data-raw': '' }, [App.pk(d.pack), d.batch, d.exp && Stock.showExp(d.exp), +d.rate > 0 && rs(d.rate)].filter(Boolean).join(' · ')), bad[i + 1] && chips([t('Check') + ': ' + bad[i + 1].map(x => t(FIELD[x])).join(', ')])), h('span', { class: 'n' }, String(d.qty) + (d.free ? ' + ' + d.free : ''))))],
      [['Back', back, 'back'], other, r.st === 'twice' ? ['Check and accept', () => open(k), 'pcheck1'] : out, change].filter(Boolean), r.st === 'twice' ? out : fix);
  }
  /* into the same correction list as a single bill, with its photo beside it. It asks only what is not clear */
  async function open(k) {
    const me = App.buyPart, e = Pile.get(k); if (me.held) { if (me.held.meta && me.held.meta.pile === k) { App.go('buy'); me.resume(); } else toast('Finish the unsaved list first'); return; }
    const w = Pile.whole(e), pics = await photosOf(w), copy = JSON.parse(JSON.stringify(w)), known = Pile.seller(w.meta); if (known) { copy.meta.who = known; delete copy.meta.ask.who; } go('buy', copy.lines.length ? copy.lines : [Stock.blank()], Object.assign(copy.meta, { pile: k }), pics);
  }
  App.pileDone = (k, id) => { Pile.done(k, id); const r = Pile.now && Pile.report().check.filter(x => x.k !== k)[0]; return r ? [t('Next to check') + ': ' + r.no, () => { go('many'); one(r.k, 'check'); }, 'pnext'] : ['Report', () => go('many'), 'preport']; };
  /* the reminder on the front page */
  App.pileNews = () => { const D = Pile.now; if (!D) return null; const r = Pile.report(), n = r.check.length + r.twice.length + (r.unsure ? 0 : r.miss.length), w = r.wait.length ? t('Reading the bills') : r.unsure ? t('Check the numbers') : n ? t('Bills to check') : r.ok.length ? t('Bills ready') : ''; return w && h('button', { type: 'button', class: 'opt', id: 'news-pile', onclick: () => go('many') }, App.emo('many'), h('span', {}, w)); };
  const opens = async () => { await Pile.load(); if (App.where().slice(-1)[0] === 'Bills received, PDF' && !$('main').childElementCount) { /* he may have gone to another page while it was loading */ Pile.now ? report() : start(); } if (Pile.next()) run(); };
  App.part({
    key: 'many', title: 'Bills received, PDF', name: 'Bills received', also: 'Many bills', color: 'sky', ask: 'Number on the bill', take, files: true, opens, options: () => [Pile.now && ['Report', report, 'preport'], ['New pile', fresh, 'pnew']].filter(Boolean),
    words(s) { const v = Pile.now && /^\d+$/.test(s.trim()) && Pile.judge().filter(r => r.no === +s)[0]; if (v) one(v.k); else App.reply('Not found', [['Report', report, 'preport']]); }
  }, {
    'Many bills': 'చాలా బిల్లులు', 'Bills received, PDF': 'వచ్చిన బిల్లులు, PDF', 'How many bills?': 'ఎన్ని బిల్లులు?', 'From 1 to 100': '1 నుంచి 100 వరకు', 'Number on the bill': 'బిల్లు మీద నంబర్', 'Keeping the photos': 'ఫోటోలు దాస్తోంది', 'Reading the bills': 'బిల్లులు చదువుతోంది', 'Minutes left': 'ఇంకా నిమిషాలు', 'Keep the app open. You can do other work in it.': 'యాప్ తెరిచే ఉంచండి. అందులో వేరే పని చేసుకోవచ్చు.',
    'Bills of the last pile are not in stock yet': 'పోయినసారి బిల్లులు ఇంకా స్టాక్‌లోకి రాలేదు', 'Not in stock yet': 'స్టాక్‌లోకి రానివి', 'Start a new pile': 'కొత్తగా మొదలు పెట్టండి', 'New pile': 'కొత్త బిల్లులు', 'Write a number on each bill': 'ప్రతి బిల్లు మీద నంబర్ రాయండి', 'Write it big, on the top of the bill': 'బిల్లు పై భాగంలో పెద్దగా రాయండి', Photos: 'ఫోటోలు', 'Upload photos': 'ఫోటోలు ఎంచుకోండి', 'Print the numbers': 'నంబర్లు ప్రింట్ చేయండి', Report: 'రిపోర్ట్', 'Too many photos': 'ఫోటోలు చాలా ఎక్కువ',
    Missing: 'రానివి', 'Check the numbers': 'నంబర్లు చూడండి', 'Came twice': 'రెండు సార్లు వచ్చినవి', 'To check': 'చూడాల్సినవి', Okay: 'సరిగ్గా ఉన్నవి', 'Now in stock': 'స్టాక్‌లోకి వచ్చినవి', 'All the bills are in stock': 'అన్ని బిల్లులు స్టాక్‌లోకి వచ్చాయి', 'See where a number is left out': 'ఏ నంబర్ తప్పిందో చూడండి', 'Is the number on each paper right?': 'ప్రతి బిల్లు నంబర్ సరిగ్గా ఉందా?', 'Check the numbers first': 'ముందు నంబర్లు చూడండి', 'Add photos': 'ఇంకా ఫోటోలు', 'bill is in stock now': 'బిల్లు స్టాక్‌లోకి వచ్చింది', 'bills are in stock now': 'బిల్లులు స్టాక్‌లోకి వచ్చాయి',
    'The photo could not be read': 'ఫోటో చదవలేకపోయాను', 'Same bill as': 'ఇదే బిల్లు, నంబర్', 'Another paper has this number too': 'ఈ నంబర్ ఇంకో బిల్లు మీద కూడా ఉంది', 'The number is more than the bills': 'బిల్లుల కంటే నంబర్ ఎక్కువ', 'Does not add up': 'లెక్క సరిపోవడం లేదు', 'New distributor': 'కొత్త డిస్ట్రిబ్యూటర్', 'Rate is more than the MRP': 'ధర MRP కంటే ఎక్కువ', 'These numbers did not come': 'ఈ నంబర్లు రాలేదు', 'No photo of this bill': 'ఈ బిల్లు ఫోటో లేదు', 'There is no such bill': 'ఆ నంబర్ బిల్లు లేదు', 'Tap only a wrong one. The numbers after it change too.': 'తప్పుగా ఉన్నదే నొక్కండి. తర్వాతి నంబర్లు కూడా మారతాయి.', 'Yes, all are right': 'అవును, అన్నీ సరైనవే', 'Which number is written on this paper?': 'ఈ బిల్లు మీద ఏ నంబర్ రాసి ఉంది?',
    'Change number': 'నంబర్ మార్చండి', 'left out': 'తీసేశాను', 'Second page of the same bill': 'అదే బిల్లు రెండో పేజీ', 'Type the bill': 'బిల్లు టైప్ చేయండి', 'Next to check': 'తర్వాత చూడాల్సినది', 'Bills to check': 'చూడాల్సిన బిల్లులు', 'Bills ready': 'సిద్ధంగా ఉన్న బిల్లులు', Bills: 'బిల్లులు', Bill: 'బిల్లు'
  });
  Pile.load().then(() => { if (Pile.now && !$('pile')) App.fresh(true); });
}
