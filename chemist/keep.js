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
  let db = null, cur = null, onDisk = new Set(), bad = false, talk = null, tell = () => { }, news = () => { };
  const open = () => new Promise((ok, no) => { if (!root.indexedDB) { no(new Error('no store')); return; } const r = root.indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error('blocked')); });
  const base = async () => db || (db = await open());
  async function get(k) { try { const d = await base(); return await new Promise((ok, no) => { const r = d.transaction('kv').objectStore('kv').get(k); r.onsuccess = () => ok(r.result === undefined ? null : r.result); r.onerror = () => no(r.error); }); } catch (e) { return ls.get(PRE + k); } }
  async function put(k, v) {
    try { const d = await base(); return await new Promise((ok, no) => { let t; try { t = d.transaction('kv', 'readwrite', { durability: 'strict' }); } catch (e) { no(e); return; } v === null ? t.objectStore('kv').delete(k) : t.objectStore('kv').put(v, k); if (t.commit) t.commit(); /* closed right after a save: it is kept all the same */ t.oncomplete = () => ok(true); t.onerror = t.onabort = () => no(t.error || new Error('not kept')); }); }
    catch (e) { if (db) throw e; if (v === null) { ls.del(PRE + k); return true; } if (!ls.set(PRE + k, v)) throw e; return true; }
  }
  /* several names at once, all or none. flying = saves on their way */
  let flying = Promise.resolve();
  /* A shop with many bills (25 Dec 2026): 'stock' = the head (all but the old records of the long lists; its last word _b names the blocks), 'b:<id>' = one block of 400 records, never written over: a changed block gets a new name. Head and new blocks go in one step, so a phone switched off in the middle has the shop as it was before.
     A shop kept the old way is one text without _b and opens as it is; its first save makes the blocks. A pack is explained in stock.js */
  const B = 'b:', RANGE = () => root.IDBKeyRange.bound(B, B + '\uffff'), named = head => { head = head || ''; const m = /"_b":(\{[^{}]*\})\}$/.exec(head); if (m) return JSON.parse(m[1]); if (!head.includes('"_b":{')) return null; try { const j = JSON.parse(head); return j && j._b && typeof j._b === 'object' ? j._b : null; } catch (e) { return null; } }; /* a window of an older version writes _b back, but not as the last word: the blocks are still the shop's (25 Dec 2026) */
  /* 'guard' = the head as this version wrote it last. A window left open from before the blocks could write a shop without them; mend() finds that at the next look and puts both together: nothing is taken away, what was changed last stays. What stood there is kept under 'cut-' */
  const DAYS = 7 * 864e5, both = (a, b) => { if (Array.isArray(a) && Array.isArray(b)) { if (b.concat(a).every(x => x && x.id !== undefined && x.t === undefined)) { const m = new Map(b.map(x => [x.id, x])), had = new Set(a.map(x => x.id)); return a.map(x => m.get(x.id) || x).concat(b.filter(x => !had.has(x.id))); } const seen = new Set(), o = []; a.concat(b).forEach(x => { const k = JSON.stringify(x); if (!seen.has(k)) { seen.add(k); o.push(x); } }); return o.every(x => x && x.t) ? o.sort((x, y) => (x.t < y.t ? -1 : x.t > y.t ? 1 : 0)) : o; } if (typeof a === 'number' && typeof b === 'number') return Math.max(a, b); if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) return Object.assign({}, a, b); return b === undefined ? a : b; };
  async function mend(p) {
    const g = await get('guard'); if (!p || !g || !g.head || g.head === p.head || named(p.head) || !named(g.head)) return p; const b = await before(); if (b && b.at >= g.at) return p; /* emptied, or a backup was brought back: he wanted that */
    const q = await look(null, g.head); if (!q || q.lost) return p; const a = JSON.parse(whole(q)), c = JSON.parse(p.head), o = {}; if (!Array.isArray(c.items) || c.items.length >= a.items.length) return p; new Set(Object.keys(a).concat(Object.keys(c))).forEach(k => { if (k !== '_b') o[k] = k in a ? both(a[k], c[k]) : c[k]; }); await put('cut-' + Date.now(), p.head); await putAll({ stock: JSON.stringify(o) }); return look();
  }
  /* the whole shop as one text, exactly as it was kept before */
  function whole(p) {
    if (!p) return null; if (!Object.keys(p.cells).length) return p.head; const h = JSON.parse(p.head), o = [];
    Object.keys(h).forEach(k => { if (k === '_b') return; const l = p.cells[k]; o.push(JSON.stringify(k) + ':' + (l ? '[' + l.map(w => w.text.slice(1, -1)).concat(h[k].length ? [JSON.stringify(h[k]).slice(1, -1)] : []).join(',') + ']' : JSON.stringify(h[k]))); }); return '{' + o.join(',') + '}';
  }
  /* head and blocks in one look, so they belong together. known = the blocks this window has already */
  async function look(known, at) {
    let d; try { d = await base(); } catch (e) { const v = ls.get(PRE + 'stock'); return v === null ? null : { head: v, cells: {} }; }
    return new Promise((ok, no) => {
      const t = d.transaction('kv'), s = t.objectStore('kv'), have = new Map(), cells = {}; let head = null, lost = 0; Object.values(known ? known.cells : {}).forEach(l => l.forEach(w => have.set(w.id, w)));
      (at ? s.count() : s.get('stock')).onsuccess = e => { head = at || (e.target.result === undefined ? null : e.target.result); const b = typeof head === 'string' ? named(head) : null; if (b) Object.keys(b).forEach(k => { cells[k] = b[k].map(id => { if (have.has(id)) return have.get(id); const w = { id, text: '[]', refs: null }; s.get(B + id).onsuccess = q => { const v = q.target.result; if (typeof v === 'string' && v[0] === '[' && v.endsWith(']')) w.text = v; else lost++; }; return w; }); }); };
      t.oncomplete = () => ok(head === null ? null : { head, cells, lost }); t.onerror = t.onabort = () => no(t.error || new Error('not read'));
    });
  }
  /* what a pack needs on the phone: the head and the blocks that are not there yet */
  const parts = p => { const o = { stock: p.head }; Object.values(p.cells).forEach(l => l.forEach(w => { if (!onDisk.has(w.id)) o[B + w.id] = w.text; })); return o; }, there = p => { onDisk = new Set([].concat(...Object.values(p.cells).map(l => l.map(w => w.id)))); };
  /* blocks no head names any more go after a week; another open window may still use them till then */
  async function clean() { try { const d = await base(); await new Promise(ok => { const t = d.transaction('kv', 'readwrite'), s = t.objectStore('kv'); s.get('guard').onsuccess = y => { s.get('stock').onsuccess = e => { const l = [named(e.target.result), y.target.result && named(y.target.result.head)].filter(Boolean), on = new Set([].concat(...l.map(b => [].concat(...Object.values(b))))); s.getAllKeys(RANGE()).onsuccess = q => q.target.result.forEach(k => { const id = k.slice(B.length); if (!on.has(id) && Date.now() - parseInt(id, 36) > DAYS) s.delete(k); }); }; }; t.oncomplete = t.onerror = t.onabort = ok; }); } catch (e) { } }
  const isPack = v => !!v && typeof v === 'object' && typeof v.head === 'string';
  async function putAll(o) { let p = null; if ('stock' in o) { p = o.stock; if (typeof p === 'string') p = { head: p, cells: {} }; cur = p; o = Object.assign({}, o, p ? parts(p) : { stock: null }, { guard: p && named(p.head) ? { at: new Date().toISOString(), head: p.head } : null }); } try { const d = await base(); await new Promise((ok, no) => { const t = d.transaction('kv', 'readwrite', { durability: 'strict' }), s = t.objectStore('kv'); if ('stock' in o && !p) s.delete(RANGE()); Object.keys(o).forEach(k => (o[k] === null ? s.delete(k) : s.put(o[k], k))); if (t.commit) t.commit(); t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error || new Error('not kept')); }); } catch (e) { if (db) throw e; if (p) o = Object.assign({}, o, { stock: whole(p) }); Object.keys(o).forEach(k => { if (k.startsWith(B) || k === 'guard') return; if (o[k] === null) ls.del(PRE + k); else if (!ls.set(PRE + k, o[k])) throw e; }); } if ('stock' in o) p ? there(p) : onDisk.clear(); if (talk) talk.postMessage('saved'); }
  const empty = shop => ({ v: 1, next: 1, moves: [], items: [], shop: shop ? [shop] : [] });
  const good = s => { try { const j = typeof s === 'string' ? JSON.parse(s) : s; return j && Array.isArray(j.items) ? j : null; } catch (e) { return null; } };
  /* before the first screen. A shop that cannot be read is put aside, never written over */
  let ready = !own;
  async function start() {
    if (ready) return; cur = await mend(await look()).catch(() => look()); if (cur && (cur.lost || !good(cur.head))) { await put('broken-' + Date.now(), cur.head); if (!good(cur.head)) cur = null; else tell('Some old bills could not be read'); } if (cur) there(cur);
    const save = p => { ls.set(PRE + 'dirty', '1'); const w = putAll({ stock: p }); flying = Promise.allSettled([flying, w]).then(() => { }); if (root.Share) root.Share.touched(); w.then(() => { bad = false; }, () => { bad = true; tell('Not saved. The phone memory may be full.'); }); return !bad; };
    root.Stock.store = { get: () => whole(cur), set: v => save({ head: v, cells: {} }), pack: () => cur, putPack: save };
    try { talk = new root.BroadcastChannel('chemist.my'); talk.onmessage = async () => { const p = await look(cur).then(mend).catch(() => null); if (p && !p.lost && !same(p)) { cur = p; there(p); news(); if (root.Share) root.Share.touched(); } }; } catch (e) { }
    try { if (root.navigator.storage && root.navigator.storage.persist) root.navigator.storage.persist(); } catch (e) { }
    if (root.Share) await root.Share.start(); ready = true; setTimeout(clean, 2e4);
  }
  const same = p => !!cur && !!p && p.head === cur.head;
  const has = async () => { const p = await look().catch(() => null); return !!p && !!good(p.head); }, now0 = async () => whole(await look());
  async function to(m) { ls.set(MODE, m); if (ls.get(MODE) !== m) throw new Error('not kept'); }
  /* his shop for the first time. One that is already there is opened, not replaced */
  async function begin(shop) { if (!await has()) { await put('guard', null); await put('stock', JSON.stringify(empty(shop))); ls.set(PRE + 'dirty', '0'); } await to('own'); }

  /* ---- the backup file ---- */
  const CRC = new Int32Array(256).map((x, i) => { let c = i; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xEDB88320 & -(c & 1)); return c; });
  const sum = s => { const b = new TextEncoder().encode(s); let c = -1; for (let i = 0; i < b.length; i++) c = (c >>> 8) ^ CRC[(c ^ b[i]) & 255]; return ((c ^ -1) >>> 0).toString(16); };
  const today = () => { const d = new Date(), p = n => ('0' + n).slice(-2); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
  function file() {
    const data = whole(cur), j = good(cur.head), shop = (j.shop && j.shop[0] && j.shop[0].name) || '', more = {}; MINE.forEach(k => { const v = ls.get(PRE + k); if (v) more[k] = v; });
    return { name: 'Chemist-Book-backup-' + today() + '.json', text: JSON.stringify({ app: APP, v: 1, at: new Date().toISOString(), shop, sum: sum(data), more, data }) };
  }
  /* the same file with the photos in it (owner, 25 Dec 2026: papers in the backup). Up to MOST bytes of photos, the newest first; photos() is given by part-care.js. left = how many had no place */
  const MOST = 4e7, b64 = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(b); });
  async function full() {
    const f = file(), past = await get('old').catch(() => null), out = [f.text.slice(0, -1), past ? ',"old":' + JSON.stringify(past) + ',"oldsum":"' + sum(past) + '"' : '', ',"pics":{']; let size = 0, n = 0, left = 0; for (const k of (root.Keep.photos ? root.Keep.photos() : [])) { const b = await get(k).catch(() => null); if (!b || !b.size) continue; if (size + b.size > MOST) { left++; continue; } size += b.size; out.push(new Blob([(n++ ? ',' : '') + JSON.stringify(k) + ':' + JSON.stringify(await b64(b))])); }
    out.push('}}'); return { name: f.name, blob: new Blob(out, { type: 'application/json' }), pics: n, left };
  }
  const unpack = u => { const m = /^data:(image\/[a-z+.-]+|video\/[a-z0-9+.-]+|application\/pdf);base64,([A-Za-z0-9+/=]*)$/.exec(u); if (!m) return null; const s = atob(m[2]), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new Blob([a], { type: m[1] }); };
  const made = () => { ls.set(PRE + 'backup', today()); ls.set(PRE + 'dirty', '0'); };
  /* reads a backup file: { ok, at, shop, items, bills, buys } or { ok: false, why } */
  function read(t) {
    let f; try { f = JSON.parse(t); } catch (e) { return { ok: false, why: 'This is not a backup file' }; }
    if (!f || f.app !== APP || typeof f.data !== 'string') return { ok: false, why: 'This is not a backup file' }; if (!(f.v <= 1)) return { ok: false, why: 'This backup is from a newer app. Update the app first.' };
    const j = good(f.data); if (!j || j._b || sum(f.data) !== f.sum || (typeof f.old === 'string' && sum(f.old) !== f.oldsum)) return { ok: false, why: 'This backup file is damaged' };
    return { ok: true, at: f.at, shop: f.shop, items: j.items.length, bills: (j.sales || []).length, buys: (j.buys || []).length, old: typeof f.old === 'string' ? (o => o.buy.length + o.sale.length)(JSON.parse(f.old)) : 0, f };
  }
  const extra = () => { const o = {}; MINE.forEach(k => { o[k] = ls.get(PRE + k); }); return o; }, lay = o => MINE.forEach(k => { o && o[k] ? ls.set(PRE + k, o[k]) : ls.del(PRE + k); });
  /* what is on the phone now is kept as 'before', so that one tap brings it back */
  /* the old purchases and sales belong to their shop: they come and go with it. short = one record for each medicine (old.js) */
  const short = t => { try { return t && root.Old ? JSON.stringify(root.Old.sum(JSON.parse(t))) : null; } catch (e) { return null; } };
  async function change(data, more, dirty, past) { const had = await get('old'); await putAll({ oldwas: had, old: past || null, oldsum: short(past) }); const now = await now0(); await put('before', now === null ? null : JSON.stringify({ at: new Date().toISOString(), data: now, more: extra() })); await put('guard', null); await put('stock', data); lay(more); ls.set(PRE + 'dirty', dirty); if (root.Old) await root.Old.fresh(); await to('own'); }
  /* the shared shop onto this phone (share.js); what was here is kept as 'before' */
  async function swap(data, more) { const now = await now0(); await putAll(Object.assign({ stock: data, before: now === null || await get('sync') ? await get('before') : JSON.stringify({ at: new Date().toISOString(), data: now, more: extra() }) }, now === null || await get('sync') ? {} : { oldwas: await get('old'), old: null, oldsum: null }, more)); if (root.Old) await root.Old.fresh(); lay(null); ls.set(PRE + 'dirty', '0'); await to('own'); }
  /* signed out: the shared shop leaves this phone, it stays with the others */
  async function drop() { await putAll({ stock: null, sync: null, base: null, old: null, oldsum: null }); lay(null); ls.set(PRE + 'dirty', '0'); await to('sample'); }
  /* photos first: a shop that says a photo is there must have it. Only photo names are taken */
  async function bring(r) { const p = r.f.pics || {}; for (const k of Object.keys(p)) if (/^(doc|rx|vid)-/.test(k)) { let b = null; try { b = unpack(p[k]); } catch (e) { } if (b) await putAll({ [k]: b }); } return change(r.f.data, r.f.more, '0', typeof r.f.old === 'string' ? r.f.old : null); }
  const wipe = () => { const j = good(cur.head); return change(JSON.stringify(empty(j.shop && j.shop[0])), null, '0'); };
  const before = async () => { try { return JSON.parse(await get('before')); } catch (e) { return null; } };
  async function back() { const b = await before(); if (!b) return false; await change(b.data, b.more, '1', await get('oldwas')); return true; }
  /* a small reminder: something changed since the last backup, and that was not today */
  const due = () => own && ls.get(PRE + 'dirty') === '1' && ls.get(PRE + 'backup') !== today() && (root.Stock.list().length > 0 || root.Stock.book('sales').length > 0);
  root.Keep = { own, key, start, get ready() { return ready; }, has, begin, to, file, full, made, read, bring, wipe, back, before, due, last: () => ls.get(PRE + 'backup') || '', empty, sum, get: k => (k === 'stock' ? now0() : get(k)), same, putAll, swap, drop, flush: () => flying, text: () => whole(cur), changed: () => { news(true); }, on: (t, n) => { tell = t; news = n; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Keep;
})(typeof window !== 'undefined' ? window : globalThis);
