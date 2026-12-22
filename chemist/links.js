/* The chemist's distributors: he invites one, sends the message himself, and says yes when that distributor asks to join (owner, 22 Dec 2026, 10:32 PM). No screen code.
   S.links: { id, who, state: 'new'|'asked'|'on'|'off', name, phone, at, asked }   who = the agency's name as in his orders; name and phone = what the person who asked wrote
   In his own shop the server keeps the invitation (share/server.sql, cb_links) and these records only show how it stands. In the sample both sides are on this phone: a link's code is then kept in the record.
   The distributor is shown the shop's own words about itself. Nobody has checked them, and the screens never say that somebody has. */
(function (root) {
  'use strict';
  const Stock = root.Stock, n = Stock.norm, now = () => new Date().toISOString(), WEEK = 7 * 864e5;
  const mine = () => !!(root.Keep && root.Keep.own), can = () => !mine() || !!(root.Share && root.Share.on && root.Share.info.role === 'owner');
  const book = () => Stock.whole().links || [], reqs = () => Stock.whole().reqs || [], list = () => book().filter(l => l.state !== 'off').sort((a, b) => (a.at < b.at ? 1 : -1)), get = id => book().filter(l => l.id === id)[0], asked = () => (can() ? book().filter(l => l.state === 'asked') : []);
  const old = l => l.state === 'new' && Date.now() - Date.parse(l.at) > WEEK, joined = who => book().some(l => l.state === 'on' && n(l.who) === n(who));
  /* the words about his shop that go into the message and onto the distributor's page */
  const card = () => { const s = root.Gst.shop(), o = { name: s.name, place: s.addr, phone: s.phone, dl: s.dl, gst: s.gstin }; Object.keys(o).forEach(k => { o[k] = String(o[k] || '').trim().slice(0, 200); if (!o[k]) delete o[k]; }); return o; };
  const PAGE = 'https://sridhar-2222.github.io/chemist/distributor.html', address = code => PAGE + '#j=' + code;
  const code = () => { const a = new Uint8Array(8); crypto.getRandomValues(a); return 's' + [...a].map(x => ('0' + x.toString(16)).slice(-2)).join(''); }, fail = w => { throw new Error(w); };
  const set = (id, o) => { Stock.change(S => { Object.assign(S.links.filter(l => l.id === id)[0], o); }); };

  /* ---- the chemist ---- */
  async function invite(who) {
    who = String(who).trim(); if (mine()) { const r = await root.Share.invite(who, card()); if (r.error) fail(r.error); root.Share.run(); return r.code; }
    if (joined(who)) fail('JOINED'); const c = code();
    Stock.change(S => { (S.links = S.links || []).forEach(l => { if (n(l.who) === n(who) && l.state !== 'on') l.state = 'off'; }); S.links = S.links.slice(-60); S.links.push({ id: 'L' + (S.nextLink = (S.nextLink || 0) + 1), who, state: 'new', name: '', phone: '', at: now(), code: c, card: card() }); }); return c;
  }
  async function act(id, what) { if (mine()) { const r = await root.Share.link(id, what); if (r.error) fail(r.error); await root.Share.run(); return; } set(id, { state: what }); }

  /* ---- the distributor's page ---- */
  const local = c => /^s/.test(c), found = c => book().filter(l => l.code === c)[0], call = async (fn, a) => { if (!root.Share.can()) fail('NONE'); const r = await root.Share.open(fn, a); if (r.error) fail(r.error); return r; };
  async function look(c) { if (!local(c)) return call('cb_look', { p_code: c }); const l = found(c); if (!l || l.state === 'off') fail('NONE'); if (l.state !== 'new') fail('USED'); if (old(l)) fail('OLD'); return { who: l.who, card: l.card }; }
  async function ask(c, name, phone) { if (!local(c)) return call('cb_ask', { p_code: c, p_name: name, p_phone: phone }); const r = await look(c); set(found(c).id, { state: 'asked', name, phone, asked: now() }); return Object.assign({ key: c }, r); }
  /* one shop as he may see it */
  async function his(key) { if (!local(key)) return call('cb_his', { p_key: key }); const l = found(key); if (!l || l.state === 'off' || l.state === 'new') return { state: 'off' }; return { state: l.state, who: l.who, card: l.card, orders: l.state === 'on' ? root.Dist.myOrders(l.who) : [], reqs: l.state === 'on' ? reqs().filter(r => r.link === l.id).sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 20).map(r => ({ id: r.id, kind: r.kind, text: r.text, at: r.at, state: r.state, answer: r.answer })) : [] }; }
  async function answer(key, id, got) { if (!local(key)) return call('cb_answer', { p_key: key, p_order: id, p_got: got.map(Number) }); const l = found(key); if (!l || l.state !== 'on') fail('OFF'); if (!root.Dist.answer(l.who, id, got).ok) fail('LATE'); }
  /* a request: 'pay' a day for this bill number, 'came' this medicine has come, 'back' returns to pick up. S.reqs: { id, link, who, kind, text, at, state: 'new'|'yes'|'no', answer } */
  async function request(key, kind, text) {
    text = String(text || '').trim().slice(0, 80); if (!local(key)) return call('cb_request', { p_key: key, p_kind: kind, p_text: text }); const l = found(key), R = reqs().filter(r => l && r.link === l.id && r.state === 'new'); if (!l || l.state !== 'on') fail('OFF');
    if (R.some(r => r.kind === kind && n(r.text) === n(text))) fail('TWICE'); if (R.length >= 5) fail('MANY'); Stock.change(S => { (S.reqs = S.reqs || []).push({ id: 'Q' + (S.nextReq = (S.nextReq || 0) + 1), link: l.id, who: l.who, kind, text, at: now(), state: 'new', answer: '' }); });
  }
  /* at the chemist's: the oldest first, only from those who have joined */
  const waiting = () => reqs().filter(r => r.state === 'new' && book().some(l => l.id === r.link && l.state === 'on')).sort((a, b) => (a.at < b.at ? -1 : 1)), answered = () => reqs().filter(r => r.state !== 'new').sort((a, b) => (a.at < b.at ? 1 : -1));
  function settle(id, yes, answer) { if (!waiting().some(r => r.id === id)) return { ok: false }; const { kept } = Stock.change(S => { Object.assign(S.reqs.filter(r => r.id === id)[0], { state: yes ? 'yes' : 'no', answer: String(answer || '') }); }); return { ok: true, kept }; }
  async function part(key) { if (!local(key)) return call('cb_part', { p_key: key }); const l = found(key); if (l) set(l.id, { state: 'off' }); }
  root.Links = { can, list, get, asked, old, joined, card, address, invite, act, look, ask, his, answer, request, waiting, answered, settle, part, local };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Links;
})(typeof window !== 'undefined' ? window : globalThis);
