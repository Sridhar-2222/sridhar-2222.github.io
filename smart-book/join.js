/* ==== join.js ==== */
/* 28 Dec 2026: the clean pages of 27 Dec (new.html) stand inside the morning's app. They open over the page and close back to it.
   Upload photos stay in the clean pages' own store on this phone; a clean Fast bill also goes into the app's quick bills (Rand.quick) */
{
  const { h, t } = App, NK = 'patient-first-1', te = () => document.documentElement.lang === 'te', T = (a, b) => (te() ? a : b); let box = null, frame = null;
  const read = () => { try { return JSON.parse(localStorage.getItem(NK)) || {}; } catch (e) { return {}; } };
  const close = () => { if (!box) return; box.remove(); box = frame = null; drawAgain(); };
  const drawAgain = () => { const r = document.getElementById('jn-six'); if (r) r.replaceWith(six()); };
  const names = () => { try { return [...new Set(Stock.book('buys').slice().reverse().map(b => String(b.who || '').trim()).filter(Boolean))].slice(0, 8); } catch (e) { return []; } };
  function open(at) {
    if (box) box.remove(); try { localStorage.setItem(NK + '-ds', JSON.stringify(names())); localStorage.setItem(NK + '-shop', (Gst.shop() || {}).name || ''); } catch (e) { }
    frame = h('iframe', { src: 'new.html#' + at, title: T('కొత్త పేజీ', 'Page'), name: te() ? 'te' : 'en', style: 'flex:1;border:0;width:100%;background:#071f18' }); box = h('div', { id: 'jn-box', style: 'position:fixed;inset:0;z-index:98;display:flex;background:#071f18' }, frame); document.body.append(box);
    try { if (!(history.state && history.state.jn)) history.pushState({ jn: 1, d: ((history.state && history.state.d) || 0) + 1 }, ''); } catch (e) { }
  }
  /* the phone's back button: one step back inside the clean page, not out of the app */
  const was = App.shut; App.shut = () => { if (!box) return was ? was() : false; try { history.pushState({ jn: 1, d: ((history.state && history.state.d) || 0) + 1 }, ''); } catch (e) { } frame.contentWindow.postMessage({ pf: 'back' }, '*'); return true; };
  addEventListener('message', e => {
    if (!frame || e.source !== frame.contentWindow || !e.data || !e.data.pf) return; const m = e.data;
    if (m.pf === 'close') { close(); if (m.app && App.has(m.app)) App.go(m.app); else if (m.to === 'pat') App.inside('g-pat'); }
    if (m.pf === 'print') { const x = Rand.list('').filter(r => r.kind === 'quick' && r.no === m.no)[0]; close(); if (!x) { App.toast('Not found'); return; } App.quickShow(x.id); const b = document.getElementById('print'); if (App.print.can() && b) b.click(); else App.toast('Saved. This private page cannot print; the app on its own link can.', null, 9000); return; }
    if (m.pf === 'bill' && Array.isArray(m.lines)) { let r = { ok: false }, strict = ''; try { strict = m.lines.map(x => String(x.name)).filter(x => Rand.strict(x)).join(', '); r = Rand.quick(m.lines.slice(0, 60).map(x => ({ name: String(x.name).slice(0, 80), qty: x.qty, amount: x.amount }))); } catch (x) { } frame.contentWindow.postMessage({ pf: 'saved', ok: !!r.ok, no: r.ok ? Rand.get(r.ids[0]).no : '', strict }, '*'); }
  });
  App.page2 = open; App.page2shut = close;
  const SIX = [['open', '🗄️', 'ఓపెనింగ్ స్టాక్', 'Opening stock', '#5ad1ff', '#0c4a63'], ['buy', '📥', 'కొనుగోళ్లు', 'Purchases', '#5eea98', '#125c38'], ['sale', '🧾', 'అమ్మకాలు', 'Sales', '#ffd15c', '#5e4708'], ['stock', '📦', 'క్లోజింగ్ స్టాక్', 'Closing stock', '#c09cff', '#46327a'], ['pay', '💸', 'చెల్లింపులు', 'Payments', '#ff9a6e', '#6e2d17'], ['ret', '↩️', 'రిటర్న్స్, ఇతరాలు', 'Returns and others', '#ff86c0', '#6d2849']];
  const six = () => { const ups = read().ups || [], n = k => ups.filter(x => (k === 'ret' ? ['ret', 'misc', 'rough'].includes(x.box) : x.box === k)).reduce((a, x) => a + (x.n || 1), 0);
    return h('section', { id: 'jn-six' }, h('h2', { class: 'ghead jn-big' }, T('డేటా ఎంటర్ చేయండి, ఎక్స్‌పైరీ, కదలని మందుల అలర్ట్‌లు పొందండి', 'Enter data, receive expiry and non-moving alerts')), h('div', { class: 'jn-grid' }, SIX.map(([k, e, a, b, c, d]) => h('button', { type: 'button', class: 'jn-b', id: 'jn-' + k, style: `--c:${c};--d:${d}`, onclick: () => open('up/' + k) }, h('span', { class: 'jn-e', 'aria-hidden': 'true' }, e), h('b', {}, T(a, b)), h('em', {}, n(k) ? '✓ ' + n(k) : '⬆ ' + T('ఇది అప్‌లోడ్', 'Upload this'))))), h('button', { type: 'button', class: 'lite jn-ask', id: 'jn-ask', onclick: () => open('expiry') }, '🔍 ' + T('అప్‌లోడ్స్ గురించి అడగండి', 'Ask about uploads')), App.has('old') && h('button', { type: 'button', class: 'sfl', id: 'up-file', onclick: () => App.go('old') }, h('span', {}, '📊 ' + t('File from your billing computer')), h('b', {}, '›'))); };
  App.sixTop = six;
  App.fastTop = () => h('button', { type: 'button', class: 'jn-fast', id: 'jn-fast', onclick: () => open('make') }, h('span', { class: 'jn-e', 'aria-hidden': 'true' }, '🧾'), h('b', {}, T('ఫాస్ట్ బిల్లు', 'Fast bill')), h('small', {}, T('ఫోటో లేదా టైప్', 'Photo or type')));
  const row = (id, l) => h('section', { id }, h('div', { class: 'boxes jn-more' }, l.map(([at, e, a, b]) => h('button', { type: 'button', class: 'opt', id: 'jn-' + at.replace('/', '-').replace('!', ''), onclick: () => (at[0] === '!' ? App.go(at.slice(1)) : open(at)) }, h('span', { class: 'e', 'aria-hidden': 'true' }, e), h('span', {}, T(a, b))))));
  /* a clean page that repeats a box of the app shows only when something was already saved in it */
  const had = (k, l) => (((read().f || {})[k] || []).length ? [l] : []);
  App.distLow = () => row('jn-dist', [['whole/st', '📄', 'పోయిన నెల స్టేట్‌మెంట్', "Last month's statement"], ['!circ', '💬', 'ఒక్కరికి లేదా అందరికీ మెసేజ్', 'Message to one or all'], ...had('cn', ['whole/cn', '↩️', 'క్రెడిట్ నోట్ల ఫోటోలు', 'Credit note photos'])]);
  App.diLow = () => row('jn-di', [...had('notice', ['di/notice', '✉️', 'DI నోటీసులు, జవాబు తేదీ', 'DI notices, reply date']), ['di/rec', '📝', 'విజిట్ రికార్డు', 'Visit record']]);
  App.newsLow = () => row('jn-news', [['news/senior', '🏅', 'సీనియర్ కెమిస్టులు', 'Our senior chemists']]);
  App.words({ 'Help for patients': 'పేషెంట్‌కు సహాయం', Patients: 'పేషెంట్', "Patient's own page": 'పేషెంట్ సొంత పేజీ', 'Regular patients': 'రెగ్యులర్ పేషెంట్లు', Expiry: 'ఎక్స్‌పైరీ', 'DI officer': 'DI ఆఫీసర్', News: 'న్యూస్', 'DI notices, circulars': 'DI నోటీసులు, సర్క్యులర్లు' }); /* his rule of 27 Dec: say patient or customer */
  /* the bar at the bottom of every page (owner, 28 Dec 2026, 8:36 AM: "pressing down in the screen the user will be able to move to the next feature"). What he had begun is kept: App.inside parks it. Not shown while a bill is being made, as the Home button (bar.js) */
  const TABS = [['', '🏠', 'హోమ్', 'Home'], ['g-sold', '🧾', 'బిల్లు', 'Bill'], ['g-stock', '⏳', 'ఎక్స్‌పైరీ', 'Expiry'], ['g-pc', '🧮', 'GST', 'GST'], ['g-pat', '👪', 'పేషెంట్', 'Patients'], ['+', '⋯', 'మరిన్ని', 'More']], REST = [['g-h', '🕵️', 'DI officer'], ['g-dist', '🚚', 'Wholesalers'], ['g-bank', '💊', 'Data bank'], ['g-circ', '🤝', 'Circles'], ['g-news', '📰', 'News'], ['g-my', '🏪', 'My Pharmacy']];
  const bar = h('nav', { id: 'jn-bar', 'aria-label': 'Menu' }), sheet = h('div', { id: 'jn-sheet', hidden: true }); let at = '';
  const root = g => { let k = g && g.key, n = 0; while (n++ < 4 && k && !TABS.some(x => x[0] === k) && !REST.some(x => x[0] === k)) k = { 'g-med': 'g-pat', 'g-buy': 'g-dist', 'g-shop': 'g-stock', 'g-ret': 'g-stock', 'g-save': 'g-stock', 'g-pcm': 'g-pc', 'g-quick': 'g-sold' }[k]; return k || ''; };
  const shutSheet = () => { sheet.hidden = true; drawBar(); }, move = k => { sheet.hidden = true; k ? App.inside(k) : App.plain(); };
  function drawBar() {
    const L = document.documentElement.lang, open1 = !sheet.hidden;
    bar.replaceChildren(...TABS.map(([k, e, a, b]) => { const on = k === '+' ? open1 || REST.some(x => x[0] === at) : !open1 && k === at; return h('button', { type: 'button', id: 'tab-' + (k === '+' ? 'more' : k || 'home'), class: on ? 'on' : '', 'aria-current': on && k !== '+' ? 'page' : null, 'aria-expanded': k === '+' ? String(open1) : null, onclick: () => { if (k === '+') { sheet.hidden = !sheet.hidden; drawBar(); } else move(k); } }, h('span', { 'aria-hidden': 'true' }, e), h('b', {}, L === 'te' ? a : k === '' || k === '+' ? t(b) : t(b))); }));
    sheet.replaceChildren(...REST.map(([k, e, w]) => h('button', { type: 'button', id: 'more-' + k, class: k === at ? 'on' : '', onclick: () => move(k) }, h('span', { 'aria-hidden': 'true' }, e), h('b', {}, t(w)))));
  }
  document.getElementById('low').append(bar); document.getElementById('low').prepend(sheet);
  document.addEventListener('pointerdown', e => { if (!sheet.hidden && !e.target.closest('#jn-sheet,#jn-bar')) shutSheet(); });
  const seen = App.onMenu; App.onMenu = (g, p, own) => { seen(g, p, own); at = root(g || own); sheet.hidden = true; drawBar(); };
  new MutationObserver(drawBar).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  /* the pen's notes go to the page's own store ("changes"), which only the owner of the page can write or read. A removed note is removed there too. In a copy without that store nothing is sent and "Copy all" remains */
  const UK = 'chemist.notes.up'; let up = {}, line = Promise.resolve(), store = null; try { up = JSON.parse(localStorage.getItem(UK)) || {}; } catch (e) { }
  const claudeUse = n => { try { return window.claude && claude.use ? Promise.resolve(claude.use(n)).catch(() => null) : Promise.resolve(null); } catch (e) { return Promise.resolve(null); } };
  const stamp = n => n.text + '|' + n.on, keep = () => { try { localStorage.setItem(UK, JSON.stringify(up)); } catch (e) { } };
  App.noteSync = (l, quiet) => { const now = l.slice(); line = line.then(async () => {
    if (!store) store = await claudeUse('db'); if (!store) return; let sent = 0, failed = 0;
    for (const n of now) if (up[n.id] !== stamp(n)) try { await store.doc('changes/' + n.id).set({ text: n.text, app: n.app || '', page: (n.page || []).join(' > ') || 'First page', open: n.open || '', on: n.on || '', lang: n.lang || '', at: n.at }); up[n.id] = stamp(n); sent++; } catch (e) { failed++; }
    for (const id of Object.keys(up)) if (!now.some(n => n.id === id)) try { await store.doc('changes/' + id).delete(); delete up[id]; } catch (e) { }
    keep(); if (!quiet && failed) App.toast('Not sent. Use Copy all'); else if (!quiet && sent) App.toast('Saved for Claude');
  }).catch(() => { }); };
  App.noteSend = get => { const b = h('button', { type: 'button', class: 'main', id: 'sendall' }, t('Send to Claude')); b.style.display = 'none';
    claudeUse('room').then(async r => { if (!r || !r.canSendToClaudeSession || await r.canSendToClaudeSession().catch(() => 'off') !== 'available') return; b.style.display = '';
      b.onclick = () => { r.sendToClaudeSession({ changes: get() }, { deliver: 'userActivation' in MessageEvent.prototype ? 'send' : 'stage' }).then(() => App.toast('Check the channel')).catch(() => App.toast('Not sent. Use Copy all')); }; }).catch(() => { }); return b; };
  App.words({ 'Saved for Claude': 'Claude కోసం సేవ్ అయింది', 'Not sent. Use Copy all': 'వెళ్లలేదు. "అన్నీ కాపీ" నొక్కండి', 'Send to Claude': 'Claude కు పంపండి', 'Check the channel': 'చానల్‌లో చూడండి' });
  setTimeout(() => { try { const l = JSON.parse(localStorage.getItem('chemist.notes') || '[]'); if (Array.isArray(l) && l.length) App.noteSync(l, true); } catch (e) { } }, 1500);
  /* first opening: the main page with three doors. After a photo, a phone may have closed the page: open it where he was */
  const start = App.start; App.start = function () { const r = start.apply(this, arguments); setTimeout(() => { let k = 0, at = ''; try { k = +localStorage.getItem(NK + '-pick'); at = JSON.parse(localStorage.getItem(NK + '-at') || '[]')[1] || ''; } catch (e) { } if (k && Date.now() - k < 3e5 && /^(up|make|di|whole|news)\b/.test(at)) open(at); else if (!read().door && !location.hash) open('gate'); }, 0); return r; };
}
