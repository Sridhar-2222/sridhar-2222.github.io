/* Public copy only: the browser's own voice typing, in the shape app.js expects.
   26 Dec 2026 (owner: "mic is not working"): before this, a mic that failed after it had started said nothing at all, and every other failure said only "Use the mic on your keyboard". Now every failure has a reason (onFail): none, off, net, quiet, busy. The words are given once, at the end: some phones send the same words again and again as final. */
(() => {
  const R = self.SpeechRecognition || self.webkitSpeechRecognition; if (self.claude) return;
  const f = {}, on = k => g => { f[k] = g; }, say = (k, x) => f[k] && f[k](x), WHY = { 'not-allowed': 'off', 'service-not-allowed': 'none', 'audio-capture': 'busy', network: 'net', 'no-speech': 'quiet', 'language-not-supported': 'none' }, inApp = /; wv\)|\bwv\b.*Version\//.test(navigator.userAgent); let r = null;
  const listen = lang => new Promise(ok => {
    let heard = '', why = '', live = false, mine, wait = 0; const end = () => { if (r !== mine || !mine) return; r = null; clearTimeout(wait); const w = heard.trim(); if (w) say('f', { text: w }); say('s', { state: 'idle' }); if (!w && why !== 'stop') say('x', why || 'quiet'); ok(); };
    try {
      mine = r = new R(); r.lang = lang; r.interimResults = true;
      r.onstart = () => { live = true; clearTimeout(wait); wait = setTimeout(() => { if (!heard) { why = 'quiet'; try { mine.abort(); } catch { } end(); } }, 15000); say('s', { state: 'listening' }); ok(); };
      r.onresult = e => { heard = [...e.results].map(x => x[0].transcript).reduce((a, x) => (x.trim().toLowerCase().startsWith(a.trim().toLowerCase()) ? x : a + ' ' + x), '').replace(/\s+/g, ' '); say('p', { text: heard.trim() }); };
      r.onerror = e => {
        if (e.error === 'language-not-supported' && lang !== 'en-IN') { r = null; clearTimeout(wait); listen('en-IN').then(ok); return; } /* medicine names are in English letters all the same */
        why = e.error === 'aborted' ? why || 'stop' : e.error === 'network' && navigator.onLine !== false ? 'none' : e.error === 'not-allowed' && inApp ? 'none' : WHY[e.error] || 'none'; if (!live) end();
      };
      r.onend = end; r.start(); wait = setTimeout(() => { if (!live) { why = 'none'; try { mine.abort(); } catch { } end(); } }, 20000); /* never silent: the question "allow the mic?" may stand open till then */
      d.stop = async () => { if (r === mine) { why = 'stop'; mine.stop(); } };
    } catch { why = 'none'; end(); }
  });
  const d = { onPartial: on('p'), onFinal: on('f'), onState: on('s'), onFail: on('x'), stop: async () => { }, start: async () => { if (r) return; if (!R) return say('x', 'none');
    let q = null; try { q = await navigator.permissions.query({ name: 'microphone' }); } catch { /* it will ask */ } if (q && q.state === 'denied') return say('x', inApp ? 'none' : 'off'); return listen((document.documentElement.lang || 'en').slice(0, 2) + '-IN'); } };
  self.claude = { use: async k => (k === 'dictation' ? d : null) };
})();
