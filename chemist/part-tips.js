/* One short line after a search from the first page, about one search in five, and the News page (owner, 25 Dec 2026).
   The lines are in lines.js, the news in news.json: that one file can be replaced without changing the app; the last one stays on the phone for use without internet.
   The news is written and checked by the coordinator, only shown here: a line goes 6 months after its date, or after its own last day (until). No links on the page. */
{
  const { h, t, day, screen, go } = App, KEY = 'chemist.news', $ = id => document.getElementById(id), lang = () => document.documentElement.lang || 'en', say = x => x[lang()] || x.en, today = () => Sale.today();
  const good = j => (j && Array.isArray(j.items) ? j.items.slice(0, 200).filter(x => x && typeof x.en === 'string' && x.en.length < 500 && /^20\d\d-\d\d-\d\d$/.test(x.date) && (!x.until || /^20\d\d-\d\d-\d\d$/.test(x.until))) : null);
  let NEWS = null, asked = null; try { NEWS = good(JSON.parse(localStorage.getItem(KEY))); } catch (e) { }
  /* the newest file, asked once in an opening; what is on the phone is shown at once */
  const load = () => asked || (asked = fetch('news.json', { cache: 'no-cache' }).then(r => (r.ok ? r.json() : null)).then(j => { const l = good(j); if (l) { NEWS = l; try { localStorage.setItem(KEY, JSON.stringify({ items: l })); } catch (e) { } } }).catch(() => { asked = null; }));
  const half = d => { const x = new Date(d + 'T12:00'); x.setMonth(x.getMonth() + 6); return Acc.local(x.toISOString()); };
  const news = () => (NEWS || []).filter(x => half(x.date) > today() && (!x.until || x.until >= today())).sort((a, b) => (a.date < b.date ? 1 : -1));
  const list = () => { const l = news(); screen([l.length ? l.map(x => h('div', { class: 'item newsrow' }, h('span', {}, h('small', {}, day(x.date) + ' · ' + t(x.group || 'News')), h('span', { class: 'nt', 'data-raw': '' }, say(x))))) : h('div', { class: 'say' }, t('No news now'))], [['Back', () => App.back(), 'back']]); };
  App.part({ key: 'news', title: 'News', color: 'sky', options: () => [], opens: () => { list(); load().then(() => { if (App.where()[1] === 'News' && !document.querySelector('#say:focus')) list(); }); }, again: list, words: () => list() }, {
    News: 'వార్తలు', 'No news now': 'ఇప్పుడు వార్తలు లేవు', 'New medicine': 'కొత్త మందు', 'Rules (draft)': 'నిబంధనలు (ప్రతిపాదన)', Market: 'మార్కెట్', 'Trade and distribution': 'వ్యాపారం, సరఫరా', World: 'ప్రపంచం'
  });
  /* ---- the line ---- */
  const press = id => { const b = $(id); if (b) b.click(); };
  const SHOP = {
    soon: [() => Marks.expiry('soon').length, () => { go('exp'); press('x-soon'); }], expired: [() => Marks.expiry('expired').length, () => { go('exp'); press('x-expired'); }], short: [() => Shortage.list('').length, () => { go('short'); App.listView(); }],
    slow: [() => Marks.slow(12).length, () => { go('slow'); press('x-12'); }], nobill: [() => (App.has('nobill') ? Reg.notBilled().length : 0), () => go('nobill')], topay: [() => Acc.toPay().filter(d => d.payby && d.left_days >= 0 && d.left_days <= 7).length, () => { go('acc'); App.topay(); }],
    dues: [() => Acc.due('in').length, () => { go('acc'); press('dues'); }], refill: [() => Orders.due().filter(x => x.due <= Orders.inDays(7)).length, () => { go('pat'); press('refills'); }]
  };
  let S = {}; try { S = JSON.parse(localStorage.getItem('chemist.lines') || '{}') || {}; } catch (e) { } const keep = () => { try { localStorage.setItem('chemist.lines', JSON.stringify(S)); } catch (e) { } };
  /* what to say now: first his own shop when there is something real (each once a day), then news and a day's line by turns, never the same one before all have come */
  function pick() {
    const L = self.LINES || [], d = today(); if (S.day !== d) { S.day = d; S.told = []; }
    for (const x of L.filter(x => x.k && SHOP[x.k] && !S.told.includes(x.k)).sort(() => Math.random() - .5)) { let n = 0; try { n = SHOP[x.k][0](); } catch (e) { } if (n > 0 && S.last !== 'shop') { S.told.push(x.k); S.last = 'shop'; return { text: say(x).replace('{n}', n), go: SHOP[x.k][1] }; } }
    const N = news(), any = (l, seen, id) => { let a = l.filter(x => !seen.includes(id(x))); if (!a.length) { seen.length = 0; a = l; } const x = a[Math.floor(Math.random() * a.length)]; seen.push(id(x)); return x; };
    S.last = 'other'; if (N.length && !(S.turn = !S.turn)) return { text: say(any(N, S.news = S.news || [], x => x.date + x.id)), go: () => go('news') };
    const D = L.filter(x => !x.k); return D.length ? { text: say(any(D, S.seen = S.seen || [], x => L.indexOf(x))) } : null;
  }
  let off = null;
  App.tip = sure => {
    if (off) off(); if (!Sign.on || (!sure && Math.random() >= .2)) return; load(); const where = () => App.where().join() + document.querySelectorAll('main *').length;
    const t0 = setTimeout(() => {
      if (document.hidden || Sign.quiet({ key: App.at && App.at() }) || ($('say') && $('say').value) || !$('dock') || Voice.on) return; const x = pick(); keep(); if (!x) return;
      const e = h(x.go ? 'button' : 'div', { id: 'tip', type: x.go ? 'button' : null, 'data-raw': '', onclick: x.go ? () => { off(); x.go(); } : null }, h('span', {}, x.text)); e.style.bottom = innerHeight - $('dock').getBoundingClientRect().top + 10 + 'px'; document.body.append(e); const t1 = setTimeout(() => off && off(), 6000), o = off; off = () => { clearTimeout(t1); e.remove(); off = null; };
    }, 1500); off = () => { clearTimeout(t0); off = null; };
  };
  /* any tap or letter elsewhere ends it */
  ['pointerdown', 'keydown', 'input'].forEach(e => document.addEventListener(e, x => { if (off && !(x.target.closest && x.target.closest('#tip'))) off(); }, { capture: true, passive: true })); document.addEventListener('visibilitychange', () => { if (document.hidden && off) off(); });
}
