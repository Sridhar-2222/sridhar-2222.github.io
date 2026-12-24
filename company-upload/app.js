{
/* One page, two places. On its own web address (config.js is there) it uses the shop's Supabase tables and a sign-in.
   As a private Claude page it is the owner's trial copy and keeps its lists in the page's own store. */
const $ = i => document.getElementById(i), out = $('out'), bar = $('bar'), WEB = window.CU_WEB || null;
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const T = CU.TYPES, plain = o => JSON.parse(JSON.stringify(o)), pl = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
const LIMIT = { bytes: 5242880, rows: 2000 }, MARK = 'Not sorted yet';

/* st = what the screen shows. d = the list being uploaded. me = who is looking. */
const st = { v: 'up', d: null, sent: null, open: '', f: '', tab: 'wait', q: '', msg: '', sure: '', way: 'pw', eye: 0, again: 0, add: 0, fresh: null };
let me = { ready: 0, signed: !WEB, owner: !WEB, open: false }, lists = {}, parts = {}, busy = '', ref = null, found = null, saver = null;

const keep = (k, v) => { try { if (v) localStorage.setItem(k, v); } catch (e) {} }, kept = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }; // on this phone only

/* ---------- where lists are kept ---------- */
const mem = {}, COL = ['name', 'salts', 'strength', 'form', 'size', 'kind', 'age', 'pack', 'rate', 'mrp', 'company'];
const trial = { // private Claude page
  db: null, kept: false,
  async start() {
    try { this.db = await Promise.race([window.claude?.use?.('db') ?? null, new Promise(r => setTimeout(r, 15000, null))]); } catch (e) { this.db = null; }
    this.kept = !!this.db; me.ready = 1;
    if (this.db) this.db.collection('lists').onSnapshot(s => { lists = {}; for (const x of s.docs) lists[x.id] = plain(x.data()); if (!busy && !st.d) draw(); }, () => { this.db = null; this.kept = false; draw(); });
    draw();
  },
  async set(p, v) { v = plain(v); if (this.db) await this.db.doc(p).set(v); else mem[p] = v; },
  async put(id, L) { await this.set('lists/' + id, L); lists[id] = L; },
  async refresh() {},
  async submit(L, rows) {
    const id = 'L' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    for (let i = 0; i * 100 < rows.length; i++) await this.set(`lists/${id}/parts/p${i}`, { i, rows: rows.slice(i * 100, i * 100 + 100) });
    await this.put(id, { ...L, at: Date.now(), status: 'waiting', allow: {} }); return id;
  },
  async rows(id) {
    const P = this.db ? (await this.db.collection('lists/' + id + '/parts').get()).docs.map(d => d.data()) : Object.keys(mem).filter(k => k.startsWith('lists/' + id + '/parts/')).map(k => mem[k]);
    return plain(P.sort((a, b) => a.i - b.i).flatMap(p => p.rows));
  },
  async allow(id, n, on) { const L = plain(lists[id]); if (on) L.allow[n] = 1; else delete L.allow[n]; await this.put(id, L); },
  async decide(id, act, checks, n) { const L = plain(lists[id]); L.status = { approve: 'approved', reject: 'rejected', undo: 'waiting', check: L.status }[act]; if (n) L.n = n; await this.put(id, L); }
};
const real = { // own web address: Supabase, where the tables' own rules decide what each person may see or do
  sb: null, kept: true,
  async start() {
    this.sb = window.supabase.createClient(WEB.url, WEB.key, { auth: { storageKey: 'cu-sign-in', detectSessionInUrl: false } }); // its own sign-in, apart from other pages on this address
    this.sb.auth.onAuthStateChange((e) => { if (e === 'SIGNED_IN' || e === 'SIGNED_OUT') setTimeout(() => this.who(), 0); });
    await this.who();
  },
  ok(r) { if (r.error) throw r.error; return r.data; },
  async who() {
    try {
      const u = (await this.sb.auth.getSession()).data.session?.user;
      if (!u && kept('cu-code')) return await this.enter(kept('cu-code'));
      if (u?.id !== me.id) { lists = {}; parts = {}; found = null; Object.assign(st, { d: null, sent: null, open: '', q: '', v: 'up' }); }
      if (!u) me = { ready: 1, signed: false, owner: false, open: false };
      else { const [o, s] = await Promise.all([this.sb.rpc('is_platform_owner'), this.sb.from('cu_settings').select('is_open').maybeSingle()]);
        me = { ready: 1, signed: true, id: u.id, mail: u.email || '', owner: this.ok(o) === true, open: !!this.ok(s)?.is_open, owners: [], codes: [] }; keep('cu-mail', me.mail);
        if (me.owner) this.sb.rpc('cu_owner_mails').then(x => { if (Array.isArray(x.data)) { me.owners = x.data; if (st.v === 'ad') draw(); } }, () => {}); await this.refresh(); }
    } catch (e) { me.ready = 1; st.msg = 'Could not connect. Please try again.'; }
    draw();
  },
  /* A company with an invite code. The code itself is its key: every request is checked again in the database. */
  async enter(code) {
    const r = this.ok(await this.sb.rpc('cu_invite_open', { p_code: code }));
    if (r.state === 'ok') {
      if (me.code !== code) Object.assign(st, { d: null, sent: null, open: '', q: '', v: 'up' });
      keep('cu-code', code); me = { ready: 1, signed: true, code, company: r.company, id: '', owner: false, open: true }; lists = {}; st.msg = '';
      for (const u of r.lists) lists[u.id] = { by: u.name, who: u.kind, types: u.types, count: u.count, hash: u.hash, at: Date.parse(u.at), status: u.status, mine: true, allow: {} };
    } else { if (r.state !== 'wait') this.leave(); me = { ready: 1, signed: false, owner: false, open: false }; lists = {}; st.d = null; st.way = 'code'; st.msg = CODE[r.state] || CODE.wrong; }
    draw();
  },
  leave() { try { localStorage.removeItem('cu-code'); } catch (e) {} },
  async codes() { me.codes = this.ok(await this.sb.from('cu_invites').select('id,company,is_test,max_lists,created_at,expires_at,stopped_at,last_used_at').order('created_at', { ascending: false }).limit(300)); },
  async refresh() {
    if (!me.signed) return;
    if (me.code) return this.enter(me.code);
    if (me.owner) await this.codes();
    const D = this.ok(await this.sb.from('cu_uploads').select('*').order('created_at', { ascending: false }).limit(200)), old = lists; lists = {};
    for (const u of D) lists[u.id] = { by: u.sender_name, mob: u.mobile, who: u.sender_kind, file: u.file_name, types: u.product_types, count: u.row_count, heads: u.headings, hash: u.list_hash, at: Date.parse(u.created_at), status: u.status, inv: u.invite_id, n: u.counts, mine: u.uploader === me.id, allow: old[u.id]?.allow || {} };
  },
  async submit(L, rows) {
    const p = { p_list: { sender_kind: L.who, sender_name: L.by, mobile: L.mob, file_name: L.file, file_bytes: L.bytes, headings: L.heads, list_hash: L.hash },
      p_rows: rows.map(p => { const o = { product_type: p.t, extra: p.x }; for (const c of COL) if (p[c]) o[c] = p[c]; if (p.g) o.heading = p.g; return o; }) };
    let id;
    if (me.code) { const r = this.ok(await this.sb.rpc('cu_invite_submit', { p_code: me.code, ...p })); if (r.state !== 'ok') throw new Error('code:' + r.state); id = r.id; }
    else id = this.ok(await this.sb.rpc('cu_submit', p));
    await this.refresh(); return id;
  },
  async rows(id) {
    const o = [], n = lists[id].count, allow = {};
    for (let i = 0; i < n; i += 500) for (const r of this.ok(await this.sb.from('cu_products').select('*').eq('upload_id', id).order('n').range(i, i + 499))) {
      const p = { n: r.n, t: r.product_type, x: r.extra }; for (const c of COL) if (r[c]) p[c] = r[c]; if (r.heading) p.g = r.heading; if (r.allowed) allow[r.n] = 1; p.mark = r.sort_mark; o.push(p); }
    lists[id].allow = allow; return o;
  },
  async allow(id, n, on) { const D = this.ok(await this.sb.from('cu_products').update({ allowed: on }).eq('upload_id', id).eq('n', n).select('n')); if (!D.length) throw new Error('none'); if (on) lists[id].allow[n] = 1; else delete lists[id].allow[n]; },
  async decide(id, act, checks, n) { this.ok(await this.sb.rpc('cu_decide', { p_upload: id, p_action: act, p_checks: checks || [], p_counts: n || null })); await this.refresh(); },
  async setOpen(on) { const D = this.ok(await this.sb.from('cu_settings').update({ is_open: on, updated_at: new Date().toISOString() }).eq('id', true).select('is_open')); if (!D.length) throw new Error('none'); me.open = D[0].is_open; }
};
const store = WEB ? real : trial;
const CODE = { wrong: 'This code is not right. Please check it and try again.', ended: 'This code has ended. Please ask for a new one.', closed: 'Uploads are not open yet.', wait: 'Too many wrong tries. Please try again after an hour.',
  used: 'This code has sent all its lists. Please ask for a new one.', day: 'You have sent 10 lists today. Please send the next one tomorrow.' };
const needRef = () => ref || (ref = fetch('ref.json').then(r => { if (!r.ok) throw 0; return r.json(); }).then(r => CU.setRef(r)).catch(e => { ref = null; throw e; }));
/* Products of one list, with the free rule checks. Only the owner's screen runs them. */
async function rowsOf(id) {
  if (parts[id]) return parts[id];
  const L = lists[id], [R] = await Promise.all([store.rows(id), needRef()]);
  if (R.length !== L.count) throw new Error('part missing');
  const C = CU.check(R, L.who, L.by); R.forEach((p, i) => p.r = C[i]);
  return parts[id] = R;
}

/* ---------- reading a file ---------- */
const code = {}, text = u => code[u] || (code[u] = fetch(u).then(r => { if (!r.ok) throw 0; return r.text(); }).catch(e => { delete code[u]; throw e; }));
async function readBook(buf) { // read apart from the page, so a bad file can't touch it
  const src = await text('xlsx.js') + '\n;' + await text('reader.js'), u = URL.createObjectURL(new Blob([src], { type: 'text/javascript' })), w = new Worker(u);
  try {
    const m = await new Promise((ok, no) => { const t = setTimeout(() => no(new Error('slow')), 40000);
      w.onmessage = e => { clearTimeout(t); ok(JSON.parse(e.data)); }; w.onerror = () => { clearTimeout(t); no(new Error('bad')); }; w.postMessage(buf, [buf]); });
    if (!m.ok) throw new Error('bad');
    return m.sheets;
  } finally { w.terminate(); URL.revokeObjectURL(u); }
}
const SAY = { slow: 'This file took too long to open. Please send a smaller one.', none: 'No product list was found in this file.' };
async function take(file, name) {
  if (busy) return; st.msg = ''; st.sent = null; st.sure = '';
  const n = CU.str(name || file.name || 'list.xlsx').slice(-120);
  if (!/\.(xlsx|xls|csv|ods)$/i.test(n)) { st.msg = 'Please send an Excel or CSV file.'; return draw(); }
  if (file.size > LIMIT.bytes) { st.msg = 'This file is over 5 MB. Please send a smaller one.'; return draw(); }
  busy = 'Reading your list…'; draw();
  try {
    const bytes = file.size, sheets = await readBook(await file.arrayBuffer()), S = sheets.map(s => CU.readSheet(s.name, s.rows)).filter(s => s.body.length);
    if (!S.length) throw new Error('none');
    let w = {}; try { w = JSON.parse(localStorage.getItem('cu-who') || '{}'); } catch (e) {}
    st.d = { file: n, bytes, warn: sheets.some(s => s.wide) ? 'Only the first 40 columns were read.' : '', sheets: S, i: 0, who: w.who || 'company', by: me.company || w.by || '', mob: w.mob || '' };
  } catch (e) { st.msg = SAY[e?.message] || 'This file could not be opened. Please check it and try again.'; }
  busy = ''; draw(); scrollTo(0, 0);
}

/* ---------- sending ---------- */
const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
const missing = s => T[s.type].fields.filter(f => f[2] && s.map[f[0]] == null).map(f => f[1]);
async function send() {
  const d = st.d, stop = m => { busy = ''; st.msg = m; draw(); }; d.by = CU.str(me.company || d.by).slice(0, 100); d.mob = d.mob.replace(/\D/g, '').slice(-10);
  if (!d.by) return stop('Please write the company or distributor name.');
  if (!/^[6-9]\d{9}$/.test(d.mob)) return stop('Please write a 10-digit mobile number.');
  const bad = d.sheets.find(s => s.map.name == null);
  if (bad) { d.i = d.sheets.indexOf(bad); stop('Please choose which column has the product name.'); return scrollTo(0, 0); }
  const rows = [], heads = [];
  for (const s of d.sheets) { const r = CU.toProducts(s); heads.push(...r.heads); for (const p of r.list) { p.n = rows.length + 1; rows.push(p); } }
  if (!rows.length) return stop('No products were found in this list.');
  if (rows.length > LIMIT.rows) return stop(`This list has ${rows.length} products. Please send up to 2,000 at a time.`);
  const h = hash(d.by.toLowerCase() + JSON.stringify(rows));
  if (st.sure !== 'again' && Object.values(lists).some(L => L.hash === h && L.status !== 'rejected')) { st.sure = 'again'; return stop('You have already sent this same list. Press Send again if you still want to.'); }
  busy = 'Sending your list…'; draw();
  try {
    const id = await store.submit({ by: d.by, mob: d.mob, who: d.who, file: d.file, bytes: d.bytes, types: [...new Set(rows.map(p => p.t))], count: rows.length, heads: [...new Set(heads)].slice(0, 60), hash: h }, rows);
    try { localStorage.setItem('cu-who', JSON.stringify({ who: d.who, by: d.by, mob: d.mob })); } catch (e) {}
    Object.assign(st, { d: null, sent: { id, count: rows.length }, msg: '', sure: '' }); busy = ''; draw(); scrollTo(0, 0);
  } catch (e) { const m = e?.message || ''; const c = m.startsWith('code:') && CODE[m.slice(5)]; stop(c ? c + ' Your list was not sent.' : /cu_daily/.test(m) ? 'You have sent 10 lists today. Please send the next one tomorrow.' : /cu_closed/.test(m) ? 'Uploads are closed now. Your list was not sent.' : 'The list could not be sent. Please press Send again.'); }
}

/* ---------- the owner's numbers ---------- */
const state = (p, L) => p.r.s === 'doubt' && L.allow[p.n] ? 'allowed' : p.r.s;
function tally(id) { const n = { ok: 0, doubt: 0, ban: 0, have: 0, allowed: 0 }; for (const p of parts[id]) n[state(p, lists[id])]++; return n; }
const going = n => n.ok + n.allowed;

/* ---------- drawing ---------- */
const when = t => new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const WHO = { company: 'Company', distributor: 'Distributor' }, STAT = { waiting: 'Waiting', approved: 'Approved', rejected: 'Not approved' };
const typeTag = t => `<span class="tag ${t}">${T[t].name}</span>`;
const rs = (p, q) => p.r.m != null ? 'Rs ' + p.r.m + (q ? ' ?' : '') : 'MRP ?';
const line = p => [p.t === 'med' ? [p.salts, p.r.st && !String(p.salts || '').includes(String(p.r.st).split(' + ')[0]) ? p.r.st : '', p.r.form].filter(Boolean).join(' · ') : [p.size, p.kind, p.age].filter(Boolean).join(' · '), p.pack].filter(Boolean).join(' · ');
function more(p) {
  const F = T[p.t].fields.map(f => [f[1], p[f[0]]]).filter(x => x[1]);
  if (p.g) F.push(['Heading in the file', p.g]);
  if (p.r.sched) F.push(['Schedule', p.r.sched]);
  for (const k in p.x) F.push([k, p.x[k]]);
  return `<details><summary>All details</summary><dl>${F.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></details>`;
}
const box = (t, c = '') => t ? `<p class="note ${c}" role="status">${esc(t)}</p>` : '';
const ICON = '<svg viewBox="0 0 100 92" fill="none" stroke-linejoin="round" stroke-linecap="round" stroke-width="4" aria-hidden="true"><path d="M12 48 50 62 88 48V76L50 90 12 76Z" fill="#0d3425" stroke="#5ff0b4"/><path d="M50 62V90" stroke="#5ff0b4"/><path d="M12 48 3 36 40 24M88 48 97 36 60 24" stroke="#6cc9ff"/><path d="M50 48V6M34 21 50 5 66 21" stroke="#ffb48f" stroke-width="6"/></svg>';

const EYE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>';
function drawIn() {
  const otp = st.way === 'otp', no = busy ? ' disabled' : '';
  if (st.way === 'code') return `<h2>Invite code</h2><form id="in"><label for="ic">Code sent to you</label><input type="text" id="ic" class="big" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX">
  ${box(st.msg, 'warn')}<button class="main" style="margin-top:16px;width:100%"${no}>Continue</button><button type="button" data-a="pw" style="margin-top:12px;width:100%"${no}>Sign in with mail</button></form>`;
  return `<h2>Sign in</h2><form id="in"><label for="em">Mail ID</label><input type="email" id="em" class="big" autocomplete="username" autocapitalize="none" spellcheck="false" required>
  ${otp ? '<label for="otp" style="margin-top:14px">OTP from your mail</label><input type="text" id="otp" class="big" inputmode="numeric" autocomplete="one-time-code" maxlength="12">'
    : `<label for="pw" style="margin-top:14px">Password</label><div class="eye"><input type="${st.eye ? 'text' : 'password'}" id="pw" class="big" autocomplete="current-password" autocapitalize="none" spellcheck="false"><button type="button" data-a="eye" aria-pressed="${!!st.eye}" aria-label="${st.eye ? 'Hide password' : 'Show password'}">${EYE}${st.eye ? '' : '<path d="M4 4 20 20"/>'}</svg></button></div>`}
  ${box(st.msg, 'warn')}<button class="main" style="margin-top:16px;width:100%"${no}>Sign in</button>
  <div class="two" style="margin-top:12px">${otp ? `<button type="button" data-a="otp"${busy || Date.now() < st.again ? ' disabled' : ''}>Send again</button><button type="button" data-a="pw"${no}>Use password</button>` : ''}</div>
  ${otp ? '' : `<button type="button" data-a="otp" style="width:100%"${no}>Send OTP to my mail</button>`}</form>
  <h3>Company or distributor?</h3><button class="on" data-a="code" style="width:100%"${no}>I have an invite code</button>`;
}
/* The same words show whether or not the mail ID has a sign-in, so nobody can find out who has one. No new sign-in is ever made here. */
async function sendOtp() {
  const email = $('em').value.trim(); if (busy) return;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { st.msg = 'Please write your mail ID.'; return draw(); }
  busy = '1'; st.msg = ''; draw(); let r;
  try { r = await store.sb.auth.signInWithOtp({ email, options: { shouldCreateUser: false } }); } catch (e) { r = { error: { status: 0 } }; }
  busy = '';
  if (r.error && !r.error.status) st.msg = 'Could not connect. Please try again.';
  else { st.way = 'otp'; st.eye = 0; st.again = Date.now() + 60000; setTimeout(() => { if (!me.signed) draw(); }, 60500); st.msg = 'If this mail ID has a sign-in here, an OTP is on its way. Look in your mail, and in Spam too.'; }
  draw(); $('otp')?.focus();
}
async function useCode() {
  if (busy) return; const v = $('ic').value.toUpperCase(), code = (v.match(/[A-Z2-9]{4}(?:[-\s][A-Z2-9]{4}){3}/) || [v])[0].replace(/[^A-Z0-9]/g, '');
  if (code.length !== 16) { st.msg = 'Please write the full code. It has 16 letters and numbers.'; return draw(); }
  busy = 'Opening…'; st.msg = ''; draw(); try { await store.enter(code); } catch (e) { st.msg = 'Could not connect. Please try again.'; } busy = ''; draw();
}
async function signIn() {
  if (busy) return; const email = $('em').value.trim(), otp = st.way === 'otp', password = $('pw')?.value || '', token = ($('otp')?.value || '').replace(/\D/g, '');
  if (!email || (otp ? token.length < 6 : !password)) { st.msg = !email ? 'Please write your mail ID.' : otp ? 'Please write the OTP from your mail.' : 'Please write your password.'; return draw(); }
  busy = '1'; st.msg = ''; st.eye = 0; draw(); let r;
  try { r = otp ? await store.sb.auth.verifyOtp({ email, token, type: 'email' }) : await store.sb.auth.signInWithPassword({ email, password }); } catch (x) { r = { error: { status: 0 } }; }
  busy = ''; if (r.error) { st.msg = !r.error.status ? 'Could not connect. Please try again.' : otp ? 'This OTP is not right, or its time is over.' : 'The mail ID or password is not right.'; draw(); } else st.way = 'pw';
}
function drawUp() {
  if (busy) return `<p class="empty" role="status">${esc(busy)}</p>`;
  if (!me.owner && !me.code) return '<p class="empty">This sign-in can’t upload. Please sign out and use an invite code.</p>';
  if (st.d) return drawCheck();
  if (st.sent) return `<h2>${pl(st.sent.count, 'product')} sent</h2><p>Each list is checked before anything is added. This usually takes a day.</p>
    <div class="chips">${me.owner ? `<button class="main" data-a="view" data-id="${esc(st.sent.id)}">See it as admin</button>` : ''}<button data-a="new">Upload another</button></div>`;
  const mine = Object.entries(lists).filter(([, L]) => !WEB || L.mine).sort((a, b) => b[1].at - a[1].at).slice(0, 5);
  return `<div class="mid"><button class="up" id="up" data-a="pick"><span>${ICON}Upload products</span></button>
  <p>Excel or CSV</p>${box(st.msg, 'warn')}</div>
  ${mine.length ? '<h3>Sent lists</h3>' + mine.map(([, L]) => `<div class="item"><div class="top"><b>${esc(L.by)}</b><span class="sub">${STAT[L.status]}</span></div><div class="sub">${pl(L.count, 'product')} · ${when(L.at)}</div></div>`).join('') : ''}`;
}
function drawCheck() {
  const d = st.d, s = d.sheets[d.i], { list, heads } = CU.toProducts(s), F = T[s.type].fields, used = new Set(Object.values(s.map)), extra = s.head.filter((h, i) => !used.has(i) && s.body.some(r => r[i])), miss = missing(s);
  return `<h2>${pl(list.length, 'product')} found</h2><p class="sub">${esc(d.file)}${heads.length ? ` · ${pl(heads.length, 'heading row')}: ${esc(heads.slice(0, 6).join(', '))}` : ''}</p>${box(d.warn, 'warn')}
  ${d.sheets.length > 1 ? `<h3>Sheets in this file</h3><div class="chips">${d.sheets.map((x, i) => `<button class="${i === d.i ? 'on ' : ''}${x.type}" data-a="sheet" data-i="${i}">${esc(x.name)}</button>`).join('')}</div>` : ''}
  <h3>Type of product</h3><div class="chips">${Object.keys(T).map(t => `<button class="${t}${t === s.type ? ' on' : ''}" data-a="type" data-t="${t}" aria-pressed="${t === s.type}">${T[t].name}</button>`).join('')}</div>
  ${s.type === 'oth' ? `<label for="other" style="margin-top:12px">What are these products?</label><input type="text" id="other" maxlength="40" placeholder="Cosmetics, pet food, devices" value="${esc(s.other || '')}">` : ''}
  <h3>Your columns</h3>${miss.length ? `<p class="why">Please choose: ${esc(miss.join(', '))}</p>` : ''}
  <div class="map">${F.map(([f, n, need]) => `<div class="${need && s.map[f] == null ? 'need' : ''}"><label for="m-${f}">${n}</label><select id="m-${f}" data-f="${f}"><option value="">Not in my list</option>${s.head.map((h, i) => `<option value="${i}"${s.map[f] === i ? ' selected' : ''}>${esc(h)}</option>`).join('')}</select></div>`).join('')}</div>
  ${extra.length ? `<p class="sub" style="margin-top:12px">Also kept: ${esc(extra.join(', '))}</p>` : ''}
  <h3>First products</h3>${list.slice(0, 3).map(p => `<div class="item"><div class="top"><b>${esc(p.name || 'No name')}</b><span class="price">${esc(p.mrp ? 'MRP ' + p.mrp : 'MRP ?')}</span></div><div class="sub">${esc(F.filter(f => !['name', 'mrp'].includes(f[0])).map(f => p[f[0]] && (f[0] === 'rate' ? 'Rate ' : '') + p[f[0]]).filter(Boolean).join(' · '))}</div></div>`).join('')}
  <h3>Who is sending this?</h3><div class="chips" style="margin-bottom:12px">${Object.keys(WHO).map(w => `<button class="${w === d.who ? 'on' : ''}" data-a="who" data-w="${w}" aria-pressed="${w === d.who}">${WHO[w]}</button>`).join('')}</div>
  <div class="two"><div>${me.company ? `<label>${WHO[d.who]} name</label><b style="display:block;padding:11px 0;overflow-wrap:anywhere">${esc(me.company)}</b>` : `<label for="by">${WHO[d.who]} name</label><input type="text" id="by" maxlength="100" value="${esc(d.by)}" autocomplete="organization">`}</div><div><label for="mob">Mobile number</label><input type="tel" id="mob" maxlength="16" value="${esc(d.mob)}" autocomplete="tel"></div></div>
  ${box(st.msg, 'warn')}`;
}
const TABS = WEB ? { wait: 'Waiting', done: 'Decided', code: 'Invite codes' } : { wait: 'Waiting', done: 'Decided' };
const day = t => new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }), iso = t => { const d = new Date(t); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
function drawCodes() {
  const F = st.fresh, C = me.codes || [], live = c => !c.stopped_at && Date.parse(c.expires_at) > Date.now();
  const item = c => { const n = Object.values(lists).filter(L => L.inv === c.id).length, on = live(c);
    return `<div class="item"><div class="top"><b>${esc(c.company)}</b><span class="sub">${c.stopped_at ? 'Stopped' : on ? (c.is_test || me.open ? 'Working' : 'Waiting for you to open') : 'Ended'}</span></div><div class="sub">Made ${day(c.created_at)} · ${n} of ${pl(c.max_lists, 'list')} sent${c.is_test ? ' · Test, one day' : ''}</div>
    ${on ? `<div class="chips" style="align-items:end;margin-top:6px">${c.is_test ? '' : `<div><label for="e-${c.id}">Ends on</label><input type="date" id="e-${c.id}" data-end="${c.id}" value="${iso(c.expires_at)}" min="${iso(Date.now())}" max="${iso(Date.parse(c.created_at) + 31536000000)}"></div>`}${st.sure === 'stop' + c.id ? `<button data-a="no">Keep it</button><button class="main" data-a="stopyes" data-id="${c.id}">Yes, stop it</button>` : `<button data-a="stop" data-id="${c.id}">Stop</button>`}</div>` : ''}</div>`; };
  return (F ? `<div class="note med on" role="status"><b>${esc(F.company)}</b><div class="code">${esc(F.code)}</div><p class="sub">Shown only once. Copy it now.</p><button class="main" data-a="copy">${F.done ? 'Copied' : 'Copy link and code'}</button></div>` : '')
    + (st.add ? `<form id="nc"><label for="co">Company name</label><input type="text" id="co" class="big" maxlength="100" autocomplete="off"><div class="chips" style="margin-top:12px"><button type="button" data-a="addno">Cancel</button><button class="main">Make code</button></div></form>`
      : `<div class="chips"><button class="main" data-a="add">New company</button><button data-a="test">Make a test code</button></div>`)
    + (C.map(item).join('') || '<p class="empty">No codes yet.</p>');
}
async function newCode(name, test) {
  name = CU.str(name).slice(0, 100); if (!name) { st.msg = 'Please write the company name.'; return draw(); }
  return act(async () => { const code = store.ok(await store.sb.rpc('cu_invite_new', { p_company: name, p_test: !!test })); st.fresh = { company: name, code }; st.add = 0; await store.codes(); }, 'The code was not made. Please try again.');
}
function drawAd() {
  if (st.open && lists[st.open]) return drawList(st.open);
  if (st.tab !== 'code') st.fresh = null;
  const A = Object.entries(lists).sort((a, b) => b[1].at - a[1].at), S = A.filter(([, L]) => (st.tab === 'wait') === (L.status === 'waiting'));
  const gate = me.open ? '<div class="note"><b>Companies can upload now.</b><br><button data-a="gate" data-on="" style="margin-top:8px">Close it</button></div>'
    : st.sure === 'gate' ? '<div class="note warn"><b>Let companies upload?</b><br><div class="chips" style="margin-top:8px"><button data-a="no">Keep it closed</button><button class="main" data-a="gateyes">Yes, open it</button></div></div>'
    : `<div class="note"><b>Closed to companies.</b> Only you can upload.${WEB ? '<br><button data-a="gate" data-on="1" style="margin-top:8px">Open to companies</button>' : ''}</div>`;
  return gate + box(st.msg, 'warn') + `<div class="chips" style="margin-bottom:16px">${Object.keys(TABS).map(t => `<button class="${t === st.tab ? 'on' : ''}" data-a="tab" data-t="${t}">${TABS[t]}</button>`).join('')}</div>`
    + (st.tab === 'code' ? drawCodes() : S.map(([id, L]) => `<button class="card ${L.types[0]}" data-a="open" data-id="${esc(id)}"><b>${esc(L.by)}</b> <span class="sub">${WHO[L.who]}</span><div>${L.status === 'approved' ? `Approved · ${pl(L.n ? going(L.n) : 0, 'product')} added` : L.status === 'rejected' ? STAT.rejected : pl(L.count, 'product') + (L.n ? ` · ${going(L.n)} clear · ${L.n.doubt} doubtful${L.n.ban ? ' · ' + L.n.ban + ' banned' : ''}` : '')}</div><div class="sub">${when(L.at)}</div>${L.types.map(typeTag).join('')}</button>`).join('') || `<p class="empty">${!me.ready ? 'Loading…' : st.tab === 'wait' ? 'No lists are waiting.' : 'No lists decided yet.'}</p>`)
    + (st.tab === 'done' && (WEB || saver) && A.some(([, L]) => L.status === 'approved') ? '<button data-a="csv">Download approved products</button>' : '')
    + (me.owners?.length ? `<h3>Who can open Admin</h3>${me.owners.map(m => `<div class="item">${esc(m)}</div>`).join('')}` : '');
}
function drawList(id) {
  const L = lists[id], R = parts[id];
  if (!R) { if (!st.bad) rowsOf(id).then(() => { const n = tally(id); if (L.status === 'waiting' && JSON.stringify(L.n) !== JSON.stringify(n)) store.decide(id, 'check', [], n).then(draw, () => {}); draw(); }, () => { st.bad = 1; draw(); });
    return `<button data-a="back">Back</button><p class="empty">${st.bad ? 'This list could not be opened. Please go back and try again.' : 'Checking the list…'}</p>`; }
  const n = tally(id), f = st.f || (n.doubt + n.allowed ? 'doubt' : 'ok'), sel = R.filter(p => { const s = state(p, L); return s === f || (f === 'doubt' && s === 'allowed'); }), max = st.max || 60, wait = L.status === 'waiting';
  const tile = (k, c, x, w) => `<button class="${c}${f === k ? ' on' : ''}" data-a="f" data-f="${k}" aria-pressed="${f === k}"><strong>${x}</strong>${w}</button>`;
  return `<button data-a="back" style="margin-bottom:14px">Back</button><h2>${esc(L.by)}</h2><p class="sub">${WHO[L.who]} · ${esc(L.mob)} · ${esc(L.file)} · ${when(L.at)}</p>${L.types.map(typeTag).join('')}
  <div class="nums">${tile('ok', 'med', n.ok, 'Clear')}${tile('doubt', 'baby', n.doubt + n.allowed, 'Doubtful')}${tile('ban', 'oth', n.ban, 'Banned')}${tile('have', 'sur', n.have, 'Already listed')}</div>${box(st.msg, 'warn')}
  ${sel.slice(0, max).map(p => { const s = state(p, L);
    return `<div class="item ${p.t}"><div class="top"><b>${esc(p.name || 'No name')}</b><span class="price">${esc(rs(p))}</span></div><div class="sub">${esc(line(p))}${p.r.r != null ? ' · Rate ' + p.r.r : ''}</div>
    ${p.r.why.map(x => `<div class="why${s === 'ban' ? ' ban' : ''}">${esc(x)}</div>`).join('')}${p.r.note.map(x => `<div class="sub">${esc(x)}</div>`).join('')}
    ${wait && (s === 'doubt' || s === 'allowed') ? `<button class="${s === 'allowed' ? 'on' : ''}" data-a="allow" data-n="${p.n}" aria-pressed="${s === 'allowed'}">${s === 'allowed' ? 'Allowed' : 'Allow'}</button>` : ''}${more(p)}</div>`; }).join('') || '<p class="empty">None in this group.</p>'}
  ${sel.length > max ? `<button data-a="max" style="margin-top:14px">Show more (${sel.length - max})</button>` : ''}`;
}
function drawSe() {
  if (!st.q) return '<p class="empty">Search the main list and the new products.</p>';
  if (!found) return '<p class="empty">Searching…</p>';
  const { main, fresh, fail } = found;
  return `${box(fail, 'warn')}${main.length ? '<h3>Main list</h3>' + main.map(b => `<div class="item"><b>${esc(b[0])}</b><div class="sub">${esc(b[1] || 'Company not known')} · ${esc(b[2].replace(/\+/g, ' + '))}</div></div>`).join('') : ''}
  ${fresh.length ? '<h3>New products</h3>' + fresh.slice(0, 50).map(([p, L]) => `<div class="item ${p.t}"><div class="top"><b>${esc(p.name)}</b><span class="price">${esc(rs(p, 1))}</span></div><div class="sub">${esc(line(p))}</div><div class="sub">${esc(p.company || L.by)}</div><span class="tag ${p.t}">${esc(p.mark || MARK)}</span>${typeTag(p.t)}</div>`).join('') : ''}
  ${!main.length && !fresh.length ? `<p class="empty">“${esc(st.q)}” is not in either list.</p>` : ''}`;
}
async function search(q) {
  st.q = q; found = null; draw(); if (!q) return;
  const F = { main: [], fresh: [], fail: '' }, w = q.toLowerCase().split(/\s+/);
  try { await needRef(); F.main = CU.brandHits(q, 12); } catch (e) { F.fail = 'The main list could not be opened.'; }
  for (const [id, L] of Object.entries(lists)) if (L.status === 'approved') {
    try { for (const p of await rowsOf(id)) if (['ok', 'allowed'].includes(state(p, L)) && w.every(x => [p.name, p.salts, p.kind, p.size, p.age, p.company, L.by].join(' ').toLowerCase().includes(x))) F.fresh.push([p, L]); }
    catch (e) { F.fail = 'One new list could not be opened.'; }
  }
  if (st.q === q) { found = F; draw(); }
}
function drawBar() {
  let h = '';
  const L = me.owner && st.v === 'ad' && st.open && lists[st.open];
  if (!busy && st.v === 'up' && st.d && (me.owner || me.code)) h = '<div class="act"><button data-a="new">Cancel</button><button class="main" data-a="send">Send for checking</button></div>';
  else if (L && parts[st.open]) { const g = going(tally(st.open)); h = L.status !== 'waiting' ? `<div class="act"><button data-a="undo">Undo</button><span class="sub" style="align-self:center">${STAT[L.status]}${L.status === 'approved' ? ' · ' + pl(g, 'product') + ' in the new products list' : ''}</span></div>`
    : st.sure === 'rej' ? '<div class="act"><button data-a="no">Keep it</button><button class="main" data-a="rejyes">Yes, reject the list</button></div>'
    : `<div class="act"><button data-a="rej">Reject</button><button class="main" data-a="app"${g ? '' : ' disabled'}>Approve ${pl(g, 'product')}</button></div>`; }
  else if (me.owner && st.v === 'se') { if ($('q')) return; h = '<form id="sf"><input type="text" id="q" placeholder="Brand, salt or product" autocomplete="off" enterkeyhint="search" aria-label="Search products"><button class="main" style="flex:none">Search</button></form>'; }
  bar.innerHTML = h; bar.hidden = !h; if ($('q')) $('q').value = st.q;
}
function draw() {
  if (me.signed && !me.owner) st.v = 'up';
  const a = document.activeElement, id = a && a.id, typing = a && /^(by|mob|other)$/.test(id) ? a.selectionStart : null, open = [...out.querySelectorAll('details')].map(d => d.open), y = scrollY, key = st.v + st.open + st.f + st.tab;
  $('nav').hidden = !me.owner; $('test').hidden = !!WEB; $('bye').hidden = !WEB || !me.signed; const as = me.mail ? 'Signed in as ' + me.mail : me.company || ''; $('as').hidden = !as; $('as').textContent = as;
  for (const b of $('nav').children) { b.classList.toggle('on', b.dataset.v === st.v); b.setAttribute('aria-pressed', b.dataset.v === st.v); }
  if (!me.ready && WEB) out.innerHTML = '<p class="empty">Loading…</p>';
  else if (!me.signed) { // what is typed stays in the boxes, never in the page's memory
    const W = {}; for (const i of ['em', 'pw', 'otp', 'ic']) if ($(i)) W[i] = $(i).value; const at = document.activeElement?.id; out.innerHTML = drawIn();
    if (W.em == null) W.em = kept('cu-mail'); for (const i in W) if ($(i)) $(i).value = W[i]; if (at && $(at)) $(at).focus(); }
  else out.innerHTML = (!store.kept && me.ready ? box('Saving is not available here. Lists stay only until you close this page.', 'warn') : '') + (st.v === 'up' ? drawUp() : st.v === 'ad' ? drawAd() : drawSe());
  if (key === draw.key) { out.querySelectorAll('details').forEach((d, i) => d.open = !!open[i]); scrollTo(0, y); }
  draw.key = key;
  if (typing != null && $(id)) { $(id).focus(); try { $(id).setSelectionRange(typing, typing); } catch (e) {} }
  drawBar();
}

/* ---------- presses ---------- */
if (!WEB) window.claude?.use?.('downloads').then(d => { saver = d; if (d) draw(); }).catch(() => {});
let saving = 0;
async function act(fn, bad = 'Not saved. Please try again.') { if (saving) return; saving = 1; st.msg = ''; try { await fn(); } catch (e) { st.msg = bad; } saving = 0; draw(); }
const checks = id => parts[id].map(p => ({ n: p.n, s: p.r.s, w: p.r.why }));
const DO = {
  pick: () => $('file').click(),
  new: () => { Object.assign(st, { d: null, sent: null, msg: '', sure: '' }); draw(); },
  sheet: b => { st.d.i = +b.dataset.i; draw(); },
  type: b => { const s = st.d.sheets[st.d.i]; s.type = b.dataset.t; s.map = CU.mapColumns(s.type, s.head); draw(); },
  who: b => { st.d.who = b.dataset.w; draw(); },
  send, tab: b => { Object.assign(st, { tab: b.dataset.t, msg: '', sure: '', add: 0 }); draw(); },
  view: b => { st.v = 'ad'; DO.open(b); },
  open: b => { Object.assign(st, { open: b.dataset.id, f: '', max: 0, sure: '', bad: 0, msg: '' }); draw(); scrollTo(0, 0); },
  back: () => { st.open = ''; st.sure = ''; st.msg = ''; draw(); scrollTo(0, 0); },
  f: b => { st.f = b.dataset.f; st.max = 0; draw(); },
  max: () => { st.max = (st.max || 60) + 200; draw(); },
  allow: b => { st.f = 'doubt'; const id = st.open, n = b.dataset.n; return act(() => store.allow(id, n, !lists[id].allow[n])); },
  app: () => { const id = st.open; return act(() => store.decide(id, 'approve', checks(id), tally(id))); },
  rej: () => { st.sure = 'rej'; draw(); }, no: () => { st.sure = ''; draw(); },
  rejyes: () => { st.sure = ''; const id = st.open; return act(() => store.decide(id, 'reject', null, tally(id))); },
  undo: () => { const id = st.open; return act(() => store.decide(id, 'undo')); },
  gate: b => { if (b.dataset.on) { st.sure = 'gate'; draw(); } else act(() => store.setOpen(false)); },
  add: () => { Object.assign(st, { add: 1, fresh: null, msg: '' }); draw(); $('co').focus(); }, addno: () => { st.add = 0; st.msg = ''; draw(); }, test: () => newCode('Test company', 1),
  copy: async () => { const F = st.fresh; try { await navigator.clipboard.writeText(location.origin + location.pathname + '\nInvite code: ' + F.code); F.done = 1; st.msg = ''; } catch (e) { st.msg = 'Please press and hold the code to copy it.'; } draw(); },
  stop: b => { st.sure = 'stop' + b.dataset.id; draw(); },
  stopyes: b => { st.sure = ''; const id = b.dataset.id; return act(async () => { store.ok(await store.sb.from('cu_invites').update({ stopped_at: new Date().toISOString() }).eq('id', id).select('id')); await store.codes(); }); },
  gateyes: () => { st.sure = ''; return act(() => store.setOpen(true)); },
  eye: () => { st.eye = st.eye ? 0 : 1; draw(); $('pw')?.focus(); }, otp: () => sendOtp(), pw: () => { st.way = 'pw'; st.msg = ''; draw(); }, code: () => { st.way = 'code'; st.msg = ''; draw(); $('ic').focus(); },
  bye: () => { store.leave(); if (me.code) { st.way = 'code'; me = { ready: 1, signed: false, owner: false, open: false }; lists = {}; Object.assign(st, { d: null, sent: null, msg: '' }); return draw(); } st.fresh = null; return store.sb.auth.signOut({ scope: 'local' }); },
  csv: () => act(async () => {
    const rows = [], X = [];
    for (const [id, L] of Object.entries(lists)) if (L.status === 'approved') for (const p of await rowsOf(id)) if (['ok', 'allowed'].includes(state(p, L))) { rows.push([p, L]); for (const k in p.x) if (!X.includes(k)) X.push(k); }
    const H = ['Type', 'Product', 'Salts', 'Strength', 'Form', 'Size', 'Kind', 'Age or stage', 'Pack', 'Rate', 'MRP (not checked)', 'Company', 'Added by', 'Added by is', 'Mobile', 'Date', 'File', 'Sorted as', 'Doubts allowed by admin', ...X];
    const csv = '\ufeff' + [H, ...rows.map(([p, L]) => [T[p.t].name, p.name, p.salts, p.r.st, p.r.form, p.size, p.kind, p.age, p.pack, p.r.r ?? p.rate, p.r.m ?? p.mrp, p.company || (L.who === 'company' ? L.by : ''), L.by, WHO[L.who], L.mob, when(L.at), L.file, p.mark || MARK, p.r.s === 'doubt' ? p.r.why.join('; ') : '', ...X.map(k => p.x[k])])].map(r => r.map(CU.csvCell).join(',')).join('\r\n');
    const data = new Blob([csv], { type: 'text/csv' }), filename = 'new-products-approved.csv';
    if (saver) await saver.save({ filename, data }); else { const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
  }, 'The file was not saved.')
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) DO[b.dataset.a](b); });
$('nav').addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return; Object.assign(st, { v: b.dataset.v, open: '', sure: '', msg: '' }); draw(); scrollTo(0, 0); try { await store.refresh(); } catch (x) { st.msg = 'Could not connect. Please try again.'; } if (st.v === 'se' && st.q) search(st.q); else if (!st.d) draw(); });
$('file').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) take(f); });
document.addEventListener('dragover', e => e.preventDefault());
document.addEventListener('drop', e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f && me.signed && (me.owner || me.code) && st.v === 'up' && !st.d) take(f); });
out.addEventListener('change', e => { const t = e.target; if (t.dataset.end && t.value) act(async () => { store.ok(await store.sb.from('cu_invites').update({ expires_at: new Date(t.value + 'T23:59:59').toISOString() }).eq('id', t.dataset.end).select('id')); await store.codes(); }); if (t.dataset.f && st.d) { const s = st.d.sheets[st.d.i]; if (t.value === '') delete s.map[t.dataset.f]; else { for (const k in s.map) if (s.map[k] === +t.value) delete s.map[k]; s.map[t.dataset.f] = +t.value; } draw(); } });
out.addEventListener('input', e => { const d = st.d; if (!d) return; if (e.target.id === 'by') d.by = e.target.value; if (e.target.id === 'mob') d.mob = e.target.value; if (e.target.id === 'other') d.sheets[d.i].other = e.target.value; });
out.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'in') st.way === 'code' ? useCode() : signIn(); if (e.target.id === 'nc') newCode($('co').value); });
bar.addEventListener('submit', e => { e.preventDefault(); search(CU.str($('q').value)); });

if (!WEB) { // put the screen back after an update of the trial page
  const back = s => { if (s && s.st) Object.assign(st, s.st); draw(); };
  window.claude?.hot?.snapshot(() => ({ st: plain({ ...st, sure: '' }) }));
  if (window.claude?.hot?.ready) window.claude.hot.ready(back); else back(window.claude?.hot?.data);
}
draw(); store.start();
}
