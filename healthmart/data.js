/* Made-up shops, distributors, people, stock, rates and bills. Brand names, contents and MRP come from "Substitutes list 4" of 24 Dec 2026 (only prices marked checked there, no brand with a ban mark).
   Surgical, baby food and other products are plain names with made-up MRP. rx = Schedule H in the Drug Bank. rel = release type. */
(function (root) {
const med = (id, name, company, salts, strength, rel, units, mrp, rx) => ({ id, type: 'med', name, company, salts, strength, form: 'Tablet', rel, units, pack: units + ' tablets', mrp, rx: !!rx });
const inj = (id, name, company, salts, strength, mrp, keep) => ({ id, type: 'crit', name, company, salts, strength, form: 'Injection', rel: '', units: 1, pack: '1 injection', mrp, rx: true, detail: keep || '' });
const other = (id, type, name, pack, mrp, detail) => ({ id, type, name, company: '', pack, mrp, detail: detail || '' });
const PRODUCTS = [
  med('m1', 'Dolo 650', 'Micro Labs', 'Paracetamol', '650 mg', '', 15, 32.28),
  med('m2', 'Calpol 650', 'GSK', 'Paracetamol', '650 mg', '', 15, 32.28),
  med('m3', 'Paracip 650', 'Cipla', 'Paracetamol', '650 mg', '', 10, 21.10),
  med('m4', 'PUC 650', 'Alkem', 'Paracetamol', '650 mg', '', 10, 17.25),
  med('m5', 'Telma 40', 'Glenmark', 'Telmisartan', '40 mg', '', 15, 108.36, 1),
  med('m6', 'Telmikind 40', 'Mankind', 'Telmisartan', '40 mg', '', 15, 62.27, 1),
  med('m7', 'Cresar 40', 'Cipla', 'Telmisartan', '40 mg', '', 15, 97, 1),
  med('m8', 'Telsar 40', 'Torrent', 'Telmisartan', '40 mg', '', 15, 113.56, 1),
  med('m9', 'Amlokind 5', 'Mankind', 'Amlodipine', '5 mg', '', 10, 13.27, 1),
  med('m10', 'Stamlo 5', "Dr Reddy's", 'Amlodipine', '5 mg', '', 30, 71.65, 1),
  med('m11', 'Amlip 5', 'Cipla', 'Amlodipine', '5 mg', '', 10, 26.83, 1),
  med('m12', 'Atorva 10', 'Zydus', 'Atorvastatin', '10 mg', '', 15, 79.63, 1),
  med('m13', 'Storvas 10', 'Sun Pharma', 'Atorvastatin', '10 mg', '', 15, 80.14, 1),
  med('m14', 'Lipikind 10', 'Mankind', 'Atorvastatin', '10 mg', '', 15, 44.20, 1),
  med('m15', 'Azithral 500', 'Alembic', 'Azithromycin', '500 mg', '', 5, 126.74, 1),
  med('m16', 'Azee 500', 'Cipla', 'Azithromycin', '500 mg', '', 5, 126.71, 1),
  med('m17', 'Laz 500', 'Hetero', 'Azithromycin', '500 mg', '', 5, 114.30, 1),
  med('m18', 'Glycomet 500 SR', 'USV', 'Metformin', '500 mg', 'SR', 20, 43.01),
  med('m19', 'Bigomet SR 500', 'Aristo', 'Metformin', '500 mg', 'SR', 10, 15.88),
  med('m20', 'Xmet SR', 'Glenmark', 'Metformin', '500 mg', 'SR', 15, 30.30),
  med('m21', 'Okacet', 'Cipla', 'Cetirizine', '10 mg', '', 10, 20.16, 1),
  med('m22', 'Zyncet', 'Torrent', 'Cetirizine', '10 mg', '', 10, 18.35, 1),
  inj('i1', 'Meronem 1 g', 'Pfizer', 'Meropenem', '1 g', 1017.71),
  inj('i2', 'Merocrit 1 g', 'Cipla', 'Meropenem', '1 g', 917.56),
  inj('i3', 'Meromac 1 g', 'Macleods', 'Meropenem', '1 g', 841.21),
  inj('i4', 'Merosure 1 g', 'Alkem', 'Meropenem', '1 g', 978.66),
  inj('i5', 'Piptaz 4.5 g', 'Alkem', 'Piperacillin + Tazobactam', '4 g + 0.5 g', 420.50),
  inj('i6', 'Lupenox 40 mg', 'Lupin', 'Enoxaparin sodium', '40 mg/0.4 ml', 470.25),
  inj('i7', 'Parihep 40 mg', 'Abbott', 'Enoxaparin sodium', '40 mg/0.4 ml', 478.51),
  inj('i8', 'Oframax 1 g', 'Sun Pharma', 'Ceftriaxone', '1 g', 46.90),
  other('s5', 'sur', 'IV set', '1 piece', 60, 'With air vent'),
  other('s6', 'sur', 'Oxygen mask', '1 piece', 120, 'Adult'),
  other('s1', 'sur', 'Syringe 5 ml', 'Box of 100', 650, 'With needle'),
  other('s2', 'sur', 'Surgical gloves', '1 pair', 45, 'Size 7'),
  other('s3', 'sur', 'Cotton roll', '500 g', 180, 'Absorbent'),
  other('s4', 'sur', 'Crepe bandage', '1 roll', 160, '10 cm'),
  other('b1', 'baby', 'Baby cereal, wheat', '300 g', 260, 'From 6 months'),
  other('b2', 'baby', 'Baby milk powder', '400 g', 450, 'Stage 1'),
  other('o1', 'oth', 'Herbal toothpaste', '100 g', 70),
  other('o2', 'oth', 'Hand wash', '200 ml', 99)
];
/* the sections of the trade door, and the product types in each */
const SECTIONS = { med: ['med'], sur: ['sur'], crit: ['crit'], con: ['baby', 'oth'] };
/* sells = sections. auto = answers by itself in this sample */
const DISTS = [
  { id: 'd1', name: 'Neem Tree Agencies', sells: ['med'] },
  { id: 'd2', name: 'Blue Kite Distributors', sells: ['med'], auto: 1 },
  { id: 'd3', name: 'White Lotus Surgicals', sells: ['sur'] },
  { id: 'd4', name: 'Silver Bell Critical Care', sells: ['crit'] },
  { id: 'd5', name: 'Sunny Basket Traders', sells: ['con'] }
];
const SHOPS = [
  { id: 'c1', name: 'Mango Leaf Medicals', licence: 'SAMPLE-20B-0001', place: 'Sample Street 1', phone: '00000 00001' },
  { id: 'c2', name: 'River Stone Pharmacy', licence: 'SAMPLE-20B-0002', place: 'Sample Street 2', phone: '00000 00002' },
  { id: 'c3', name: 'New Moon Medicals', licence: 'SAMPLE-20B-0003', place: 'Sample Street 3', phone: '00000 00003' }
];
/* q packs, rate without GST, offer "10 + 1" */
const STOCK = {
  d1: { m1: [60, 22.4, '10 + 1'], m2: [25, 22.9], m4: [40, 11.9, '10 + 2'], m5: [0, 76.5], m6: [6, 43.8], m7: [18, 68.9], m9: [80, 9.3], m10: [12, 50.4], m12: [30, 56.2], m14: [4, 31.1], m15: [20, 89.4], m17: [0, 80.6], m18: [45, 30.3], m21: [35, 14.2, '10 + 1'] },
  d2: { m1: [15, 22.8], m3: [50, 14.8], m6: [30, 44.6], m8: [0, 80.1], m11: [22, 18.9], m13: [18, 56.6, '10 + 1'], m14: [26, 31.4], m16: [8, 89.1], m19: [40, 11.1], m20: [5, 21.3], m22: [28, 12.9] },
  d3: { s1: [40, 405, '10 + 1'], s2: [150, 27], s3: [9, 121], s4: [35, 98], s5: [80, 31], s6: [0, 64] },
  d4: { i1: [6, 812], i2: [24, 730], i4: [12, 775, '10 + 1'], i5: [18, 331], i6: [0, 372], i7: [10, 379], i8: [60, 35.5] },
  d5: { b1: [10, 224], b2: [12, 396], o1: [30, 49, '10 + 1'], o2: [24, 68] }
};
/* What the maker's Sample list button puts in: the same column names as the company upload page, plus Stock and Offer */
const LISTS = {
  med: [['Brand', 'Salts', 'Strength', 'Form', 'Pack', 'Rate', 'MRP', 'Company', 'Stock', 'Offer'],
    ['Telma 40', 'Telmisartan', '40 mg', 'Tablet', '15 tablets', '76.50', '108.36', 'Glenmark', '30', '10 + 1'],
    ['Laz 500', 'Azithromycin', '500 mg', 'Tablet', '5 tablets', '80.60', '114.30', 'Hetero', '25', ''],
    ['Zyncet', 'Cetirizine', '10 mg', 'Tablet', '10 tablets', '12.80', '18.35', 'Torrent', '50', ''],
    ['Sampledol 500', 'Paracetamol', '500 mg', 'Tablet', '10 tablets', '6.00', '10.00', 'Sample company', '40', ''],
    ['Atorva 10', 'Atorvastatin', '10 mg', 'Tablet', '15 tablets', '97.00', '79.63', 'Zydus', '20', '']],
  sur: [['Product', 'Size', 'Type', 'Pack', 'Rate', 'MRP', 'Company', 'Stock', 'Offer'],
    ['Syringe 5 ml', '5 ml', 'With needle', 'Box of 100', '415', '650', '', '20', ''],
    ['Surgical gloves', 'Size 7', 'Latex', '1 pair', '28', '45', '', '200', '10 + 1'],
    ['Face mask', 'Adult', '3 layer', 'Box of 50', '110', '200', '', '60', '10 + 2']],
  crit: [['Brand', 'Salts', 'Strength', 'Form', 'Pack', 'Rate', 'MRP', 'Company', 'Storage', 'Stock', 'Offer'],
    ['Meromac 1 g', 'Meropenem', '1 g', 'Injection', '1 injection', '668', '841.21', 'Macleods', 'Below 25 C', '20', ''],
    ['Lupenox 40 mg', 'Enoxaparin sodium', '40 mg/0.4 ml', 'Injection', '1 injection', '372', '470.25', 'Lupin', 'Below 25 C', '15', '10 + 1'],
    ['Samplecillin 1 g', 'Sample medicine', '1 g', 'Injection', '1 injection', '90', '140', 'Sample company', 'Cold, 2 to 8 C', '10', '']],
  con: [['Product', 'Type', 'Pack', 'Rate', 'MRP', 'Company', 'Stock', 'Offer'],
    ['Baby cereal, wheat', 'Baby food', '300 g', '220', '260', '', '24', '10 + 1'],
    ['Baby cereal, rice', 'Baby food', '300 g', '215', '255', '', '18', ''],
    ['Hand wash', 'Liquid', '200 ml', '66', '99', '', '40', '10 + 1'],
    ['Face cream', 'Beauty', '50 g', '84', '120', '', '15', ''],
    ['Herbal hair oil', 'Herbal', '100 ml', '92', '130', '', '20', '']]
};
/* what the other two shops keep: names only */
const SHELVES = { c2: ['m1', 'm3', 'm6', 'm13', 'm18', 's2', 's4', 'b2', 'o1'], c3: ['m4', 'm9', 'm22', 's3', 'o2'] };
/* services a chemist can show to the shop's own patients */
const SERVICES = [['refill', '⏰', 'Refill reminder'], ['doubt', '💬', 'Ask the pharmacist'], ['home', '🛵', 'Home delivery'], ['bp', '🩺', 'BP check'], ['sugar', '🩸', 'Sugar check'], ['order', '📦', 'Medicines on order'], ['aid', '🩹', 'Surgical items'], ['baby', '🍼', 'Baby products']];
const api = { SHELVES, SERVICES, PRODUCTS, DISTS, SHOPS, STOCK, LISTS, SECTIONS };
if (typeof module !== 'undefined') module.exports = api; else root.DATA = api;
})(this);
