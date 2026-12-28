/* This app stands on the same web address as Chemist Book. Everything it saves gets its own name, so neither app can see or change what the other saved. Must be the first script on every page. */
(() => {
  const P = 'smartbook:', S = Storage.prototype, L = Object.getOwnPropertyDescriptor(S, 'length').get;
  const get = S.getItem, set = S.setItem, del = S.removeItem, at = S.key;
  const mine = s => { const o = []; for (let i = 0, n = L.call(s); i < n; i++) { const k = at.call(s, i); if (k && k.startsWith(P)) o.push(k); } return o; };
  S.getItem = function (k) { return get.call(this, P + k); };
  S.setItem = function (k, v) { return set.call(this, P + k, v); };
  S.removeItem = function (k) { return del.call(this, P + k); };
  S.key = function (i) { const k = mine(this)[i]; return k === undefined ? null : k.slice(P.length); };
  S.clear = function () { mine(this).forEach(k => del.call(this, k)); };
  Object.defineProperty(S, 'length', { configurable: true, get() { return mine(this).length; } });
  if (window.StorageEvent) { const E = StorageEvent.prototype, d = Object.getOwnPropertyDescriptor(E, 'key').get; Object.defineProperty(E, 'key', { configurable: true, get() { const k = d.call(this); return k === null ? null : k.startsWith(P) ? k.slice(P.length) : 'other-app:' + k; } }); }
  if (window.IDBFactory) { const F = IDBFactory.prototype, o = F.open, x = F.deleteDatabase; F.open = function (n, ...v) { return o.call(this, P + n, ...v); }; F.deleteDatabase = function (n) { return x.call(this, P + n); }; }
  if (window.BroadcastChannel) { const B = window.BroadcastChannel; window.BroadcastChannel = class extends B { constructor(n) { super(P + n); } }; }
  if (window.LockManager) { const K = LockManager.prototype, r = K.request; K.request = function (n, ...a) { return r.call(this, P + n, ...a); }; }
})();
