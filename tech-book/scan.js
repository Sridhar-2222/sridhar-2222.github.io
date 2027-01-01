/* Barcode for Chemist Tech Book (1 Jan 2027). Camera or a photo of the code; the reader is ZXing (lib/, MIT licence), on the phone itself. A scanning machine that types also works: it goes in by Scan.code(). */
(function (root) {
  'use strict';
  const GS = '\u001d', script = src => new Promise((ok, no) => { const e = document.createElement('script'); e.src = src; e.onload = ok; e.onerror = () => no(new Error('load')); document.head.appendChild(e); });
  const lib = async () => { if (!root.ZXing) await script('lib/zxing.min.js'); return root.ZXing; };
  const ym = s => { const m = +s.slice(2, 4); return m >= 1 && m <= 12 ? '20' + s.slice(0, 2) + '-' + s.slice(2, 4) : ''; };
  const gtinOk = s => { let a = 0; for (let i = 0; i < s.length - 1; i++) a += +s[s.length - 2 - i] * (i % 2 ? 1 : 3); return (10 - a % 10) % 10 === +s[s.length - 1]; };
  /* GS1: (01) product, (17) expiry, (10) batch, (21) number of this pack; the others are stepped over */
  const FIX = { '01': 14, '02': 14, '00': 18, 11: 6, 12: 6, 13: 6, 15: 6, 16: 6, 17: 6, 20: 2 };
  function gs1(t) {
    let s = t.replace(/^\][A-Za-z]\d/, ''), o = {}; if (/^\(\d{2,4}\)/.test(s)) s = s.replace(/\((\d{2,4})\)/g, (m, a, i) => (i ? GS : '') + a); s = s.replace(/^\u001d+/, ''); let i = 0, n = 0;
    while (i < s.length && n++ < 20) { if (s[i] === GS) { i++; continue; } const a = s.slice(i, i + 2), f = FIX[a]; if (f) { const v = s.slice(i + 2, i + 2 + f); if (v.length < f || /\D/.test(v)) return null; o[a] = v; i += 2 + f; continue; }
      let k = /^(10|21|22|30|37)/.test(a) ? 2 : /^(24|25|7|8|9)/.test(s.slice(i)) ? (/^(24|25)/.test(a) ? 3 : 4) : 0; if (!k) return null; const e = s.indexOf(GS, i + k), z = e < 0 ? s.length : e; o[s.slice(i, i + k)] = s.slice(i + k, z); i = z; }
    return o['01'] && gtinOk(o['01']) ? o : null;
  }
  /* any code -> { key: what the app remembers for the product, batch, exp 'yyyy-mm', own: a sticker of this shop } */
  function read(t) {
    t = String(t || '').trim(); if (!t) return null; let m;
    if (t.startsWith('TB1|')) { const p = t.split('|'); return { key: '', own: true, name: p[1] || '', batch: p[2] || '', exp: p[3] || '', mrp: +p[4] || 0 }; }
    if (/^\d{8}$|^\d{12,14}$/.test(t) && gtinOk(t)) return { key: t.padStart(14, '0'), batch: '', exp: '' };
    const g = gs1(t); if (g) return { key: g['01'], batch: g['10'] || '', exp: g['17'] ? ym(g['17']) : '', serial: g['21'] || '' };
    /* a GS1 web address: .../01/product/10/batch?17=expiry */
    if (/^https?:/i.test(t) && (m = /\/01\/(\d{8,14})/.exec(t))) { const b = /\/10\/([^/?#]+)/.exec(t), e = /[?&]17=(\d{6})/.exec(t); return { key: m[1].padStart(14, '0'), batch: b ? dec(b[1]) : '', exp: e ? ym(e[1]) : '' }; }
    /* the QR on big brands has no one form: batch and expiry are taken where they are written with their names; the product is known by what stays the same */
    const b = /\b(?:batch|b\.?\s?no|lot)\s*(?:no|number)?\.?\s*[:=\-]?\s*([A-Z0-9][A-Z0-9\-\/]{1,18})/i.exec(t), X = String.raw`\b(?:exp(?:iry)?)\s*(?:date|dt)?\.?\s*[:=\-]?\s*`, e = new RegExp(X + String.raw`\d{1,2}[\/\-. ](\d{1,2}|[A-Z]{3})[a-z]*[\/\-. ](20\d\d|\d\d)\b`, 'i').exec(t) || new RegExp(X + String.raw`(\d{1,2}|[A-Z]{3})[a-z]*[\/\-. ]*(20\d\d|\d\d)\b`, 'i').exec(t); let x = '';
    if (e) { const k = /\D/.test(e[1]) ? 'JANFEBMARAPRMAYJUNJULAUGSEPOCTNOVDEC'.indexOf(e[1].toUpperCase()) / 3 + 1 : +e[1]; if (k >= 1 && k <= 12 && k % 1 === 0) x = (e[2].length === 2 ? '20' : '') + e[2] + '-' + String(k).padStart(2, '0'); }
    if (b || e) { m = /\b(?:brand|product|name|medicine)\s*(?:name)?\s*[:=\-]\s*([^\n\r;|,]{3,50})/i.exec(t); return { key: m ? 'q:' + m[1].trim().toLowerCase() : '' /* no product name in it: never learnt, asked each time, so that one medicine is never taken for another */, batch: b ? b[1] : '', exp: x, hint: m ? m[1].trim() : '' }; }
    return { key: 't:' + t.slice(0, 200), batch: '', exp: '' };
  }
  const dec = s => { try { return decodeURIComponent(s); } catch (e) { return s; } };

  async function reader() {
    const Z = await lib(), h = new Map(), F = Z.BarcodeFormat; h.set(Z.DecodeHintType.POSSIBLE_FORMATS, [F.EAN_13, F.EAN_8, F.UPC_A, F.UPC_E, F.CODE_128, F.CODE_39, F.ITF, F.DATA_MATRIX, F.QR_CODE]); h.set(Z.DecodeHintType.TRY_HARDER, true); h.set(Z.DecodeHintType.ASSUME_GS1, false);
    const r = new Z.MultiFormatReader(); r.setHints(h); return { Z, r };
  }
  function look({ Z, r }, cv) {
    const src = new Z.HTMLCanvasElementLuminanceSource(cv); for (const B of [Z.HybridBinarizer, Z.GlobalHistogramBinarizer]) try { return r.decodeWithState(new Z.BinaryBitmap(new B(src))).getText(); } catch (e) { /* not in this picture */ } return '';
  }
  /* Chrome on Android has a reader of its own, better on bent and shiny packs; it is asked first */
  let own; const native = async src => { try { if (own === undefined) own = root.BarcodeDetector ? new root.BarcodeDetector() : null; if (!own) return ''; const l = await own.detect(src); return l.length ? l[0].rawValue : ''; } catch (e) { own = null; return ''; } };
  /* one photo: the whole, then turned, then the middle close up */
  async function photo(file) {
    const im = await createImageBitmap(file, { imageOrientation: 'from-image' }), n = await native(im); if (n) return n; const R = await reader(), c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
    for (const [max, turn, cut] of [[1200, 0, 1], [1200, 90, 1], [1000, 0, .5], [600, 0, 1], [2000, 0, 1], [1000, 90, .5], [380, 0, 1], [500, 0, .5], [220, 0, 1]]) { const k = Math.min(1.5, max / (Math.max(im.width, im.height) * cut)), w = im.width * cut * k, h = im.height * cut * k; c.width = turn ? h : w; c.height = turn ? w : h; g.save(); g.translate(c.width / 2, c.height / 2); g.rotate(turn * Math.PI / 180); g.drawImage(im, im.width * (1 - cut) / 2, im.height * (1 - cut) / 2, im.width * cut, im.height * cut, -w / 2, -h / 2, w, h); g.restore(); const t = look(R, c); if (t) return t; }
    return '';
  }
  /* live camera in a <video>; found(text) for each new code, the same one again only after 2.5 seconds */
  async function live(video, found) {
    const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } }); let on = true, old = '', at = 0, n = 0; const stop = () => { on = false; st.getTracks().forEach(t => t.stop()); };
    let R; try { video.srcObject = st; await video.play(); R = await reader(); } catch (e) { stop(); throw e; } const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
    const step = async () => { if (!on || !video.isConnected) return stop(); const W = video.videoWidth, H = video.videoHeight; if (W) { const turn = n++ % 3 === 2, k = Math.min(1, [900, 560, 900, 380][n % 4] / Math.max(W, H)); c.width = (turn ? H : W) * k; c.height = (turn ? W : H) * k; g.save(); g.translate(c.width / 2, c.height / 2); if (turn) g.rotate(Math.PI / 2); g.drawImage(video, -W * k / 2, -H * k / 2, W * k, H * k); g.restore(); const t = (await native(video)) || look(R, c); if (!on) return; if (t && (t !== old || Date.now() - at > 2500)) { old = t; at = Date.now(); found(t); } else if (t) at = Math.max(at, Date.now() - 1500); } setTimeout(step, 120); }; step(); return stop;
  }
  const beep = () => { try { const a = beep.a || (beep.a = new AudioContext()), o = a.createOscillator(), v = a.createGain(); v.gain.value = .12; o.frequency.value = 1500; o.connect(v).connect(a.destination); o.start(); o.stop(a.currentTime + .09); } catch (e) { } try { navigator.vibrate && navigator.vibrate(60); } catch (e) { } };
  /* a QR as squares: true = black */
  async function qr(text) { const Z = await lib(), m = Z.QRCodeEncoder.encode(text, Z.QRCodeDecoderErrorCorrectionLevel.M).getMatrix(), n = m.getWidth(); return Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => m.get(x, y) === 1)); }
  const svg = (q, px) => { const n = q.length + 4; let p = ''; q.forEach((r, y) => r.forEach((v, x) => { if (v) p += `M${x + 2} ${y + 2}h1v1h-1z`; })); return `<svg class="qr" viewBox="0 0 ${n} ${n}" width="${px}" height="${px}" style="width:${px}px;height:${px}px;fill:#000;stroke:none;background:#fff"><path d="${p}"/></svg>`; };
  root.Scan = { read, photo, live, beep, qr, svg, gtinOk, can: () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) };
})(window);
