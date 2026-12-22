/* The front page and the alerts, from the owner's notes of 22 Dec 2026: three large boxes for bought, sold and in shop, each with a short line; separate boxes for accounts with GST, data bank, patients,
   special drugs and printing; the app says at the front what he chose as important, as often as he chose; a small corner for the phone app and the web app.
   Alerts show inside the app only, on this front page. They are not phone notifications. */
{
  const { h, t, screen, home, go, emo } = App, KEY = 'chemist.alerts', $ = id => document.getElementById(id);
  let A = {}; try { A = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(A)); } catch (e) { } }, press = id => { const b = $(id); if (b) b.click(); };
  const EVERY = { 1: 'Every day', 7: 'Every week', 30: 'Every month', 0: 'Do not tell' };
  /* what he can choose: [name, how many now, what a tap opens] */
  const WHAT = {
    exp: ['Expiry', () => new Set([...Marks.expiry('expired'), ...Marks.expiry('soon')].map(x => x.id)).size, () => { go('exp'); press(Marks.expiry('expired').length ? 'x-expired' : 'x-soon'); }],
    slow: ['Non-moving', () => Marks.slow(3).length, () => { go('slow'); press('x-3'); }],
    topay: ['Payments to make', () => Acc.toPay().filter(d => !d.payby || d.left_days <= 7).length, () => { go('acc'); App.topay(); }],
    dues: ['Customer dues', () => Acc.due('in').length, () => { go('acc'); press('dues'); }],
    short: ['Shortage', () => Shortage.list('').length, () => { go('short'); App.listView(); }],
    reg: ['Special drug details', () => Reg.missing().length, () => { go('reg'); press('missing'); }]
  };
  const today = () => Sale.today(), gap = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5), chosen = k => (A[k] ? A[k].every : null);
  const due = k => chosen(k) > 0 && (!A[k].seen || gap(A[k].seen, today()) >= A[k].every || gap(A[k].seen, today()) < 0);
  const news = () => Object.keys(WHAT).filter(due).map(k => [k, WHAT[k][1]()]).filter(x => x[1] > 0);
  function often(k) { screen([h('p', { class: 'q', id: 'q' }, t(WHAT[k][0])), h('div', { class: 'say' }, t('How often should the app tell you?')), h('div', { class: 'boxes', id: 'prboxes' }, [1, 7, 30, 0].map(n => h('button', { type: 'button', class: 'opt', id: 'ev-' + n, 'aria-pressed': String(chosen(k) === n), onclick: () => { A[k] = { every: n }; keep(); home(); } }, h('span', {}, t(EVERY[n])))))], [['Back', home, 'back']]); }
  App.part({ key: 'bell', title: 'What matters to you?', color: 'mint', options: () => Object.keys(WHAT).map(k => [t(WHAT[k][0]) + (chosen(k) === null ? '' : ': ' + t(EVERY[chosen(k)])), () => often(k), k]) }, {
    'What matters to you?': 'మీకు ఏది ముఖ్యం?', 'How often should the app tell you?': 'యాప్ ఎంత తరచుగా చెప్పాలి?', 'Every day': 'ప్రతి రోజు', 'Every week': 'ప్రతి వారం', 'Every month': 'ప్రతి నెల', 'Do not tell': 'చెప్పవద్దు', 'Customer dues': 'కస్టమర్ల బాకీలు', 'Special drug details': 'ప్రత్యేక మందుల వివరాలు',
    Home: 'హోమ్', 'Chemist Book': 'కెమిస్ట్ బుక్', 'Patient First': 'పేషెంట్ ఫస్ట్', 'Patients, stock and expiry': 'పేషెంట్స్, స్టాక్, ఎక్స్‌పైరీ', 'See what came in and what is short': 'ఏం వచ్చింది, ఏం కొరత ఉందో చూడండి', 'See what is being sold': 'ఏం అమ్ముడవుతోందో చూడండి', 'See what is left and what will expire': 'స్టాక్, గడువు తేదీలు చూడండి',
    'Accounts and GST': 'అకౌంట్స్, GST', 'Added only from your own saved bills': 'మీరు సేవ్ చేసిన బిల్లుల నుంచే లెక్క', 'Phone app and web app': 'ఫోన్ యాప్, వెబ్ యాప్'
  });
  /* a computer with GST on its screen */
  const screenPic = () => { const s = document.createElement('span'); s.className = 'e'; s.setAttribute('aria-hidden', 'true'); s.innerHTML = '<svg viewBox="0 0 48 40" class="pcpic"><rect x="3" y="3" width="42" height="28" rx="4"/><path d="M18 37h12M24 31v6"/><text x="24" y="17" text-anchor="middle">GST</text><path class="ln" d="M10 24h12M27 24h11"/></svg>'; return s; };
  const BIG = [['g-buy', 'Bought', 'See what came in and what is short'], ['g-sold', 'Sold', 'See what is being sold'], ['g-shop', 'In shop', 'See what is left and what will expire']];
  const SMALL = [['g-acc', 'Accounts and GST', screenPic], ['bank', 'Data bank'], ['pat', 'Patients'], ['reg', 'Special drugs'], ['prn', 'Printing', () => h('span', { class: 'e', 'aria-hidden': 'true' }, '🖥️🖨️')], ['g-all', 'All']];
  App.front = () => {
    const l = news(), none = !Object.keys(WHAT).some(k => chosen(k) !== null), corner = App.has('apk');
    return [h('div', { class: 'front' }, h('div', { class: 'lead' }, h('h1', {}, t('Chemist Book')), h('p', {}, t('Patient First')), h('small', {}, t('Patients, stock and expiry'))),
      (l.length > 0 || none) && h('div', { class: 'news' }, none ? h('button', { type: 'button', class: 'opt', id: 'choose', onclick: () => go('bell') }, emo('bell'), h('span', {}, t('What matters to you?'))) : l.map(([k, n]) => h('button', { type: 'button', class: 'opt', id: 'news-' + k, onclick: () => { A[k].seen = today(); keep(); WHAT[k][2](); } }, emo(k), h('span', {}, t(WHAT[k][0]) + ' ' + n)))),
      h('div', { class: 'bigs' }, BIG.map(([k, w, say]) => h('button', { type: 'button', class: 'opt big', id: 'h-' + k, onclick: () => App.inside(k) }, emo(k), h('span', {}, h('b', {}, t(w)), h('small', {}, t(say)))))),
      h('div', { class: 'boxes all' }, SMALL.map(([k, w, pic]) => h('button', { type: 'button', class: 'opt', id: 'h-' + k, onclick: () => App.inside(k) }, pic ? pic() : emo(k), h('span', {}, t(w))))),
      h(corner ? 'button' : 'p', { type: corner ? 'button' : null, class: 'corner', id: 'apps', onclick: corner ? () => App.inside('apk') : null }, '📱 💻 ', t('Phone app and web app')))];
  };
}
