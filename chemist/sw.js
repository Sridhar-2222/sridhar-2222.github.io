/* Opens the app without internet. With internet the newest files are always taken first; the big photo-reading files are kept once loaded. */
const NAME = 'chemist-202612221316', FILES = ["./", "distributor.html", "manifest.json", "distributor.json", "icon-192.png", "icon-512.png", "app.css", "meds.js", "guide.js", "stock.js", "say.js", "gst.js", "shortage.js", "purchase.js", "sale.js", "marks.js", "bill.js", "reg.js", "acc.js", "orders.js", "back.js", "dist.js", "books.js", "erp.js", "print.js", "wire.js", "desk.js", "trade.js", "paper.js", "reader.js", "voice.js", "shell.js", "part-stock.js", "part-shortage.js", "part-purchase.js", "part-sale.js", "part-back.js", "part-review.js", "part-gst.js", "part-bill.js", "part-reg.js", "part-books.js", "part-acc.js", "part-orders.js", "part-pc.js", "part-erp.js", "part-print.js", "part-desk.js", "part-clear.js", "part-bank.js", "menu.js", "hindi.js", "urdu.js", "part-dist.js", "part-app.js"];
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(n => n.startsWith('chemist-') && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || /\.(apk|exe)$/.test(u.pathname)) return;
  const keep = r => { if (r.ok) { const c = r.clone(); caches.open(NAME).then(x => x.put(e.request, c)); } return r; };
  if (/\/(ocr|pdf|samples)\//.test(u.pathname)) e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(keep)));
  else e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(keep).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('./') : Response.error()))));
});
