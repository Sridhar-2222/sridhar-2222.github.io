/* Newest files first; the kept copy opens when there is no internet. Touches only its own store. */
const NAME = 'healthmart-202612260710', FILES = ["./","app.js","bank.js","bank.json","care-pages.js","care.js","data.js","family-pages.js","family.js","icon-192.png","icon-512.png","icon-mask.png","install.js","manifest.json","pen.js","rules.js","store.js","style.css","voice.js","whatsapp.js","words.js"];
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(n => n.startsWith('healthmart-') && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const keep = r => { if (r.ok) { const c = r.clone(); caches.open(NAME).then(x => x.put(e.request, c)); } return r; };
  const old = () => caches.open(NAME).then(c => c.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? c.match('./') : undefined)));
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(keep).catch(() => old().then(r => r || Response.error())));
});
