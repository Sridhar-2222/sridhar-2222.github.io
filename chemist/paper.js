/* A photo of a paper bill made easy to read: folds and bends pulled straight, the ruled lines of the table taken out. Works on the phone itself; the photo goes nowhere. */
(function (root) {
  'use strict';
  /* lines of a paper bill made straight: the lean of the print is measured in many small parts, a smooth surface is laid through it, and the picture is drawn again along the lines */
  function flat(src) {
    const W = src.width, H = src.height, k = Math.min(1, 1100 / Math.max(W, H)), w = Math.round(W * k), h = Math.round(H * k), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, w, h);
    const p = g.getImageData(0, 0, w, h).data, ink = new Float32Array(w * h); for (let i = 0; i < w * h; i++) ink[i] = Math.max(0, 175 - p[i * 4]);
    const BX = 130, BY = 110, S = []; 
    for (let y0 = 0; y0 + BY <= h; y0 += BY / 2) for (let x0 = 0; x0 + BX <= w; x0 += BX / 2) {
      const X = Math.round(x0), Y = Math.round(y0); let all = 0; for (let y = Y; y < Y + BY; y += 2) for (let x = X; x < X + BX; x += 2) all += ink[y * w + x]; if (all < 40 * BX * BY / 4 * 0.05) continue;
      let top = -1, at = 0, sum = 0, n = 0; const v = [];
      for (let d = -14; d <= 14; d += 1) { const s = Math.tan(d * Math.PI / 180), bins = new Float32Array(BY + 80); for (let x = 0; x < BX; x += 1) { const o = 40 - s * (x - BX / 2); for (let y = 0; y < BY; y++) { const a = ink[(Y + y) * w + X + x]; if (a) { const q = y + o, f = Math.floor(q); bins[f] += a * (1 - q + f); bins[f + 1] += a * (q - f); } } } let e = 0; for (let i = 1; i < bins.length; i++) e += (bins[i] - bins[i - 1]) ** 2; v.push(e); sum += e; n++; if (e > top) { top = e; at = d; } }
      const i = at + 14; if (i > 0 && i < 28) { const a = v[i - 1], b = v[i], e = v[i + 1]; at += (a - e) / (2 * (a - 2 * b + e)); } const sure = top / (sum / n); if (sure > 1.35 && Math.abs(at) < 13) S.push({ x: (X + BX / 2) / w, y: (Y + BY / 2) / h, s: Math.tan(at * Math.PI / 180), q: Math.min(3, sure - 1.2) });
    }
    if (S.length < 12) return src;
    const F = (x, y) => { x = x * 2 - 1; y = y * 2 - 1; return [1, x, y, x * y, x * x, x * x * x, x * x * y]; }, N = 7; let A = new Float64Array(N);
    const solve = () => { const M = Array.from({ length: N }, () => new Float64Array(N + 1)); S.forEach(t => { const f = F(t.x, t.y), q = t.q * t.r; for (let i = 0; i < N; i++) { for (let j = 0; j < N; j++) M[i][j] += q * f[i] * f[j]; M[i][N] += q * f[i] * t.s; } }); for (let i = 0; i < N; i++) M[i][i] += 0.15 * (i ? 1 : 0) + 1e-6; for (let i = 0; i < N; i++) { let b = i; for (let r = i + 1; r < N; r++) if (Math.abs(M[r][i]) > Math.abs(M[b][i])) b = r; [M[i], M[b]] = [M[b], M[i]]; for (let r = 0; r < N; r++) if (r !== i) { const f = M[r][i] / M[i][i]; for (let j = i; j <= N; j++) M[r][j] -= f * M[i][j]; } } A = M.map((r, i) => r[N] / r[i]); };
    const at = (x, y) => F(x, y).reduce((a, f, i) => a + f * A[i], 0); const med = S.map(t => t.s).sort((a, b) => a - b)[S.length >> 1]; S.forEach(t => { t.r = Math.abs(t.s - med) < 0.16 ? 1 : 0.05; }); for (let i = 0; i < 8; i++) { solve(); S.forEach(t => { const e = Math.abs(t.s - at(t.x, t.y)); t.r = 1 / (1 + (e / 0.02) ** 2); }); }
    /* the lines followed from the middle to both sides, then drawn level */
    const n = 60, step = 6, cols = Math.ceil(W / step), mid = cols >> 1, Y = Array.from({ length: cols + 1 }, () => new Float64Array(n + 1)); const pad = Math.round(H * .08), HH = H + pad * 2; for (let i = 0; i <= n; i++) Y[mid][i] = HH * i / n - pad;
    const go = (a, b, dir) => { for (let u = a; u !== b; u += dir) for (let i = 0; i <= n; i++) { const y = Y[u][i]; Y[u + dir][i] = y + dir * step * at(Math.min(1, Math.max(0, u * step / W)), Math.min(1, Math.max(0, y / H))) * 1; } }; go(mid, cols, 1); go(mid, 0, -1);
    const o = document.createElement('canvas'); o.width = W; o.height = HH; const G = o.getContext('2d', { willReadFrequently: true }); G.fillStyle = '#ccc'; G.fillRect(0, 0, W, HH); G.imageSmoothingQuality = 'medium';
    for (let u = 0; u < cols; u++) for (let i = 0; i < n; i++) { const y0 = Y[u][i], y1 = Y[u][i + 1]; if (y1 <= 0 || y0 >= H) continue; G.drawImage(src, u * step, y0, step, y1 - y0, u * step, HH * i / n, step + .5, HH / n + .5); }
    return o;
  }
  /* long ruled lines taken out, letters kept: a dark run much longer than a letter, light on both sides of it. It may climb or fall a little. Where a letter crosses the line, the letter stays */
  function unrule(c, L) {
    const w = c.width, h = c.height, g = c.getContext('2d', { willReadFrequently: true }), d = g.getImageData(0, 0, w, h), p = d.data, D = new Uint8Array(w * h), K = new Uint8Array(w * h), T = 8; for (let i = 0; i < w * h; i++) D[i] = p[i * 4] < 178 ? 1 : 0;
    const sweep = (n, m, sn, sm, long) => { /* n across the run, m along it; sn and sm: steps in the picture */
      for (let a = 1; a < n - 1; a++) for (let b = 0, from = -1, gap = 0; b <= m; b++) {
        const i = a * sn + b * sm, on = b < m && (D[i] || D[i - sn] || D[i + sn]); if (on) { if (from < 0) from = b; gap = 0; continue; } if (from < 0 || (++gap <= 3 && b < m)) continue;
        const to = b - gap; if (to - from > long) { let near = 0, k = 0; for (let q = from; q <= to; q += 2) { const z = a * sn + q * sm; k += 2; if (a > T && D[z - T * sn]) near++; if (a < n - T - 1 && D[z + T * sn]) near++; } if (near < k * .3) for (let q = from; q <= to && q < m; q++) { const z = a * sn + q * sm; let u = 0, v = 0; while (u < T && a - u > 0 && D[z - (u + 1) * sn]) u++; while (v < T && a + v < n - 1 && D[z + (v + 1) * sn]) v++; if (u + v < T) for (let y = -Math.min(u + 1, a); y <= v + 1 && a + y < n; y++) K[z + y * sn] = 1; } }
        from = -1; gap = 0;
      } };
    sweep(h, w, w, 1, L * 1.6); sweep(w, h, 1, w, L);
    for (let i = 0; i < w * h; i++) if (K[i]) p[i * 4] = p[i * 4 + 1] = p[i * 4 + 2] = 210; g.putImageData(d, 0, 0); return c;
  }
  /* a part of the paper drawn bigger; y0 to y1, with what is left of the lean (L from Trade.level) taken out */
  function band(c, y0, y1, k, L) {
    const o = document.createElement('canvas'), w = c.width; o.width = Math.round(w * k); o.height = Math.round((y1 - y0) * k); const g = o.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#ccc'; g.fillRect(0, 0, o.width, o.height); g.imageSmoothingQuality = 'high'; const step = 16;
    for (let x = 0; x < w; x += step) { const u = L ? (x + step / 2 - L.x) / L.w : 0, d = L ? L.s * u + L.q * u * u : 0; g.drawImage(c, x, y0 + d, step, y1 - y0, x * k, 0, step * k + .6, o.height); } return o;
  }
  root.Paper = { flat, unrule, band };
})(window);
