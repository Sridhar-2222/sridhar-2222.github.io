/* Medicine information, its four boxes: New products, Medicine of the day, Critical care, Costly and rare (owner, 23 Dec 2026, 7:31 and 7:34 AM: "update your shop, add new products", "train your staff, take daily information", "critical care, costly medicine, rare medicine list, and take help when prescription comes"). Rules in fresh.js, the medicine's own page in part-bank.js */
{
  const { h, t, day, screen, home, ask, toast, reply } = App, nothing = w => h('div', { class: 'say' }, t(w || 'Nothing here')), count = (w, n) => h('div', { class: 'count' }, h('span', {}, t(w) + (n == null ? '' : ' · ' + n)));
  const row = (b, small, n, tap) => h(tap ? 'button' : 'div', { class: 'item', onclick: tap }, h('span', {}, h('b', { 'data-raw': '' }, b), small.filter(Boolean).map(s => h('small', {}, s))), h('span', { class: 'n small' }, n || ''));
  const raw = w => h('span', { 'data-raw': '' }, w), chip = (w, c) => h('span', { class: 'chip' + (c || '') }, t(w)), known = name => Stock.known(name) && Stock.bank(name).filter(b => Stock.norm(b.name) === Stock.norm(name))[0];
  const RX = { yes: 'Prescription needed', no: 'No prescription needed' };

  /* ---- new products ---- */
  const newRow = (x, back) => row(x.name, [[x.own ? x.own.by : x.by].filter(Boolean).map(raw), chip(x.own ? 'Written by your shop' : 'Came for the first time', x.own ? '' : ' done')], day(x.date), () => newOne(x, back));
  function news() { const l = Fresh.news(); screen([count('New products', l.length), l.length ? l.map(x => newRow(x, news)) : nothing('A medicine that comes for the first time stands here by itself')], [['Back', home, 'back']], ['Add a new product', () => add('new', news), 'addnew']); }
  function newOne(x, back) {
    const o = x.own, m = known(x.name), dl = (k, v, r) => v && h('div', {}, h('dt', {}, t(k)), h('dd', r ? { 'data-raw': '' } : {}, v));
    screen([h('section', { class: 'card plain rec' }, h('h2', { 'data-raw': '' }, x.name), h('dl', {}, o ? [dl('Company', o.by, true), dl('What is it for?', o.what, true), dl('Prescription', o.rx && t(RX[o.rx]))] : dl('Last bought from', x.by, true), dl('Day', day(x.date)), dl('In stock', String(Shortage.inStock({ name: x.name }))))), o && h('p', { class: 'note' }, t('Written by your shop'))],
      [['Back', back, 'back'], o && ['Remove', () => { Fresh.drop(o.id); back(); toast('Removed', () => { Stock.undo(); back(); }); }, 'dropnew'], ['Add to shortage', () => { if (!Shortage.same({ name: x.name })) Shortage.save([Object.assign(Stock.blank(), { name: x.name, qty: 1 })]); toast('added to shortage'); }, 'toshort2']], m ? ['See details', () => App.bankOne(m, { go: () => newOne(x, back) }), 'seebank'] : null);
  }
  function add(kind, back) {
    const isNew = kind === 'new';
    ask(t(isNew ? 'New products' : TITLE[kind]), [{ k: 'name', q: 'Which medicine?', hint: 'Name and strength', ok: Fresh.text }, { k: 'by', q: isNew ? 'Which company?' : 'Where do you get it?', hint: isNew ? 'Company' : 'Supplier', may: true }, isNew && { k: 'rx', q: 'Is a prescription needed?', only: true, picks: () => [['yes', 'Yes', null, 'rx-yes'], ['no', 'No', null, 'rx-no'], ['', 'Not known', null, 'rx-none']] }, isNew && { k: 'what', q: 'What is it for?', hint: 'Read it from the pack or the leaflet', may: true }].filter(Boolean), {}, v => { const r = Fresh.add(kind, v); back(); r.ok ? toast('Saved', () => { Stock.undo(); back(); }) : toast(r.why || 'Fill this first'); }, back);
  }
  /* found also when he types its name in Medicine information */
  App.newRows = q => Fresh.own('new').filter(x => Stock.norm(x.name).includes(Stock.norm(q))).map(x => newRow({ own: x, name: x.name, date: x.date }, () => App.bankList(q)));

  /* ---- one medicine a day, for the staff ---- */
  function learn(i) {
    const s = Stock.ready() && Fresh.lesson(i), m = s && known(s.name); if (!m) { screen([nothing('Add stock first. Then one medicine is shown here every day.')], [['Back', home, 'back']]); return; }
    App.bankOne(m, { go: home, top: 'Medicine of the day', next: s.of > 1 ? ['Next medicine', () => learn(i + 1), 'nextmed'] : null });
  }

  /* ---- critical care, costly and rare ---- */
  const TITLE = { care: 'Critical care', costly: 'Costly and rare' };
  const have = l => { const seen = new Set(); return l.reduce((a, b) => { const k = Stock.norm(b.name); if (seen.has(k)) return a; seen.add(k); return a + Shortage.inStock({ name: b.name }); }, 0); };
  function rare(kind) {
    const l = Fresh.list(kind), mine = Fresh.own(kind), dear = kind === 'costly' ? Fresh.dear() : [], again = () => { const y = pos; rare(kind); scrollTo(0, y); }; let pos = 0; const to = f => () => { pos = scrollY; f(); };
    screen([mine.length > 0 && [count('Written by your shop', mine.length), mine.map(x => row(x.name, [x.by && raw(x.by)], '', to(() => mineOne(x, again))))], dear.length > 0 && [count('In your shop, MRP ₹1,000 or more', dear.length), dear.map(x => row(x.name, [t('In stock') + ' ' + Shortage.inStock({ name: x.name })], App.rs(x.mrp)))],
      count(TITLE[kind], l.length), !Stock.ready() && nothing('Medicine list did not open. Try again.'), l.map(x => { const k = have(x.list); return row(x.name, [x.list.length + ' ' + t(x.list.length === 1 ? 'brand' : 'brands'), k > 0 ? chip(t('In stock') + ' ' + k, ' done') : chip('Not in stock')], '', to(() => brands(x, again))); }), h('p', { class: 'note' }, t('Names only, not checked by a doctor. Give only what the prescription says.'))],
      [['Back', home, 'back'], ['Add medicine', () => add(kind, () => rare(kind)), 'addcare']], ['Order for a patient', () => App.rareNew(), 'forpatient']);
  }
  function brands(x, back) { screen([h('p', { class: 'q', id: 'q', 'data-raw': '' }, x.name), count('Brands', x.list.length), x.list.map(b => App.bankRow(b, { go: () => brands(x, back) }))], [['Back', back, 'back']], ['Order for a patient', () => App.rareNew(x.name), 'forpatient']); }
  function mineOne(x, back) { screen([h('p', { class: 'q', id: 'q', 'data-raw': '' }, x.name), x.by && h('div', { class: 'count' }, raw(x.by))], [['Back', back, 'back'], ['Remove', () => { Fresh.drop(x.id); back(); toast('Removed', () => { Stock.undo(); back(); }); }, 'dropnew']], ['Order for a patient', () => App.rareNew(x.name), 'forpatient']); }

  App.newOpts = () => [['New products', news, 'newprod'], ['Medicine of the day', () => App.meds().then(() => learn(0)), 'learn'], ['Critical care', () => App.meds().then(() => rare('care')), 'crit'], ['Costly and rare', () => App.meds().then(() => rare('costly')), 'costly']];
  App.words({ 'Update your shop, train your staff': 'మీ షాపును అప్‌డేట్ చేయండి, స్టాఫ్‌కు నేర్పండి', 'New products': 'కొత్త మందులు', 'Medicine of the day': 'ఈ రోజు మందు', 'Critical care': 'క్రిటికల్ కేర్', 'Costly and rare': 'ఖరీదైనవి, అరుదైనవి', 'Written by your shop': 'మీ షాపు రాసింది', 'Came for the first time': 'మొదటిసారి వచ్చింది', 'A medicine that comes for the first time stands here by itself': 'మొదటిసారి వచ్చిన మందు దానంతటదే ఇక్కడ కనిపిస్తుంది', 'Add a new product': 'కొత్త మందు చేర్చండి', 'No prescription needed': 'చీటీ అవసరం లేదు', 'What is it for?': 'ఇది దేనికి?', 'Which company?': 'ఏ కంపెనీ?', 'Where do you get it?': 'ఇది ఎక్కడ దొరుకుతుంది?', 'Is a prescription needed?': 'చీటీ కావాలా?', 'Not known': 'తెలియదు', 'Read it from the pack or the leaflet': 'ప్యాక్ మీద చూసి రాయండి', 'Already on this list': 'ఈ జాబితాలో ముందే ఉంది', 'See details': 'వివరాలు చూడండి', 'Next medicine': 'తర్వాతి మందు', 'Add stock first. Then one medicine is shown here every day.': 'ముందు స్టాక్ చేర్చండి. రోజుకు ఒక మందు ఇక్కడ కనిపిస్తుంది.', 'In your shop, MRP ₹1,000 or more': 'మీ షాపులో, MRP ₹1,000 లేదా ఎక్కువ', 'Not in stock': 'స్టాక్‌లో లేదు', brand: 'బ్రాండ్', brands: 'బ్రాండ్లు', Brands: 'బ్రాండ్లు', 'Names only, not checked by a doctor. Give only what the prescription says.': 'పేర్లు మాత్రమే, డాక్టర్ చెక్ చేయలేదు. చీటీలో ఉన్నదే ఇవ్వండి.', 'Order for a patient': 'రోగి కోసం ఆర్డర్' });
}
