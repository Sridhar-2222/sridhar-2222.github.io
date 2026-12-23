/* The buttons on top of the chemist's page (owner, 22 Dec 2026, 3:30 PM: stock bought, stock sold, stock in hand).
   Change the words here and in hindi.js only. list = the functions inside, main = where typing or a photo goes when no function is chosen yet. */
App.groups([
  { key: 'g-pat', emo: '🧑', title: 'Patients', head: 'Total health, not just treatment', main: 'fam', list: ['fam', 'g-med', 'athome', 'sos'], hid: true, cards: true }, /* owner, 22 Dec 2026, 11:11 PM: picture cards; 23 Dec, 6:02 to 6:10 AM: this heading, and one large box in place of the medicine cards */
  { key: 'g-med', emo: '💊', title: 'Every help for your medicine and prescription', name: 'Medicine help', pics: ['🛡️', '⏰', '🔍', '📷'], main: 'forpt', list: ['safe', 'pat', 'want', 'forpt'], hid: true, cards: true, up: 'g-pat' },
  { key: 'g-buy', emo: '🛒', title: 'Bought', head: 'Nice purchase', main: 'buy', flow: ['short', 'order', 'many', 'buy', 'nosup'], list: ['short', 'order', 'many', 'buy', 'nosup', 'clr', 'dback'] }, /* flow = the steps, joined by arrows (owner, 23 Dec 2026, 7:16 to 7:25 AM) */,
  { key: 'g-sold', emo: '💰', title: 'Sold', main: 'bill', list: ['mkb', 'bill', 'sale', 'cret'] },
  { key: 'g-shop', emo: '📦', title: 'In shop', main: 'stock', list: ['stock', 'xl', 'exp', 'slow', 'bell'] },
  { key: 'g-acc', emo: '📒', title: 'Accounts and GST', name: 'Accounts', box: 'Mobile computer: your mobile with the efficiency of a computer', main: 'acc', list: ['acc', 'gst', 'erp'], hid: true, note: 'Added only from your own saved bills' }, /* its own box on the front page; inside, one heading and one long box (owner, 23 Dec, 7:40 and 7:47 AM: "click accounts ... long box showing accounts, GST and ERP in one box, and down the description") */
  { key: 'g-all', emo: '🔲', title: 'All', main: 'stock', list: ['reqs', 'bank', 'acc', 'gst', 'reg', 'prn', 'pc', 'erp', 'bell', 'apk'] }
]);
App.words({ 'Nice purchase': 'మంచి కొనుగోలు', 'Mobile computer: your mobile with the efficiency of a computer': 'మొబైల్ కంప్యూటర్: కంప్యూటర్ సామర్థ్యంతో మీ మొబైల్', 'GST billing': 'GST బిల్లింగ్', Bought: 'కొన్నవి', Sold: 'అమ్మినవి', 'In shop': 'ఉన్నవి', All: 'అన్నీ' });
