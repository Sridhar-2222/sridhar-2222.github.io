/* My distributors: invite one with a ready message he reads and sends himself, say yes when that one asks to join (rules in links.js). A choice inside "Orders to distributor". */
{
  const { h, t, screen, reply, home, ask, toast, go } = App, text = v => /[^\s\d]{2}/.test(v || '');
  const WHY = { JOINED: 'This distributor has already joined', FULL: 'There is no more room', NET: 'No internet. Try again.', OWNER: 'Only the owner can do this', OUT: 'Sign in again', LATE: 'This has changed. Look again.' }, why = e => { home(); toast(WHY[e.message] || 'It did not work'); };
  const busy = w => screen([h('div', { class: 'wait' }, h('small', {}, t(w)))], []), STATE = { new: ['Invited', ''], asked: ['Wants to join', ''], on: ['Has joined', 'done'], old: ['The link is over', 'expired'] };
  const chip = l => { const s = STATE[Links.old(l) ? 'old' : l.state]; return h('span', { class: 'chip ' + s[1] }, t(s[0])); }, first = l => (l.state === 'asked' ? 0 : 1);
  const card = l => h('section', { class: 'card plain rec' }, h('dl', {}, l.filter(x => x[1]).map(([a, b]) => h('div', {}, h('dt', {}, t(a)), h('dd', { 'data-raw': '' }, b))))), q = w => h('p', { class: 'q', id: 'q' }, w), note = w => h('p', { class: 'note' }, t(w));
  /* a distributor's page is only for the owner to open: his staff do not see this */
  const box = () => { if (!Links.can()) return []; const k = Links.asked().length; return [[t('My distributors') + (k ? ' (' + k + ')' : ''), list, 'links']]; };

  function list() {
    const l = Links.list().sort((a, b) => first(a) - first(b));
    screen([h('div', { class: 'count' }, h('span', {}, t('My distributors') + ' · ' + l.length)), l.length ? l.map(x => h('button', { class: 'item', 'data-id': x.id, onclick: () => one(x.id) }, h('span', {}, h('b', { 'data-raw': '' }, x.who), chip(x)), h('span', { class: 'n' }))) : h('div', { class: 'say' }, t('Invite your distributor. He will see your orders to him and answer them.'))], [['Close', home, 'close']], ['Invite', begin, 'invite']);
  }
  function begin() {
    ask(t('Invite'), [{ k: 'who', q: 'Which distributor?', hint: "Distributor's name", ok: text, picks: () => Orders.distributors().filter(w => !Links.joined(w)).map(w => [w, w]) }], {}, v => {
      if (Links.joined(v.who)) { list(); toast(WHY.JOINED); return; }
      if (Links.card().dl) make(v.who); else screen([q(t('Your DL number is not written')), h('div', { class: 'say' }, t('A distributor knows a shop by its DL number.'))], [['Back', list, 'back'], ['Go on without it', () => make(v.who), 'nodl']], ['Write it now', () => { go('gst'); document.getElementById('gshop').click(); }, 'dlnow']);
    }, list);
  }
  const words = (who, code) => { const c = Links.card(), d = new Date(Date.now() + 7 * 864e5); return [t('Namaste') + ', ' + who, '', c.name, c.place, c.phone && t('Phone') + ': ' + c.phone, c.dl && 'DL: ' + c.dl, c.gst && 'GST: ' + c.gst, '', t('We write our orders to you in Chemist Book. Open this link to see them and to answer.'), Links.address(code), '', t('The link works one time, for you only. Last day') + ': ' + App.day(Acc.local(d.toISOString()))].filter(x => x !== undefined).join('\n'); };
  async function make(who) { busy('Preparing'); try { const c = await Links.invite(who); show(who.trim(), c); } catch (e) { why(e); } }
  function show(who, code) {
    const w = words(who, code), sample = !Keep.own, out = App.wordsOut(w).map(o => (sample ? [o[0], () => toast('Sample only. No message went out.'), o[2]] : o)), copy = async () => { try { await navigator.clipboard.writeText(w); toast('Copied'); } catch (e) { toast('It did not work'); } };
    screen([q(t('Read it, then send it yourself')), h('section', { class: 'card plain letter', id: 'letter', dir: 'auto', 'data-raw': '' }, document.createTextNode(w)), note(sample ? 'Sample only. This link opens only on this phone.' : 'The app sends nothing by itself.')], [['Close', list, 'close'], ['Copy', copy, 'wcopy'], ...out.slice(1), sample && ['See his page', () => { location.href = 'distributor.html#j=' + code; }, 'wsee']].filter(Boolean), out[0] || ['Copy', copy, 'wcopy2']);
  }
  function one(id) {
    const l = Links.get(id); if (!l || l.state === 'off') { list(); return; } const act = async (what, w) => { busy('Saving'); try { await Links.act(id, what); reply([l.who + ': ' + t(w)], box()); } catch (e) { why(e); } };
    const off = () => screen([q(l.who), h('div', { class: 'say warn' }, t('He will not see your orders any more.'))], [['Cancel', () => one(id), 'cancel']], ['Yes, take off', () => act('off', 'Taken off'), 'offyes']);
    if (l.state === 'asked') screen([q(l.who), card([['Name', l.name], ['Phone', l.phone]]), h('div', { class: 'say' }, t('Is this your distributor?')), note('He will see only your orders to him. No prices, no stock, no patients.')], [['Back', list, 'back'], /^\d{10}$/.test(l.phone) && Keep.own && ['Call', () => { location.href = 'tel:' + l.phone; }, 'call'], ['No', () => act('off', 'You said no'), 'joinno']].filter(Boolean), ['Yes', () => act('on', 'Has joined'), 'joinyes']);
    else if (l.state === 'on') screen([q(l.who), h('div', { class: 'count' }, h('span', {}, chip(l))), card([['Name', l.name], ['Phone', l.phone]]), note('He will see only your orders to him. No prices, no stock, no patients.')], [['Back', list, 'back'], ['Take off', off, 'off']]);
    else screen([q(l.who), h('div', { class: 'count' }, h('span', {}, chip(l))), h('div', { class: 'say' }, t(Links.old(l) ? 'Seven days are over. Make a new link.' : 'He has not opened it yet, or he has not asked to join.'))], [['Back', list, 'back'], ['Cancel this link', () => act('off', 'The link does not work now'), 'linkoff']], ['New link', () => make(l.who), 'newlink']);
  }
  App.links = { box, list, one };
  App.words({
    'My distributors': 'నా డిస్ట్రిబ్యూటర్లు', 'This distributor has already joined': 'ఈ డిస్ట్రిబ్యూటర్ ముందే చేరారు', 'This has changed. Look again.': 'ఇది మారింది. మళ్లీ చూడండి.', Invited: 'ఆహ్వానించారు', 'Wants to join': 'చేరాలని అడిగారు', 'Has joined': 'చేరారు', 'The link is over': 'లింక్ గడువు అయిపోయింది',
    'Invite your distributor. He will see your orders to him and answer them.': 'మీ డిస్ట్రిబ్యూటర్‌ను ఆహ్వానించండి. మీరు పెట్టిన ఆర్డర్లు చూసి జవాబు ఇస్తారు.', Invite: 'ఆహ్వానించండి', 'Which distributor?': 'ఏ డిస్ట్రిబ్యూటర్?', 'Your DL number is not written': 'మీ DL నంబర్ రాయలేదు', 'A distributor knows a shop by its DL number.': 'డిస్ట్రిబ్యూటర్ DL నంబర్‌తోనే షాపును గుర్తిస్తారు.', 'Go on without it': 'అది లేకుండా ముందుకు', 'Write it now': 'ఇప్పుడు రాయండి',
    Namaste: 'నమస్తే', 'We write our orders to you in Chemist Book. Open this link to see them and to answer.': 'మీకు మా ఆర్డర్లు కెమిస్ట్ బుక్‌లో రాస్తాము. అవి చూసి జవాబు ఇవ్వడానికి ఈ లింక్ తెరవండి.', 'The link works one time, for you only. Last day': 'ఈ లింక్ ఒక్కసారే, మీకు మాత్రమే పనిచేస్తుంది. చివరి రోజు', 'Read it, then send it yourself': 'చదివి, మీరే పంపండి', 'Sample only. This link opens only on this phone.': 'నమూనా మాత్రమే. ఈ లింక్ ఈ ఫోన్‌లోనే తెరుచుకుంటుంది.', 'The app sends nothing by itself.': 'యాప్ తనంతట తాను ఏమీ పంపదు.',
    Copy: 'కాపీ', Copied: 'కాపీ అయింది', Share: 'షేర్', SMS: 'SMS పంపండి', 'See his page': 'ఆయన పేజీ చూడండి', 'He will not see your orders any more.': 'ఇక మీ ఆర్డర్లు ఆయనకు కనిపించవు.', 'Taken off': 'తీసేశాం', 'Is this your distributor?': 'ఈయన మీ డిస్ట్రిబ్యూటరేనా?', 'He will see only your orders to him. No prices, no stock, no patients.': 'ఆయనకు మీరు పెట్టిన ఆర్డర్లే కనిపిస్తాయి. ధరలు, స్టాక్, రోగులు కనిపించవు.', Call: 'కాల్', 'You said no': 'మీరు వద్దన్నారు',
    'Seven days are over. Make a new link.': 'ఏడు రోజులు అయిపోయాయి. కొత్త లింక్ చేయండి.', 'He has not opened it yet, or he has not asked to join.': 'ఇంకా తెరవలేదు, లేదా చేరమని అడగలేదు.', 'Cancel this link': 'ఈ లింక్ రద్దు', 'The link does not work now': 'ఆ లింక్ ఇక పనిచేయదు', 'New link': 'కొత్త లింక్', Name: 'పేరు'
  });
}
