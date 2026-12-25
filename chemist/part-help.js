/* Voice help (owner, 23 Dec 2026, 9:29 AM: "Yes, start"): he asks by mic or typing, in his own language; a ready answer is shown and the phone's own voice speaks it; one tap opens the page and marks what to tap there.
   No recordings, no paid service, nothing leaves the phone. Not sure = the three nearest questions. Dose and treatment: the pharmacist or the doctor */
{
  const { h, t, screen, toast } = App, $ = id => document.getElementById(id), L = () => document.documentElement.lang || 'te', FIRST = [11, 33, 40, 45, 27, 22];
  let load = null, turn = 0, asked = false;
  const ready = () => load || (load = new Promise(ok => document.head.append(h('script', { src: App.ver('help.js'), onload: () => ok(true), onerror: () => { load = null; ok(false); } }))));
  const leave = () => (me.from ? App.inside(me.from.key) : App.plain()), clean = (s, f) => s.split(/\{([^}]+)\}/).map((x, i) => (i % 2 ? f(t(x)) : x));
  /* the phone may need a moment to list its voices */
  function talk(text, note) {
    const my = ++turn; if (!('speechSynthesis' in window)) { note.hidden = false; return; } const go = () => { if (my !== turn || !note.isConnected) return true; if (!App.voice(text)) return false; App.read(text); return true; };
    if (go()) return; let n = 0; const k = setInterval(() => { if (go()) clearInterval(k); else if (++n > 5) { clearInterval(k); if (note.isConnected) note.hidden = false; } }, 300);
  }
  const noVoice = () => h('p', { class: 'note', id: 'novoice', hidden: true }, t('This phone has no voice for this language. To hear it: phone Settings, Text to speech, Google, add the voice'));
  const card = (n, k) => { const x = HELP[n - 1]; return h('button', { class: 'item', 'data-n': n, onclick: () => tell(x, k) }, h('span', {}, h('b', { 'data-raw': '' }, x[k][0][0]))); };
  async function page() { if (!await ready()) { screen([h('div', { class: 'say' }, t('Could not open. Try again.'))], [['Back', leave, 'back']]); return; } if (App.where()[1] !== 'Help') return; screen([h('p', { class: 'q', id: 'q' }, t('Ask how to do any work')), FIRST.map(n => card(n, L()))], [['Back', leave, 'back']]); }
  /* the answer: his question, the words, the voice */
  function tell(x, k) {
    const a = x[k][1], say = clean(a, w => w).join(''), note = noVoice(), P = x.p && x.p !== 'home' ? x.p : '';
    screen([h('p', { class: 'later', 'data-raw': '' }, x[k][0][0]), h('section', { class: 'card answer', id: 'answer', 'data-n': x.n, 'data-raw': '', dir: k === 'ur' ? 'rtl' : k === L() ? null : 'ltr' }, h('p', {}, clean(a, w => h('b', {}, w)))), note], [['Back', page, 'back'], ['Hear again', () => talk(say, note), 'hearagain']], x.p && ['Open and show me', () => { P ? App.go(P) : App.plain(); point(x.t); }, 'gothere']);
    talk(say, note);
  }
  /* the page is open: the button to tap now is marked, and named */
  const HERE = { '#say': 'Type or speak here', '#plus': 'Tap + here', '#mic': 'Tap the mic here', '#ear': 'Tap the speaker here', '#lang-te': 'Tap your language here' };
  const bare = s => s.replace(/[\u2066-\u2069\u200e\u200f]/g, '').trim();
  function point(what) {
    document.querySelectorAll('.point').forEach(e => e.classList.remove('point')); if (!what) return; let n = 0; const here = App.at(), k = setInterval(() => {
      if (App.at() !== here) { clearInterval(k); return; } const all = [...document.querySelectorAll('main button,#boxes button,#dock button')].filter(e => e.offsetParent), id = what[0] === '#', e = id ? $(what.slice(1)) : all.filter(b => [...b.childNodes].some(z => bare(z.textContent) === bare(t(what))))[0]; if (!e || !e.offsetParent) { n++; if (n === 8 && $('next') && $('say')) { const q = $('say').closest('.pill') || $('say'), w = t(HERE['#say']); q.classList.add('point'); setTimeout(() => q.classList.remove('point'), 9000); toast(w, null, 6000); if (App.voice(w)) App.read(w); } /* a question comes first (whose family?): the box is marked, and the button when it comes */ if (n > ($('next') ? 400 : 30)) clearInterval(k); return; }
      clearInterval(k); const box = what === '#say' ? e.closest('.pill') || e : what === '#lang-te' ? e.parentNode : e, w = HERE[what] ? t(HERE[what]) : t('Now tap') + ': ' + (id ? (e.querySelector('span:not(.e)') || e).textContent.trim() : t(what)); box.classList.add('point'); setTimeout(() => box.classList.remove('point'), 9000); box.scrollIntoView({ block: 'nearest' }); toast(w, null, 9000); if (App.voice(w)) App.read(w);
    }, 150);
  }
  async function answer(s) {
    if (!await ready()) { page(); return; } const k = Ask.tongue(s) || L(), r = Ask.find(s, HELP); if (r.sure) { tell(r.sure, k); return; }
    const w = t(r.dose ? 'For dose and treatment, ask the pharmacist or doctor' : r.near.length ? 'I have no ready answer for this. Is it one of these?' : 'I have no ready answer for this'), note = noVoice(); screen([h('p', { class: 'later', 'data-raw': '' }, s), h('div', { class: 'say', id: r.dose ? 'askdoctor' : 'noanswer' }, w), r.near.map(x => card(x.n, k)), note], [['Back', page, 'back']]); talk(w, note);
  }
  /* a question typed or said on any page comes here; a medicine name never does (ask.js) */
  App.helping = { talk, noVoice, point, answer: s => { App.hold(); asked = true; App.go('help'); answer(s); } };
  App.question = s => { if (App.numbers && App.numbers(s)) return true; const at = App.where()[1]; if (at !== 'Help' && !Ask.isQ(s) && !((!at || at === 'Medicine information') && Ask.dose(s))) return false; App.helping.answer(s); return true; };
  const me = { key: 'help', title: 'Help', color: 'mint', ask: 'Ask: how to make a bill?', options: () => { queueMicrotask(() => { if (!$('main').childElementCount && document.body.classList.contains('work') && App.where()[1] === 'Help' && !asked) page(); asked = false; }); return []; }, words: s => answer(s) };
  App.part(me, { Help: 'సహాయం', 'Ask: how to make a bill?': 'అడగండి: బిల్లు ఎలా చేయాలి?', 'Ask how to do any work': 'ఏ పని ఎలా చేయాలో అడగండి', 'Hear again': 'మళ్ళీ వినండి', 'Open and show me': 'తెరిచి చూపించు', 'Now tap': 'ఇప్పుడు నొక్కండి', 'Type or speak here': 'ఇక్కడ టైప్ చేయండి లేదా చెప్పండి', 'Tap + here': 'ఇక్కడ + నొక్కండి', 'Tap the mic here': 'ఇక్కడ మైక్ నొక్కండి', 'Tap the speaker here': 'ఇక్కడ స్పీకర్ నొక్కండి', 'Tap your language here': 'ఇక్కడ మీ భాష నొక్కండి', 'For dose and treatment, ask the pharmacist or doctor': 'మోతాదు, చికిత్స గురించి ఫార్మసిస్ట్‌ను లేదా డాక్టర్‌ను అడగండి', 'I have no ready answer for this. Is it one of these?': 'దీనికి సిద్ధమైన జవాబు లేదు. వీటిలో ఒకటా?', 'I have no ready answer for this': 'దీనికి సిద్ధమైన జవాబు లేదు', 'This phone has no voice for this language. To hear it: phone Settings, Text to speech, Google, add the voice': 'ఈ భాష గొంతు ఈ ఫోన్‌లో లేదు. వినాలంటే: ఫోన్ Settings, Text to speech, Google, గొంతు చేర్చండి', 'Medicine name, or ask how': 'మందు పేరు లేదా ప్రశ్న' });
}
