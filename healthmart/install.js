/* Public copy only: works without internet once opened, and the "Put on my phone" box */
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); self.HM_ASK = e; });
self.HM_PUT = async () => { const a = self.HM_ASK; if (!a) return false; self.HM_ASK = null; a.prompt(); await a.userChoice; return true; };
self.HM_IN = () => matchMedia('(display-mode: standalone)').matches;
