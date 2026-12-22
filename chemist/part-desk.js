/* Printing through the shop's desktop: joining on the phone, and the desktop app's own screen for the phones. SCREENS BY CR-AS-01, GEMINI TO REVIEW */
{
  const { h, t, screen, toast } = App, { ask, boxes, note, busy } = App.print.screens, $ = id => document.getElementById(id), home = () => App.home();
  App.words({
    'Which computer?': 'ఏ కంప్యూటర్?', 'No computer found': 'కంప్యూటర్ దొరకలేదు', 'Looking for the desktop': 'కంప్యూటర్ వెతుకుతున్నాను', 'Open Chemist App on the desktop: All, Printing, Join a phone.': 'కంప్యూటర్‌లో Chemist App తెరవండి: అన్నీ, ప్రింటింగ్, ఫోన్ జత చేయండి.', 'Desktop number': 'కంప్యూటర్ నంబర్', 'Code on the desktop': 'కంప్యూటర్‌పై ఉన్న కోడ్', Join: 'జత చేయండి', Joined: 'జత అయింది', Joining: 'జత చేస్తున్నాను', 'Look again': 'మళ్లీ వెతకండి', 'If Chrome asks about the local network, tap Allow.': 'Chrome లోకల్ నెట్‌వర్క్ గురించి అడిగితే Allow నొక్కండి.',
    'The code has 6 numbers': 'కోడ్‌లో 6 అంకెలు ఉంటాయి', 'The code is not right': 'కోడ్ సరిగా లేదు', 'Open Join a phone on the desktop first': 'ముందు కంప్యూటర్‌లో ఫోన్ జత చేయండి తెరవండి', 'This phone is not joined to the desktop': 'ఈ ఫోన్ కంప్యూటర్‌కు జత కాలేదు', 'This is not the right desktop': 'ఇది ఆ కంప్యూటర్ కాదు', 'The desktop did not answer. Is it on, with the same Wi-Fi?': 'కంప్యూటర్ జవాబు ఇవ్వలేదు. ఆన్‌లో, అదే Wi-Fi లో ఉందా?', 'The desktop could not print': 'కంప్యూటర్ ప్రింట్ చేయలేకపోయింది', 'The computer went off in the middle. Look at the printer.': 'మధ్యలో కంప్యూటర్ ఆఫ్ అయింది. ప్రింటర్ చూడండి.',
    'No printer on the desktop': 'కంప్యూటర్‌కు ప్రింటర్ లేదు', 'The desktop\'s default printer is not a real printer': 'కంప్యూటర్ డిఫాల్ట్ ప్రింటర్ నిజమైన ప్రింటర్ కాదు', 'The paper is stuck in the printer': 'ప్రింటర్‌లో పేపర్ ఇరుక్కుంది', 'The printer is off or its cable is out': 'ప్రింటర్ ఆఫ్‌లో ఉంది లేదా వైర్ ఊడింది', 'The printer needs a look': 'ప్రింటర్ ఒకసారి చూడండి',
    'Do not start by itself': 'తానే మొదలవకుండా చేయండి', 'Take the app off this computer?': 'ఈ కంప్యూటర్ నుంచి యాప్ తీసేయాలా?', 'Joined phones are removed. The list in this window stays in the browser.': 'జత చేసిన ఫోన్లు తొలగిపోతాయి. ఈ విండోలోని జాబితా బ్రౌజర్‌లో ఉంటుంది.', 'Yes, take it off': 'అవును, తీసేయండి', 'It is off this computer': 'ఈ కంప్యూటర్ నుంచి తీసేశాం', 'Now close this window and delete the file you downloaded.': 'ఇప్పుడు ఈ విండో మూసి, మీరు డౌన్‌లోడ్ చేసిన ఫైల్ తొలగించండి.',
    Phones: 'ఫోన్లు', 'Join a phone': 'ఫోన్ జత చేయండి', 'Set up this computer': 'ఈ కంప్యూటర్ సిద్ధం చేయండి', 'It starts by itself with the computer. Windows asks once: tap Yes.': 'కంప్యూటర్‌తో పాటు తానే మొదలవుతుంది. Windows ఒకసారి అడుగుతుంది: Yes నొక్కండి.', Ready: 'సిద్ధం', 'Scan with the phone camera, or type these in the phone app: Printers, Shop desktop.': 'ఫోన్ కెమెరాతో స్కాన్ చేయండి, లేదా ఫోన్ యాప్‌లో రాయండి: ప్రింటర్లు, షాపు కంప్యూటర్.', 'The code works for 10 minutes and for one phone.': 'కోడ్ 10 నిమిషాలు, ఒక్క ఫోన్‌కు పనిచేస్తుంది.', Printers: 'ప్రింటర్లు', 'Choose the printer': 'ప్రింటర్ ఎంచుకోండి', 'Take off this computer': 'ఈ కంప్యూటర్ నుంచి తీసేయండి', 'It will not start by itself any more': 'ఇక తానే మొదలవదు', 'This computer is not on a network': 'ఈ కంప్యూటర్ నెట్‌వర్క్‌లో లేదు', 'No phone joined yet': 'ఇంకా ఫోన్ జత కాలేదు', Printer: 'ప్రింటర్', Code: 'కోడ్', Number: 'నంబర్'
  });
  /* ---- on the phone ---- */
  const phoneName = async () => { try { const d = await navigator.userAgentData.getHighEntropyValues(['model']); return d.model || ''; } catch (e) { const m = /Android [^;]+; ([^;)]+)/.exec(navigator.userAgent); return m && m[1] !== 'K' ? m[1] : ''; } };
  async function join(back) {
    if (!window.Phone) { form('', '', back); return; }
    busy(t('Looking for the desktop'), true); const w = $('prwait'); let l = [], bad = ''; try { l = await Desk.find(v => { const b = $('prbar'); if (b) b.style.width = v * 100 + '%'; }); } catch (e) { bad = e.say; } if (!w.isConnected) return;
    screen([...ask(t(bad || (l.length ? 'Which computer?' : 'No computer found'))), l.map((d, i) => h('button', { class: 'item', id: 'desk-' + i, onclick: () => form(d.addr, '', back) }, h('span', {}, h('b', {}, d.name), h('small', {}, d.addr)))), !l.length && note('Open Chemist App on the desktop: All, Printing, Join a phone.')], [['Back', back, 'back'], ['Desktop number', () => form('', '', back), 'typeit']], ['Look again', () => join(back), 'again']);
  }
  function form(addr, code, back, small) {
    const box = (id, w, ph, v, max) => { const i = h('input', { id, inputmode: id === 'dcode' ? 'numeric' : 'decimal', autocomplete: 'off', placeholder: ph, maxlength: max, 'aria-label': t(w) }); i.value = v; i.addEventListener('keydown', e => { if (e.key === 'Enter') go(); }); return h('div', { class: 'f w6 set' }, h('label', { for: id }, t(w)), i); };
    async function go() {
      const n = $('daddr') ? Wire.number($('daddr').value) : addr, c = $('dcode').value.replace(/\D/g, ''); if (!n) { toast('Write it like 192.168.1.50'); return; } if (c.length !== 6) { toast('The code has 6 numbers'); return; }
      busy(t('Joining')); const w = $('prwait'); try { const p = await Desk.pair(n, c, await phoneName()), old = Print.printers().filter(x => x.desk === p.desk)[0]; Print.keep(Object.assign(old ? { id: old.id } : {}, p)); if (w.isConnected) { App.print.list(home); toast('Joined'); } } catch (e) { if (w.isConnected) form(addr ? n : '', '', back, e.say || 'It did not work'); }
    }
    screen([...ask(t(small || 'Code on the desktop')), h('section', { class: 'card sets' }, !addr && box('daddr', 'Desktop number', '192.168.1.5', '', 15), box('dcode', 'Code on the desktop', '123456', code, 7)), addr && note(addr), !window.Phone && note('If Chrome asks about the local network, tap Allow.')], [['Back', back, 'back']], ['Join', go, 'join']); const f = $(addr ? 'dcode' : 'daddr'); if (!code) f.focus();
  }
  App.desk = { join };
  /* the picture on the desktop's screen opens this page with the number and the code in its address */
  const m = /^#desk=(\d+\.\d+\.\d+\.\d+)\.(\d{6})$/.exec(location.hash); if (m && Wire.number(m[1]) && Desk.can() && !Desk.here) { history.replaceState(null, '', location.pathname); addEventListener('load', () => setTimeout(() => { App.go('prn'); form(m[1], m[2], home); }, 0)); }

  /* ---- on the desktop ---- */
  if (Desk.here) {
    let timer = 0; const row = (a, b, bad) => h('div', { class: 'item' }, h('span', {}, h('b', {}, b), h('small', {}, t(a)), bad && h('small', {}, h('span', { class: 'chip expired' }, t(bad)))));
    const phones = async () => {
      clearInterval(timer); let s; try { s = await Desk.api('state'); } catch (e) { toast('It did not work'); return; }
      screen([row('Printer', s.printer || '-', s.bad), row('Desktop number', s.ip || '-', !s.ip && 'This computer is not on a network'), h('div', { class: 'count' }, h('span', {}, t('Phones') + ' · ' + s.phones.length)), s.phones.length ? s.phones.map(p => h('div', { class: 'item' }, h('span', {}, h('b', {}, p.name)), h('button', { type: 'button', class: 'pill', onclick: async () => { await Desk.api('forget', { id: p.id }); phones(); } }, t('Remove')))) : note('No phone joined yet'),
        boxes([!s.ready && ['⚙️', 'Set up this computer', setup, 'setup'], ['➕', 'Join a phone', show, 'joinphone'], ['🖨️', 'Choose the printer', () => Desk.api('printers', {}), 'choose'], ['🧪', 'Print test', () => App.print.begin({ doc: App.print.test() }, phones), 'test']]), !s.ready && note('It starts by itself with the computer. Windows asks once: tap Yes.')], [['Back', home, 'back'], s.ready && ['Do not start by itself', async () => { await Desk.api('quiet', {}); toast('It will not start by itself any more'); phones(); }, 'quiet'], ['Take off this computer', gone, 'off']].filter(Boolean));
    };
    /* the whole app off this computer, after one question */
    const gone = () => screen([...ask(t('Take the app off this computer?')), note('Joined phones are removed. The list in this window stays in the browser.')], [['Back', () => phones(), 'back']], ['Yes, take it off', async () => { clearInterval(timer); try { await Desk.api('remove', {}); } catch (e) { toast('It did not work'); return; } screen([h('p', { class: 'q', id: 'q' }, t('It is off this computer')), note('Now close this window and delete the file you downloaded.')], []); }, 'offyes']);
    const setup = async () => { const r = await Desk.api('setup', {}); toast(r.say || 'Ready'); phones(); };
    async function show() {
      const had = (await Desk.api('state')).phones.length, j = await Desk.api('join', {}); if (!j.ip) { toast('This computer is not on a network'); return; }
      screen([...ask(t('Join a phone')), h('div', { class: 'joinbox' }, j.qr && h('img', { src: j.qr, alt: 'QR' }), h('div', {}, h('small', {}, t('Number')), h('b', { id: 'jnum' }, j.ip), h('small', {}, t('Code')), h('b', { id: 'jcode' }, j.code.slice(0, 3) + ' ' + j.code.slice(3)))), note('Scan with the phone camera, or type these in the phone app: Printers, Shop desktop.'), note('The code works for 10 minutes and for one phone.')], [['Back', () => { Desk.api('shut', {}); phones(); }, 'back']]);
      const c = $('jcode'); clearInterval(timer); timer = setInterval(async () => { if (!c.isConnected) { clearInterval(timer); return; } try { if ((await Desk.api('state')).phones.length > had) { clearInterval(timer); phones(); toast('Joined'); } } catch (e) { } }, 1500);
    }
    App.desk.phones = phones;
    /* prints by itself on the computer's own printer from the first day */
    if (!Print.printers().some(p => p.way === 'desk')) Desk.api('state').then(s => { Print.keep({ way: 'desk', name: 'This computer', addr: 'here', paper: s.paper || 'a4' }); }, () => { });
    else Desk.api('state').then(s => { const p = Print.printers().filter(x => x.way === 'desk')[0], on = Print.chosen(); if (s.paper && s.paper !== p.paper) { Print.keep({ id: p.id, paper: s.paper }); Print.choose(on ? on.id : ''); } }, () => { });
  }
}
