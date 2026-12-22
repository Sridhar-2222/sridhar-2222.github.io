/* The buttons on top of the chemist's page (owner, 22 Dec 2026, 3:30 PM: stock bought, stock sold, stock in hand).
   Change the words here and in hindi.js only. list = the functions inside, main = where typing or a photo goes when no function is chosen yet. */
App.groups([
  { key: 'g-buy', emo: '🛒', title: 'Bought', main: 'buy', list: ['short', 'order', 'buy', 'clr', 'dback'] },
  { key: 'g-sold', emo: '💰', title: 'Sold', main: 'bill', list: ['bill', 'sale', 'cret'] },
  { key: 'g-shop', emo: '📦', title: 'In shop', main: 'stock', list: ['stock', 'exp', 'slow'] },
  { key: 'g-all', emo: '🔲', title: 'All', main: 'stock', list: ['bank', 'pat', 'acc', 'gst', 'reg', 'prn', 'pc', 'erp'] }
]);
App.words({ Bought: 'కొన్నవి', Sold: 'అమ్మినవి', 'In shop': 'ఉన్నవి', All: 'అన్నీ' });
