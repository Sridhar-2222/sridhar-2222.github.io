/* The pencil (owner, 25 Dec 2026: "Give me options to suggest edit in all screens and provide the app all pages to me").
   After the pencil of Chemist Book, written anew for this app's pages. A bar under the name on every page: Write a change, All pages, My changes.
   Write a change: tap a button or word on the page, then type or speak. The app adds the page, the language and the time. Notes stay on this phone only and go nowhere by themselves; Copy all gives plain text.
   SHOW: on this private page the bar is there from the start. The public copy starts without it (build-public.cjs); there #pencil or the word "pencil" brings it. */
{
  const SHOW = false;
  const { h, t, M, S, $, PAGES } = HM, KEY = 'health-mart-1-notes', PEN = 'health-mart-1-pen', root = document.documentElement;
  const NAMES = { te: 'Telugu', hi: 'Hindi', ur: 'Urdu', en: 'English' };
  const flat = s => String(s || '').replace(/[\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim(), cut = s => (s.length > 70 ? s.slice(0, 69).trim() + '…' : s);
  const put = (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } };
  let mem = [], on = SHOW, mode = '', half = '', word = '', at = null, gone = null, more = false, seen = '', roll = 0;
  const read = () => { try { const l = JSON.parse(localStorage.getItem(KEY) || 'null'); if (Array.isArray(l)) mem = l; } catch { /* kept until the page closes */ } return mem; };
  const write = l => { mem = l; const ok = put(KEY, JSON.stringify(l)); bar(); return ok; };

  /* ---- all pages, side by side. A page that needs an item (one order, one bill) takes the first one in the made-up data, and is left out when there is none ---- */
  const one = (L, r, f) => { const x = (L || []).find(f || (() => true)); return x ? r + '-' + x.id : ''; };
  const trade = (k, name) => [name, [[k, 'First page'], [k + '-all', 'All'], [k + '-reqs', 'Reply to shop enquiries'], [one(k === 'd' && S().reqs, 'd-req', r => r.ans.d1), 'One request'], [k + '-orders', 'Send orders'], [one(k === 'd' && S().orders, 'd-order', o => o.d === 'd1'), 'One order'], [k + '-up', 'Put your items list, catalogue'], [k + '-one', 'Write one product'], [k + '-list', 'Your stock, MRPs'], [k === 'd' && 'd-item-m1', 'One product'], [k + '-offers', 'Display your offers'],
    [k === 'd' && 'd-offer-m1', 'One offer'], [k === 'd' && 'd-bank', 'Drug Bank'], [k + '-shops', 'Your customers, medical shops'], [k === 'd' && 'd-shop-c2', 'One shop'], [k + '-msg', 'Talk regularly, reply'], [k + '-say-come', 'Medicine has come'], [k + '-say-ret', 'Any returns?'], [k + '-say-pay', 'Payment day'], [k + '-docs', 'Accounts details'], [k + '-cats', "See others' catalogues"], [k + '-who', 'See another business']]];
  const LIST = () => { const s = S(), c = s.care || {}, bed = (Care.inBeds() || [])[0], B = c.books || []; return [
    ['First page', [['start', 'First page'], ['x-pc', 'Patient', 'Chemist'], ['x-b', 'Drug Bank'], ['x-o', 'Patient', 'Doctor'], ['x-h', 'Patient', 'Hospital'], ['x-l', 'Patient', 'Lab'], ['x-y', 'Patient', 'Physio'], ['x-d', 'Chemist', 'Distributor'], ['x-s', 'Chemist', 'Surgicals'], ['x-i', 'Chemist', 'Critical care'], ['x-n', 'Chemist', 'Consumer products'], ['more', 'More'], ['round', 'See how it works'],
      ['wa', 'WhatsApp sample'], ['wa-in-pat', 'WhatsApp sample', 'Patient'], ['wa-in-chem', 'WhatsApp sample', 'Chemist'], ['wa-in-trade', 'WhatsApp sample', 'What do you sell?']]],
    ['Patient', [['p', 'First page'], ['p-all', 'All'], ['p-join', 'Join'], ['p-slip', 'Upload prescription'], ['p-find', 'Check medicine'], ['p-ask-m1', 'One medicine'], ['p-asks', 'Answers'], ['p-med', 'My medicines'], ['p-take', 'How to take it'], ['p-refills', 'Next refill'], ['p-bills', 'My bills'], [one(s.bills, 'p-bill', b => b.pat === s.me), 'One bill'], ['p-doubt', 'Ask a doubt'], ['p-shop', 'My chemist'], ['p-docs', 'My papers'], ['p-care', 'Doctor, lab'], ['p-care-o', 'Doctor'], ['p-care-h', 'Hospital'], ['p-care-l', 'Lab'], ['p-care-y', 'Physio'], ['p-book-o1', 'Book a visit'], ['p-book-l1', 'Book a test'], ['p-book-y1', 'Book physio'],
      ['p-circle', 'Family Circle'], ['p-members', 'Members'], ['p-voice', 'Voice message'], ['p-need', 'I need'], ['p-card', 'Emergency Card'], ['p-cardedit', 'Emergency Card', 'Write'], ['p-blood', 'Blood Help'], ['p-bloodnew', 'Ask for blood'], ['p-later', 'More services']]],
    ['Chemist', [['c', 'First page'], ['c-all', 'All'], ['c-asks', 'Patient requests'], [one(s.asks, 'c-ask'), 'One request'], [one(s.asks, 'c-same'), 'Same medicine, other brand'], ['c-stock', 'Check stock'], ['c-short', 'Shortage'], ['c-exp', 'Expiry list'], ['c-inv', "Distributor's bill"], ['c-find', 'Distributor name, rate'], ['c-item-m1', 'One product'], ['c-buy-m1-d1', 'Buy'], ['c-reqs', 'Ask all distributors'], ['c-askall-m1', 'Ask all distributors', 'One product'], [one(s.reqs, 'c-req', r => r.shop === 'c1'), 'One request'], ['c-orders', 'My orders'], [one(s.orders, 'c-order', o => o.shop === 'c1'), 'One order'], ['c-my', 'My shop'],
      ['c-bank', 'Drug Bank'], ['c-bank-same', 'Same medicine, other brand'], ['c-bank-price', 'Compare prices'], ['c-bank-ban', 'Banned and stopped'], ['c-bank-doc', 'Ask the doctor list'], ['c-brand-1968', 'One medicine'], ['c-pats', 'My patients'], ['c-pat-p1', 'One patient'], ['c-dists', 'My distributors'], ['c-ext', 'Other chemists'], ['c-extnew', 'Which one is extra?'], ['c-extset-m1', 'Show to other chemists'], ['c-docs', 'Accounts details'], ['c-doc-o3', 'One bill'], ['c-cats', 'Catalogues'], ['c-cat-d3', 'Catalogues', 'Surgicals'], ['c-serv', 'Door delivery, patient services']]],
    trade('d', 'Distributor'), trade('s', 'Surgicals'), trade('i', 'Critical care'), trade('n', 'Consumer products'),
    ['Doctor', [['o', 'First page'], ['o-rx', 'Write prescription'], ['o-ref-l', 'Send to lab'], ['o-ref-y', 'Send to physio'], ['o-pats', "Today's patients"], ['o-pat-p2', 'One patient'], ['o-rep-p2', 'Last report']]],
    ['Hospital', [['h', 'First page'], ['h-all', 'All'], ['h-rec', 'Reception'], ['h-new', 'Patient has come'], ['h-admit', 'Give a bed'], ['h-round', 'Doctor round'], [bed && 'h-round-' + bed.id, 'Doctor round', 'One patient'], ['h-nurse', 'Nurse'], [bed && 'h-nurse-' + bed.id, 'Nurse', 'One patient'], ['h-lab', 'Lab'], ['h-ph', 'Pharmacy'], ['h-bill', 'Discharge and bill'], [bed && 'h-bill-' + bed.id, 'One bill'], ['h-opd', 'OPD queue'], ['h-dis', 'Discharge'], ['h-rfq', 'Buy surgicals'], ['h-night', 'Night review']]],
    ['Lab', [['l', 'First page'], ['l-book', 'New bookings'], [one(B, 'l-one', b => b.to === 'l1'), 'One booking'], ['l-up', 'Upload report'], ['l-home', 'Home collections'], ['l-rfq', 'Order kits']]],
    ['Physio', [['y', 'First page'], ['y-today', "Today's sessions"], [one(B, 'y-one', b => b.to === 'y1'), 'One booking'], ['y-refs', 'Doctor referrals'], ['y-home', 'Home visits'], ['y-rfq', 'Order equipment']]]
  ].map(([g, L]) => [g, L.filter(x => { if (!x[0]) return false; const k = x[0].split('-').slice(0, 2).join('-').replace(/^[sin](?=-|$)/, 'd'); return x[0] === 'start' || PAGES[k]; })]); };
  /* a page opens with its made-up trader or patient, so that nobody meets a question first */
  function visit(r) { const d = r.split('-')[0]; if (M.DOORS[d] && !S().tr[d]) S().tr[d] = M.dists().find(x => x.sells.includes(M.DOORS[d][0])).id; if (d === 'p' && r !== 'p-join' && !S().me) M.join('4821'); HM.save(); seen = r; hide(); HM.open(r); scrollTo(0, 0); }
  const here = () => location.hash.slice(1) || 'start', names = (x, f) => x.slice(1).map(f).join(' + ');
  function place() {
    const r = here(), L = LIST(), two = r.split('-').slice(0, 2).join('-'), at = f => { for (const [g, P] of L) for (const x of P) if (f(x[0])) return [g, x]; return null; }, hit = at(k => k === r) || at(k => k.split('-').slice(0, 2).join('-') === two) || at(k => k === r.split('-')[0]) || [L[0][0], L[0][1][0]];
    const e = $('main').querySelector('h2'); return { go: r, page: [hit[0], ...hit[1].slice(1).filter(k => k !== hit[0])], open: e ? cut(flat(e.textContent)) : '', lang: root.lang };
  }
  const when = x => { const d = new Date(x.at); return [d.getDate(), d.getMonth() + 1].map(v => String(v).padStart(2, '0')).join('/') + '/' + d.getFullYear() + ', ' + d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }); };
  const text = l => document.title + '. My changes: ' + l.length + '\n\n' + l.map((x, i) => [(i + 1) + '. ' + x.page.join(' > ') + ' (#' + x.go + ')', x.open && '   Open: ' + x.open, x.on && '   Button or word: ' + x.on, '   ' + (NAMES[x.lang] || x.lang) + ', ' + when(x), '   Change: ' + x.text.replace(/\n/g, '\n   ')].filter(Boolean).join('\n')).join('\n\n') + '\n';

  /* ---- the bar, the note box and the lists ---- */
  const tools = h('nav', { class: 'wrap', id: 'penbar' }), box = h('div', { id: 'notebox', hidden: true }), list = h('section', { id: 'notelist', class: 'wrap', hidden: true });
  $('low').append(box); $('main').after(list);
  const tool = (id, w, f, now) => h('button', { type: 'button', id, 'aria-pressed': String(!!now), onclick: f }, w), mine = () => { const k = read().filter(x => !x.out).length; return t('My changes') + (k ? ' (' + k + ')' : ''); };
  function bar() {
    const wide = mode === 'list' || mode === 'one' || mode === 'pages'; tools.hidden = !on; tools.setAttribute('aria-label', t('Write a change'));
    tools.replaceChildren(tool('pen', t('Write a change'), () => (mode === 'note' ? away() : note()), mode === 'note'), tool('allpages', t('All pages'), () => (mode === 'pages' ? away() : pages()), mode === 'pages'), tool('mychanges', mine(), () => (mode === 'list' ? away() : show()), mode === 'list' || mode === 'one'));
    document.body.classList.toggle('noting', mode === 'note'); document.body.classList.toggle('mynotes', wide); box.hidden = !mode || mode === 'pages'; list.hidden = !wide;
  }
  function meant(e, w) { document.querySelectorAll('.meant').forEach(x => x.classList.remove('meant')); word = w || ''; if (e) e.classList.add('meant'); }
  const enter = () => { if (!mode) try { history.pushState({ note: 1 }, ''); } catch { /* Back then goes to the page before */ } };
  function hide() { if (HM.hush) HM.hush(); meant(); mode = ''; at = null; gone = null; box.replaceChildren(); list.replaceChildren(); bar(); }
  function away() { hide(); try { if (history.state && history.state.note) history.back(); } catch { /* nothing to undo */ } }
  addEventListener('popstate', () => { if (mode && !(history.state && history.state.note)) hide(); });
  const chip = (w, f, id) => h('button', { type: 'button', class: 'lite', id, onclick: f }, w);
  function entry(chips, value, save) {
    const inp = h('textarea', { id: 'note', rows: '1', dir: 'auto', placeholder: t('What to change?'), 'aria-label': t('What to change?') }), go = h('button', { type: 'submit', id: 'notego', 'aria-label': t('Save') }), mic = h('button', { type: 'button', id: 'notemic', 'aria-label': t('Speak'), onclick: () => HM.talk() });
    inp.value = value; go.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'; mic.innerHTML = $('mic').innerHTML;
    const fit = () => { inp.style.height = 'auto'; inp.style.height = Math.min(inp.scrollHeight, 132) + 'px'; go.hidden = !inp.value.trim(); if (mode === 'note') half = inp.value; }; inp.addEventListener('input', fit);
    box.replaceChildren(h('div', { class: 'opts' }, chips), h('form', { id: 'noteform', onsubmit: e => { e.preventDefault(); if (HM.hush) HM.hush(); const v = inp.value.trim(); if (v) save(v); else inp.focus(); } }, inp, mic, go)); fit();
  }
  function note() {
    if (mode && mode !== 'note') { list.replaceChildren(); } enter(); at = place(); mode = 'note'; bar();
    entry([h('p', { id: 'noteon' }, t('Tap the button or word you mean')), chip(t('Cancel'), () => { half = ''; away(); }, 'notecancel')], half, v => { const ok = write(read().concat({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at: Date.now(), text: v, on: word, ...at })); half = ''; away(); HM.toast(ok ? 'Noted' : 'Saved until you close this page'); });
  }
  /* while a note is open a tap on the page opens nothing: it says which button or word is meant */
  const outside = e => mode === 'note' && !(e.target.closest && e.target.closest('#notebox,#penbar,#toast'));
  const said = e => { if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName)) return flat(e.getAttribute('aria-label') || e.placeholder || e.value); const c = e.cloneNode(true); c.querySelectorAll('.e,svg,.dot').forEach(x => x.remove()); const w = document.createTreeWalker(c, NodeFilter.SHOW_TEXT), o = []; while (w.nextNode()) o.push(w.currentNode.data); return flat(o.join(' ')).replace(/ ([:,.])/g, '$1') || flat(e.getAttribute('aria-label')); };
  document.addEventListener('click', e => {
    if (!outside(e)) return; e.preventDefault(); e.stopImmediatePropagation();
    const press = e.target.closest('button,a,label'); let x = press && said(press).length <= 70 ? press : e.target; if (x.closest('svg')) x = x.closest('svg').parentElement; if (/^(MAIN|BODY|HTML|HEADER|FOOTER|NAV)$/.test(x.tagName) || /^(low|dock)$/.test(x.id) || x.classList.contains('gate') || x.classList.contains('boxes') || x.classList.contains('cards')) x = null;
    if (x && (!said(x) || said(x).length > 70)) x = x.closest('button,.card') || x; const w = x ? cut(said(x)) : '', again = x && x.classList.contains('meant'); meant(w && !again ? x : null, w && !again ? w : ''); if ($('noteon')) $('noteon').textContent = word ? '“' + word + '”' : t('Tap the button or word you mean');
  }, true);
  ['mousedown', 'pointerdown', 'contextmenu', 'submit', 'input', 'change'].forEach(k => document.addEventListener(k, e => { if (outside(e)) { if (k !== 'pointerdown') e.preventDefault(); e.stopImmediatePropagation(); } }, true));

  function pages() {
    const from = mode; enter(); if (from === 'note') meant(); mode = 'pages'; box.replaceChildren(); bar(); const now = here(), N = read();
    list.replaceChildren(h('h2', {}, t('All pages')), ...LIST().map(([g, L]) => [h('h3', {}, t(g)), h('div', { class: 'boxes few' }, L.map(x => { const k = N.filter(m => m.go === x[0]).length; return h('button', { class: 'box', 'data-go': x[0], 'aria-current': (seen || now) === x[0] ? 'page' : null, onclick: () => { roll = scrollY; visit(x[0]); } }, h('span', {}, names(x, t)), k ? h('span', { class: 'dot' }, String(k)) : ''); }))]).flat()); scrollTo(0, roll);
  }
  /* My changes: read, correct, take out, copy. What was copied waits under Already sent and is not copied again with the next ones */
  const drop = ids => { gone = read().filter(x => ids.has(x.id)); write(read().filter(x => !ids.has(x.id))); show(true); HM.toast(ids.size > 1 ? 'Removed all' : 'Removed'); };
  const row = (x, i) => h('div', { class: 'nrow', 'data-id': x.id }, h('button', { type: 'button', class: 'nopen', onclick: () => fix(x.id) }, h('b', { dir: 'auto' }, HM.n(x.text)), h('small', {}, (i + 1) + '. ' + x.page.map(k => t(k)).join(' › ')), x.on && h('small', {}, HM.n('“' + x.on + '”')), h('small', {}, HM.n(when(x)))), h('button', { type: 'button', class: 'nx', 'aria-label': t('Remove'), onclick: () => drop(new Set([x.id])) }, '✕'));
  function show(stay) {
    enter(); if (HM.hush) HM.hush(); meant(); if (!stay) gone = null; mode = 'list'; const all = read(), l = all.filter(x => !x.out), old = all.filter(x => x.out); bar();
    list.replaceChildren(h('h2', {}, t('My changes')), ...(l.length ? l.map(row).reverse() : [h('p', { class: 'empty' }, t(old.length ? 'No new notes' : 'Nothing here yet'))]), ...(old.length ? [h('button', { type: 'button', class: 'lite', id: 'notesent', 'aria-expanded': String(more), onclick: () => { more = !more; const y = scrollY; show(); scrollTo(0, y); } }, t('Already sent') + ' (' + old.length + ')'), ...(more ? old.map(row).reverse() : [])] : []));
    box.replaceChildren(h('div', { class: 'opts' }, gone && gone.length && chip(t('Undo'), () => { const ids = new Set(read().map(x => x.id)); write(read().concat(gone.filter(x => !ids.has(x.id))).sort((a, b) => a.at - b.at)); show(); }, 'noteundo'), all.length > 0 && chip(t('Remove all'), () => drop(new Set(all.map(x => x.id))), 'noteclear'), !l.length && old.length > 0 && chip(t('Copy again'), () => copy(old), 'copyagain'), chip(t('Close'), away, 'noteclose')), l.length ? h('button', { type: 'button', class: 'main', id: 'copyall', onclick: () => copy(l) }, t('Copy all')) : ''); scrollTo(0, 0);
  }
  function fix(id) {
    const x = read().find(k => k.id === id); if (!x) return show(); mode = 'one'; bar(); list.querySelectorAll('.nrow,#notesent').forEach(e => { e.hidden = e.dataset.id !== id; });
    entry([chip(t('Back'), () => show(), 'noteback'), chip(t('Open the page'), () => visit(x.go), 'notevisit'), chip(t('Remove'), () => drop(new Set([id])), 'noteremove')], x.text, v => { write(read().map(k => (k.id === id ? { ...k, text: v, out: v === k.text && k.out } : k))); show(); HM.toast('Noted'); });
  }
  async function copy(l) {
    const s = text(l), a = h('textarea', { readonly: true, class: 'copybox' }); let ok = false; a.value = s; document.body.append(a); a.select(); a.setSelectionRange(0, s.length); try { ok = document.execCommand('copy'); } catch { /* next way */ } a.remove();
    if (!ok) try { await navigator.clipboard.writeText(s); ok = true; } catch { /* by hand, below */ }
    if (ok) { const ids = new Set(l.map(x => x.id)); write(read().map(x => (ids.has(x.id) ? { ...x, out: 1 } : x))); show(); return HM.toast('Copied'); }
    a.className = 'copyshow'; list.replaceChildren(a); a.focus(); a.select(); HM.toast('Press and hold the words to copy');
  }

  /* ---- after every page: the bar goes back under the name. A new page or language closes what was open ---- */
  let lastHash = location.hash, lastLang = root.lang;
  HM.afterDraw = () => { if (location.hash !== lastHash) { lastHash = location.hash; if (mode) hide(); } $('top').append(tools); if (root.lang !== lastLang) { lastLang = root.lang; bar(); ({ list: show, one: show, pages, note })[mode]?.(); } };
  const turn = v => { on = v; if (!v && mode) away(); put(PEN, v ? '1' : '0'); bar(); HM.toast(v ? 'The pencil is here' : 'The pencil is hidden'); };
  const WORD = /^(the )?(pencil|pensil|pen sil|పెన్సిల్|పెన్సిలు|पेंसिल|पेन्सिल|پنسل|پینسل)$/i;
  document.addEventListener('submit', e => { if (e.target.id !== 'dock' || !WORD.test(flat($('say').value).replace(/[.।۔!]+$/, ''))) return; e.preventDefault(); e.stopImmediatePropagation(); $('say').value = ''; HM.clearQ(); $('say').blur(); HM.draw(); turn(!on); }, true);
  const link = () => { if (location.hash !== '#pencil') return; try { history.replaceState(null, '', location.pathname + location.search); } catch { location.hash = 'start'; } lastHash = location.hash; HM.draw(); turn(true); };
  try { const v = localStorage.getItem(PEN); if (v) on = v === '1'; } catch { /* as SHOW */ }
  read(); bar(); HM.afterDraw(); link(); addEventListener('hashchange', link);
  HM.notes = { text: () => text(read().filter(x => !x.out)), list: LIST };
}
