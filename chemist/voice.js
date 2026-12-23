/* Speech to words. Voice.start(language, onWords, onEnd) returns false when this phone or page has no voice typing. */
(function (root) {
  'use strict';
  let d = null, rec = null, on = false, words = null, end = null, alive = false;
  const stopNow = why => { if (!on) return; on = false; const e = end; e && e(why); };
  if (root.claude && root.claude.use) Promise.resolve(root.claude.use('dictation')).then(x => {
    d = x; if (!d) return;
    d.onFinal(m => (alive = true) && on && words && words(m.text, true)); d.onPartial(m => (alive = true) && on && words && words(m.text, false));
    d.onState(s => { if (s.state === 'listening') alive = true; if (s.state === 'idle') stopNow(s.reason); });
  }).catch(() => {});
  const SR = root.SpeechRecognition || root.webkitSpeechRecognition;
  function start(lang, onWords, onEnd) {
    words = onWords; end = onEnd;
    if (d) { on = true; alive = false; const mine = end; setTimeout(() => { if (on && !alive && end === mine) { Promise.resolve(d.stop()).catch(() => {}); stopNow('no'); } }, 20000); /* never listen in silence */ Promise.resolve(d.start()).catch(() => stopNow('no')); return true; }
    if (root.claude || !SR) return false; /* inside the preview the browser's own voice typing is blocked */
    try {
      rec = new SR(); rec.lang = lang || 'en-IN'; rec.continuous = true; rec.interimResults = true;
      rec.onresult = e => { for (let i = e.resultIndex; i < e.results.length; i++) words(e.results[i][0].transcript, e.results[i].isFinal); };
      rec.onerror = e => stopNow(/not-allowed|service|capture/.test(e.error) ? 'no' : e.error === 'network' ? 'net' : ''); rec.onend = () => stopNow('');
      on = true; rec.start(); return true;
    } catch (e) { on = false; return false; }
  }
  function stop() { if (!on) return Promise.resolve(); if (d) return Promise.resolve(d.stop()).catch(() => {}).then(() => stopNow('')); try { rec.stop(); } catch (e) { stopNow(''); } return Promise.resolve(); }
  /* he pressed Send or changed screen: stop listening, tell nobody */
  function drop() { if (!on) return; on = false; end = words = null; try { if (d) Promise.resolve(d.stop()).catch(() => {}); else rec.abort(); } catch (e) { } }
  root.Voice = { start, stop, drop, get on() { return on; } };
})(window);
