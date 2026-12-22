/* The buttons on top of the chemist's page (owner, 22 Dec 2026, 3:30 PM: stock bought, stock sold, stock in hand).
   Change the words here and in hindi.js only. list = the functions inside, main = where typing or a photo goes when no function is chosen yet. */
App.groups([
  { key: 'g-pat', emo: '🧑', title: 'Patients', main: 'fam', list: ['fam', 'safe', 'pat', 'want', 'forpt', 'athome', 'sos'], hid: true, cards: true }, /* owner, 22 Dec 2026, 11:11 PM: seven picture cards */
  { key: 'g-buy', emo: '🛒', title: 'Bought', main: 'buy', list: ['short', 'order', 'buy', 'many', 'clr', 'dback'] },
  { key: 'g-sold', emo: '💰', title: 'Sold', main: 'bill', list: ['bill', 'sale', 'cret'] },
  { key: 'g-shop', emo: '📦', title: 'In shop', main: 'stock', list: ['stock', 'xl', 'exp', 'slow', 'bell'] },
  { key: 'g-acc', emo: '🖥️', title: 'Accounts and GST', main: 'acc', list: ['acc', 'gst', 'erp', 'pc'], hid: true, note: 'Added only from your own saved bills' }, /* its own box on the front page */
  { key: 'g-pc', emo: '🖥️', title: 'Desktop', main: 'pc', list: ['prn', 'pc', 'apk'], hid: true },
  { key: 'g-all', emo: '🔲', title: 'All', main: 'stock', list: ['reqs', 'bank', 'acc', 'gst', 'reg', 'prn', 'pc', 'erp', 'bell'] }
]);
App.words({ Bought: 'కొన్నవి', Sold: 'అమ్మినవి', 'In shop': 'ఉన్నవి', All: 'అన్నీ' });
