/* The web link only: an app left open on the phone, or opened by its icon, takes a new version by itself (22 Dec 2026: the owner kept seeing an old screen).
   Only the app's own files change. The shop's data, an unsaved list and the photos of a pile stay on the phone as they are. */
(() => {
  if (!('serviceWorker' in navigator)) return; const sw = navigator.serviceWorker, had = !!sw.controller; let fresh = false, asked = 0, reg = null;
  /* only from the front page or an empty screen, never while he types, checks a list or reads bills */
  const free = () => { const m = document.getElementById('main'), s = document.getElementById('say'); return m && !m.childElementCount && !(s && s.value) && document.activeElement === document.body && !(window.Pile && Pile.busy); };
  const go = async () => { if (!fresh || !free()) return; fresh = false; if (window.Keep && Keep.flush) await Keep.flush(); location.reload(); };
  /* a page opened from the internet is the newest already; then nothing is loaded again */
  sw.addEventListener('controllerchange', async () => { if (!had) return; let same = false; try { same = (await caches.keys()).filter(k => /^chemist-\d+$/.test(k)).sort().pop() === 'chemist-' + window.BUILD; } catch (e) { } if (!same) { fresh = true; go(); } });
  const look = () => { if (reg && navigator.onLine !== false && Date.now() - asked > 6e4) { asked = Date.now(); reg.update().catch(() => { }); } };
  sw.register('sw.js', { updateViaCache: 'none' }).then(r => { reg = r; asked = Date.now(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { look(); go(); } }); addEventListener('focus', look); setInterval(() => { look(); go(); }, 6e5); setInterval(go, 5000);
})();
