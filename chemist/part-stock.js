/* Function 1: Stock Box */
{
  const { h, t, rs, choice, reply, listView, openDrafts, ways, see, undoSave } = App;
  const have = x => x.qty + (x.loose ? ' + ' + x.loose + ' ' + t('tablets') : '');
  App.part({
    key: 'stock', title: 'Stock Box', color: 'mint', saveLabel: 'Save to stock', listLabel: 'See stock',
    fields: ['name', 'strength', 'pack', 'qty', 'loose', 'mrp', 'exp', 'batch'], need: ['qty'], steps: ['name', 'strength', 'pack', 'qty', 'mrp', 'exp', 'batch'],
    items: q => Stock.list(q), get: Stock.get, check: (d, edit) => (edit ? Stock.check(d, true) : Object.assign(Stock.check(d), d.mrp === '' ? { mrp: true } : null)), save: Stock.save, update: Stock.update, remove: Stock.remove,
    fromText: Stock.fromText, fromPhoto: Stock.fromPhoto,
    whole: (d, n) => !d.ask.name && d.exp && d.mrp !== '' && (n < 2 || d.qty !== ''),
    draw: App.stockRow,
    more: () => [['Reset sample', () => { Stock.reset(); reply('Sample stock is back', [['Undo', undoSave, 'undo'], see()]); }]],
    /* only a name, no numbers: he is asking, so answer from stock */
    answer(d, said) {
      if (d.length !== 1 || ['qty', 'mrp', 'exp'].some(k => d[0][k] !== '')) return false;
      const q = Stock.list(said).length ? said : d[0].name; if (Stock.list(q).length) { listView(q, said); return true; }
      reply(d[0].name + ': ' + t('Not in stock'), [['Add to stock', () => openDrafts(d), 'add'], ...ways()], said); return true;
    },
    after: r => (r.ids.length === 1 ? t('In stock') + ': ' + have(Stock.get(r.ids[0])) : []),
    foot(d, editing, again) { const x = !editing && Stock.same(d); return x ? [h('span', {}, t('In stock') + ': ' + have(x)), choice([['add', 'Add'], ['set', 'New count']], d.how || 'add', v => { d.how = v; again(); })] : null; }
  }, { 'Loose tablets': 'విడి మాత్రలు', tablets: 'మాత్రలు', 'See stock': 'స్టాక్ చూడండి', 'Add to stock': 'స్టాక్‌లో చేర్చండి', 'Not in stock': 'స్టాక్‌లో లేదు' });
}
