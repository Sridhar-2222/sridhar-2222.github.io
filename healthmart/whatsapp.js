/* A pretend WhatsApp chat: the front door only. Nothing is sent, nothing typed here is kept, and no link leaves this page.
   Rules: a patient joins only through the own chemist; the bot's own link and a self-made PIN, no SMS code; no alerts here;
   a drug licence only from those who sell medicines; medicine names, prescriptions, prices and orders are never taken here. */
{
const { PAGES, UP, h, n, t, em, go, open, box, few, main, toast, field, done, draw, $ } = HM;
/* role: button on WhatsApp (20 letters at most), welcome, where it opens, licence form */
const ROLE = {
  pat: ['🙂', 'Patient', 'Welcome! Join with the link or code from your own chemist.'],
  chem: ['🏪', 'Chemist', 'Welcome! Your stock, sellers and patients are all inside the app.'],
  trade: ['🏭', 'Distributor / Trade', 'Welcome! Show your products and answer chemists inside the app.']
};
const TRADE = { d: ['💊', 'Medicines', '20B, 21B'], i: ['🏥', 'Critical care', '20B, 21B'], s: ['🩹', 'Surgicals', ''], n: ['🛍️', 'Consumer products', ''] };
const HELLO = new Set('hi|hii|hai|hello|hlo|hey|start|join|menu|my business|namaste|namaskar|namaskaram|హాయ్|హలో|నమస్తే|నమస్కారం|हाय|हैलो|हेलो|नमस्ते|नमस्कार|سلام|ہائے|ہیلو|السلام علیکم|نمستے'.split('|'));
let log = [], role = '';
const clean = s => s.toLowerCase().replace(/[!.,?؟।👋🙏]/gu, '').replace(/\s+/g, ' ').trim();
const roleOf = w => Object.keys(ROLE).find((k, i) => w === String(i + 1) || [ROLE[k][1], ...Object.keys(WORDS).map(l => WORDS[l][ROLE[k][1]])].some(x => x && clean(x) === w));
const bot = (...k) => { log.push(...k.map(x => ({ bot: x }))); log = log.slice(-40); };
function say(s, key) {
  const w = clean(s); if (!w) return; log.push(key ? { key } : { text: s.trim().slice(0, 200) });
  const r = roleOf(w); if (HELLO.has(w)) bot('hello'); else if (r) { role = r; bot(r); } else bot('not');
  $('say').value = ''; HM.clearQ(); draw();
}
const enter = () => { if (role) go('wa-in-' + role); else { bot('ask'); draw(); } };
const bubble = (m, last) => {
  if (!m.bot) return h('div', { class: 'bub me' }, m.paper ? '📄 ' + t("Doctor's slip") : m.key ? t(m.key) : n(m.text));
  const three = m.bot === 'hello' || m.bot === 'ask';
  return h('div', { class: 'bub' }, m.bot === 'hello' ? [h('b', {}, '🙏 ' + t('Namaste! Welcome to Health Mart.')), h('p', {}, t('Orders, catalogues and accounts are inside the app, not on WhatsApp.')), h('p', {}, t('How do you want to join?'))] : h('p', {}, t(m.bot === 'ask' ? 'How do you want to join?' : m.bot === 'not' ? 'For your privacy, we do not take medicine names, prescriptions, prices or orders on WhatsApp. Please use the app.' : ROLE[m.bot][2])),
    three ? Object.keys(ROLE).map(k => h('button', { class: 'reply', id: last ? 'wa-' + k : null, onclick: () => say(t(ROLE[k][1]), ROLE[k][1]) }, em(ROLE[k][0]), ' ', t(ROLE[k][1]))) : h('button', { class: 'reply', id: last ? 'wa-open' : null, onclick: () => { if (ROLE[m.bot]) role = m.bot; enter(); } }, em('📲'), ' ', t('Open the app')));
};
PAGES.wa = () => {
  const w = HM.q().trim(); if (log.length || w) setTimeout(() => scrollTo(0, document.documentElement.scrollHeight), 0);
  return [h('p', { class: 'note' }, t('Sample chat. No message goes to anyone.')), h('div', { class: 'chat', 'aria-live': 'polite' }, log.map((m, i) => bubble(m, i === log.length - 1))), w ? main('Send: {w}', () => say(w), { x: { w }, id: 'say-it' }) : !log.length && few(box('👋', 'Say Hi', () => say('Hi'), { id: 'wa-hi', cls: 'wide now' }))];
};
/* what the link opens: a PIN of their own, a licence only where medicines are sold, then their side */
PAGES['wa-in'] = (k, d) => {
  if (!ROLE[k]) return PAGES.wa();
  if (k === 'trade' && !TRADE[d]) return [h('h2', {}, t('What do you sell?')), few(Object.keys(TRADE).map(x => box(TRADE[x][0], TRADE[x][1], () => go('wa-in-trade-' + x), { id: 'sell-' + x })))];
  const T = k === 'trade' ? TRADE[d] : ROLE[k], form = k === 'trade' ? T[2] : k === 'chem' ? '20, 21' : '';
  return [h('h2', {}, T[0] + ' ', t(T[1])), h('p', {}, t('The link knows your number. No SMS code.')), field('pin', 'Make your own PIN, 4 numbers', '', { inputmode: 'numeric', maxlength: 4, enterkeyhint: 'go', onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); $('wa-go').click(); } }, oninput: () => { $('pin-no').textContent = ''; } }), h('p', { class: 'no', id: 'pin-no', role: 'alert' }),
    form && [field('lic', 'Drug licence', 'SAMPLE', { inputmode: 'text', maxlength: 30 }), h('p', {}, n(form))],
    main('Open my side', () => { if (!/^\d{4}$/.test($('pin').value.trim())) { $('pin-no').textContent = '☝️ ' + t('Write 4 numbers'); $('pin').focus(); return; } if (form && !$('lic').value.trim()) return toast('Write the drug licence'); open(k === 'pat' ? 'p-join' : k === 'chem' ? 'c' : d); }, { id: 'wa-go' }),
    h('p', { class: 'note' }, t('Sample. The PIN is not kept.'))];
};
UP['wa-in'] = 'wa';
HM.waPlus = () => [box('🧪', 'Sample slip', () => { $('plus').hidden = true; log.push({ paper: 1 }); bot('not'); draw(); }, { id: 'wa-slip', cls: 'wide' })];
HM.waReset = () => { log = []; role = ''; };
}
