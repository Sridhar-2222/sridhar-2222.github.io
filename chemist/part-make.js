/* Make bill (owner, 23 Dec 2026). 8:24 AM: "make bills within the mobile, product name, batch number, MRP, selecting from purchase bills". 9:13 AM: "There is no format ... for products ABCD". 9:19 AM, the way it works now:
   he types letters (asc), the products of his purchase bills come as suggestions (Ascoril), he chooses, gives the quantity, and batch, expiry and MRP are filled from the purchase. A product that is not there goes on the temporary bill: chosen from the medicine list (diz, Diziron) or written, MRP, a discount of 15% or 20%, and the rate and the value come. Both parts together are one bill of one patient code.
   The page is the bill sheet itself. The end is Billing's own check, save and print. The list in hand is me.held, so it is still there after the app was closed. A temporary line is d.hand: no stock is touched (sale.js). */
{
  const { h, t, rs, day, screen, ask, toast } = App, n = Stock.norm, $ = id => document.getElementById(id), two = v => (+v).toFixed(2);
  let queue = [], only = '', hd = {}, form = null;
  const mine = () => (me.held ? me.held.drafts : []), info = () => Object.assign({}, me.held && me.held.meta, hd);
  const some = o => ({ code: o.code || '', who: o.who || '', phone: o.phone || '', pay: o.pay || 'cash' });
  const keep = l => { hd = some(info()); me.held = l.length ? { drafts: l, meta: Object.assign({ ask: {} }, me.blankHead, me.held && me.held.meta, hd) } : null; };
  const leave = () => { queue = []; me.from ? App.inside(me.from.key) : App.plain(); }, many = (q, unit) => q + ' ' + t(unit === 'loose' ? (q === 1 ? 'tablet' : 'tablets') : q === 1 ? 'pack' : 'packs');
  const bills = x => Purchase.list().filter(b => b.lines.some(l => l.item === x.id)).slice(0, 2), amountOf = (u, p) => (p ? [Math.floor(u / p) > 0 && many(Math.floor(u / p), 'pack'), u % p > 0 && many(u % p, 'loose')].filter(Boolean).join(' + ') || '0' : many(u, 'pack'));
  const facts = x => [x.batch ? t('Batch') + ' ' + x.batch : t('No batch number'), x.exp ? t('Exp') + ' ' + Stock.showExp(x.exp) : t('No expiry'), x.mrp !== '' && 'MRP ' + rs(x.mrp)].filter(Boolean).join(' · ');
  const from = x => bills(x).map(b => h('small', { class: 'frombill', 'data-raw': '' }, [b.who, b.no, day(b.date)].filter(Boolean).join(' · ')));
  /* what the other rows have already taken from a batch */
  const used = (id, but) => Sale.plan(mine().filter((q, k) => k !== but)).flatMap(p => p.from).filter(f => f.item === id).reduce((a, f) => a + f.units, 0), free = (x, but) => Math.max(0, Stock.units(x) - used(x.id, but));

  /* only on the sample app: two made-up purchase bills, so that there are batches to choose from */
  function sample() {
    const d = new Date(), ym = k => { const x = new Date(d.getFullYear(), d.getMonth() + k, 1); return x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2); }, row = (name, strength, pack, qty, rate, mrp, exp, batch) => Object.assign(Stock.blank(), { name, strength, pack, qty, rate, mrp, exp, batch });
    const put = (who, no, l) => Purchase.save(l, { who, no, date: Sale.today(), total: l.reduce((a, x) => a + x.qty * x.rate, 0) });
    put('Sample Agencies 1', 'S-101', [row('Ascoril LS', '', '100 ml', 6, 90, 132, ym(8), 'AS1106'), row('Dolo 650', '650 mg', '15 tablets', 6, 20, 30.9, ym(5), 'DL2401'), row('Pan 40', '40 mg', '15 tablets', 4, 110, 165, ym(10), 'PN7701'), row('Telma 40', '40 mg', '30 tablets', 5, 160, 230, ym(12), 'TL5520')]); put('Sample Agencies 2', 'S-202', [row('Dolo 650', '650 mg', '15 tablets', 10, 21, 31.5, ym(20), 'DL2409'), row('Okacet 10', '10 mg', '10 tablets', 12, 12, 20, ym(16), 'OK3310')]);
    return () => { Stock.undo(); Stock.undo(); cart(); };
  }

  /* ---- the suggestions while he types ---- */
  const en = s => String(Say.indic(s) ? Say.en(s) : s).trim();
  function bought(q) {
    const hit = k => { const a = [], b = []; k = n(k); if (k.length < 2) return a; [...new Map(Stock.list().filter(x => n(x.name).includes(k)).map(x => [n(x.name) + '|' + n(x.strength || ''), x])).values()].forEach(x => { const l = Sale.batches({ name: x.name, strength: x.strength }, ''); if (l.length) (n(x.name).startsWith(k) ? a : b).push(l); }); return a.concat(b); };
    const l = hit(q); return l.length ? l : hit(q.replace(/\s\d+\s*$/, ''));
  }
  function live(s, qty) {
    const q = en(s); if (n(q).length < 2) return []; const o = [], B = only === 'temp' ? [] : bought(q), T = only === 'buy' ? [] : Stock.suggest(q, B.length ? 3 : 6).filter(m => !B.some(l => n(l[0].name) === n(m.name)));
    if (B.length) o.push({ head: 'From purchase bills', rows: B.slice(0, 6).map(l => ({ id: 'sb-' + l[0].id, name: l[0].name, sub: (l[0].mrp !== '' ? 'MRP ' + rs(l[0].mrp) + ' · ' : '') + t('Left') + ' ' + amountOf(l.reduce((a, x) => a + free(x), 0), Stock.per(l[0])), go: () => howMany(l[0], qty) })) });
    if (only !== 'buy') o.push({ head: 'Temporary bill', rows: T.map((m, i) => ({ id: 'st-' + i, name: m.name, sub: [m.strength, m.company].filter(Boolean).join(' · '), go: () => write({ name: m.name, qty }) })).concat(T.some(m => n(m.name) === n(q)) ? [] : [{ id: 'st-own', name: q, sub: t('Not in the list. Use this name'), go: () => write({ name: q[0].toUpperCase() + q.slice(1), qty }) }]) });
    if (!o.length) o.push({ head: 'From purchase bills', rows: [{ id: 'st-none', name: q, sub: t('Not in purchase bills. Put it on the temporary bill'), go: () => write({ name: q[0].toUpperCase() + q.slice(1), qty }) }] });
    return o;
  }

  /* ---- the bill sheet ---- */
  const back = l => { keep(l); cart(); }, drop = i => { const was = mine().slice(); back(was.filter((q, k) => k !== i)); toast('Removed', () => back(was)); };
  const worth = (d, p) => (d.own && +d.amount > 0 ? +d.amount : p.amount);
  function sheet(l, tap, last) { /* last = the customer details of the last check */
    const p = Sale.plan(l), shop = Gst.shop(), B = l.map((d, i) => i).filter(i => !l[i].hand), T = l.map((d, i) => i).filter(i => l[i].hand), sum = k => k.reduce((a, i) => a + worth(l[i], p[i]), 0), qty = d => d.qty + ' ' + t(d.unit === 'loose' ? 'tab' : +d.qty === 1 ? 'pack' : 'packs'); let no = 0;
    const row = (i, sub, cells) => h('tbody', { class: 'row', role: 'button', tabindex: '0', 'data-i': i, onclick: () => tap(i), onkeydown: e => { if (e.key === 'Enter') tap(i); } }, h('tr', {}, h('td', { colspan: '5' }, h('b', { 'data-raw': '' }, ++no + '. ' + l[i].name), h('i', { class: 'pen', 'aria-hidden': 'true' }, '✏️'), Stock.banned(l[i].name) ? h('small', { class: 'bad' }, t('On the banned list. Check first')) : Reg.showH(l[i].name) && h('small', {}, 'Schedule H · ' + t('Prescription needed')), sub)), cells.map(r => h('tr', {}, r.map((c, k) => h('td', k < 3 ? { 'data-raw': '' } : {}, c)))));
    const blank = (cls, k) => h('tbody', { class: 'blank', onclick: last ? null : () => aim(cls) }, h('tr', {}, h('td', { colspan: '5' }, k + '.')), h('tr', {}, [0, 1, 2, 3, 4].map(() => h('td', {}, h('i')))));
    const part = (cls, title, cols, rows, k) => h('table', { class: 'five ' + cls }, h('thead', {}, h('tr', {}, h('th', { colspan: '5' }, h('span', {}, t(title)), k.length > 0 && h('b', { id: 'sum-' + cls }, rs(sum(k))))), h('tr', {}, cols.map(w => h('th', {}, t(w))))), rows, !last && h('tbody', { class: 'add' }, h('tr', {}, h('td', { colspan: '5' }, h('button', { type: 'button', id: 'add-' + cls, onclick: () => aim(cls) }, '＋ ', h('span', {}, t('Type the product name')))))));
    const b = B.map(i => { const f = p[i].from, x = f.length ? f : Sale.batches(l[i]).slice(0, 1), A = App.shares(x, worth(l[i], p[i])); /* more than one batch: a line for each */ return row(i, (p[i].none || p[i].short > 0) ? h('small', { class: 'bad' }, t(p[i].none ? 'Not in stock' : 'Not enough in stock')) : +l[i].disc > 0 && !l[i].own && h('small', {}, t('Discount') + ' ' + l[i].disc + '%'), x.map((q, k) => [q.batch || '–', q.exp ? Stock.showExp(q.exp) : '–', +q.mrp > 0 ? two(q.mrp) : '–', x.length > 1 ? App.amount(q.units, Stock.per(q)) : qty(l[i]), two(A[k])])); });
    const tp = T.map(i => { const w = l[i].hand, dc = +w.disc || 0; return row(i, h('small', { class: w.batch && w.exp ? '' : 'nofill' }, w.batch || w.exp ? [w.batch && t('Batch') + ' ' + w.batch, w.exp && t('Exp') + ' ' + Stock.showExp(w.exp), !(w.batch && w.exp) && t(w.batch ? 'Expiry not filled yet' : 'Batch not filled yet')].filter(Boolean).join(' · ') : t('Batch and expiry not filled yet')), [[two(w.mrp), qty(l[i]), dc ? dc + '%' : '–', two(w.mrp * (1 - dc / 100)), two(worth(l[i], p[i]))]]); });
    const m = last || info(), box = (k, id, label, type) => { const e = h('input', { id, type: 'text', inputmode: type || null, autocomplete: 'off', placeholder: t(label), 'aria-label': t(label) }); e.value = m[k] || ''; e.addEventListener('input', () => { hd = some(Object.assign(info(), { [k]: e.value })); if (me.held) keep(mine()); });
      if (k === 'code') e.addEventListener('change', () => { const o = e.value.trim() && Bill.list().filter(x => x.code && n(x.code) === n(e.value))[0]; if (o && !$('pname').value) { hd = some(Object.assign(info(), { code: e.value, who: o.who || '', phone: o.phone || '' })); if (me.held) keep(mine()); $('pname').value = o.who || ''; } }); return e; };
    return h('section', { class: 'paper', id: 'sheet' }, h('h2', { 'data-raw': '' }, shop.name || t('My shop')), h('p', {}, t('Bill') + ' · ' + day(Sale.today()), last && m.code && [' · ', t('Patient code') + ' ', h('b', { 'data-raw': '' }, m.code)]), !last && h('div', { class: 'pbox' }, box('code', 'pcode', 'Patient code'), box('who', 'pname', 'Patient name')),
      part('buy', 'From purchase bills', ['Batch', 'Expiry', 'MRP', 'Quantity', 'Amount'], b.length || last ? b : [1, 2].map(k => blank('buy', k)), B), (T.length > 0 || !last) && part('temp', 'Temporary bill', ['MRP', 'Quantity', 'Discount', 'Rate', 'Amount'], tp.length || last ? tp : blank('temp', Math.max(3, b.length + 1)), T),
      h('dl', {}, B.length > 0 && T.length > 0 && [h('div', {}, h('dt', {}, t('From purchase bills')), h('dd', {}, rs(sum(B)))), h('div', {}, h('dt', {}, t('Temporary bill')), h('dd', {}, rs(sum(T))))], h('div', { class: 'pay', id: 'cartsum' }, h('dt', {}, t('Total')), h('dd', {}, rs(Math.round((sum(B) + sum(T)) * 100) / 100)))), !last && l.length > 0 && paid());
  }
  /* how he was paid: cash, until he taps another */
  function paid() { const e = h('div', { class: 'paidby' }), draw = () => e.replaceChildren(App.choice([['cash', 'Cash'], ['upi', 'UPI'], ['credit', 'Credit']], info().pay || 'cash', k => { hd = some(Object.assign(info(), { pay: k })); keep(mine()); draw(); })); draw(); return e; }
  /* he tapped "type the product name" in one part: only that part's suggestions come */
  function aim(cls) { App.hold(); only = cls; if (!$('add-' + cls)) cart(true); const s = $('say'); s.placeholder = t(cls === 'buy' ? 'Type letters: asc, dolo' : 'Type letters: diz'); s.focus(); if (s.value) s.dispatchEvent(new Event('input')); }
  function cart(stay) {
    if (stay !== true) only = ''; const l = mine(), at = scrollY;
    screen([sheet(l, change)], [['Back', leave, 'back'], !l.length && !Keep.own && !Purchase.list().length && ['Add sample purchase bills', () => { const r = sample(); cart(); toast('2 sample purchase bills added', r); }, 'mkbsample'], !l.length && App.see(), l.length > 0 && ['Phone, GST number', () => check(), 'phonegst']], l.length > 0 && ['Save bill', finish, 'finish']);
    const e = $('finish'); if (e) { e.lastChild.textContent = t('Save bill') + ' · ' + $('cartsum').lastChild.textContent; const r = [...document.querySelectorAll('#sheet .row')].filter(x => +x.dataset.i === l.length - 1)[0], over = r ? r.closest('table').getBoundingClientRect().bottom + 6 - $('low').getBoundingClientRect().top : 0; scrollTo(0, stay === true ? at : Math.max(0, over)); }
  }
  /* purchase items first, then the temporary ones, as on the sheet */
  function check() { queue = []; const l = mine(); keep(l.filter(d => !d.hand).concat(l.filter(d => d.hand))); hd = {}; me.resume(); }
  /* one Save (owner, 9:54 AM: "total ... save to system"). Only what a bill must have is asked first, like the patient and the doctor of a special drug */
  function finish() { check(); const e = $('save'); if (e) e.click(); }
  /* a row he tapped: the same page as when he added it */
  function change(i) { App.hold(); const d = mine()[i]; if (!d) { cart(); return; } if (d.hand) { write(d, i); return; } const x = Sale.batches(d)[0]; if (x) howMany(x, d.qty, i); else drop(i); }
  /* one discount for one product, 0 to 20% (owner, 23 Dec 2026, 9:54 AM) */
  const TOP = 20, offTaps = (now, tap) => h('div', { class: 'seg' }, [0, 5, 10, 15, 20].map(k => h('button', { type: 'button', id: 'off-' + k, 'aria-pressed': String((+now || 0) === k), onclick: () => tap(k) }, String(k))));
  const pct = v => { const c = String(v == null ? '' : v).trim(); return c === '' ? 0 : /^\d+(\.\d{1,2})?$/.test(c) ? +c : NaN; };

  /* ---- a purchase item. Owner, 9:54 AM: "batch number won't be asked, purchase data won't be asked, supply rate won't be asked, only selecting a product, using quantity ... then discount is the only option to be chosen, from 0 to 20". The batches come by themselves, earliest expiry first, and are printed on the bill ---- */
  function howMany(x, want, i) {
    const d = i == null ? null : mine()[i], one = d && d.pick, l = one ? [x] : Sale.batches({ name: x.name, strength: x.strength }, ''), p = Stock.per(x), u = l.reduce((a, y) => a + free(y, i), 0), mark = +(l[0] || x).off || 0;
    const v = { qty: +want > 0 ? String(want) : '', unit: d ? d.unit : p && u < p ? 'loose' : 'pack', disc: d ? (d.disc == null || d.disc === '' ? mark : d.disc) || '' : mark || '' }, box = {}, inp = {}, tabs = h('div', { class: 'f w6' }), taps = h('div', { class: 'f w6 offs' }), foot = h('dl', { class: 'rv one', id: 'rowsum' });
    const read = () => { const c = v.qty.trim(), dc = pct(v.disc), bad = {}; if (!/^\d{1,5}$/.test(c) || !+c) bad.qty = 'Fill this first'; if (!(dc >= 0 && (dc <= TOP || dc === mark))) bad.disc = 'Discount is from 0 to 20%'; const o = Object.assign(Stock.blank(), { name: x.name, strength: x.strength || '', qty: +c || 0, unit: v.unit, amount: '', mk: true, disc: dc || 0 }); if (one) o.pick = d.pick; const g = Sale.plan(mine().filter((q, k) => k !== i).concat(o)).pop(); return { bad, o, sum: bad.qty || bad.disc ? 0 : g.amount, short: g.short || g.none }; };
    const paint = () => { taps.replaceChildren(h('label', {}, t('Discount') + ' %'), h('div', { class: 'offrow' }, offTaps(v.disc, k => { v.disc = inp.disc.value = k || ''; inp.disc.classList.remove('bad'); paint(); }), inp.disc)); foot.replaceChildren(h('div', {}, h('dt', {}, t('Amount')), h('dd', {}, rs(read().sum)))); };
    const field = (k, props) => { inp[k] = h('input', Object.assign({ id: 'b' + k, type: 'text', autocomplete: 'off' }, props)); inp[k].value = v[k]; inp[k].addEventListener('input', () => { v[k] = Say.digits(inp[k].value).replace(/,/g, ''); inp[k].classList.remove('bad'); if (k === 'qty') box.qty.classList.remove('bad'); foot.replaceChildren(h('div', {}, h('dt', {}, t('Amount')), h('dd', {}, rs(read().sum)))); if (k === 'disc') taps.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-pressed', String('off-' + (pct(v.disc) || 0) === b.id))); }); return inp[k]; };
    box.qty = h('div', { class: 'f w6' }, h('label', { for: 'bqty' }, t('Quantity')), field('qty', { inputmode: 'numeric', maxlength: 5 })); field('disc', { inputmode: 'decimal', maxlength: 5, placeholder: '%', 'aria-label': t('Discount %') });
    const unit = () => tabs.replaceChildren(App.choice([['pack', 'Strips'], ['loose', 'Tablets']], v.unit, k => { v.unit = k; unit(); paint(); }));
    const save = () => {
      const r = read(); box.qty.classList.toggle('bad', !!r.bad.qty); inp.disc.classList.toggle('bad', !!r.bad.disc); if (r.bad.qty || r.bad.disc) { inp[r.bad.qty ? 'qty' : 'disc'].focus(); toast(r.bad.qty || r.bad.disc); return; }
      const k = mine().slice(), o = r.o, same = i == null ? k.findIndex(y => !y.hand && !y.pick && !y.own && n(y.name) === n(o.name) && n(y.strength || '') === n(o.strength) && y.unit === o.unit && (+y.disc || 0) === o.disc) : -1; if (r.short) { box.qty.classList.add('bad'); toast(t('Not enough in stock') + ' · ' + t('Left') + ' ' + amountOf(u, p)); return; }
      if (same >= 0) { o.qty += +k[same].qty; k[same] = o; } else k.splice(i == null ? k.length : i, i == null ? 0 : 1, o); keep(k); next();
    };
    if (p > 1) unit(); paint(); const card = h('section', { class: 'card', id: 'qcard' }, box.qty, p > 1 && tabs, taps, foot); card.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); save(); } });
    const mrp = (l.filter(y => free(y, i) > 0)[0] || x).mrp; screen([h('div', { class: 'what' }, h('div', {}, h('b', { 'data-raw': '' }, x.name), mrp !== '' && h('span', {}, 'MRP ' + rs(mrp)))), card], [['Back', cart, 'back'], i != null && Sale.batches({ name: x.name, strength: x.strength }, '').length > 1 && ['Change batch', () => batches(d, i), 'rowbat'], i != null && ['Remove', () => drop(i), 'rowoff']], [i == null ? 'Put it on the bill' : 'Done', save, 'handok']);
    inp.qty.focus({ preventScroll: true }); if (v.qty) inp.qty.select(); form = s => { inp.qty.value = s; inp.qty.dispatchEvent(new Event('input')); inp.qty.blur(); };
  }
  /* another batch for this row; an expired one is shown, but cannot be taken */
  function batches(d, i) {
    const good = Sale.batches({ name: d.name, strength: d.strength }, ''), old = Stock.list().filter(x => n(x.name) === n(d.name) && Stock.units(x) > 0 && Stock.state(x.exp) === 'expired');
    const card = (x, dead) => { const need = +d.qty * (d.unit === 'loose' ? 1 : Stock.per(x) || 1), off = dead || free(x, i) < need; return h(off ? 'div' : 'button', { class: 'item bat' + (off ? ' none' : ''), 'data-id': x.id, onclick: off ? null : () => { const l = mine().slice(); l[i] = Object.assign({}, d, { pick: x.id, amount: '', own: false }); back(l); } }, h('span', {}, h('b', { 'data-raw': '' }, x.batch || t('No batch number')), h('small', {}, [x.exp ? t('Exp') + ' ' + Stock.showExp(x.exp) : t('No expiry'), x.mrp !== '' && 'MRP ' + rs(x.mrp), x.off && '-' + x.off + '%'].filter(Boolean).join(' · ')), h('small', {}, t('Left') + ': ' + amountOf(free(x, i), Stock.per(x))), from(x), dead ? h('small', {}, h('span', { class: 'chip expired' }, t('Expired'))) : Stock.state(x.exp) === 'soon' && h('small', {}, h('span', { class: 'chip' }, t('Expiring soon'))))); };
    screen([h('div', { class: 'what' }, h('div', {}, h('b', { 'data-raw': '' }, d.name))), h('p', { class: 'q', id: 'q' }, t('Which batch?')), good.map(x => card(x)), old.map(x => card(x, true))], [['Back', cart, 'back']]);
  }

  /* ---- a temporary item: MRP, quantity, discount; the rate and the value come by themselves ---- */
  function write(d, i) {
    const old = d && d.hand ? d : null, v = Object.assign({ name: '', batch: '', exp: '', mrp: '', qty: '', disc: '', unit: 'pack', per: '' }, old ? { name: old.name, batch: old.hand.batch, exp: Stock.showExp(old.hand.exp), mrp: old.hand.mrp, disc: old.hand.disc || '', qty: old.qty, unit: old.unit, per: Stock.per(old.hand) || '' } : d && { name: d.name, qty: +d.qty > 0 ? d.qty : 1 }), box = {}, inp = {}, foot = h('dl', { class: 'rv', id: 'rowsum' }), tabs = h('div', { class: 'f w6' }), tip = h('p', { class: 'later tip', id: 'strip' }), offs = h('div', { class: 'f w6 offs' }), show = (el, k) => el.replaceChildren(...[].concat(k).filter(Boolean));
    const read = () => { const c = k => String(v[k]).replace(/,/g, '').trim(), money = /^\d+(\.\d{1,2})?$/.test(c('mrp')) && +c('mrp') > 0, whole = k => /^\d{1,5}$/.test(c(k)) && +c(k) > 0, e = c('exp') ? Stock.readExp(c('exp')) : '', bad = {}, dc = pct(c('disc')); if (!/[a-z]{2}/i.test(v.name)) bad.name = 'Fill this first'; if (e === null) bad.exp = 'Write the expiry as MM/YYYY'; else if (e && Stock.state(e) === 'expired') bad.exp = 'Expired medicine cannot be sold'; if (!money) bad.mrp = 'Fill this first'; if (!whole('qty')) bad.qty = 'Fill this first'; if (!(dc >= 0 && dc <= TOP)) bad.disc = 'Discount is from 0 to 20%'; if (v.unit === 'loose' && !whole('per')) bad.per = 'Fill this first'; const p = v.unit === 'loose' ? +c('per') : 1, rate = money && !bad.disc ? +c('mrp') * (1 - dc / 100) : 0; return { bad, exp: e, mrp: +c('mrp'), qty: +c('qty'), disc: dc, per: p, rate, sum: rate && whole('qty') && !bad.per ? rate / p * +c('qty') : 0 }; };
    const chips = () => show(offs, offTaps(v.disc, k => { v.disc = inp.disc.value = k || ''; box.disc.classList.remove('bad'); paint(); }));
    const paint = () => { const r = read(); chips(); show(foot, [h('div', {}, h('dt', {}, t('Rate')), h('dd', {}, rs(Math.round(r.rate * 100) / 100))), h('div', {}, h('dt', {}, t('Amount')), h('dd', {}, rs(Math.round(r.sum * 100) / 100)))]); };
    const f = (k, label, w, props) => { inp[k] = h('input', Object.assign({ id: 'w' + k, autocomplete: 'off', type: 'text' }, props)); inp[k].value = v[k]; inp[k].addEventListener('input', () => { v[k] = k === 'name' || k === 'batch' ? inp[k].value : Say.digits(inp[k].value); box[k].classList.remove('bad'); paint(); }); return (box[k] = h('div', { class: 'f ' + w }, h('label', { for: 'w' + k }, t(label)), inp[k])); };
    /* a name from our own medicine list: its MRP and pack are filled as a start, until he changes them. Batch and expiry stay his */
    let from = old && old.hand.list ? Stock.price(old.name) : null; const start = () => { const p = Stock.price(v.name), empty = !String(v.mrp).trim() || from; if (from && (!p || p.mrp !== from.mrp)) { if (+v.mrp === from.mrp) { v.mrp = ''; v.per = ''; } from = null; } if (p && empty && !String(v.mrp).trim()) { from = p; v.mrp = p.mrp; v.per = Stock.per(p) || ''; } ['mrp', 'per'].forEach(k => { if (inp[k]) inp[k].value = v[k]; }); hint(); }, hint = () => { const on = from && +v.mrp === from.mrp; tip.hidden = !on; show(tip, on ? [h('span', { 'data-raw': '' }, from.pack), ' · ' + t('Check MRP on the strip')] : []); };
    const per = f('per', 'Tablets in one strip', 'w6', { inputmode: 'numeric', maxlength: 3 }), unit = () => { show(tabs, [App.choice([['pack', 'Strips or packs'], ['loose', 'Tablets']], v.unit, u => { v.unit = u; unit(); paint(); })]); per.hidden = v.unit !== 'loose'; };
    const card = h('section', { class: 'card', id: 'handcard' }, f('name', 'Medicine', 'w6', { autocapitalize: 'words' }), f('mrp', 'MRP ₹ of one', '', { inputmode: 'decimal' }), f('qty', 'Quantity', '', { inputmode: 'numeric', maxlength: 5 }), tip, tabs, per, f('disc', 'Discount %', 'w2', { inputmode: 'decimal', maxlength: 5, placeholder: '0' }), offs, foot, h('p', { class: 'f w6 later' }, t('Batch and expiry can be filled later')), f('batch', 'Batch', '', { autocapitalize: 'characters' }), f('exp', 'Expiry', '', { inputmode: 'numeric', placeholder: 'MM/YYYY', maxlength: 7 }));
    offs.className = 'f w4 offs'; foot.className = 'rv w6';
    inp.exp.addEventListener('input', e => { if (/^\d\d$/.test(inp.exp.value) && !/delete/i.test(e.inputType || '')) v.exp = inp.exp.value += '/'; });
    const save = () => {
      const r = read(), k = ['name', 'mrp', 'qty', 'per', 'disc', 'batch', 'exp'].filter(q => r.bad[q]); Object.keys(box).forEach(q => box[q].classList.toggle('bad', !!r.bad[q])); if (k.length) { inp[k[0]].focus(); toast(r.bad[k[0]]); return; }
      const o = Object.assign(Stock.blank(), { name: v.name.trim(), strength: '', qty: r.qty, unit: v.unit, amount: '', hand: { batch: v.batch.trim().toUpperCase(), exp: r.exp, mrp: r.mrp, disc: r.disc, pack: v.unit === 'loose' ? r.per + ' tablets' : from && r.mrp === from.mrp ? from.pack : '', ...(from && r.mrp === from.mrp ? { list: true } : {}) } }), l = mine().slice(); if (old) l[i] = o; else l.push(o); keep(l); next();
    };
    inp.mrp.addEventListener('input', hint); inp.name.addEventListener('input', start); if (old) hint(); else start();
    unit(); paint(); card.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); const l = [...card.querySelectorAll('input')].filter(q => q.offsetParent), nx = l[l.indexOf(e.target) + 1]; nx && !String(nx.value).trim() ? nx.focus() : save(); } });
    screen([h('div', { class: 'count' }, h('span', {}, t('Temporary bill'))), card], [['Back', next, 'back'], old && ['Remove', () => drop(i), 'rowoff']], [old ? 'Done' : 'Put it on the bill', save, 'handok']); if (!old) { const g = v.name ? (from ? inp.qty : inp.mrp) : inp.name; g.focus({ preventScroll: true }); if (from) g.select(); }
    /* the bottom box and the mic fill the first empty box */
    form = s => { const k = ['name', 'mrp', 'qty', 'per', 'disc', 'batch', 'exp'].filter(q => inp[q].offsetParent && !String(v[q]).trim())[0]; if (!k) return; inp[k].value = s; inp[k].dispatchEvent(new Event('input')); inp[k].blur(); };
  }

  /* ---- what he sent, said or photographed: one sure match is taken, otherwise he chooses ---- */
  const next = () => { const d = queue.shift(); d ? find(d) : cart(); };
  function find(d) {
    const l = bought(d.name), sure = l.filter(b => n(b[0].name) === n(d.name)); if (only !== 'temp' && (l.length === 1 || sure.length === 1)) { howMany((sure[0] || l[0])[0], d.qty); return; }
    const g = live(d.name, d.qty); screen([h('p', { class: 'q', id: 'q' }, t('Which medicine?')), g.map(x => [h('div', { class: 'count' }, h('span', {}, t(x.head))), x.rows.map(r => h('button', { class: 'item', id: r.id, onclick: r.go }, h('span', {}, h('b', { 'data-raw': '' }, r.name), h('small', { 'data-raw': '' }, r.sub))))])], [['Back', next, 'back']]);
  }

  /* a photo of a prescription, strip or list: only the names (and how many) are taken from it */
  async function take(files) {
    App.hold();
    screen([h('div', { class: 'say', id: 'reading' }, t('Reading photo'))], [['Back', cart, 'back']]); await App.meds(); const o = [];
    for (const f of files.slice(0, 5)) { try { const r = await Reader.read(f, () => { }, () => false); (r.pages || [r]).forEach(p => Sale.fromPhoto(p).forEach(d => { if (d.name && !o.some(q => n(q.name) === n(d.name))) o.push(d); })); } catch (e) { } if (!$('reading')) return; }
    if (!o.length) { cart(); toast('Could not read this photo. Type it here.'); return; } queue = o; next();
  }
  /* a quick bill becomes a proper one: what is in stock goes to the first part, the rest is temporary. The money he took stays as the amount, if it is not above the MRP */
  App.makeFrom = q => {
    if (mine().length) { toast('Finish the unsaved list first'); return; } const l = [];
    q.lines.forEach(x => { const s = Stock.list().filter(y => n(y.name) === n(x.name))[0], b = s ? Sale.batches({ name: s.name, strength: s.strength }, '') : [], base = { name: b.length ? s.name : x.name, strength: b.length ? s.strength || '' : '', qty: x.qty, unit: 'pack', amount: '' }, d = Object.assign(Stock.blank(), base, { mk: true }), p = b.length ? Sale.plan(l.concat(d)).pop() : null; if (p && !p.short) { if (p.cap === null || x.amount <= p.cap) { d.amount = x.amount; d.own = true; } l.push(d); } else l.push(Object.assign(Stock.blank(), base, { hand: { batch: '', exp: '', mrp: Math.round(x.amount / x.qty * 100) / 100, disc: 0, pack: '' } })); });
    hd = {}; keep(l); me.held.meta.quick = q.id; App.go('mkb');
  };
  const me = Object.assign({}, App.billPart, { key: 'mkb', title: 'Make bill', also: undefined, color: 'mint', ask: 'Type medicine', take, files: true, samples: undefined, last: undefined, blankHead: Object.assign({ code: '' }, Bill.HEAD), head: [['code', 'Patient code', 'text'], ...App.billPart.head.filter(k => k[0] !== 'disc')],
    readHead: () => Object.assign({ ask: {} }, me.blankHead), done: r => { hd = {}; App.billPart.done(r); },
    /* home of this function is the sheet itself */
    options: () => { queueMicrotask(() => { if (!$('main').childElementCount && document.body.classList.contains('work') && App.where()[1] === 'Make bill') { App.meds(); cart(); } }); return []; },
    live: s => (form && ($('handcard') || $('qcard')) ? [] : live(s)), sheet: (l, m) => sheet(l, change, m),
    words: s => { if (form && ($('handcard') || $('qcard'))) { form(s); return; } App.hold(); const l = Sale.fromText(s).filter(d => d.name); if (!l.length) { toast('Type the medicine name'); return; } if (l.length === 1 && bought(s).length) l[0] = Object.assign(l[0], bought(s).some(b => n(b[0].name) === n(s)) ? { name: s, qty: '' } : {}); queue = l; next(); } });
  App.part(me, { 'Make bill': 'బిల్లు చేయండి', 'Phone, GST number': 'ఫోన్, GST నంబర్', 'Discount is from 0 to 20%': 'తగ్గింపు 0 నుంచి 20% వరకు', 'Which batch?': 'ఏ బ్యాచ్?', 'Add sample purchase bills': 'నమూనా కొనుగోలు బిల్లులు చేర్చండి', '2 sample purchase bills added': '2 నమూనా కొనుగోలు బిల్లులు చేర్చాను', 'No batch number': 'బ్యాచ్ నంబర్ లేదు', Left: 'మిగిలినవి',
    'From purchase bills': 'కొనుగోలు బిల్లు మందులు', 'Temporary bill': 'తాత్కాలిక బిల్లు', 'Type the product name': 'మందు పేరు టైప్ చేయండి', 'Type letters: asc, dolo': 'అక్షరాలు టైప్ చేయండి: asc, dolo', 'Type letters: diz': 'అక్షరాలు టైప్ చేయండి: diz', 'Patient code': 'రోగి కోడ్', 'Patient name': 'రోగి పేరు', 'Not in the list. Use this name': 'జాబితాలో లేదు. ఈ పేరే రాయండి', 'Not in purchase bills. Put it on the temporary bill': 'కొనుగోలు బిల్లుల్లో లేదు. తాత్కాలిక బిల్లులో పెట్టండి', 'Expiry not filled yet': 'గడువు ఇంకా రాయలేదు', 'Batch not filled yet': 'బ్యాచ్ ఇంకా రాయలేదు', 'Batch and expiry not filled yet': 'బ్యాచ్, గడువు ఇంకా రాయలేదు', 'Batch and expiry can be filled later': 'బ్యాచ్, గడువు తర్వాత కూడా రాయవచ్చు', 'Change batch': 'బ్యాచ్ మార్చండి', 'Check MRP on the strip': 'స్ట్రిప్‌పై MRP చూడండి', 'Tablets in one strip': 'ఒక స్ట్రిప్‌లో ఎన్ని మాత్రలు', 'Strips or packs': 'స్ట్రిప్ / ప్యాక్', 'MRP ₹ of one': 'ఒకదాని MRP ₹', 'Write the expiry as MM/YYYY': 'గడువును నెల/సంవత్సరం గా రాయండి', 'Put it on the bill': 'బిల్లులో చేర్చండి', 'Written by hand. Stock does not change': 'తాత్కాలిక బిల్లు. స్టాక్ మారదు', 'Is any of these a special drug?': 'వీటిలో ప్రత్యేక మందు ఉందా?' });
}
