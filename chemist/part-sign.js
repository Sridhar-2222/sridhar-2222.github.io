/* The sign that work is going on (owner, 25 Dec 2026: "After search button, pop-up or the float has to show an activity in background is happening", "floats around the screen, keeps the screen vibrant", "it should not be disturbing his job").
   Light on the battery: only transform and opacity move, for about a second, then everything is taken off the page. Nothing runs on a still page.
   Not disturbing: on every page where a bill is made or entered only a light runs once round the box; the pictures are behind the words and take no taps; the first tap, letter or word spoken ends all; the answer is never held back; My shop has a switch. */
(function (root) {
  'use strict';
  const KEY = 'chemist.lively', PICS = ['💊', '🌿', '🩺', '📦', '🧴', '💚', '🧪', '✨'], ONE = 1100;
  /* billing, buying, returns, printing: no pictures and no line there */
  const WORK = ['mkb', 'quick', 'bill', 'sale', 'buy', 'many', 'cret', 'dback', 'clr', 'prn', 'dbill', 'xpn', 'rand'];
  let off = false, kill = null; try { off = localStorage.getItem(KEY) === '0'; } catch (e) { }
  const el = (id, cls) => { const e = document.createElement('div'); e.id = id; if (cls) e.className = cls; e.setAttribute('aria-hidden', 'true'); return e; }, still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const quiet = P => !!P && (!!P.head || WORK.includes(P.key)), any = a => a[Math.floor(Math.random() * a.length)];
  /* a light once round the bottom box, laid over it, so that a new page under it does not cut it short */
  function ring() { const p = document.querySelector('#dock .pill'); if (!p || still()) return null; const r = p.getBoundingClientRect(), e = el('ring'), i = document.createElement('i'); e.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`; e.append(i); document.body.append(e); i.addEventListener('animationend', () => e.remove()); return e; }
  /* five places, one in each strip of the page, never two the same picture */
  function pics() {
    const box = el('float'), l = PICS.slice().sort(() => Math.random() - .5).slice(0, 5), y = [10, 24, 38, 52, 64].sort(() => Math.random() - .5);
    l.forEach((w, n) => { const i = document.createElement('i'), put = () => { i.style.left = 4 + n * 19 + Math.random() * 9 + '%'; i.style.top = y[n] + Math.random() * 6 + '%'; }; i.textContent = w; put(); i.style.animationDelay = n * 70 + 'ms'; i.addEventListener('animationiteration', put); box.append(i); });
    document.body.classList.add('sig'); document.body.prepend(box); return box;
  }
  function start(P, o) {
    o = o || {}; if (kill) kill(); if (off || document.hidden) return () => { }; const work = quiet(P), born = Date.now(), all = [ring()]; let t = 0, gone = false;
    const clean = () => { if (gone) return; gone = true; clearTimeout(t); all.forEach(e => e && e.remove()); document.body.classList.remove('sig'); if (kill === clean) kill = null; }; kill = clean;
    if (!work) { if (!still()) all.push(pics()); if (o.line) { const s = el('seek', still() ? 'still' : ''); s.textContent = (still() ? '💊 ' : '') + o.line; const d = document.getElementById('low'); s.style.bottom = (d ? innerHeight - document.getElementById('dock').getBoundingClientRect().top : 90) + 10 + 'px'; document.body.append(s); all.push(s); } }
    return () => { /* the answer is on the page */
      if (gone) return; if (work) { all.length = 0; clean(); return; } if (!still()) [...document.querySelectorAll('main .item,main .card')].slice(0, 5).forEach((e, n) => { e.style.animationDelay = n * 55 + 'ms'; e.classList.add('rise'); });
      t = setTimeout(() => { all.forEach(e => e && e.classList.add('end')); t = setTimeout(clean, 260); }, Math.max(0, ONE - (Date.now() - born)));
    };
  }
  ['pointerdown', 'keydown', 'input'].forEach(e => document.addEventListener(e, () => { if (kill) kill(); }, { capture: true, passive: true })); document.addEventListener('visibilitychange', () => { if (document.hidden && kill) kill(); });
  root.Sign = { start, quiet, still, stop: () => { if (kill) kill(); }, get on() { return !off; }, set(v) { off = !v; try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) { } if (off && kill) kill(); }, any };
})(window);
