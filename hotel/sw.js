// keeps the app's own files on the phone, so it opens without internet. Orders and bills are never kept here.
const V='hotel-billing-10', F=['./','index.html','style.css','config.js','qrcode.js','art.js','app.js','manifest.webmanifest','icon-192.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('hotel-billing-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{ const u=new URL(e.request.url); if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith(caches.open(V).then(async c=>{ const old=await c.match(e.request,{ignoreSearch:true}); const net=fetch(e.request).then(r=>{if(r.ok)c.put(e.request,r.clone());return r}); if(old){net.catch(()=>{});return old} return net })); });
