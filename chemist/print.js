/* Printing rules (part of functions 7 and 11). One Print button for a saved bill or invoice; the bill itself is never touched, so nothing is lost when a printer is off.
   A web page cannot know if the paper came out. So the app asks, and keeps only what the person said.
   Kept apart from the stock (own key), so that Undo of a bill still works: { id, key, kind: 'bill'|'inv', ref, no, who, at, paper: 'a4'|'80'|'58', way: 'print'|'pdf', copy, state: 'asked'|'yes'|'no'|'pdf' } */
(function (root) {
  'use strict';
  const KEY = 'chemist.prints', PAPER = 'chemist.paper', MAX = 1000;
  const store = { get: k => { try { return root.localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { root.localStorage.setItem(k, v); return true; } catch (e) { return false; } } };
  let mem = null; const read = () => { try { const l = JSON.parse(store.get(KEY) || 'null'); if (Array.isArray(l)) return l; } catch (e) { } return mem || []; }, write = l => { mem = l.slice(-MAX); return store.set(KEY, JSON.stringify(mem)); };
  /* width of the paper, of the part a printer can reach, and the page, in mm */
  const SIZES = { a4: { w: 210, in: 190, name: 'A4' }, 80: { w: 80, in: 72, name: '80 mm' }, 58: { w: 58, in: 48, name: '58 mm' } };
  const paper = v => { if (v && SIZES[v]) store.set(PAPER, v); const p = store.get(PAPER); return SIZES[p] ? p : ''; };
  const of = key => read().filter(x => x.key === key), last = l => l[l.length - 1];
  /* 'asked': no answer yet; 'yes': came out at least once; 'none': never, or it did not come out */
  const state = key => { const l = of(key).filter(x => x.way === 'print'), z = last(l); return z && z.state === 'asked' ? 'asked' : l.some(x => x.state === 'yes') ? 'yes' : 'none'; };
  const came = key => last(of(key).filter(x => x.state === 'yes')), open = key => last(of(key).filter(x => x.state === 'asked'));
  function log(doc, size, way) {
    const l = read(), at = new Date().toISOString(), r = { id: 'R' + ((last(l) ? +last(l).id.slice(1) : 0) + 1), key: doc.key, kind: doc.kind, ref: doc.ref, no: doc.no, who: doc.who || '', at, paper: size, way, copy: l.filter(x => x.key === doc.key && x.state === 'yes').length, state: way === 'pdf' ? 'pdf' : 'asked' };
    write(l.concat(r)); return r;
  }
  function answer(id, s) { const l = read(), x = l.filter(y => y.id === id)[0]; if (!x || x.state !== 'asked' || !['yes', 'no'].includes(s)) return false; x.state = s; write(l); return true; }
  const list = kind => read().filter(x => !kind || x.kind === kind).reverse();
  /* where to cut a long bill: after a whole line, never through one. ends = where each line ends, all in one unit */
  function cuts(ends, total, page) { const o = [0]; let from = 0; while (total - from > page + 0.5) { const fit = ends.filter(e => e > from + 1 && e <= from + page), to = fit.length ? fit[fit.length - 1] : from + page; o.push(to); from = to; } o.push(total); return o; }
  /* the smallest PDF there is: one picture for each page. pages = [{ jpg: Uint8Array, px: [w, h], mm: [w, h], box: [x, y, w, h] in mm from the top left }] */
  function pdf(pages) {
    const enc = new TextEncoder(), parts = [], at = []; let n = 0; const put = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); n += b.length; }, pt = v => (v * 72 / 25.4).toFixed(2), obj = (i, ...b) => { at[i] = n; put(i + ' 0 obj\n'); b.forEach(put); put('\nendobj\n'); };
    put('%PDF-1.4\n'); put(new Uint8Array([37, 226, 227, 207, 211, 10])); obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, '<</Type/Pages/Count ' + pages.length + '/Kids[' + pages.map((p, i) => 3 + i * 3 + ' 0 R').join(' ') + ']>>');
    pages.forEach((p, i) => {
      const k = 3 + i * 3, [x, y, w, h] = p.box, c = 'q ' + pt(w) + ' 0 0 ' + pt(h) + ' ' + pt(x) + ' ' + pt(p.mm[1] - y - h) + ' cm /P Do Q';
      obj(k, '<</Type/Page/Parent 2 0 R/MediaBox[0 0 ' + pt(p.mm[0]) + ' ' + pt(p.mm[1]) + ']/Resources<</XObject<</P ' + (k + 2) + ' 0 R>>>>/Contents ' + (k + 1) + ' 0 R>>'); obj(k + 1, '<</Length ' + c.length + '>>stream\n' + c + '\nendstream');
      obj(k + 2, '<</Type/XObject/Subtype/Image/Width ' + p.px[0] + '/Height ' + p.px[1] + '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ' + p.jpg.length + '>>stream\n', p.jpg, '\nendstream');
    });
    const x = n, m = at.length; put('xref\n0 ' + m + '\n0000000000 65535 f \n' + at.slice(1).map(v => String(v).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer<</Size ' + m + '/Root 1 0 R>>\nstartxref\n' + x + '\n%%EOF\n');
    const out = new Uint8Array(n); let q = 0; parts.forEach(b => { out.set(b, q); q += b.length; }); return out;
  }
  root.Print = { SIZES, store, paper, of, state, came, open, log, answer, list, cuts, pdf };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Print;
})(typeof window !== 'undefined' ? window : globalThis);
