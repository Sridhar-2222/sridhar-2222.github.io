/* A small demo on each of the ten box pages (owner, 28 Dec 2026: "Only that particular button should be clicked", "entire screen be not shown", "each feature should be standalone ... on the relevant screen", "All features and sub features, then tell benefits as heading", "make it more slow").
   One button at a time comes out big, is pressed and goes; the heading says its benefit. Pictures only: nothing opens, nothing is saved. Texts: demo/steps.mjs */
(() => {
  const { h, t } = App, $ = i => document.getElementById(i), COME = 3600, PRESS = 1100;
  const UI = ['Show me the demo', 'Watch the demo', 'Show it again', 'Pause', 'Go on', 'Ask for help', 'What help or benefit do you want from Chemist Smart Book? Ask here.'];
  for (const l in self.DEMOUI) App.words(Object.fromEntries(UI.map((w, k) => [w, self.DEMOUI[l][k]])), l);
  App.words({ 'Show me the demo': 'డెమో చూపించు', 'Watch the demo': 'డెమో చూడండి', 'Show it again': 'మళ్ళీ చూపించు', Pause: 'ఆపండి', 'Go on': 'కొనసాగించండి', 'Ask for help': 'సహాయం అడగండి', 'What help or benefit do you want from Chemist Smart Book? Ask here.': 'కెమిస్ట్ స్మార్ట్ బుక్ నుండి మీకు ఏ సహాయం, ఏ లాభం కావాలి? ఇక్కడ అడగండి', 'The 100 places for live help are full. The ready answers work.': 'లైవ్ సహాయం 100 మందికి నిండిపోయింది. సిద్ధంగా ఉన్న సమాధానాలు పనిచేస్తాయి.' });
  let box = null, i = 0, on = true, clock = 0;
  const shut = () => { clearTimeout(clock); if (box) box.remove(); box = null; };
  function play(key) {
    shut(); const D = self.DEMOS[key], L = D[document.documentElement.lang] ? document.documentElement.lang : 'en', n = D[L].length, src = k => 'demo/' + L + '-' + key + '-' + k + '.webp';
    const cap = h('h2', { id: 'dm-cap', 'aria-live': 'polite' }), img = h('img', { alt: '' }), pop = h('div', { id: 'dm-pop' }, img, h('i', { id: 'dm-dot', 'aria-hidden': 'true' })), num = h('p', { id: 'dm-num' }), mid = h('button', { type: 'button', id: 'dm-mid' }); i = 0; on = true;
    for (let k = 0; k < n; k++) new Image().src = src(k);
    const name = () => { mid.textContent = on ? '⏸ ' + t('Pause') : i === n - 1 ? '↻ ' + t('Show it again') : '▶ ' + t('Go on'); };
    const step = () => { clearTimeout(clock); cap.textContent = D[L][i]; num.textContent = (i + 1) + ' / ' + n; img.src = src(i); pop.className = ''; void pop.offsetWidth; pop.className = 'come'; name(); if (!on) return;
      clock = setTimeout(() => { if (!D.see[i]) pop.className = 'press'; clock = setTimeout(() => { if (i < n - 1) { i++; step(); } else { on = false; pop.className = 'come still'; name(); } }, PRESS); }, COME); };
    const move = d => { i = Math.max(0, Math.min(n - 1, i + d)); on = false; step(); };
    mid.onclick = () => { if (on) { on = false; clearTimeout(clock); pop.className = 'come still'; name(); } else { if (i === n - 1) i = 0; on = true; step(); } };
    box = h('div', { id: 'care-demo', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('Watch the demo') }, h('header', {}, h('button', { type: 'button', id: 'dm-x', 'aria-label': t('Close'), onclick: shut }, '✕')), cap, h('div', { id: 'dm-pic' }, pop), num, h('footer', {}, h('button', { type: 'button', id: 'dm-back', 'aria-label': t('Back'), onclick: () => move(-1) }, '‹'), mid, h('button', { type: 'button', id: 'dm-next', 'aria-label': t('Next'), onclick: () => move(1) }, '›')));
    document.body.append(box); step();
  }
  const was = App.shut; App.shut = () => { if (!box) return was ? was() : false; try { history.pushState({ care: 1, d: ((history.state && history.state.d) || 0) + 1 }, ''); } catch (e) { } shut(); return true; }; /* the phone's Back closes the demo first */
  document.addEventListener('visibilitychange', () => { if (document.hidden && box && on) $('dm-mid').click(); });
  /* the button on each box's own page */
  const seen = e => e && e.getClientRects().length, put = () => { const key = Object.keys(self.DEMOS).find(k => seen(document.querySelector(self.DEMOS[k].mark))), old = $('dm-row'); if (old && old.dataset.k === key && old.dataset.l === document.documentElement.lang && seen(old)) return; if (old) old.remove(); if (!key) return;
    let at = document.querySelector(self.DEMOS[key].mark); while (at.parentElement && !/^(boxes|main)$/.test(at.parentElement.id)) at = at.parentElement; const top = at.parentElement; if (top) top.prepend(h('div', { id: 'dm-row', 'data-k': key, 'data-l': document.documentElement.lang }, h('button', { type: 'button', id: 'dm-go', onclick: () => play(key) }, '▶ ' + t('Watch the demo')))); };
  let due = 0; new MutationObserver(() => { if (!due) due = setTimeout(() => { due = 0; put(); }, 60); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] }); put();
})();
