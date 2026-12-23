/* The front page and the alerts, from the owner's notes of 22 Dec 2026: three large boxes for bought, sold and in shop, each with a short line; separate boxes for accounts with GST, data bank, patients,
   special drugs and printing; the app says at the front what he chose as important, as often as he chose; a small corner for the phone app and the web app.
   Alerts show inside the app only, on this front page. They are not phone notifications. */
{
  const { h, t, screen, home, go, emo } = App, KEY = Keep.key('chemist.alerts'), $ = id => document.getElementById(id);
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
    count: ['Count a few medicines', () => (Batch.due() ? 1 : 0), () => { go('bst'); setTimeout(() => press('countnow'), 30); }],
    reg: ['Special drug details', () => Reg.missing().length, () => { go('reg'); press('missing'); }]
  };
  const today = () => Sale.today(), gap = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5), chosen = k => (A[k] ? A[k].every : null);
  const due = k => (k === 'count' && chosen(k) === null) || chosen(k) > 0 && (!A[k].seen || gap(A[k].seen, today()) >= A[k].every || gap(A[k].seen, today()) < 0);
  const news = () => Object.keys(WHAT).filter(due).map(k => [k, WHAT[k][1]()]).filter(x => x[1] > 0);
  function often(k) { screen([h('p', { class: 'q', id: 'q' }, t(WHAT[k][0])), h('div', { class: 'say' }, t('How often should the app tell you?')), h('div', { class: 'boxes', id: 'prboxes' }, [1, 7, 30, 0].map(n => h('button', { type: 'button', class: 'opt', id: 'ev-' + n, 'aria-pressed': String(chosen(k) === n), onclick: () => { A[k] = { every: n }; keep(); home(); } }, h('span', {}, t(EVERY[n])))))], [['Back', home, 'back']]); }
  App.part({ key: 'bell', title: 'What matters to you?', color: 'mint', options: () => Object.keys(WHAT).map(k => [t(WHAT[k][0]) + (chosen(k) === null ? '' : ': ' + t(EVERY[chosen(k)])), () => often(k), k]) }, {
    'What matters to you?': 'మీకు ఏది ముఖ్యం?', 'How often should the app tell you?': 'యాప్ ఎంత తరచుగా చెప్పాలి?', 'Every day': 'ప్రతి రోజు', 'Every week': 'ప్రతి వారం', 'Every month': 'ప్రతి నెల', 'Do not tell': 'చెప్పవద్దు', 'Customer dues': 'కస్టమర్ల బాకీలు', 'Count a few medicines': 'కొన్ని మందులు లెక్కించండి', 'Special drug details': 'ప్రత్యేక మందుల వివరాలు',
    'Chemist Book': 'కెమిస్ట్ బుక్', 'Patient First': 'పేషెంట్ ఫస్ట్', 'Care for patient and stock expiry': 'కేర్ ఫర్ పేషెంట్ అండ్ స్టాక్ ఎక్స్‌పైరీ', 'See what came in and what is short': 'ఏం వచ్చింది, ఏం కొరత ఉందో చూడండి', 'See what is being sold': 'ఏం అమ్ముడవుతోందో చూడండి', 'See what is left and what will expire': 'స్టాక్, గడువు తేదీలు చూడండి',
    'Accounts and GST': 'అకౌంట్స్, GST', 'Added only from your own saved bills': 'మీరు సేవ్ చేసిన బిల్లుల నుంచే లెక్క', 'Sell and bill your special category drugs': 'ప్రత్యేక మందులు అమ్మండి, బిల్లు చేయండి', 'Use your mobile like a computer': 'మొబైల్‌నే కంప్యూటర్‌లా వాడండి', 'All data in your mobile, any part, any time': 'మీ డేటా అంతా మొబైల్‌లోనే, ఏ భాగమైనా, ఎప్పుడైనా', 'Print bills with your phone': 'ఫోన్‌తోనే బిల్లు ప్రింట్', 'Total health, not just treatment': 'చికిత్స మాత్రమే కాదు, పూర్తి ఆరోగ్యం', 'Medicine help': 'మందుల సహాయం', 'Every help for your medicine and prescription': 'మీ మందులకు, ప్రిస్క్రిప్షన్‌కు అన్ని సహాయాలు'
  });
  /* a phone with GST on its screen: the work is done on the mobile */
  const phonePic = () => { const s = document.createElement('span'); s.className = 'e'; s.setAttribute('aria-hidden', 'true'); s.innerHTML = '<svg viewBox="0 0 48 44" class="pcpic"><rect x="10" y="2" width="28" height="40" rx="5"/><text x="24" y="19" text-anchor="middle">GST</text><path class="ln" d="M16 27h16M16 32h10M22 38h4"/></svg>'; return s; };
  /* the owner's four boxes (22 Dec 2026, 10:29 and 10:31 PM): patients alone and biggest; stock as one box; data bank with special drugs; accounts with printing and the desktop. No numbers here ("will confuse them").
     Changed 23 Dec 2026, 5:38 to 6:15 AM: the name small and no book picture; "Medicine information"; the special drugs box says what it does; accounts, GST and printing in one box that says the mobile is enough; no line about what matters or about the app (both stay under All) */
  const tile = ([k, w, pic]) => h('button', { type: 'button', class: 'opt', id: 'h-' + k, onclick: () => App.inside(k) }, pic ? pic() : emo(k), h('span', {}, t(w)));
  
  App.front = () => {
    const l = news(), now = [App.heldNews && App.heldNews(), App.reqNews && App.reqNews(), App.pileNews && App.pileNews(), App.due && App.due(), ...l.map(([k]) => h('button', { type: 'button', class: 'opt', id: 'news-' + k, onclick: () => { if (A[k]) { A[k].seen = today(); keep(); } WHAT[k][2](); } }, emo(k), h('span', {}, t(WHAT[k][0]))))].filter(Boolean), small = (id, k, w, f) => h('button', { type: 'button', class: 'corner', id, onclick: f }, emo(k), ' ', t(w));
    return [h('div', { class: 'front' }, h('div', { class: 'lead' }, h('h1', {}, t('Chemist Book')), h('p', {}, t('Patient First')), h('small', {}, t('Care for patient and stock expiry'))),
      now.length > 0 && h('div', { class: 'news' }, now),
      h('button', { type: 'button', class: 'opt big', id: 'h-pat', onclick: () => App.inside('g-pat') }, h('span', { class: 'e', 'aria-hidden': 'true' }, '🧑', h('i', {}, '❤️')), h('b', {}, t('Patients'))),
      h('section', { class: 'vbox', id: 'v-bill' }, h('div', { class: 'tiles t2' }, [['mkb', 'Make bill'], ['quick', 'Quick bill']].map(tile))), /* owner, 23 Dec 2026, 8:24 AM */
      h('section', { class: 'vbox', id: 'v-stock' }, h('h2', {}, t('Stock and expenses')), /* owner, 23 Dec 2026, 9:23 AM: the present box, with expenses and random bills in it */ h('div', { class: 'tiles t3' }, [['g-buy', 'Bought'], ['g-sold', 'Sold'], ['g-shop', 'In shop'], ['exp', 'Expiry'], ['xpn', 'Expenses'], ['rand', 'Random bills']].map(tile))),
      h('section', { class: 'vbox', id: 'v-med' }, h('div', { class: 'tiles t1' }, [['bank', 'Medicine information'], ['reg', 'Sell and bill your special category drugs']].map(tile))),
      h('section', { class: 'vbox', id: 'v-acc' }, h('h2', {}, t('Use your mobile like a computer')), h('p', {}, t('All data in your mobile, any part, any time')), h('div', { class: 'tiles t2' }, [['g-acc', 'Accounts', phonePic], ['prn', 'Print bills with your phone']].map(tile))),
      h('div', { class: 'corners' }, small('h-help', 'help', 'Help', () => App.go('help')), App.mine && App.mine(), App.door && !Keep.own && App.door(), small('h-g-all', 'g-all', 'All', () => App.inside('g-all'))))];
  };
}
