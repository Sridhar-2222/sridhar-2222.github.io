/* The distributor's page: a shop's invitation, and the orders of the shops that said yes (rules in links.js). Shown only when a link was opened or a shop has joined. */
{
  const { h, t, day, screen, reply, home, ask, toast, go } = App, KEY = 'chemist.shops', code = (/^#j=([0-9a-z]{16,40})$/.exec(location.hash) || [])[1];
  let L = []; try { L = JSON.parse(localStorage.getItem(KEY) || '[]') || []; } catch (e) { } const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(L)); } catch (e) { } };
  addEventListener('hashchange', () => { if (/^#j=/.test(location.hash)) location.reload(); });
  const was = L.some(x => x.code === code);
  if (code || L.length || Share.can()) {
    const WHY = { NONE: 'This link does not work', USED: 'This link was used already. Ask the shop for a new one.', OLD: 'This link is over. Ask the shop for a new one.', NET: 'No internet. Try again.', LATE: 'This order has changed. Open it again.', OFF: 'This shop has taken you off', TWICE: 'You asked this already', MANY: 'Wait for the answers first' }, word = e => WHY[e.message] || 'It did not work';
    const busy = w => screen([h('div', { class: 'wait' }, h('small', {}, t(w)))], []), q = w => h('p', { class: 'q', id: 'q' }, w), head = w => h('div', { class: 'count' }, h('span', {}, w)), chip = (w, c) => h('span', { class: 'chip ' + (c || '') }, t(w)), say = w => h('div', { class: 'say' }, t(w));
    const raw = (tag, w) => h(tag, { 'data-raw': '' }, w), row = (a, small, n, tap, id) => h(tap ? 'button' : 'div', { class: 'item', 'data-id': id, onclick: tap }, h('span', {}, raw('b', a), [].concat(small).filter(Boolean).map(s => h('small', {}, s))), h('span', { class: 'n' }, n));
    const card = c => h('section', { class: 'card plain rec' }, h('dl', {}, [['Shop', c.name], ['Place', c.place], ['Phone', c.phone], ['Drug licence', c.dl], ['GST number', c.gst]].filter(x => x[1]).map(([a, b]) => h('div', {}, h('dt', {}, t(a)), raw('dd', b)))));

    /* ---- the link ---- */
    async function open(c) {
      busy('Opening'); let r; try { r = await Links.look(c); } catch (e) { reply(word(e), opts()); return; }
      screen([q(t('This shop invites you')), card(r.card), h('div', { class: 'say' }, raw('b', r.who)), h('p', { class: 'note' }, t('The shop wrote these details itself. Join only if you know this shop.'))], [['Close', home, 'close']], ['Ask to join', () => join(c, r), 'askjoin']);
    }
    function join(c, r) {
      ask(r.card.name, [{ k: 'name', q: 'What is your name?', hint: 'Name', ok: v => /[^\s\d]{2}/.test(v || '') }, { k: 'phone', q: 'What is your phone number?', hint: '10 numbers', num: true, ok: v => /^\d{10}$/.test(v), bad: 'The phone number has 10 numbers' }], {}, async v => {
        busy('Sending'); try { const x = await Links.ask(c, v.name.trim().slice(0, 60), v.phone); L = L.filter(y => y.key !== x.key); L.push({ key: x.key, name: r.card.name, code: c }); keep(); reply(['You asked to join', 'When the shop says yes, its orders come here.'], opts()); } catch (e) { reply(word(e), opts()); }
      }, () => open(c));
    }

    /* ---- the shops that said yes ---- */
    const opts = () => [L.length > 0 && ['My shops', shops, 'dshop']].filter(Boolean), drop = k => { L = L.filter(x => x.key !== k); keep(); };
    async function shops() {
      if (!L.length) { reply('A shop sends you its link. Open it here.', []); return; } busy('Opening'); const l = await Promise.all(L.map(async s => { try { return [s, await Links.his(s.key)]; } catch (e) { return [s, { state: 'net' }]; } }));
      const small = r => (r.state === 'on' ? [r.orders.filter(o => o.state === 'sent').length ? t('New orders') + ' · ' + r.orders.filter(o => o.state === 'sent').length : t('No new orders')] : chip({ asked: 'Waiting for the shop to say yes', off: 'Ended', net: 'No internet. Try again.' }[r.state], r.state === 'off' && 'expired'));
      screen([head(t('My shops') + ' · ' + l.length), l.map(([s, r]) => row(s.name, small(r), '', () => shop(s.key), s.key))], [['Close', home, 'close'], ['Look again', shops, 'again']]);
    }
    const OS = { sent: ['New', ''], answered: ['Answered', 'done'], closed: ['Closed', 'done'], cancelled: ['Cancelled', 'expired'] };
    async function shop(key) {
      const s = L.filter(x => x.key === key)[0]; if (!s) { shops(); return; } busy('Opening'); let r; try { r = await Links.his(key); } catch (e) { reply(word(e), opts()); return; }
      const leave = () => screen([q(s.name), h('div', { class: 'say warn' }, t('You will not see this shop\'s orders any more.'))], [['Cancel', () => shop(key), 'cancel']], ['Yes, leave', async () => { busy('Saving'); try { await Links.part(key); drop(key); reply([s.name + ': ' + t('You left')], opts()); } catch (e) { reply(word(e), opts()); } }, 'leaveyes']);
      if (r.state === 'off') { screen([q(s.name), say('This shop has taken you off')], [['Back', shops, 'back']], ['Remove', () => { drop(key); shops(); }, 'dropshop']); return; }
      if (r.state === 'asked') { screen([q(s.name), card(r.card), say('Waiting for the shop to say yes')], [['Back', shops, 'back'], ['Leave', leave, 'leave']], ['Look again', () => shop(key), 'again']); return; }
      screen([q(s.name), r.orders.length ? r.orders.map(o => row(o.no, [day(o.date) + ' · ' + o.lines.length + ' ' + t(o.lines.length === 1 ? 'medicine' : 'medicines'), chip(...OS[o.state])], '', () => order(key, r, o.id), o.id)) : say('No orders yet')], [['Back', shops, 'back'], ['Ask the shop', () => askShop(key, r), 'askshop'], ['Look again', () => shop(key), 'again'], ['Shop details', () => screen([q(s.name), card(r.card)], [['Back', () => shop(key), 'back']]), 'myshop'], ['Leave', leave, 'leave']]);
    }
    /* ---- what he may ask the shop: three kinds, no free message ---- */
    const RQ = { pay: ['Payment day', 'rpay'], came: ['Medicine has come', 'rcame'], back: ['Returns to pick up?', 'rback'] }, ans = q => (q.state === 'new' ? ['Waiting for the answer', ''] : q.state === 'no' ? ['No', 'expired'] : ['Yes', 'done']), what = q => (q.kind === 'pay' ? day(q.answer) : q.kind === 'came' ? q.answer : '');
    const askRows = l => l.map(q => row(t(RQ[q.kind][0]) + (q.text ? ': ' + q.text : ''), [chip(...ans(q))], what(q)));
    function askShop(key, r) {
      const send = async (k, v) => { busy('Sending'); try { await Links.request(key, k, v); reply(['The shop got your request', t(RQ[k][0]) + (v ? ': ' + v : '')], opts()); } catch (e) { reply(word(e), opts()); } }, short = [...new Set(r.orders.reduce((a, o) => a.concat(o.lines.filter(l => l.got != null && l.got < l.qty).map(l => l.name)), []))].slice(0, 4), name = r.card.name;
      screen([q(name), r.reqs.length ? askRows(r.reqs) : say('What do you want to ask?')], [['Back', () => shop(key), 'back'], [RQ.pay[0], () => ask(name, [{ k: 'v', q: 'Your bill number?', hint: 'Bill number', ok: v => v.trim().length > 0 && v.length <= 40 }], {}, v => send('pay', v.v), () => askShop(key, r)), 'rpay'], [RQ.came[0], () => ask(name, [{ k: 'v', q: 'Which medicine has come?', hint: 'Medicine', ok: v => /[^\s\d]{2}/.test(v || '') && v.length <= 80, picks: () => short.map(w => [w, w]) }], {}, v => send('came', v.v), () => askShop(key, r)), 'rcame'], [RQ.back[0], () => send('back', ''), 'rback']]);
    }
    function order(key, r, id) {
      const o = r.orders.filter(x => x.id === id)[0], live = o.state === 'sent' || o.state === 'answered', supply = () => ask(o.no, o.lines.map((l, i) => ({ k: 'l' + i, head: l.name, q: 'How many will you give?', hint: String(l.qty), num: true, ok: v => /^\d+$/.test(v) && +v <= l.qty, bad: 'More than the order', picks: () => [[String(l.qty), t('All') + ' · ' + l.qty, null, 'all-' + i], ['0', 'None', null, 'none-' + i]] })), Object.assign({}, ...o.lines.map((l, i) => ({ ['l' + i]: l.got == null ? '' : l.got }))), async v => {
        busy('Sending'); try { await Links.answer(key, id, o.lines.map((l, i) => v['l' + i])); reply([o.no + ': ' + t('answer saved'), 'The shop can see it now'], opts()); } catch (e) { reply(word(e), opts()); } }, () => order(key, r, id));
      screen([q(o.no + ' · ' + day(o.date)), head(chip(...OS[o.state])), o.lines.map(l => row(l.name, l.strength, l.got == null ? String(l.qty) : l.got + ' / ' + l.qty))], [['Back', () => shop(key), 'back']], live && [o.state === 'sent' ? 'Answer' : 'Change the answer', supply, 'answer']);
    }
    App.part({ key: 'dshop', title: 'Shops', color: 'mint', ask: 'Medicine', options: opts, opens: () => { if (!code || was) shops(); } });
    App.hello = () => { if (!code) return; history.replaceState(history.state, '', location.pathname + location.search); go('dshop'); if (!was) open(code); }; /* the same person opening his link again goes to his shops */
    App.words({
      'This link does not work': 'ఈ లింక్ పనిచేయదు', 'This link was used already. Ask the shop for a new one.': 'ఈ లింక్ ముందే వాడారు. కొత్తది షాపును అడగండి.', 'This link is over. Ask the shop for a new one.': 'ఈ లింక్ గడువు అయిపోయింది. కొత్తది షాపును అడగండి.', 'No internet. Try again.': 'ఇంటర్నెట్ లేదు. మళ్లీ ప్రయత్నించండి.', 'This shop has taken you off': 'ఈ షాపు మిమ్మల్ని తీసేసింది', Opening: 'తెరుస్తోంది', Sending: 'పంపుతోంది', Saving: 'సేవ్ అవుతోంది', Shops: 'షాపులు', Shop: 'షాపు', Place: 'ఊరు', Phone: 'ఫోన్', 'Drug licence': 'డ్రగ్ లైసెన్స్', 'GST number': 'GST నంబర్',
      'This shop invites you': 'ఈ షాపు మిమ్మల్ని ఆహ్వానిస్తోంది', 'The shop wrote these details itself. Join only if you know this shop.': 'ఈ వివరాలు షాపే రాసింది. ఈ షాపు మీకు తెలిస్తేనే చేరండి.', 'Ask to join': 'చేరమని అడగండి', 'What is your name?': 'మీ పేరు ఏమిటి?', Name: 'పేరు', 'What is your phone number?': 'మీ ఫోన్ నంబర్ ఏమిటి?', '10 numbers': '10 అంకెలు', 'The phone number has 10 numbers': 'ఫోన్ నంబర్‌లో 10 అంకెలు ఉండాలి', 'You asked to join': 'చేరమని అడిగారు', 'When the shop says yes, its orders come here.': 'షాపు ఒప్పుకున్నాక ఆర్డర్లు ఇక్కడ వస్తాయి.',
      'My shops': 'నా షాపులు', 'You asked this already': 'ఇది ముందే అడిగారు', 'Wait for the answers first': 'ముందు జవాబులు రానివ్వండి', 'Payment day': 'చెల్లించే రోజు', 'Medicine has come': 'మందు వచ్చింది', 'Returns to pick up?': 'వాపసు తీసుకెళ్లాలా?', 'Waiting for the answer': 'జవాబు రావాలి', 'The shop got your request': 'మీ అభ్యర్థన షాపుకు చేరింది', 'What do you want to ask?': 'ఏం అడగాలి?', 'Your bill number?': 'మీ బిల్లు నంబర్?', 'Bill number': 'బిల్లు నంబర్', 'Which medicine has come?': 'ఏ మందు వచ్చింది?', 'Ask the shop': 'షాపును అడగండి', 'A shop sends you its link. Open it here.': 'షాపు మీకు లింక్ పంపుతుంది. దాన్ని ఇక్కడ తెరవండి.', 'No new orders': 'కొత్త ఆర్డర్లు లేవు', 'Waiting for the shop to say yes': 'షాపు ఒప్పుకోవాలి', Ended: 'ముగిసింది', 'You will not see this shop\'s orders any more.': 'ఇక ఈ షాపు ఆర్డర్లు మీకు కనిపించవు.', 'Yes, leave': 'అవును, వదిలేస్తాను', 'You left': 'మీరు వదిలేశారు', Leave: 'వదిలేయండి', 'Look again': 'మళ్లీ చూడండి', 'No orders yet': 'ఇంకా ఆర్డర్లు లేవు', 'Shop details': 'షాపు వివరాలు'
    });
  }
}
