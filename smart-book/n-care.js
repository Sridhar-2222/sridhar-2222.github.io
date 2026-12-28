/* The clean pages (new.html) stand over the app, so they get their own Help button. It only tells the app: help is asked, a file was chosen (kind and size, never its name), or something failed */
(() => {
  const up = m => parent.postMessage(Object.assign({ pf: 'care' }, m), '*'), te = () => !S.lang;
  const put = () => { const p = document.getElementById('page'); if (!p || p.hidden || document.getElementById('n-help')) return; const head = p.querySelector('header'), b = document.createElement('button'); b.type = 'button'; b.id = 'n-help'; b.textContent = te() ? 'సహాయం' : 'Help'; b.className = head ? 'in-head' : ''; b.onclick = () => up({ ask: 1, page: location.hash.slice(1).split('/').slice(0, 2).join('/') }); head ? head.lastElementChild.before(b) : p.append(b); };
  new MutationObserver(put).observe(document.getElementById('page'), { childList: true }); put();
  document.addEventListener('change', e => { const f = e.target && e.target.type === 'file' && e.target.files && e.target.files[0]; if (f) up({ file: { ext: (/\.([a-z0-9]{1,5})$/i.exec(f.name || '') || ['', ''])[1].toLowerCase(), type: String(f.type || '').slice(0, 40), size: f.size } }); }, true);
  addEventListener('error', e => { if (e.message) up({ err: String(e.message).slice(0, 160) }); }); addEventListener('unhandledrejection', e => up({ err: String((e.reason && e.reason.message) || e.reason || 'failed').slice(0, 160) }));
})();
