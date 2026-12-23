/* Function 2: Shortage Book */
{
  const { h, t } = App;
  App.part({
    key: 'short', plus: true, /* the + list is open at once: owner's note, 22 Dec 2026 */ title: 'Shortage list', also: 'Shortage', color: 'peach', saveLabel: 'Save shortage', listLabel: 'See shortage', qtyLabel: 'Needed',
    fields: ['name', 'strength', 'qty'], need: ['qty'], steps: ['name', 'qty'], asks: { qty: 'How many are needed?' },
    after: r => (r.news || []).map(x => x.name + ': ' + x.was + ' → ' + x.now), items: q => Shortage.list(q), get: Shortage.get, check: Shortage.check, save: Shortage.save, update: Shortage.update, remove: Shortage.remove,
    fromText: Shortage.fromText, fromPhoto: Shortage.fromPhoto,
    whole: (d, n) => !d.ask.name && (n < 2 || d.qty !== ''),
    row: x => ({ n: String(x.qty), lines: [[x.strength, t('In stock') + ' ' + Shortage.inStock(x)].filter(Boolean).join(' · ')] }),
    foot(d, editing) { if (!d.name) return null; const x = !editing && Shortage.same(d); return [h('span', {}, t('In stock') + ': ' + Shortage.inStock(d) + (x ? ' · ' + t('On the list') + ': ' + x.qty : ''))]; }
  }, { 'How many are needed?': 'ఎన్ని కావాలి?', 'See shortage': 'కొరత చూడండి', Shortage: 'కొరత', 'Shortage list': 'కొరత జాబితా', 'Save shortage': 'కొరత సేవ్', Needed: 'ఎన్ని కావాలి', 'On the list': 'జాబితాలో' });
}
