/* The pencil: the owner's own notes of what to change, on every page (owner, 22 Dec 2026).
   Hidden for everybody until this phone turns it on: the word "pencil" in the bottom box, or the link with #pencil. This only hides a button; it protects nothing.
   Tap it: the bottom box takes one note, by typing or by mic, kept exactly as he wrote it. The app adds the page, what was open, the language and the time; a tap on any button or word says which one he means.
   What is open behind the note stays as it is. Notes live only on this phone, apart from the stock, and go nowhere by themselves: "Copy all" gives them as plain text. */
{
  const { h, t, toast } = App, KEY = 'chemist.notes', PEN = 'chemist.pencil', $ = id => document.getElementById(id), root = document.documentElement;
  const NAMES = { te: 'Telugu', hi: 'Hindi', ur: 'Urdu', en: 'English' }, VOICE = { te: 'te-IN', hi: 'hi-IN', ur: 'ur-IN', en: 'en-IN' };
  const plain = s => String(s || '').replace(/[\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim(), cut = s => (s.length > 70 ? s.slice(0, 69).trim() + '…' : s);
  let mem = [], kept = true, on = false, mode = '', half = '', word = '', at = null, swallow = false;
  const read = () => { try { const l = JSON.parse(localStorage.getItem(KEY) || '[]'); if (kept && Array.isArray(l)) mem = l; } catch (e) { kept = false; } return mem; };
  const write = l => { mem = l; try { localStorage.setItem(KEY, JSON.stringify(l)); kept = true; } catch (e) { kept = false; } paint(); return kept; };

  /* the page's own names are kept in English too, so that whoever reads the copied text knows the place */
  function place() {
    const m = $('main'), w = App.where(), one = q => { const e = m.querySelector(q); return e ? plain(e.textContent) : ''; }, two = [...new Set([one('.what b'), one('#q')])].filter(Boolean).join(': ');
    return { app: document.title, page: w, here: w.map(t), open: cut(two || one('.count span,#reply p,.paper h2,h2')), lang: root.lang };
  }
  /* the distributor's page does not know the chemist's words, so his own words for the place are kept with the note */
  const spot = (n, i, k) => (t(k) !== k || root.lang === 'en' ? t(k) : (n.here || [])[i] || k), both = (n, i, k) => { const w = (n.here || [])[i] || k; return w === k ? k : k + ' (' + w + ')'; };
  const pageOf = (n, f) => (n.page.length ? n.page : ['First page']).map((k, i) => f(n, i, k)).join(' > ');
  const when = n => { const d = new Date(n.at); return [d.getDate(), d.getMonth() + 1].map(x => String(x).padStart(2, '0')).join('/') + '/' + d.getFullYear() + ', ' + d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }); };
  const text = l => 'My changes: ' + l.length + '\n\n' + l.map((n, i) => [(i + 1) + '. ' + n.app + ': ' + pageOf(n, both), n.open && '   Open: ' + n.open, n.on && '   Button or word: ' + n.on, '   ' + (NAMES[n.lang] || n.lang) + ', ' + when(n), '   Change: ' + n.text.replace(/\n/g, '\n   ')].filter(Boolean).join('\n')).join('\n\n') + '\n';

  /* ---- the pencil and its box ---- */
  const pic = d => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', d); s.append(p); return s; };
  const pen = h('button', { type: 'button', id: 'pen', hidden: true, onclick: () => (mode ? away() : note()) }, pic('M4 20l1-4.5L16.5 4a2 2 0 013 0l.5.5a2 2 0 010 3L8.5 19zM14.5 6l3.5 3.5')), box = h('div', { id: 'notebox', hidden: true }), list = h('section', { id: 'notelist', hidden: true });
  $('lang').before(pen); $('low').append(box); $('boxes').after(list);
  function paint() { pen.hidden = !on; pen.setAttribute('aria-pressed', String(!!mode)); document.body.classList.toggle('noting', mode === 'note'); document.body.classList.toggle('mynotes', mode === 'list' || mode === 'one'); box.hidden = !mode; list.hidden = !(mode === 'list' || mode === 'one'); }
  new MutationObserver(() => { pen.setAttribute('aria-label', t('Write a change')); if (mode === 'list' || mode === 'one') show(); }).observe(root, { attributes: true, attributeFilter: ['lang'] }); /* he chose another language */
  function meant(e, w) { document.querySelectorAll('.meant').forEach(x => x.classList.remove('meant')); word = w || ''; if (e) e.classList.add('meant'); }
  const enter = () => { if (!mode) try { history.pushState({ note: 1 }, ''); } catch (e) { } };
  function hide() { Voice.drop(); meant(); mode = ''; at = null; box.replaceChildren(); list.replaceChildren(); paint(); }
  function away() { if (!mode) return; hide(); try { if (history.state && history.state.note) { swallow = true; history.back(); } } catch (e) { swallow = false; } }
  /* the phone's Back closes the note first; shell.js asks here */
  App.shut = () => { if (swallow) { swallow = false; return true; } if (!mode) return false; hide(); return true; };

  const chip = (w, f, id) => h('button', { type: 'button', class: 'opt', id, onclick: f }, h('span', {}, w));
  function entry(chips, value, done) {
    const inp = h('textarea', { id: 'note', rows: '1', dir: 'auto', placeholder: t('What to change?'), 'aria-label': t('What to change?') }); inp.value = value;
    const go = h('button', { id: 'notego', class: 'go', 'aria-label': t('Save') }, pic('M5 12.5l4.5 4.5L19 7.5')), mic = h('button', { type: 'button', id: 'notemic', 'aria-label': t('Speak') }, pic('M12 3a3 3 0 00-3 3v5a3 3 0 006 0V6a3 3 0 00-3-3zM6 11a6 6 0 0012 0M12 17v4'));
    const fit = () => { inp.style.height = 'auto'; inp.style.height = Math.min(inp.scrollHeight, 132) + 'px'; go.hidden = !inp.value.trim(); if (mode === 'note') half = inp.value; };
    mic.onclick = () => {
      if (Voice.on) { Voice.stop(); return; } let was = inp.value.trim() ? inp.value.trim() + ' ' : ''; const no = () => { inp.focus(); toast('Voice does not work here. Tap the mic on your keyboard and speak', null, 9000); };
      const ok = Voice.start(VOICE[root.lang], (heard, final) => { inp.value = was + heard; if (final) was += heard.trim() + ' '; fit(); }, why => { mic.classList.remove('on'); mic.setAttribute('aria-label', t('Speak')); if (why === 'no') no(); else if (!inp.value.trim() && why !== 'hidden') toast('Nothing heard. Speak again'); });
      if (ok) { mic.classList.add('on'); mic.setAttribute('aria-label', t('Stop')); } else no();
    };
    inp.addEventListener('input', fit); inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); inp.form.requestSubmit(); } });
    box.replaceChildren(h('div', { class: 'opts' }, chips), h('form', { class: 'pill', onsubmit: e => { e.preventDefault(); Voice.drop(); const v = inp.value.trim(); if (v) done(v); else inp.focus(); } }, inp, mic, go)); fit();
  }
  const mine = n => t('My changes') + (n ? ' (' + n + ')' : '');
  function note() {
    enter(); if (mode !== 'note') at = place(); mode = 'note'; paint(); const n = read().length, fresh = read().filter(x => !x.out).length;
    entry([chip(t('Cancel'), () => { half = ''; away(); }, 'notecancel'), n > 0 && chip(mine(fresh), show, 'mychanges')], half, v => { const l = read().concat(Object.assign({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at: Date.now(), text: v, on: word }, at)), ok = write(l); half = ''; away(); toast(ok ? 'Noted' : 'Saved until you close this page'); });
  }
  /* a tap on the page while the note is open does not open anything: it says which button or word he means */
  const outside = e => mode === 'note' && !e.target.closest('#notebox,#pen,#toast');
  const said = e => { if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName)) return plain(e.getAttribute('aria-label') || e.placeholder || e.value); const c = e.cloneNode(true); c.querySelectorAll('.e,svg').forEach(x => x.remove()); return plain(c.textContent) || plain(e.getAttribute('aria-label')); };
  document.addEventListener('click', e => {
    if (!outside(e)) return; e.preventDefault(); e.stopImmediatePropagation();
    const press = e.target.closest('button'); let x = press && said(press).length <= 70 ? press : e.target; if (/^(MAIN|BODY|HTML|HEADER|FOOTER|NAV)$/.test(x.tagName) || /^(low|dock|side|boxes)$/.test(x.id)) { meant(); return; }
    if (!said(x) || said(x).length > 70) x = x.closest('button,.item') || x; const w = cut(said(x)); if (!w) return; if (x.classList.contains('meant')) meant(); else meant(x, w);
  }, true);
  ['mousedown', 'pointerdown', 'submit'].forEach(k => document.addEventListener(k, e => { if (outside(e)) { if (k !== 'pointerdown') e.preventDefault(); e.stopImmediatePropagation(); } }, true));

  /* ---- My changes: read, correct, remove, copy ----
     A copied note is "already sent": it waits below and is not copied again with the next ones (owner, 22 Dec, 10:27 PM: "unable to remove rest others"). Each note has its own remove button, and one tap removes all; Undo brings them back */
  let more = false;
  const drop = ids => { const was = read(); write(was.filter(n => !ids.has(n.id))); show(); toast(ids.size > 1 ? 'Removed all' : 'Removed', () => { const now = new Set(read().map(n => n.id)); write(was.concat(read().filter(n => !was.some(x => x.id === n.id))).filter(n => now.has(n.id) || ids.has(n.id))); show(); }, 12000); };
  const row = (n, i) => h('div', { class: 'item nrow', 'data-id': n.id }, h('button', { type: 'button', class: 'nopen', onclick: () => one(n.id) }, h('b', { 'data-raw': '', dir: 'auto' }, n.text), h('small', {}, (i + 1) + '. ' + pageOf(n, spot) + (n.app === document.title ? '' : ' · ' + t(n.app))), (n.open || n.on) && h('small', { 'data-raw': '' }, [n.open, n.on && '“' + n.on + '”'].filter(Boolean).join(' · ')), h('small', {}, when(n))), h('button', { type: 'button', class: 'nx', 'aria-label': t('Remove'), onclick: () => drop(new Set([n.id])) }, pic('M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10 11v5M14 11v5')));
  function show() {
    enter(); Voice.drop(); meant(); mode = 'list'; const all = read(), l = all.filter(n => !n.out), old = all.filter(n => n.out); paint();
    list.replaceChildren(h('div', { class: 'count' }, h('span', {}, mine(l.length))), ...(l.length ? l.map(row).reverse() : [h('div', { class: 'say' }, t(old.length ? 'No new notes' : 'Nothing here yet'))]),
      ...(old.length ? [h('button', { type: 'button', class: 'opt', id: 'notesent', 'aria-expanded': String(more), onclick: () => { more = !more; const y = scrollY; show(); scrollTo(0, y); } }, h('span', {}, t('Already sent') + ' (' + old.length + ')')), ...(more ? old.map(row).reverse() : [])] : []));
    box.replaceChildren(h('div', { class: 'opts' }, chip(t('Close'), away, 'noteclose'), all.length > 0 && chip(t('Remove all'), () => drop(new Set(all.map(n => n.id))), 'noteclear'), !l.length && old.length > 0 && chip(t('Copy again'), () => copy(old), 'copyagain')), l.length ? h('div', { class: 'pair' }, h('button', { type: 'button', class: 'main', id: 'copyall', onclick: () => copy(l) }, t('Copy all'))) : ''); scrollTo(0, 0);
  }
  function one(id) {
    const n = read().find(x => x.id === id); if (!n) { show(); return; } mode = 'one'; paint(); list.querySelectorAll('.item').forEach(x => { x.hidden = x.dataset.id !== id; });
    entry([chip(t('Back'), show, 'noteback'), chip(t('Remove'), () => drop(new Set([id])), 'noteremove')], n.text, v => { write(read().map(x => (x.id === id ? Object.assign({}, x, { text: v, out: v === x.text && x.out }) : x))); show(); toast('Noted'); });
  }
  async function copy(l) {
    const s = text(l); let ok = false; const a = h('textarea', { readonly: true, class: 'copybox' }); a.value = s;
    document.body.append(a); a.select(); a.setSelectionRange(0, s.length); try { ok = document.execCommand('copy'); } catch (e) { } a.remove(); /* this older way also works inside the Android app */
    if (!ok) try { await navigator.clipboard.writeText(s); ok = true; } catch (e) { }
    if (ok) { const ids = new Set(l.map(n => n.id)); write(read().map(n => (ids.has(n.id) ? Object.assign({}, n, { out: 1 }) : n))); show(); toast('Copied'); return; }
    a.className = 'copyshow'; list.replaceChildren(a); a.focus(); a.select(); toast('Press and hold the words to copy'); /* no phone should come here; then he copies by hand */
  }

  /* ---- turning it on or off on this phone ---- */
  const turn = v => { on = v; if (!v && mode) away(); try { localStorage.setItem(PEN, v ? '1' : '0'); } catch (e) { } paint(); toast(v ? 'The pencil is here' : 'The pencil is hidden'); };
  const WORD = /^(the )?(pencil|pensil|pen sil|పెన్సిల్|పెన్సిలు|पेंसिल|पेन्सिल|پنسل|پینسل)$/i;
  App.said = s => { if (!WORD.test(plain(s).replace(/[.।۔!]+$/, ''))) return false; turn(!on); return true; };
  const link = () => { if (location.hash !== '#pencil') return; try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) { } turn(true); };
  try { on = localStorage.getItem(PEN) === '1'; } catch (e) { } read(); paint(); link(); addEventListener('hashchange', link);
  addEventListener('storage', e => { if (e.key === PEN) { on = e.newValue === '1'; paint(); } if (e.key === KEY && mode === 'list') show(); });
  App.notes = { on: () => on, put: v => { const ok = write(read().concat(Object.assign({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at: Date.now(), text: v, on: '' }, place()))); toast(ok ? 'Noted' : 'Saved until you close this page'); }, text: () => text(read().filter(n => !n.out)) };
  App.words({ Noted: 'రాసుకున్నాను', 'Write a change': 'మార్పు రాయండి', 'What to change?': 'ఏం మార్చాలి?', 'My changes': 'నా మార్పులు', 'First page': 'మొదటి పేజీ', 'Copy all': 'అన్నీ కాపీ చేయండి', Copied: 'కాపీ అయింది', 'Remove all': 'అన్నీ తీసేయండి', 'Removed all': 'అన్నీ తీసేశాను', Removed: 'తీసేశాను', 'Already sent': 'పంపినవి', 'No new notes': 'కొత్తవి ఏమీ లేవు', 'Copy again': 'మళ్లీ కాపీ చేయండి', 'The pencil is here': 'పెన్సిల్ వచ్చింది', 'The pencil is hidden': 'పెన్సిల్ దాచాను', 'Press and hold the words to copy': 'కాపీ చేయడానికి మాటలను నొక్కి పట్టుకోండి', 'Chemist app': 'కెమిస్ట్ యాప్', Distributor: 'డిస్ట్రిబ్యూటర్' });
}
