/* What the chemist puts on a family's own page (patient.html), and what comes back from it (owner, 25 Dec 2026). No screen code.
   S.care[].page = { video: key of the clip on this phone, rxday: next prescription day }; S.phones = [{ id, home, kind: 'hospital'|'doctor'|'family', name, phone }], typed by the chemist; home = whose family (the care id or the family word)
   S.cat = [{ id, kind: 'surg'|'med', name, mrp }], what the chemist chose to show. Never a quantity, only Available or Ask. A prescription medicine says so; nothing is offered or made cheaper.
   A prescription that a patient forwards is a job of care.js: kind 'ready', src 'pt'. Everything stays on this phone until there is shared saving. */
(function (root) {
  'use strict';
  const { Stock, Care, Orders } = root, n = Stock.norm, now = () => new Date().toISOString(), tidy = v => String(v == null ? '' : v).replace(/\s+/g, ' ').trim(), KIND = { family: 'Family', hospital: 'Hospital', doctor: 'Doctor' };
  const homeOf = p => { const x = Care.of(p); return x.home || x.id || ''; }, group = p => [Care.of(p), ...Care.family(p)], mine = (p, x) => group(p).some(q => Orders.one(q, x));
  const page = p => group(p).reduce((a, x) => Object.assign(a, x.page), {});
  /* kept on the first of the family, so that every member's page shows it */
  function setPage(p, v) { if (!Care.of(p).id) Care.add(p); const id = (group(p).filter(x => x.page)[0] || Care.of(p)).id, { kept } = Stock.change(S => { const x = S.care.filter(q => q.id === id)[0]; x.page = Object.assign({}, x.page, v); }); return { ok: true, kept }; }
  const phones = p => { const h = homeOf(p), id = Care.of(p).id; return Stock.book('phones').filter(x => x.home === h || x.home === id); }, phoneOk = v => /^\+?\d[\d\s-]{8,14}$/.test(tidy(v));
  function addPhone(p, v) { if (!KIND[v.kind] || !Care.text(v.name) || !phoneOk(v.phone)) return { ok: false }; if (!Care.of(p).id) Care.add(p); const home = homeOf(p), { kept, r } = Stock.change(S => { const id = 'E' + (S.nextPhone = (S.nextPhone || 0) + 1); (S.phones = S.phones || []).push({ id, home, kind: v.kind, name: tidy(v.name), phone: tidy(v.phone) }); return id; }); return { ok: true, kept, ids: [r] }; }
  function editPhone(id, v) { if (('name' in v && !Care.text(v.name)) || ('phone' in v && !phoneOk(v.phone)) || ('kind' in v && !KIND[v.kind])) return { ok: false }; const { kept } = Stock.change(S => { const x = S.phones.filter(q => q.id === id)[0]; ['name', 'phone', 'kind'].forEach(k => { if (k in v) x[k] = tidy(v[k]); }); }); return { ok: true, kept }; }
  const dropPhone = id => { const { kept } = Stock.change(S => { S.phones = S.phones.filter(x => x.id !== id); }); return { ok: true, kept }; };
  /* ---- the catalogs ---- */
  const cat = kind => Stock.book('cat').filter(x => x.kind === kind).sort((a, b) => a.name.localeCompare(b.name)), there = name => Stock.list(name).some(i => n(i.name) === n(name) && Stock.units(i) > 0 && Stock.state(i.exp) !== 'expired');
  function show(kind, v) { if (!['surg', 'med'].includes(kind) || !Care.text(v.name)) return { ok: false }; if (cat(kind).some(x => n(x.name) === n(v.name))) return { ok: false, why: 'Already on this list' }; const { kept, r } = Stock.change(S => { const id = 'K' + (S.nextCat = (S.nextCat || 0) + 1); (S.cat = S.cat || []).push({ id, kind, name: tidy(v.name), mrp: +v.mrp > 0 ? +v.mrp : '' }); return id; }); return { ok: true, kept, ids: [r] }; }
  function editCat(id, v) { if (('name' in v && !Care.text(v.name)) || ('mrp' in v && v.mrp !== '' && !(+v.mrp > 0))) return { ok: false }; const { kept } = Stock.change(S => { const x = S.cat.filter(q => q.id === id)[0]; if ('name' in v) x.name = tidy(v.name); if ('mrp' in v) x.mrp = v.mrp === '' ? '' : +v.mrp; }); return { ok: true, kept }; }
  const hide = id => { const { kept } = Stock.change(S => { S.cat = S.cat.filter(x => x.id !== id); }); return { ok: true, kept }; };
  /* H, H1, X = needs a prescription; a name that our list does not know is not guessed */
  const rx = name => (Stock.schedule(name) ? 'yes' : Stock.known && Stock.known(name) ? 'no' : 'ask');
  /* ---- from the patient ---- */
  const ask = (p, name) => Care.job('want', { who: p.who, phone: p.phone, what: name, qty: '1', src: 'pt' });
  const paper = p => Care.docs(p).filter(x => x.d.kind === 'rx' && x.d.pics.length)[0] || null, sent = (p, pic) => Care.list('ready', false).filter(x => x.src === 'pt' && x.pic === pic && mine(p, x))[0] || null;
  const forward = (p, pic) => Care.job('ready', { who: p.who, phone: p.phone, what: '', pic, how: 'home', src: 'pt' });
  const jobs = p => [...Care.list('ready', false), ...Care.list('ready', true)].filter(x => x.state !== 'off' && mine(p, x)).sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 10);
  /* ---- the message a senior sends himself, with his own phone's message page ---- */
  const nums = (p, shop) => [...new Set([...phones(p).filter(x => x.kind === 'family').map(x => x.phone), shop].filter(Boolean).map(x => x.replace(/[^\d+]/g, '')))];
  const sms = (to, text, apple) => (apple ? 'sms:/open?addresses=' + to.join(',') + '&body=' : 'sms:' + to.join(',') + '?body=') + encodeURIComponent(text);
  const place = (lat, lng) => 'https://maps.google.com/?q=' + (+lat).toFixed(5) + ',' + (+lng).toFixed(5);
  root.Pt = { KIND, page, setPage, phones, addPhone, editPhone, dropPhone, phoneOk, cat, show, editCat, hide, there, rx, ask, paper, sent, forward, jobs, nums, sms, place, mine };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Pt;
})(typeof window !== 'undefined' ? window : globalThis);
