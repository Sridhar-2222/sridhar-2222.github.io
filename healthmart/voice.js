/* Public copy only: the browser's own voice typing, in the shape app.js expects. Where the browser has none, the keyboard mic is used. */
(() => {
  const R = self.SpeechRecognition || self.webkitSpeechRecognition; if (!R || self.claude) return;
  const f = {}, on = k => g => { f[k] = g; }, say = (k, x) => f[k] && f[k](x); let r = null;
  const d = { onPartial: on('p'), onFinal: on('f'), onState: on('s'),
    start: () => new Promise((ok, no) => { try {
      r = new R(); r.lang = (document.documentElement.lang || 'en').slice(0, 2) + '-IN'; r.interimResults = true;
      r.onstart = () => { say('s', { state: 'listening' }); ok(); };
      r.onresult = e => { const x = e.results[e.results.length - 1]; say(x.isFinal ? 'f' : 'p', { text: x[0].transcript }); };
      r.onerror = e => { say('s', { state: 'idle' }); no(e); }; r.onend = () => say('s', { state: 'idle' }); r.start();
    } catch (e) { no(e); } }),
    stop: async () => { if (r) r.stop(); } };
  self.claude = { use: async k => (k === 'dictation' ? d : null) };
})();
