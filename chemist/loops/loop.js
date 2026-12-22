/* The three loops (owner, 23 Dec 2026, 12:10 AM: "create ... loop", "Define characterstics and add them as separate entities, let present structure be separate..."). What each one is: functions/30-loops.md.
   Everything of the loops is in this folder and on loops.html. The chemist app knows only one small button, made by loops/door.js. Take that line out and the app is as it was before.
   Each loop has its own data under its own name and can be switched off by itself. Made-up people only: both sides are on this one phone, nothing is sent to anybody. */
const Loops = (() => {
  const LIST = ['shops', 'doctor', 'patient'], get = k => { try { return JSON.parse(localStorage.getItem('chemist.loop.' + k)); } catch (e) { return null; } }, put = (k, v) => { try { localStorage.setItem('chemist.loop.' + k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const on = k => (get('on') || {})[k] !== false, set = (k, v) => put('on', Object.assign({}, get('on'), { [k]: v }));
  /* one loop's own data. first() makes the made-up people */
  function store(key, first) {
    let S = get(key), last = null; if (!S || S.v !== 1) { S = Object.assign({ v: 1, next: 1 }, first()); put(key, S); }
    addEventListener('storage', e => { if (e.key === 'chemist.loop.' + key) S = get(key) || S; });
    return { get data() { return S; }, id: () => 'X' + S.next++, change(fn) { last = JSON.stringify(S); fn(S); put(key, S); }, undo() { if (last) { S = JSON.parse(last); last = null; put(key, S); } }, reset() { S = Object.assign({ v: 1, next: 1 }, first()); put(key, S); } };
  }
  return { LIST, on, set, store };
})();
