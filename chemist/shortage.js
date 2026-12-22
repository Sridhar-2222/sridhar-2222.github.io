/* Shortage Book rules (function 2). Same saved data as stock, in the list named "short".
   An entry: { id, name, strength, qty, at } ; qty = packs needed */
(function (root) {
  'use strict';
  const Stock = root.Stock, n = Stock.norm;
  const alike = (a, b) => !a || !b || n(a) === n(b);
  const same = d => Stock.book('short').filter(x => n(x.name) === n(d.name) && alike(x.strength, d.strength))[0] || null;
  const inStock = d => Stock.list().filter(x => n(x.name) === n(d.name) && alike(x.strength, d.strength) && Stock.state(x.exp) !== 'expired').reduce((a, x) => a + x.qty, 0);
  function check(d) { const b = Stock.check(Object.assign({}, d, { mrp: '', exp: '', how: 'add' })); if (+d.qty < 1) b.qty = true; return b; }
  const bad = l => l.map(check);
  function save(list) {
    const b = bad(list); if (!list.length || b.some(x => Object.keys(x).length)) return { ok: false, bad: b };
    const news = []; const { kept, r } = Stock.change(S => list.map(d => {
      let x = same(d); if (x && x.qty !== +d.qty) news.push({ name: x.name, was: x.qty, now: +d.qty }); /* already on the list: the new quantity takes its place */
      if (!x) { x = { id: 'S' + (S.nextShort = (S.nextShort || 0) + 1), name: d.name.trim(), strength: '' }; S.short = S.short || []; S.short.push(x); }
      if (d.strength) x.strength = d.strength.trim(); x.qty = +d.qty; x.at = new Date().toISOString(); return x.id;
    }));
    return { ok: true, kept, ids: r, news };
  }
  function update(id, d) {
    const b = check(d); if (Object.keys(b).length) return { ok: false, bad: [b] };
    const { kept } = Stock.change(S => { const x = S.short.filter(i => i.id === id)[0]; Object.assign(x, { name: d.name.trim(), strength: String(d.strength || '').trim(), qty: +d.qty }); }); return { ok: true, kept, ids: [id] };
  }
  const remove = id => Stock.change(S => { S.short = S.short.filter(i => i.id !== id); });
  const list = q => { q = n(q); return Stock.book('short').filter(x => !q || n(x.name + x.strength).includes(q)).sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : a.name.localeCompare(b.name))); };
  const get = id => Stock.book('short').filter(x => x.id === id)[0];
  /* a stock photo or line also has price and expiry; a shortage needs only the name and how many */
  const slim = d => { const x = Stock.blank(); x.name = d.name; x.strength = d.strength; x.qty = d.qty; ['name', 'strength', 'qty'].forEach(k => { if (d.ask[k]) x.ask[k] = true; }); return x; };
  root.Shortage = { same, inStock, check, save, update, remove, list, get, fromText: s => Stock.fromText(s).map(slim), fromPhoto: p => Stock.fromPhoto(p).map(slim) };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Shortage;
})(typeof window !== 'undefined' ? window : globalThis);
