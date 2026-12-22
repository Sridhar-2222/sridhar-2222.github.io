/* One shop on many phones: the screens (rules in share.js). Everything here stays hidden until the server's address is filled in. */
{
  const { h, t, day, screen, reply, home, ask, toast } = App, text = v => /[^\s\d]{2}/.test(v || ''), pinOk = v => /^\d{6}$/.test(v) && !/^(\d)\1{5}$/.test(v) && !['123456', '654321', '012345'].includes(v);
  const WHY = { WRONG: 'The shop number or the PIN is not right', WAIT: 'Too many wrong tries. Wait ten minutes.', USED: 'This PIN is taken. Choose another.', WEAK: 'Choose a harder PIN', FULL: 'There is no more room', NET: 'No internet. Try again.', OWNER: 'Only the owner can do this', OUT: 'Sign in again' };
  const why = e => { toast(WHY[e.message] || 'It did not work'); }, again = w => { try { sessionStorage.setItem('chemist.hello', w); } catch (e) { } location.reload(); };
  const busy = w => screen([h('div', { class: 'wait' }, h('small', {}, t(w)))], []);
  const PIN = (k, q) => ({ k, q, hint: '6 numbers', num: true, ok: pinOk, bad: 'Six numbers, not easy to guess' }), NO = { k: 'shop', q: 'What is the shop number?', hint: '8 numbers', num: true, ok: v => /^\d{8}$/.test(v.replace(/\s/g, '')), bad: 'The shop number has 8 numbers' };
  const spaced = s => String(s).replace(/(\d{4})(?=\d)/g, '$1 '), four = s => s.replace(/(.{4})(?=.)/g, '$1-');
  const card = l => h('section', { class: 'card plain rec' }, h('dl', {}, l.filter(Boolean).map(([a, b]) => h('div', {}, h('dt', {}, t(a)), h('dd', { 'data-raw': '' }, b)))));

  /* ---- the owner: this phone's shop becomes one for all phones ---- */
  function begin() {
    ask(t('Use on more phones'), [{ k: 'who', q: 'What is your name?', hint: 'Owner name', ok: text }, PIN('pin', 'Choose your PIN'), { k: 'pin2', q: 'Type the PIN again', hint: '6 numbers', num: true }], {}, async v => {
      if (v.pin !== v.pin2) { toast('The two PINs are not the same'); begin(); return; } busy('Starting');
      try { const r = await Share.create(v.who.trim(), v.pin); code(r); } catch (e) { home(); why(e); }
    }, home);
  }
  /* shown once: without it a forgotten PIN cannot be changed */
  function code(r) {
    const w = 'Chemist Book\n' + r.name + '\nShop number: ' + r.shop + '\nCode for a forgotten PIN: ' + four(r.recover) + '\n';
    screen([h('p', { class: 'q', id: 'q' }, t('Keep these safe')), card([['Shop number', spaced(r.shop)], ['Code for a forgotten PIN', four(r.recover)]]), h('p', { class: 'note' }, t('This code is shown only now. Save it or write it down. Give it to nobody.'))], [App.print.can() && ['Save as file', () => App.print.give(new Blob([w], { type: 'text/plain' }), 'Chemist-Book-shop-' + r.shop + '.txt'), 'codesave']], ['I kept it', () => staff(), 'codeok']);
  }
  /* ---- any phone: sign in once ---- */
  function signin() {
    ask(t('Sign in to my shop'), [NO, { k: 'pin', q: 'What is your PIN?', hint: '6 numbers', num: true, ok: v => /^\d{6}$/.test(v), bad: 'The PIN has 6 numbers', picks: () => [] }], Share.info ? { shop: Share.info.shop } : {}, async v => {
      busy('Bringing your shop'); try { await Share.signin(v.shop.replace(/\s/g, ''), v.pin); again('You are signed in'); } catch (e) { home(); why(e); }
    }, home);
  }
  function forgot() {
    ask(t('Forgot PIN'), [NO, { k: 'code', q: 'What is the code you kept?', hint: 'Code', ok: v => v.replace(/[^0-9a-z]/gi, '').length === 20, bad: 'The code has 20 letters and numbers' }, PIN('pin', 'Choose a new PIN')], Share.info ? { shop: Share.info.shop } : {}, async v => {
      busy('Bringing your shop'); try { await Share.recover(v.shop.replace(/\s/g, ''), v.code, v.pin); again('You are signed in'); } catch (e) { home(); why(e); }
    }, home);
  }
  /* ---- the owner's staff ---- */
  const seen = s => { if (!s) return t('Not signed in yet'); const d = new Date(s); return day(Acc.local(d.toISOString())) + ', ' + d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }); };
  const newPin = () => { for (;;) { const a = new Uint32Array(1); crypto.getRandomValues(a); const p = ('00000' + a[0] % 1000000).slice(-6); if (pinOk(p)) return p; } };
  async function staff() {
    busy('Opening'); let l; try { l = await Share.staff(); } catch (e) { home(); why(e); return; }
    screen([h('div', { class: 'count' }, h('span', {}, t('Shop number')), h('b', { 'data-raw': '', id: 'shopno' }, spaced(Share.info.shop))), l.map(p => h('button', { class: 'item', 'data-id': p.id, onclick: () => one(p) }, h('span', {}, h('b', { 'data-raw': '' }, p.name), h('small', {}, t(p.role === 'owner' ? 'Owner' : 'Staff') + ' · ' + seen(p.seen))), h('span', { class: 'n' }, p.phones ? '📱 ' + p.phones : '')))], [['Close', home, 'close']], ['Add staff', add, 'addstaff']);
  }
  function add() {
    ask(t('Add staff'), [{ k: 'name', q: 'What is the name?', hint: 'Name', ok: text }], {}, async v => {
      const name = v.name.trim(); busy('Saving'); try { let r, p; for (let i = 0; i < 5; i++) { p = newPin(); r = await Share.add(name, p); if (!r.error) break; } if (r.error) throw new Error(r.error); give(name, p); } catch (e) { home(); why(e); }
    }, staff);
  }
  const give = (name, p) => screen([h('p', { class: 'q', id: 'q' }, t('Give these to') + ' ' + name), card([['Shop number', spaced(Share.info.shop)], ['PIN', p]]), h('p', { class: 'note' }, t('On that phone: My shop, then Sign in to my shop. The PIN is shown only now.'))], [], ['Done', staff, 'given']);
  function one(p) {
    const fresh = async () => { busy('Saving'); try { let r, n; for (let i = 0; i < 5; i++) { n = newPin(); r = await Share.pin(p.id, n); if (!r.error) break; } if (r.error) throw new Error(r.error); give(p.name, n); } catch (e) { home(); why(e); } };
    const own = () => ask(p.name, [PIN('pin', 'Choose a new PIN')], {}, async v => { busy('Saving'); try { const r = await Share.pin(p.id, v.pin); if (r.error) throw new Error(r.error); reply('Your new PIN works now', [['My staff', staff, 'staff']]); } catch (e) { home(); why(e); } }, staff);
    screen([h('p', { class: 'q', id: 'q' }, p.name), card([['Work', t(p.role === 'owner' ? 'Owner' : 'Staff')], ['Phones', String(p.phones)], ['Last seen', seen(p.seen)]])], [['Back', staff, 'back'], p.role !== 'owner' && ['Take off', () => screen([h('p', { class: 'q', id: 'q' }, p.name), h('div', { class: 'say warn' }, t('This person\'s phones lose the shop at once.'))], [['Cancel', () => one(p), 'cancel']], ['Yes, take off', async () => { busy('Saving'); try { await Share.off(p.id); staff(); } catch (e) { home(); why(e); } }, 'offyes']), 'off']], ['New PIN', p.role === 'owner' ? own : fresh, 'newpin']);
  }
  function leave() {
    screen([h('p', { class: 'q', id: 'q' }, t('Sign out on this phone?')), h('div', { class: 'say warn' }, t('The shop leaves this phone. It stays on the other phones.'))], [['Cancel', home, 'cancel']], ['Yes, sign out', async () => { busy('Sending what is left'); try { await Share.leave(); again('You are signed out'); } catch (e) { home(); why(e); } }, 'leaveyes']);
  }
  /* the boxes under My shop */
  App.shared = there => (!Share.can() ? [] : !Keep.own ? [['Sign in to my shop', signin, 'signin'], !there && ['Forgot PIN', forgot, 'forgot']] : !Share.on ? [['Use on more phones', begin, 'morephones'], ['Sign in to my shop', signin, 'signin']] : Share.state === 'out' ? [['Sign in again', signin, 'signin'], ['Forgot PIN', forgot, 'forgot']] : [Share.info.role === 'owner' && ['My staff', staff, 'staff'], ['Sign out', leave, 'signout']]).filter(Boolean);
  /* the small mark at the shop's name: ✓ all phones have it, ⏳ waiting for internet */
  const MARK = { ok: '✓', wait: '⏳', out: '!' }, paint = () => { const b = document.getElementById('badge'); if (!b || !Share.on) return; b.dataset.mark = MARK[Share.state] || ''; b.title = t({ ok: 'All phones have it', wait: 'Waiting to send', out: 'Sign in again' }[Share.state] || ''); };
  Share.tell(s => { if (s === 'gone') { again('The owner took this phone off the shop'); return; } paint(); if (s === 'out') { toast('This phone is signed out. Sign in again.', () => { App.go('mine'); signin(); }, 15000, 'Sign in'); } }); App.mark = paint;
  App.words({
    'Use on more phones': 'మరిన్ని ఫోన్లలో వాడండి', 'Sign in to my shop': 'నా షాపులోకి సైన్ ఇన్', 'Sign in again': 'మళ్లీ సైన్ ఇన్ చేయండి', 'Sign in': 'సైన్ ఇన్', 'Forgot PIN': 'PIN మర్చిపోయాను', 'My staff': 'నా స్టాఫ్', 'Sign out': 'సైన్ అవుట్', 'What is your name?': 'మీ పేరు ఏమిటి?', 'Owner name': 'యజమాని పేరు', 'Choose your PIN': 'మీ PIN ఎంచుకోండి', 'Choose a new PIN': 'కొత్త PIN ఎంచుకోండి', 'Type the PIN again': 'PIN మళ్లీ టైప్ చేయండి', '6 numbers': '6 అంకెలు', '8 numbers': '8 అంకెలు', 'Six numbers, not easy to guess': 'ఆరు అంకెలు, సులువుగా ఊహించలేనివి', 'The two PINs are not the same': 'రెండు PIN లు ఒకటి కాదు', Starting: 'మొదలవుతోంది', 'Keep these safe': 'ఇవి జాగ్రత్తగా ఉంచుకోండి', 'Shop number': 'షాపు నంబర్', 'Code for a forgotten PIN': 'PIN మర్చిపోతే కోడ్', 'This code is shown only now. Save it or write it down. Give it to nobody.': 'ఈ కోడ్ ఇప్పుడే కనిపిస్తుంది. సేవ్ చేయండి లేదా రాసుకోండి. ఎవరికీ ఇవ్వకండి.', 'Save as file': 'ఫైల్‌గా సేవ్', 'I kept it': 'దాచుకున్నాను', 'What is the shop number?': 'షాపు నంబర్ ఏమిటి?', 'The shop number has 8 numbers': 'షాపు నంబర్‌లో 8 అంకెలు ఉంటాయి', 'What is your PIN?': 'మీ PIN ఏమిటి?', 'The PIN has 6 numbers': 'PIN లో 6 అంకెలు ఉంటాయి', 'Bringing your shop': 'మీ షాపు వస్తోంది', 'You are signed in': 'మీరు సైన్ ఇన్ అయ్యారు', 'What is the code you kept?': 'మీరు దాచిన కోడ్ ఏమిటి?', Code: 'కోడ్', 'The code has 20 letters and numbers': 'కోడ్‌లో 20 అక్షరాలు, అంకెలు ఉంటాయి',
    'Not signed in yet': 'ఇంకా సైన్ ఇన్ కాలేదు', Opening: 'తెరుస్తోంది', Saving: 'సేవ్ అవుతోంది', Owner: 'యజమాని', Staff: 'స్టాఫ్', 'Add staff': 'స్టాఫ్‌ను చేర్చండి', 'What is the name?': 'పేరు ఏమిటి?', 'Give these to': 'ఇవి ఇవ్వండి:', 'On that phone: My shop, then Sign in to my shop. The PIN is shown only now.': 'ఆ ఫోన్‌లో: నా షాపు, తర్వాత నా షాపులోకి సైన్ ఇన్. PIN ఇప్పుడే కనిపిస్తుంది.', 'Your new PIN works now': 'మీ కొత్త PIN ఇప్పుడు పనిచేస్తుంది', Name: 'పేరు', Work: 'పని', Phones: 'ఫోన్లు', 'Last seen': 'చివరిగా వాడింది', 'New PIN': 'కొత్త PIN', 'Take off': 'తీసేయండి', 'This person\'s phones lose the shop at once.': 'ఈ వ్యక్తి ఫోన్లలో షాపు వెంటనే పోతుంది.', 'Yes, take off': 'అవును, తీసేయండి', 'Sign out on this phone?': 'ఈ ఫోన్‌లో సైన్ అవుట్ చేయాలా?', 'The shop leaves this phone. It stays on the other phones.': 'ఈ ఫోన్ నుంచి షాపు పోతుంది. మిగతా ఫోన్లలో ఉంటుంది.', 'Yes, sign out': 'అవును, సైన్ అవుట్', 'Sending what is left': 'మిగిలింది పంపుతోంది', 'You are signed out': 'మీరు సైన్ అవుట్ అయ్యారు', 'This phone is signed out. Sign in again.': 'ఈ ఫోన్ సైన్ అవుట్ అయింది. మళ్లీ సైన్ ఇన్ చేయండి.', 'The owner took this phone off the shop': 'యజమాని ఈ ఫోన్‌ను షాపు నుంచి తీసేశారు', 'All phones have it': 'అన్ని ఫోన్లలో ఉంది', 'Waiting to send': 'పంపడానికి వేచి ఉంది',
    'The shop number or the PIN is not right': 'షాపు నంబర్ లేదా PIN సరికాదు', 'Too many wrong tries. Wait ten minutes.': 'చాలాసార్లు తప్పు. పది నిమిషాలు ఆగండి.', 'This PIN is taken. Choose another.': 'ఈ PIN వేరొకరిది. మరొకటి ఎంచుకోండి.', 'Choose a harder PIN': 'ఇంకా కష్టమైన PIN ఎంచుకోండి', 'There is no more room': 'ఇక చోటు లేదు', 'No internet. Try again.': 'ఇంటర్నెట్ లేదు. మళ్లీ ప్రయత్నించండి.', 'Only the owner can do this': 'ఇది యజమాని మాత్రమే చేయగలరు'
  });
}
