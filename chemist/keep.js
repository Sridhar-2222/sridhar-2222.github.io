/* Whose data is open on this phone, and where it is kept (owner, 22 Dec 2026, 9:20 PM: "I want full functionable now, not one more demo"). Loaded before everything else.
   Two shops live beside each other and never mix: the sample shop, as before in localStorage, and his own shop, which starts empty and is kept in IndexedDB because it grows past what localStorage can hold.
   Nothing is ever deleted by changing from one to the other. All of it stays on this phone; the backup file is the only way out, and he makes it himself. */
(function (root) {
  'use strict';
  const MODE = 'chemist.mode', PRE = 'chemist.my.', DB = 'chemist-book', APP = 'Chemist Book', MINE = ['prints', 'seen', 'alerts'];
  const ls = { get(k) { try { return root.localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { root.localStorage.setItem(k, v); return true; } catch (e) { return false; } }, del(k) { try { root.localStorage.removeItem(k); } catch (e) { } } };
  const own = !root.SAMPLE_ONLY && ls.get(MODE) === 'own';
  /* the name under which a list is kept: his own shop has its own names */
  const key = k => (own ? k.replace(/^chemist\./, PRE) : k);

  /* ---- the store of his own shop: 'stock' = everything, 'before' = how it was before he brought back a backup or emptied it ---- */
  let db = null, text = null, bad = false, talk = null, tell = () => { }, news = () => { };
  const open = () => new Promise((ok, no) => { if (!root.indexedDB) { no(new Error('no store')); return; } const r = root.indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error('blocked')); });
  const base = async () => db || (db = await open());
  async function get(k) { try { const d = await base(); return await new Promise((ok, no) => { const r = d.transaction('kv').objectStore('kv').get(k); r.onsuccess = () => ok(r.result === undefined ? null : r.result); r.onerror = () => no(r.error); }); } catch (e) { return ls.get(PRE + k); } }
  async function put(k, v) {
    try { const d = await base(); return await new Promise((ok, no) => { let t; try { t = d.transaction('kv', 'readwrite', { durability: 'strict' }); } catch (e) { no(e); return; } v === null ? t.objectStore('kv').delete(k) : t.objectStore('kv').put(v, k); if (t.commit) t.commit(); /* closed right after a save: it is kept all the same */ t.oncomplete = () => ok(true); t.onerror = t.onabort = () => no(t.error || new Error('not kept')); }); }
    catch (e) { if (db) throw e; if (v === null) { ls.del(PRE + k); return true; } if (!ls.set(PRE + k, v)) throw e; return true; }
  }
  /* several names at once, all or none. flying = saves on their way */
  let flying = Promise.resolve();
  async function putAll(o) { if ('stock' in o) text = o.stock; try { const d = await base(); await new Promise((ok, no) => { const t = d.transaction('kv', 'readwrite', { durability: 'strict' }), s = t.objectStore('kv'); Object.keys(o).forEach(k => (o[k] === null ? s.delete(k) : s.put(o[k], k))); if (t.commit) t.commit(); t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error || new Error('not kept')); }); } catch (e) { if (db) throw e; Object.keys(o).forEach(k => { if (o[k] === null) ls.del(PRE + k); else if (!ls.set(PRE + k, o[k])) throw e; }); } if (talk) talk.postMessage('saved'); }
  const empty = shop => ({ v: 1, next: 1, moves: [], items: [], shop: shop ? [shop] : [] });
  const good = s => { try { const j = typeof s === 'string' ? JSON.parse(s) : s; return j && Array.isArray(j.items) ? j : null; } catch (e) { return null; } };
  /* before the first screen. A shop that cannot be read is put aside, never written over */
  let ready = !own;
  async function start() {
    if (ready) return; text = await get('stock'); if (text !== null && !good(text)) { await put('broken-' + Date.now(), text); text = null; }
    root.Stock.store = { get: () => text, set: v => { text = v; ls.set(PRE + 'dirty', '1'); const w = put('stock', v); flying = Promise.allSettled([flying, w]); if (root.Share) root.Share.touched(); w.then(() => { bad = false; if (talk) talk.postMessage('saved'); }, () => { bad = true; tell('Not saved. The phone memory may be full.'); }); return !bad; } };
    try { talk = new root.BroadcastChannel('chemist.my'); talk.onmessage = async () => { const v = await get('stock'); if (v !== text) { text = v; news(); if (root.Share) root.Share.touched(); } }; } catch (e) { }
    try { if (root.navigator.storage && root.navigator.storage.persist) root.navigator.storage.persist(); } catch (e) { }
    if (root.Share) await root.Share.start(); ready = true;
  }
  const has = async () => !!good(await get('stock'));
  async function to(m) { ls.set(MODE, m); if (ls.get(MODE) !== m) throw new Error('not kept'); }
  /* his shop for the first time. One that is already there is opened, not replaced */
  async function begin(shop) { if (!await has()) { await put('stock', JSON.stringify(empty(shop))); ls.set(PRE + 'dirty', '0'); } await to('own'); }

  /* ---- the backup file ---- */
  const sum = s => { const b = new TextEncoder().encode(s); let c = -1; for (let i = 0; i < b.length; i++) { c ^= b[i]; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xEDB88320 & -(c & 1)); } return ((c ^ -1) >>> 0).toString(16); };
  const today = () => { const d = new Date(), p = n => ('0' + n).slice(-2); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
  function file() {
    const j = good(root.Stock.store.get()), shop = (j.shop && j.shop[0] && j.shop[0].name) || '', data = JSON.stringify(j), more = {}; MINE.forEach(k => { const v = ls.get(PRE + k); if (v) more[k] = v; });
    return { name: 'Chemist-Book-backup-' + today() + '.json', text: JSON.stringify({ app: APP, v: 1, at: new Date().toISOString(), shop, sum: sum(data), more, data }) };
  }
  const made = () => { ls.set(PRE + 'backup', today()); ls.set(PRE + 'dirty', '0'); };
  /* reads a backup file: { ok, at, shop, items, bills, buys } or { ok: false, why } */
  function read(t) {
    let f; try { f = JSON.parse(t); } catch (e) { return { ok: false, why: 'This is not a backup file' }; }
    if (!f || f.app !== APP || typeof f.data !== 'string') return { ok: false, why: 'This is not a backup file' }; if (!(f.v <= 1)) return { ok: false, why: 'This backup is from a newer app. Update the app first.' };
    const j = good(f.data); if (!j || sum(f.data) !== f.sum) return { ok: false, why: 'This backup file is damaged' };
    return { ok: true, at: f.at, shop: f.shop, items: j.items.length, bills: (j.sales || []).length, buys: (j.buys || []).length, f };
  }
  const extra = () => { const o = {}; MINE.forEach(k => { o[k] = ls.get(PRE + k); }); return o; }, lay = o => MINE.forEach(k => { o && o[k] ? ls.set(PRE + k, o[k]) : ls.del(PRE + k); });
  /* what is on the phone now is kept as 'before', so that one tap brings it back */
  async function change(data, more, dirty) { const now = await get('stock'); await put('before', now === null ? null : JSON.stringify({ at: new Date().toISOString(), data: now, more: extra() })); await put('stock', data); lay(more); ls.set(PRE + 'dirty', dirty); await to('own'); }
  /* the shared shop onto this phone (share.js); what was here is kept as 'before' */
  async function swap(data, more) { const now = await get('stock'); await putAll(Object.assign({ stock: data, before: now === null || await get('sync') ? await get('before') : JSON.stringify({ at: new Date().toISOString(), data: now, more: extra() }) }, more)); lay(null); ls.set(PRE + 'dirty', '0'); await to('own'); }
  /* signed out: the shared shop leaves this phone, it stays with the others */
  async function drop() { await putAll({ stock: null, sync: null, base: null }); lay(null); ls.set(PRE + 'dirty', '0'); await to('sample'); }
  const bring = r => change(r.f.data, r.f.more, '0');
  const wipe = () => { const j = good(root.Stock.store.get()); return change(JSON.stringify(empty(j.shop && j.shop[0])), null, '0'); };
  const before = async () => { try { return JSON.parse(await get('before')); } catch (e) { return null; } };
  async function back() { const b = await before(); if (!b) return false; await change(b.data, b.more, '1'); return true; }
  /* a small reminder: something changed since the last backup, and that was not today */
  const due = () => own && ls.get(PRE + 'dirty') === '1' && ls.get(PRE + 'backup') !== today() && (root.Stock.list().length > 0 || root.Stock.book('sales').length > 0);
  root.Keep = { own, key, start, get ready() { return ready; }, has, begin, to, file, made, read, bring, wipe, back, before, due, last: () => ls.get(PRE + 'backup') || '', empty, sum, get, putAll, swap, drop, flush: () => flying, text: () => text, changed: () => { news(true); }, on: (t, n) => { tell = t; news = n; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Keep;
})(typeof window !== 'undefined' ? window : globalThis);
