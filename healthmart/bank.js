/* Drug Bank search on the chemist's side. bank.json is made by bank/build-bank.cjs and opened only when someone looks. */
{
const { PAGES, h, n, t, go, box, cards, card, empty, tag, main, toast, draw, rs } = HM, head = (e, s) => h('h2', {}, e + ' ', t(s)), lite = (text, on, o) => h('button', Object.assign({ class: 'lite', onclick: on }, o), t(text));
/* ---------- Marks and rules are those of the list itself ---------- */
let BANK = null, bankWait = null, bankKey = '', bankMore = 25;
const nk = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, ''), P = { n: 0, co: 1, g: 2, pack: 3, kind: 4, a: 5, u: 6, unit: 7, use: 8, ok: 9, nc: 10, ban: 11, hold: 12 };
function bank() {
  if (BANK || bankWait) return BANK; bankWait = fetch('bank.json').then(r => { if (!r.ok) throw 0; return r.json(); }).then(d => { d.k = d.b.map(r => nk(r[0])); d.s = d.f.map(f => nk(f[0])); d.g = null; BANK = d; }).catch(() => { toast('The Drug Bank did not open. Try again.'); }).finally(() => { bankWait = null; if (/^c-(bank|brand)$/.test(HM.route().page)) { if (BANK) draw(); } }); return null;
}
const B = (r, k) => r[P[k]] || 0, grp = r => BANK.f[B(r, 'g')], colour = r => { const s = grp(r)[5] || ''; return s ? [s[0], s.slice(2)] : ['', '']; }, wording = r => { const f = grp(r); return [f[0], f[1], f[2], f[3]].filter(Boolean).join(' · '); };
const price = r => (B(r, 'kind') === 0 && B(r, 'u') ? (B(r, 'a') ? rs(B(r, 'a')) : rs(B(r, 'u')) + ' ' + t('each')) : B(r, 'kind') === 1 ? rs(B(r, 'a')) + (B(r, 'u') === 'u' ? ' ' + t('each') : '') + ' ?' : 'MRP ?'), unitOf = r => { if (B(r, 'kind') === 0) return B(r, 'u'); if (B(r, 'kind') !== 1) return 1e9; if (B(r, 'u') === 'u') return B(r, 'a'); const m = /(\d+)\s*(?:tablets?|capsules?|caps?|tabs?|s)\b/i.exec(B(r, 'pack') || ''); return m && +m[1] > 0 ? B(r, 'a') / +m[1] : 1e8 + B(r, 'a'); };
const cheaper = (o, r) => B(r, 'kind') === 0 && B(o, 'kind') === 0 && B(o, 'ok') && B(o, 'unit') === B(r, 'unit') && B(o, 'u') < B(r, 'u') ? Math.round((1 - B(o, 'u') / B(r, 'u')) * 100) : 0;
/* no substitute for a brand with a ban mark, a red group, a row with several strengths, or salts still to be checked; and never one of those as a substitute */
function subs(i) { const r = BANK.b[i], f = grp(r); if (B(r, 'ban') || f[4] || B(r, 'use') !== 1 || colour(r)[0] === 'R') return []; if (!BANK.g) { BANK.g = {}; BANK.b.forEach((x, k) => { if (!B(x, 'ban') && !B(x, 'hold') && B(x, 'use') === 1 && !grp(x)[4]) (BANK.g[B(x, 'g')] = BANK.g[B(x, 'g')] || []).push(k); }); } return (BANK.g[B(r, 'g')] || []).filter(k => k !== i).map(k => [B(BANK.b[k], 'kind'), unitOf(BANK.b[k]), k]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]).slice(0, BANK.tr[B(r, 'g')] || 4); }
function look(w, all) {
  const k = nk(w), a = [], b = [], c = []; if (k.length < 2) return []; const shown = i => { const r = BANK.b[i], x = r[0].toLowerCase(), s = w.toLowerCase().trim(); return all || B(r, 'ban') < 2 || (s.length > 2 && x.startsWith(s) && !/[a-z0-9]/.test(x.charAt(s.length))); };
  BANK.k.forEach((x, i) => { if (x.startsWith(k)) a.push(i); else if (k.length > 2 && x.includes(k)) b.push(i); else if (k.length > 2 && BANK.s[B(BANK.b[i], 'g')].includes(k)) c.push(i); }); return a.sort((x, y) => BANK.k[x].length - BANK.k[y].length).concat(b, c).filter(shown);
}
const banned = w => { const k = nk(w); return k.length < 3 ? [] : BANK.x.filter(x => nk(x[0]).startsWith(k)); }, banText = b => t({ 3: 'Banned. Do not sell or take.', 2: 'May be banned. Do not use until checked.', 1: 'Doubtful. Check first.' }[b]);
const bankCard = i => { const r = BANK.b[i], ban = B(r, 'ban'); return card(ban > 1 ? '🚫' : '💊', n(r[0]), n(wording(r)), ban ? h('span', { class: 'no' }, t('Ban mark')) : h('span', { class: B(r, 'kind') === 0 ? 'ok' : '' }, n(price(r))), () => go('c-brand-' + i)); };
/* only when nothing at all is found, so never beside a ban, a doubt or an ask-the-doctor mark. A plain Google page in a new tab: nothing is saved */
const web = w => h('a', { class: 'lite link', id: 'web', target: '_blank', rel: 'noopener noreferrer', href: 'https://www.google.com/search?q=' + encodeURIComponent(w.trim().slice(0, 60) + ' medicine India composition') }, '🌐 ', t('Search the web'));
const bankPage = () => {
  if (!bank()) return [head('📖', 'Drug Bank'), empty('Opening the Drug Bank…')]; const w = HM.q().trim(); if (w !== bankKey) { bankKey = w; bankMore = 25; } if (nk(w).length < 2) return [head('📖', 'Drug Bank'), h('p', { class: 'empty' }, t('{n} brands. Type a name below', { n: BANK.b.length.toLocaleString('en-IN') }))];
  const X = banned(w), xk = X.map(x => nk(x[0])), L = look(w).filter(i => !xk.includes(BANK.k[i]));
  return [cards(X.slice(0, 5).map(x => card('🚫', n(x[0]), n(x[1] + ' · ' + x[2]), h('span', { class: 'no' }, t('Banned'))))), cards(L.slice(0, bankMore).map(i => bankCard(i))), L.length > bankMore && lite('Show more', () => { bankMore += 25; draw(); }, { id: 'bank-more' }), !L.length && !X.length && (look(w, 1).length ? empty('Type the full name') : [empty('Not in the Drug Bank yet'), web(w)]), L.length > 0 && h('p', {}, t('? means the price is not checked. See the MRP on the strip.'))];
};
const brandPage = i => {
  if (!bank()) return [head('📖', 'Drug Bank'), empty('Opening the Drug Bank…')]; i = +i; const r = BANK.b[i]; if (!r) return bankPage(); const ban = B(r, 'ban'), [col, why] = colour(r), L = subs(i), k = B(r, 'kind');
  const sub = j => { const x = BANK.b[j], pc = cheaper(x, r); return card('💊', n(x[0]), [n([BANK.c[B(x, 'co')], B(x, 'pack')].filter(Boolean).join(' · ')), B(x, 'nc') ? [' · ', t('Not checked')] : ''], [h('span', { class: B(x, 'kind') === 0 ? 'ok' : '' }, n(price(x))), pc > 0 && h('small', { class: 'ok' }, t('{n}% less', { n: pc }))], () => go('c-brand-' + j)); };
  return [h('h2', {}, n(r[0])), h('p', { class: 'big' }, n(wording(r))), h('p', {}, n([BANK.c[B(r, 'co')], B(r, 'pack')].filter(Boolean).join(' · '))), ban > 0 && h('p', { class: 'big no' }, '🚫 ', banText(ban)),
    ban < 2 && h('div', { class: 'sum' }, h('span', {}, t(k === 0 ? 'Checked price' : k === 1 ? 'Price seen, not checked' : 'Price not known')), h('b', {}, n(price(r)))), B(r, 'nc') > 0 && h('div', { class: 'tags' }, tag('Not checked', 'low')), B(r, 'hold') > 0 && !ban && h('p', { class: 'low', id: 'hold' }, '⏸️ ', t(B(r, 'hold') === 1 ? 'Stopped by the company, as seen on one site.' : 'Details are being checked.'), ' ', t('Not offered as another brand.')),
    ban ? '' : col === 'R' ? [h('p', { class: 'big no' }, '👨‍⚕️ ', t('Ask the doctor before changing')), h('p', {}, n(why)), h('p', {}, t('No other brand is shown for this medicine.'))] : B(r, 'use') === 2 ? [h('p', { class: 'big low' }, t('Check the salts')), h('p', {}, t('No other brand is shown until the salts are checked.'))] : L.length ? [h('h3', {}, t('Same medicine, other brand')), col && h('p', { class: 'big low' }, n(why)), col === 'D' && h('p', { class: 'big' }, '👨‍⚕️ ', t('Ask the doctor before changing')), cards(L.slice(0, 12).map(sub))] : h('p', {}, t('No other brand to show')),
    ban ? '' : main('Ask all distributors', () => { HM.setDraft({ text: r[0].slice(0, 60) }); go('c-askall-x'); }, { id: 'bank-ask' })];
};
PAGES['c-bank'] = bankPage; PAGES['c-brand'] = brandPage;

}
