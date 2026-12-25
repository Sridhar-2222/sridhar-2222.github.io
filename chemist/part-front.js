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
    slow: ['Non-moving', () => Marks.slow(12).length, () => { go('slow'); press('x-12'); }],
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
    'Chemist Book': 'కెమిస్ట్ బుక్', 'Patient First': 'పేషెంట్ ఫస్ట్', 'Any data for patient and pharmacy': 'రోగికి, ఫార్మసీకి ఏ డేటా అయినా', 'See what came in and what is short': 'ఏం వచ్చింది, ఏం కొరత ఉందో చూడండి', 'See what is being sold': 'ఏం అమ్ముడవుతోందో చూడండి', 'See what is left and what will expire': 'స్టాక్, గడువు తేదీలు చూడండి',
    'Accounts and GST': 'అకౌంట్స్, GST', 'Added only from your own saved bills': 'మీరు సేవ్ చేసిన బిల్లుల నుంచే లెక్క', 'Sell and bill your special category drugs': 'ప్రత్యేక మందులు అమ్మండి, బిల్లు చేయండి', 'Use your mobile like a computer': 'మొబైల్‌నే కంప్యూటర్‌లా వాడండి', 'All data in your mobile, any part, any time': 'మీ డేటా అంతా మొబైల్‌లోనే, ఏ భాగమైనా, ఎప్పుడైనా', 'Print bills with your phone': 'ఫోన్‌తోనే బిల్లు ప్రింట్', 'Total health, not just treatment': 'చికిత్స మాత్రమే కాదు, పూర్తి ఆరోగ్యం', 'Medicine help': 'మందుల సహాయం', 'Every help for your medicine and prescription': 'మీ మందులకు, ప్రిస్క్రిప్షన్‌కు అన్ని సహాయాలు'
  });
  /* the front page, replanned by the owner's selling points (23 Dec 2026, 4:37 PM: "unlike a hotel menu ... Let him hug those features which would directly be connected to him"; 4:41 PM: "the home page screens move too much. Only those important selling points has to blink ... as empty as possible. Use small letters").
     25 Dec 2026: "recreate home page in boxes, and each box should keep keep popping up. There is no link for distributors and other suppliers here."; "shouldn't be on rows, should be in boxes": six boxes side by side, one after another comes up a little, again and again; still while he touches or types.
     Before that: five boxes and nothing else: a name, one sentence, one emoji. Everything else is inside them or under All. A thin edge blinks softly on one box at a time (app.css, .sell). No numbers here ("will confuse them") */
  /* his names of 25 Dec 2026, 5:50 PM: ఎక్స్‌పైరీ ఆపుదాం, ప్రాఫిట్ చూద్దాం, స్పెషల్ కేటగిరీ మందులు (before: Save my stock, My real profit, H drugs ready) */
  const SELL = [['g-pat', 'Patients', 'Fast bill. Your patient comes back.'], ['g-sold', 'Bill on mobile', 'Make the bill. Stock counts itself.'], ['g-stock', 'Stop expiry', 'Your stock is here. See expiry before you lose money.'], ['g-h', 'Special category medicines', 'Bought and forgot? See what is not billed.'], ['g-prof', 'See profit', 'Sales, less expenses and salaries.'], ['g-dist', 'Distributors', 'Order, bill, return, all in one place.']];
  /* owner, 25 Dec 2026, 6:16 PM: "Let the popping up get done randomly and stop after 1 minute or 30 seconds. 1-2 rounds, not in an order." One box at a time (class up), a new order in each round, never the same box twice in a row; two rounds of about 15 seconds, then all stand still until the page is opened again. A touch or typing stops it, it goes on after 5 quiet seconds, never later than a minute */
  let run = null, timer = 0, quiet = 0, away = 0; const STEP = 2500, UP = 1900, boxesNow = () => [...document.querySelectorAll('.sells .sell')], low = () => boxesNow().forEach(b => b.classList.remove('up'));
  const mix = not => { const a = SELL.map((x, i) => i); do { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } } while (a[0] === not); return a; };
  const next = () => {
    const l = boxesNow(), b = $('say'); clearTimeout(timer); if (!run || !l.length) { run = null; return; } if (run.at >= run.l.length || Date.now() > run.end) { low(); run = null; return; }
    if (document.hidden || Date.now() < quiet || (b && b.value)) { timer = setTimeout(next, 500); return; }
    low(); const x = l[run.l[run.at++]]; x.classList.add('up'); setTimeout(() => x.classList.remove('up'), UP); timer = setTimeout(next, STEP);
  };
  const popAll = () => { if (window.Sign && !Sign.on) return; const a = mix(-1); run = { l: [...a, ...mix(a[a.length - 1])], at: 0, end: Date.now() + 60000 }; quiet = 0; clearTimeout(timer); timer = setTimeout(next, 700); };
  ['pointerdown', 'keydown', 'input'].forEach(e => document.addEventListener(e, () => { if (run) { low(); quiet = Date.now() + 5000; } }, { passive: true, capture: true }));
  document.addEventListener('visibilitychange', () => { if (document.hidden) away = Date.now(); else if (away && Date.now() - away > 30000 && boxesNow().length) popAll(); });
  const LINE = 'Any data for patient and pharmacy'; /* the one small line under the name (owner, 23 Dec 2026, 7:44 PM). To change it: here, its Telugu above, and lists/hi, lists/ur */
  /* his own shop only: the number in stock in the small line of the stock box ("Where is data?", 25 Dec 2026); with an empty stock one tap opens Stock from Excel. The sample shop keeps its sentence */
  const inStock = k => { if (k !== 'g-stock' || !(window.Keep && Keep.own)) return null; const n = Stock.list('').length; return { n, line: n ? n.toLocaleString('en-IN') + ' ' + t(n === 1 ? 'medicine in stock' : 'medicines in stock') : t('Stock is empty. Put your file') }; };
  App.front = () => {
    if (!document.querySelector('.sells')) setTimeout(popAll, 0); /* opened, not only drawn again */
    const chose = news().map(([k]) => h('button', { type: 'button', class: 'opt', id: 'news-' + k, onclick: () => { if (A[k]) { A[k].seen = today(); keep(); } WHAT[k][2](); } }, emo(k), h('span', {}, t(WHAT[k][0]))));
    /* only one small line, and only when something waits: a request, an unsaved bill, the pile, a backup, or what he chose himself */
    const now = [App.reqNews && App.reqNews(), App.heldNews && App.heldNews(), App.pileNews && App.pileNews(), App.licNews && App.licNews(), App.due && App.due(), ...chose].filter(Boolean)[0], small = (id, k, w, f) => h('button', { type: 'button', class: 'corner', id, onclick: f }, emo(k), h('span', {}, t(w)));
    return [h('div', { class: 'front' }, h('div', { class: 'lead' }, h('h1', {}, t('Chemist Book')), h('small', { id: 'forall' }, t(LINE)), h('p', {}, t('Patient First'))),
      App.fileNews && App.fileNews(), h('div', { class: 'sells' }, SELL.map(([k, w, line]) => { const s = inStock(k); return h('button', { type: 'button', class: 'sell', id: k === 'g-pat' ? 'h-pat' : 'h-' + k, onclick: () => (s && !s.n && App.toFile ? App.toFile() : App.inside(k)) }, emo(k), h('span', {}, h('b', {}, t(w)), h('small', s ? { id: 'instock' } : {}, s ? s.line : t(line)))); })),
      now && h('div', { class: 'news' }, now),
      h('div', { class: 'corners' }, small('h-help', 'help', 'Help', () => App.go('help')), App.has('news') && small('h-news', 'news', 'News', () => App.go('news')), App.mine && App.mine(), small('h-g-all', 'g-all', 'All', () => App.inside('g-all'))))];
  };
}
