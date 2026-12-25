/* One shop on many phones: the phone's side (step 2; the server's side is share/server.sql). No screen code.
   The phone always works on its own copy, with or without internet. Every record has a key (kind, id). BASE is how each record was when phone and server last agreed.
   Out: the records that differ from BASE. In: records with a higher change number. A record changed here and there is joined: stock counts are added up, so two phones selling the same strip both count; for the rest this phone's word wins, being the later one.
   A phone has its own number (dev). Its ids begin at dev x 1,000,000 and its bills have their own series, so two phones without internet never use the same number.
   Off until ADDRESS is filled in: that waits for the owner's yes. */
(function (root) {
  'use strict';
  const Q = root.SHARE_TEST || {}, URL = Q.url || '', KEY = Q.key || '';
  const NEXT = ['next', 'nextPay', 'nextBack', 'nextDbill', 'nextRet', 'nextCredit', 'nextMark', 'nextOrder', 'nextFill', 'nextBuy', 'nextShort', 'nextRare', 'nextRareBy', 'nextCare', 'nextJob', 'nextLink', 'nextReq', 'nextReg', 'nextSale', 'nextLog'], STEP = 1e6;
  const LOCAL = { series: 1 }, LOGS = { flow: 1, moves: 1 }, BY = { payby: x => x.ref, terms: x => root.Stock.norm(x.who), hsn: x => [x.name, x.from, x.at].join('|'), closes: x => x.date, open: x => x.by, shop: () => '1', sched: () => '1', erp: () => '1' };
  const idOf = (k, x) => String(LOGS[k] ? x.u || '' : x.id || (BY[k] ? BY[k](x) : ''));
  let sync = null, base = {}, ver = 0, state = 'off', busy = false, again = false, timer = 0, lastUse = Date.now(), moved = true, told = () => { };
  const say = s => { if (s !== state) { state = s; told(s); } };

  /* ---- records ---- */
  function rows(S) { const o = []; Object.keys(S).forEach(k => { if (Array.isArray(S[k]) && !LOCAL[k]) S[k].forEach(x => { const id = x && idOf(k, x); if (id) o.push([k, id, JSON.stringify(x)]); }); }); return o; }
  function diff(S, B) {
    const o = [], here = {}; rows(S).forEach(r => { (here[r[0]] = here[r[0]] || new Set()).add(r[1]); if ((B[r[0]] || {})[r[1]] !== r[2]) o.push(r); });
    Object.keys(B).forEach(k => { const h = here[k] || new Set(), l = S[k] || [], from = LOGS[k] ? (l[0] ? l[0].t : '9') : ''; Object.keys(B[k]).forEach(id => { if (h.has(id)) return; if (LOGS[k] && (JSON.parse(B[k][id]).t || '') < from) return; /* only cut off for length, not taken back */ o.push([k, id, null]); }); });
    return o;
  }
  const plain = x => x && typeof x === 'object' && !Array.isArray(x), eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  /* b = before, l = here, r = there */
  function both(b, l, r) {
    if (eq(l, r) || eq(r, b)) return l; if (eq(l, b)) return r;
    if (plain(l) && plain(r)) { const o = {}, B = plain(b) ? b : {}; [...new Set([...Object.keys(l), ...Object.keys(r)])].forEach(k => { const v = both(B[k], l[k], r[k]); if (v !== undefined) o[k] = v; }); return o; }
    if (Array.isArray(l) && Array.isArray(r)) { const B = Array.isArray(b) ? b : [], n = B.length; if (eq(l.slice(0, n), B) && eq(r.slice(0, n), B)) return r.concat(l.slice(n).filter(x => !r.slice(n).some(y => eq(x, y)))); }
    return l;
  }
  function join(k, b, l, r) {
    const x = both(b, l, r); if (k !== 'items') return x; const U = root.Stock.units, u = U(l) + U(r) - (b ? U(b) : 0), at = x.at; root.Stock.setUnits(x, Math.max(0, u)); x.at = l.at > r.at ? l.at : r.at || at; return x;
  }
  /* server records into one state. B is BASE as it was before them */
  function mix(S, list, B) {
    const at = {}, find = k => { if (!at[k]) { at[k] = new Map(); (S[k] = S[k] || []).forEach((x, i) => at[k].set(idOf(k, x), i)); } return at[k]; }, fresh = new Set(), gone = {};
    list.forEach(([k, id, data]) => {
      if (k === 'meta') { S[id] = JSON.parse(data); return; } const m = find(k), i = m.get(id), l = i === undefined ? undefined : S[k][i], ls = l && JSON.stringify(l), b = (B[k] || {})[id] == null ? undefined : B[k][id], r = data == null ? undefined : data;
      if (r === b || ls === r) return; let v;
      if (ls === b) v = r === undefined ? undefined : JSON.parse(r); else if (r === undefined) return; else if (l === undefined) v = JSON.parse(r); else v = join(k, b && JSON.parse(b), l, JSON.parse(r));
      if (v === undefined) { (gone[k] = gone[k] || new Set()).add(id); } else if (l === undefined) { m.set(id, S[k].length); S[k].push(v); fresh.add(k); } else S[k][i] = v;
      if (k === 'items' && S.seen) { if (v === undefined) delete S.seen[id]; else S.seen[id] = root.Stock.units(v); }
    });
    Object.keys(gone).forEach(k => { S[k] = S[k].filter(x => !gone[k].has(idOf(k, x))); });
    fresh.forEach(k => { if (k !== 'items' && S[k].every(x => x.at || x.t)) S[k] = S[k].map((x, i) => [x, i]).sort((p, q) => { const a = p[0].at || p[0].t, b = q[0].at || q[0].t; return a < b ? -1 : a > b ? 1 : p[1] - q[1]; }).map(x => x[0]); });
  }
  const learn = (B, list) => list.forEach(([k, id, d]) => { if (k === 'meta') return; const o = B[k] = B[k] || {}; if (d == null) delete o[id]; else o[id] = d; });
  /* the first numbers of a phone */
  const numbers = (S, dev) => { if (dev > 1) NEXT.forEach(k => { S[k] = dev * STEP + (k === 'next' ? 1 : 0); }); return S; };
  const nice = n => (n > STEP ? Math.floor(n / STEP) + '-' + n % STEP : String(n));

  /* ---- the server ---- */
  async function call(fn, args) {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 25000); let r, j;
    try { r = await fetch(URL + '/rest/v1/rpc/' + fn, { method: 'POST', cache: 'no-store', signal: stop.signal, headers: Object.assign({ 'Content-Type': 'application/json', apikey: KEY }, /^eyJ/.test(KEY) ? { Authorization: 'Bearer ' + KEY } : {}), body: JSON.stringify(args) }); j = await r.json(); } catch (e) { throw Object.assign(new Error('NET'), { net: true }); } finally { clearTimeout(t); }
    if (!r.ok) throw Object.assign(new Error((j && j.message) || 'NET'), { net: r.status >= 500 || r.status === 429 }); return j;
  }
  const mine = (fn, args) => call(fn, Object.assign({ p_token: sync.token }, args));
  const save = async withBase => { sync.ver = ++ver; const o = { sync: JSON.stringify(sync) }; if (withBase) o.base = JSON.stringify(base); await root.Keep.putAll(o); };
  /* another window of the same shop may have moved on */
  async function fresh() { await root.Keep.flush(); const s = JSON.parse(await root.Keep.get('sync') || 'null'); if (!s) { sync = null; return false; } if (s.ver !== ver || !sync) { sync = s; ver = s.ver; base = JSON.parse(await root.Keep.get('base') || '{}'); } return !!sync.token && !sync.out; }
  function cut(list) { const o = []; let n = 0; for (const r of list) { n += (r[2] || '').length + 60; if (o.length && (o.length >= 1000 || n > 700000)) break; o.push(r); } return o; }
  const op = () => { const a = new Uint8Array(12); crypto.getRandomValues(a); return [...a].map(x => ('0' + x.toString(16)).slice(-2)).join(''); };
  async function push() {
    for (let i = 0; i < 400; i++) {
      if (!sync.pend) { if (!moved) return; /* a big shop is not looked through again and again */ moved = false; const all = diff(root.Stock.whole(), base), l = cut(all); if (!l.length) return; if (all.length > l.length) moved = true; sync.pend = { op: op(), rows: l }; await save(); }
      const p = sync.pend, r = await mine('cb_push', { p_op: p.op, p_since: sync.rev, p_rows: p.rows });
      if (r.late) { p.late = true; await save(); await pull(); sync.pend = null; moved = true; await save(); continue; }
      learn(base, p.rows); sync.pend = null; await save(true);
    }
  }
  /* a record the server itself wrote (a distributor's answer) has its text in the server's way; here it gets ours, so that it does not look changed */
  const plainText = l => l.forEach(x => { if (/^\{"[^"]+": /.test(x[2] || '')) x[2] = JSON.stringify(JSON.parse(x[2])); });
  async function pull() {
    let n = 0; for (;;) {
      const r = await mine('cb_pull', { p_since: sync.rev }); plainText(r.rows); if (r.rows.length) {
        /* our own change whose answer was lost: it is there already, so it counts as agreed */
        if (sync.pend && !sync.pend.late) { const w = new Map(sync.pend.rows.map(x => [x[0] + '|' + x[1], x[2]])); learn(base, r.rows.filter(x => w.has(x[0] + '|' + x[1]) && w.get(x[0] + '|' + x[1]) === x[2])); }
        const B = base, l = r.rows; let hit = false; const text = root.Stock.mix(S => { mix(S, l, B); }); hit = typeof text === 'string' ? text !== root.Keep.text() : !root.Keep.same(text); learn(base, l); sync.rev = r.rev; sync.ver = ++ver;
        await root.Keep.putAll({ stock: text, sync: JSON.stringify(sync), base: JSON.stringify(base) }); if (hit) n++;
      } else if (r.rev > sync.rev) { sync.rev = r.rev; await save(); }
      if (!r.more) break;
    } if (n) root.Keep.changed();
  }
  async function run() {
    if (!URL || !root.Keep.own) return; if (busy) { again = true; return; } busy = true; clearTimeout(timer); let wait = 0;
    const work = async () => { if (!await fresh()) { say(sync && sync.out ? 'out' : 'off'); return; } try { if (navigator.onLine === false) throw Object.assign(new Error('NET'), { net: true }); await push(); await pull(); say(moved ? 'wait' : 'ok'); if (moved) again = true; } catch (e) { if (!sync) return; /* he signed out while this was on its way */ if (e.message === 'GONE') { sync = null; await root.Keep.drop(); say('off'); told('gone'); return; } if (e.message === 'OUT') { sync.out = true; await save(); say('out'); } else { moved = true; say('wait'); wait = 20000; if (!e.net) { console.error('share', e.message); wait = 60000; } } } };
    try { if (root.navigator.locks) await root.navigator.locks.request('cb-sync', work); else await work(); } catch (e) { console.error('share', e); say('wait'); } finally { busy = false; }
    if (again) { again = false; soon(300); } else if (sync && !sync.out) soon(wait || (document.hidden ? 60000 : Date.now() - lastUse > 300000 ? 60000 : 8000));
  }
  const soon = ms => { clearTimeout(timer); timer = setTimeout(run, ms); };
  const touched = () => { lastUse = Date.now(); moved = true; if (sync && !sync.out) { if (state === 'ok') say('wait'); soon(1200); } };
  /* before the first screen */
  async function start() { if (!URL || !root.Keep.own) return; sync = JSON.parse(await root.Keep.get('sync') || 'null'); if (!sync) return; ver = sync.ver; base = JSON.parse(await root.Keep.get('base') || '{}'); state = sync.out ? 'out' : 'wait'; soon(200); addEventListener('online', () => soon(300)); document.addEventListener('visibilitychange', () => { if (!document.hidden) { lastUse = Date.now(); soon(200); } }); }

  /* ---- starting, signing in, leaving ---- */
  const keepOf = r => ({ ver: 1, rev: 0, token: r.token, dev: r.dev, shop: r.shop, name: r.name, who: r.who, role: r.role, pend: null });
  /* the shop on this phone becomes the shared one */
  async function create(owner, pin) {
    const S = root.Stock.whole(), name = (S.shop && S.shop[0] && S.shop[0].name) || 'Shop', r = await call('cb_create', { p_name: name, p_owner: owner, p_pin: pin }); sync = keepOf(r); base = {}; ver = 1; moved = true;
    const text = root.Stock.mix(X => { let i = 0; Object.keys(LOGS).forEach(k => (X[k] || []).forEach(x => { if (!x.u) x.u = 'a' + (++i); })); X.nextLog = X.nextLog || 0; }); await root.Keep.putAll({ stock: text, sync: JSON.stringify(sync), base: '{}' }); lastUse = Date.now(); say('wait'); run(); return r;
  }
  /* all records of the shop onto this phone. What was here before is kept aside, as with a backup */
  async function enter(r) {
    if (r.error) throw new Error(r.error); const S = root.Keep.empty(), B = {}; let rev = 0; S.shop = []; S.seen = {}; S.flow = []; S.flowFrom = new Date().toISOString();
    for (;;) { const p = await call('cb_pull', { p_token: r.token, p_since: rev }); plainText(p.rows); mix(S, p.rows, B); learn(B, p.rows); rev = p.rev; if (!p.more) break; }
    if (S.flow[0]) S.flowFrom = S.flow[0].t; numbers(S, r.dev); const s = keepOf(r); s.rev = rev; await root.Keep.swap(JSON.stringify(S), { sync: JSON.stringify(s), base: JSON.stringify(B) });
  }
  const signin = async (shop, pin) => { const r = await call('cb_join', { p_shop: shop, p_pin: pin }); if (r.error) throw new Error(r.error); if (sync && sync.out && sync.shop === r.shop) return back(r); return enter(r); };
  const recover = async (shop, code, pin) => { const r = await call('cb_recover', { p_shop: shop, p_code: code, p_pin: pin }); if (r.error) throw new Error(r.error); if (sync && sync.out && sync.shop === r.shop) return back(r); return enter(r); };
  /* the same shop again on a phone that was signed out: what it had not sent yet goes now */
  async function back(r) { moved = true; const text = root.Stock.mix(S => { numbers(S, r.dev); }); Object.assign(sync, { token: r.token, dev: r.dev, who: r.who, role: r.role, out: false }); sync.ver = ++ver; await root.Keep.putAll({ stock: text, sync: JSON.stringify(sync) }); say('wait'); run(); }
  async function leave() { try { if (!sync.out) { await push(); await mine('cb_leave', {}); } } catch (e) { if (e.message !== 'OUT') throw e; } sync = null; await root.Keep.drop(); }

  const Share = { can: () => !!URL, get on() { return !!sync; }, get dev() { return sync ? sync.dev : 1; }, get info() { return sync ? { shop: sync.shop, who: sync.who, role: sync.role, name: sync.name, dev: sync.dev } : null; }, get state() { return state; }, tell: f => { told = f; }, start, run, touched, create, signin, recover, leave,
    staff: () => mine('cb_staff', {}), add: (name, pin) => mine('cb_staff_add', { p_name: name, p_pin: pin }), pin: (id, pin) => mine('cb_pin', { p_person: id, p_pin: pin }), off: id => mine('cb_staff_off', { p_person: id }), nice,
    /* the shop's distributors (links.js) */
    invite: (who, card) => mine('cb_invite', { p_who: who, p_card: card }), link: (id, what) => mine('cb_link_do', { p_id: id, p_do: what }), open: call, _: { diff, mix, learn, both, numbers, rows } };
  root.Share = Share; if (typeof module !== 'undefined' && module.exports) module.exports = Share;
})(typeof window !== 'undefined' ? window : globalThis);
