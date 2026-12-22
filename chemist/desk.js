/* The shop's desktop as a printer. The chemist app on the desktop prints by itself what a joined phone sends over the same Wi-Fi, on that computer's own printer.
   Joining: both sides prove that they know the 6 numbers on the desktop's screen and make a key together (P-256, HKDF); the key never goes over the air.
   Every job is locked with it (AES-GCM) and has its own number, so the desktop never prints one job twice, however often it is sent.
   Three ways to reach the desktop: inside the desktop app itself (Desk.here), the Android app's own line (Phone.desk), or a web page in newer Chrome, which asks the person once for the local network. */
(function (root) {
  'use strict';
  const PORT = 9180, here = !!root.ChemistDesk, enc = new TextEncoder(), dec = new TextDecoder(), S = () => root.crypto.subtle, rnd = n => root.crypto.getRandomValues(new Uint8Array(n));
  const say = (w, more) => { throw Object.assign(new Error(w), { say: w }, more); };
  const b64 = b => { let s = ''; b = new Uint8Array(b); for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode.apply(null, b.subarray(i, i + 32768)); return btoa(s); }, un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const join = (...l) => { const o = new Uint8Array(l.reduce((a, b) => a + b.length, 0)); let q = 0; l.forEach(b => { o.set(b, q); q += b.length; }); return o; }, same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]), number = () => [...rnd(12)].map(v => v.toString(16).padStart(2, '0')).join('');
  const OFF = 'The desktop did not answer. Is it on, with the same Wi-Fi?';
  /* one question and its answer: { status, bytes }. ms: how long to wait */
  async function line(addr, path, body, ms) {
    if (root.Phone) { const r = await root.Phone.desk(addr, PORT, path, body, ms); return { status: r.status, bytes: un64(r.data) }; }
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), ms); try {
      const r = await fetch('http://' + addr + ':' + PORT + path, { method: body ? 'POST' : 'GET', body: body || undefined, headers: body ? { 'Content-Type': 'text/plain' } : undefined, signal: stop.signal, targetAddressSpace: /^127\./.test(addr) ? 'loopback' : 'local', credentials: 'omit', cache: 'no-store' });
      return { status: r.status, bytes: new Uint8Array(await r.arrayBuffer()) };
    } finally { clearTimeout(t); }
  }
  const words = b => { try { return JSON.parse(dec.decode(b)); } catch (e) { return {}; } };
  const proof = async (code, what, ...b) => new Uint8Array(await S().sign('HMAC', await S().importKey('raw', enc.encode(code), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), join(enc.encode(what), ...b)));
  async function pair(addr, code, name) {
    if (!/^\d{6}$/.test(code)) say('The code has 6 numbers'); const EC = { name: 'ECDH', namedCurve: 'P-256' }, mine = await S().generateKey(EC, false, ['deriveBits']), pub = new Uint8Array(await S().exportKey('raw', mine.publicKey)); let r;
    try { r = await line(addr, '/desk/join', enc.encode(JSON.stringify({ Pub: b64(pub), Proof: b64(await proof(code, 'phone', pub)), Name: name || '' })), 15000); } catch (e) { say(root.Phone ? OFF : OFF, { off: true }); }
    const a = words(r.bytes); if (r.status !== 200) say(a.say || 'It did not work'); const his = un64(a.pub); if (!same(un64(a.proof), await proof(code, 'desk', his, pub))) say('This is not the right desktop');
    const both = await S().deriveBits({ name: 'ECDH', public: await S().importKey('raw', his, EC, false, []) }, mine.privateKey, 256), key = await S().deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: enc.encode('chemist desk') }, await S().importKey('raw', both, 'HKDF', false, ['deriveBits']), 256);
    return { way: 'desk', name: a.name, addr, desk: a.desk, phone: a.phone, key: b64(key), paper: a.paper };
  }
  /* desktops on the Wi-Fi: only the Android app can look */
  const find = tick => (root.Phone ? root.Phone.near('desk', tick) : Promise.resolve([]));
  async function ask(p, id, work, ms) {
    if (p.addr === 'here') { const r = await fetch('/api/print?id=' + id, { method: 'POST', body: JSON.stringify(work) }); return words(new Uint8Array(await r.arrayBuffer())); }
    const key = await S().importKey('raw', un64(p.key), 'AES-GCM', false, ['encrypt', 'decrypt']), n = rnd(12), who = p.phone + ' ' + id, sealed = new Uint8Array(await S().encrypt({ name: 'AES-GCM', iv: n, additionalData: enc.encode('job ' + who) }, key, enc.encode(JSON.stringify(work))));
    const r = await line(p.addr, '/desk/job?phone=' + p.phone + '&id=' + id, join(n, sealed), ms); if (r.status !== 200) say(words(r.bytes).say || 'It did not work', { told: true });
    try { return words(new Uint8Array(await S().decrypt({ name: 'AES-GCM', iv: r.bytes.slice(0, 12), additionalData: enc.encode('answer ' + who) }, key, r.bytes.slice(12)))); } catch (e) { return say('This is not the right desktop', { told: true }); }
  }
  const wait = ms => new Promise(r => setTimeout(r, ms));
  /* work = { name, copies, pages, instead }. Gives { again, paper } when it is printed; an error with .say when it is surely not printed; .unsure when nobody can know */
  async function print(p, id, work, moved) {
    let a = null, sent = false; try { a = await ask(p, id, work, 60000); sent = true; } catch (e) { if (e.told) throw e; }
    if (!a && p.addr !== 'here' && root.Phone) { /* the desktop may have a new number on the Wi-Fi */
      let l = []; try { l = await find(); } catch (e) { } const x = l.filter(d => d.id === p.desk)[0]; if (x) { if (x.addr !== p.addr && moved) moved(x.addr); p = Object.assign({}, p, { addr: x.addr }); }
    }
    /* no answer, or still at it: ask what became of this number. It never prints anything */
    let heard = !!a; for (let i = 0; i < 12 && (!a || a.state === 'busy'); i++) { if (i || a) await wait(1500); try { a = await ask(p, id, { ask: true }, 6000); heard = true; if (a.state === 'none' && !sent) { sent = true; a = await ask(p, id, work, 60000); } } catch (e) { if (e.told) throw e; a = null; if (i > 1) break; } }
    if (!a || a.state === 'busy') say(OFF, { unsure: heard || sent, off: !heard }); if (a.state === 'done') return a; if (a.state === 'unsure') say(a.say, { unsure: true }); return say(a.say || 'It did not work');
  }
  const api = async (path, form) => words(new Uint8Array(await (await fetch('/api/' + path, form === undefined ? { cache: 'no-store' } : { method: 'POST', body: new URLSearchParams(form || {}) })).arrayBuffer()));
  root.Desk = { here, can: () => here || !!(root.Phone || (root.isSecureContext && root.crypto && root.crypto.subtle && !root.claude)), find, pair, print, number, b64, api, PORT };
})(window);
