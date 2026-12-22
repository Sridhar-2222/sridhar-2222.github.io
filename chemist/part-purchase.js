/* Function 3: Purchase bill */
{
  const { h, t, rs, day } = App;
  /* a saved bill: read it, or correct it. The old values stay with the bill */
  const old = b => (b.was || []).slice().reverse().map(w => h('div', { class: 'item' }, h('span', {}, h('b', {}, t('Before')), h('small', {}, [w.who, w.no, day(w.date), w.lines.length + ' ' + t(w.lines.length === 1 ? 'medicine' : 'medicines')].filter(Boolean).join(' · ')), h('small', {}, [t('Changed') + ' ' + day(w.at.slice(0, 10)), w.why && t(w.why)].filter(Boolean).join(' · '))), h('span', { class: 'n small' }, rs(w.total))));
  const show = b => App.screen([me.view(b), old(b)], [App.see(), ['Change bill', () => fix(b), 'fixbill']]);
  App.WHY = { k: 'why', q: 'Why?', hint: 'Why?', picks: () => [['Typing mistake', 'Typing mistake', null, 'why1'], ['Distributor corrected it', 'Distributor corrected it', null, 'why2']], ok: v => /[^\s\d]{2}/.test(v) };
  function fix(b) { if (me.held) { App.toast('Finish the unsaved list first'); return; } App.ask(t('Change bill') + ' ' + b.no, [App.WHY], {}, v => App.go('buy', Purchase.toChange(b), { who: b.who, no: b.no, date: b.date, total: b.total, fix: b.id, why: v.why }), () => show(b)); }
  const me = {
    key: 'buy', title: 'Purchase', color: 'sky', saveLabel: 'Accept into stock', listLabel: 'See bills', after: r => rs(Purchase.get(r.ids[0]).total), unit: ['bill', 'bills'], samples: ['bill', 'bill.pdf'], accept: 'image/*,application/pdf', upLabel: 'Photo or PDF',
    fields: ['name', 'strength', 'pack', 'qty', 'free', 'rate', 'mrp', 'exp', 'batch'], skipLabel: 'Not on the bill', need: ['qty'], steps: ['name', 'pack', 'qty', 'rate', 'mrp', 'exp', 'batch'], asks: { qty: 'How many packs came?' },
    head: [['who', 'Distributor', 'text', 'w6'], ['no', 'Bill number', 'text'], ['date', 'Bill date', 'date'], ['total', 'Bill total ₹', 'money', 'w6']], headNeed: ['date', 'no'], blankHead: Purchase.HEAD, readHead: Purchase.head,
    items: q => Purchase.list(q), get: Purchase.get, check: Purchase.check, checkHead: Purchase.checkHead, save: Purchase.save,
    fromText: Stock.fromText, fromPhoto: Stock.fromPhoto,
    whole: (d, n) => !d.ask.name && d.exp && d.mrp !== '' && d.qty !== '' && d.rate !== '' && !d.ask.qty,
    open: b => show(b), saveText: m => (m && m.fix ? 'Save the change' : ''),
    warn: (list, m) => { if (Purchase.twice(m, list, m.fix)) return 'This bill is already saved'; const b = m.fix && Purchase.get(m.fix); return b && +m.total === b.total && Purchase.sum(list) !== Purchase.sum(b.lines) ? 'Check the bill total too' : ''; },
    sums: (list, m) => t('Items total') + ' ' + rs(Purchase.sum(list)),
    row: b => ({ name: b.who || t('Distributor'), n: rs(b.total), lines: [[b.no, day(b.date)].filter(Boolean).join(' · '), b.lines.length + ' ' + t(b.lines.length === 1 ? 'medicine' : 'medicines')] }),
    foot(d) {
      if (!d.name || d.ln != null) return null; const m = Purchase.match(d);
      return [h('span', {}, m.item ? t('In stock') + ': ' + m.from + ' → ' + m.to : m.known ? t('Other batch in stock') + ': ' + m.other : t('New medicine')), m.oldMrp !== null && h('span', { class: 'chip' }, t('Old MRP') + ' ' + rs(m.oldMrp))];
    },
    view: b => [h('section', { class: 'card plain' }, h('h2', {}, b.who || t('Distributor')), h('p', {}, [b.no, day(b.date)].filter(Boolean).join(' · ')), h('p', { class: 'sum' }, rs(b.total))),
      b.lines.map(l => h('div', { class: 'item' }, h('span', {}, h('b', {}, l.name), h('small', {}, [l.pack, l.batch, l.exp && t('Exp') + ' ' + Stock.showExp(l.exp)].filter(Boolean).join(' · ')), h('small', {}, [l.rate !== '' && t('Rate') + ' ' + rs(l.rate), l.mrp !== '' && 'MRP ' + rs(l.mrp)].filter(Boolean).join(' · ')), (l.rate === '' || !l.exp) && h('small', {}, l.rate === '' && h('span', { class: 'chip' }, t('Buying price pending')), ' ', !l.exp && h('span', { class: 'chip' }, t('No expiry')))), h('span', { class: 'n' }, l.qty + (l.free ? ' + ' + l.free : ''))))]
  };
  App.part(me, { 'Change bill': 'బిల్లు సరిచేయండి', 'Save the change': 'మార్పు సేవ్', Changed: 'మార్చారు', 'Typing mistake': 'రాయడంలో తప్పు', 'Distributor corrected it': 'డిస్ట్రిబ్యూటర్ సరిచేశారు', 'Finish the unsaved list first': 'ముందు సేవ్ చేయని జాబితా పూర్తి చేయండి', 'Check the bill total too': 'బిల్లు మొత్తం కూడా చూడండి', 'Some of this is already sold, so the name cannot change': 'ఇందులో కొన్ని అమ్మారు. పేరు మార్చలేరు', 'Some of this is already sold, so the pack cannot change': 'ఇందులో కొన్ని అమ్మారు. ప్యాక్ మార్చలేరు', 'More than this is already sold or gone from stock': 'ఇంతకన్నా ఎక్కువ ఇప్పటికే అమ్మారు', 'A medicine that is already sold cannot be left out': 'అమ్మిన మందును తీసేయలేరు', 'You have already paid more than this': 'ఇంతకన్నా ఎక్కువ ఇప్పటికే చెల్లించారు', 'How many packs came?': 'ఎన్ని ప్యాక్‌లు వచ్చాయి?', 'See bills': 'బిల్లులు చూడండి', Purchase: 'కొనుగోలు', 'Accept into stock': 'స్టాక్‌లో చేర్చండి', bill: 'బిల్లు', bills: 'బిల్లులు', 'Photo or PDF': 'ఫోటో లేదా PDF', Distributor: 'డిస్ట్రిబ్యూటర్', 'Bill number': 'బిల్లు నంబర్', 'Bill date': 'బిల్లు తేదీ', 'Bill total ₹': 'మొత్తం ₹', 'This bill is already saved': 'ఈ బిల్లు ఇప్పటికే సేవ్ అయింది', 'Not on the bill': 'బిల్లులో లేదు', 'Buying price pending': 'కొన్న ధర రాయాలి', 'Items total': 'మందుల మొత్తం', 'Other batch in stock': 'వేరే బ్యాచ్ స్టాక్‌లో', 'New medicine': 'కొత్త మందు', 'Old MRP': 'పాత MRP', Rate: 'కొన్న ధర', Free: 'ఉచితం' });
}
