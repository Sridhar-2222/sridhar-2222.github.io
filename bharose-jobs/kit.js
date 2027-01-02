// Small tools used on every page: the plus with an up arrow, photos, voice notes, PDF, full-screen view, saving a file.
// A person's own file is fetched with their login key (data-f="ID"), so nobody else can open it with an address.
const $ = (i) => document.getElementById(i);
export const PLUS = `<svg viewBox="0 0 44 24" aria-hidden="true"><path d="M10 5v14M3 12h14M33 20V5M26.500 11.500 33 5l6.500 6.500"/></svg>`;
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt() + ";");
let fetcher = null;
export const startKit = (f) => { fetcher = f; };
// ---- files from the server, kept until the page closes
const kept = new Map();
export const own = (id, blob) => { kept.set(id, Promise.resolve(blob)); };
export const get = (id) => { if (!kept.has(id)) { const p = fetcher(id); kept.set(id, p); p.catch(() => kept.delete(id)); } return kept.get(id); };
export const forget = () => { kept.clear(); urls.clear(); };
const urls = new Map();
const url = async (id) => { if (!urls.has(id)) urls.set(id, URL.createObjectURL(await get(id))); return urls.get(id); };
// Puts the pictures into <img data-f="ID"> after a page is drawn.
export function fillPics() { for (const i of document.querySelectorAll("img[data-f]:not([src])")) { const now = urls.get(i.dataset.f); if (now) i.src = now; else url(i.dataset.f).then((u) => { i.src = u; }, () => { i.alt = "📷 ✕"; }); } }
// ---- a short message at the bottom
let gone = 0;
export function toast(s) { const e = $("toast"); e.textContent = s; e.hidden = false; clearTimeout(gone); gone = setTimeout(() => { e.hidden = true; }, 4500); }
// ---- a photo is made small on the phone before it is sent. This also drops the place hidden in the photo file.
export async function small(f) {
  const u = URL.createObjectURL(f);
  try {
    const i = new Image(); i.src = u; await i.decode();
    for (const [side, q] of [[800, .74], [720, .64], [600, .55], [480, .45]]) {
      const k = Math.min(1, side / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(i.naturalWidth * k)); c.height = Math.max(1, Math.round(i.naturalHeight * k));
      const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height);
      const d = c.toDataURL("image/jpeg", q).split(",")[1]; if (d.length * .75 < 24e4) return d;
    }
    throw new Error("big");
  } finally { URL.revokeObjectURL(u); }
}
export const b64 = (f) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(",")[1] || ""); r.onerror = no; r.readAsDataURL(f); });
export const unb64 = (s, type) => new Blob([Uint8Array.from(atob(s), (c) => c.charCodeAt())], { type });
// ---- save a file to the phone
export function save(blob, name) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); }
// ---- one written page as a picture, and that picture inside a PDF
const FONT = '"Noto Sans","Noto Sans Telugu",sans-serif';
export async function sheet(head, sub, lines, pic) {
  try { await document.fonts.ready; } catch { /* draw anyway */ }
  const c = document.createElement("canvas"); c.width = 1240; c.height = 1754; const x = c.getContext("2d");
  let img = null; if (pic) try { img = await createImageBitmap(pic); } catch { /* no picture */ }
  // A long page is written smaller, so that nothing is cut at the bottom.
  for (const z of [1, .85, .7, .56]) {
    x.fillStyle = "#fff"; x.fillRect(0, 0, 1240, 1754); x.fillStyle = "#0b7a63"; x.fillRect(0, 0, 1240, 22);
    let y = 110, room = 1060; if (img) { const k = Math.min(260 / img.width, 300 / img.height), w = img.width * k; x.drawImage(img, 1150 - w, 80, w, img.height * k); room = 1060 - w - 30; }
    const write = (s, size, w, col) => { size *= z; x.font = `${w} ${size}px ${FONT}`; x.fillStyle = col; let l = ""; for (const q of [...String(s).split(/\s+/), null]) { if (q !== null && x.measureText(l + " " + q).width < (y < 400 ? room : 1060)) { l = (l + " " + q).trim(); continue; } if (l) x.fillText(l, 90, y += size * 1.45); l = q; } };
    write(head, 58, 800, "#14213a"); if (sub) write(sub, 36, 600, "#0b7a63"); if (img) y = Math.max(y, 400); y += 30;
    for (const s of lines) { y += 14 * z; if (s) write(s, 34, 500, "#14213a"); }
    if (y < 1700) break;
  }
  return c.toDataURL("image/jpeg", .88);
}
export function pdf(jpg) {
  const img = Uint8Array.from(atob(jpg.split(",")[1]), (c) => c.charCodeAt()), e = new TextEncoder(), parts = [], at = []; let n = 0;
  const add = (b) => { b = typeof b === "string" ? e.encode(b) : b; parts.push(b); n += b.length; }, obj = (i, s) => { at[i] = n; add(`${i} 0 obj\n${s}`); };
  add("%PDF-1.4\n"); obj(1, "<</Type/Catalog/Pages 2 0 R>>\nendobj\n"); obj(2, "<</Type/Pages/Kids[3 0 R]/Count 1>>\nendobj\n"); obj(3, "<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</I 5 0 R>>>>/Contents 4 0 R>>\nendobj\n");
  const s = "q 595 0 0 842 0 0 cm /I Do Q"; obj(4, `<</Length ${s.length}>>stream\n${s}\nendstream\nendobj\n`); obj(5, `<</Type/XObject/Subtype/Image/Width 1240/Height 1754/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${img.length}>>stream\n`); add(img); add("\nendstream\nendobj\n");
  const x = n; add(`xref\n0 6\n0000000000 65535 f \n${[1, 2, 3, 4, 5].map((i) => String(at[i]).padStart(10, "0") + " 00000 n \n").join("")}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
  return new Blob(parts, { type: "application/pdf" });
}
// ---- full-screen picture, with an optional "save" button
let keepIt = null, was = null;
export function show(src, label, saveAs) { keepIt = saveAs; was = document.activeElement; $("bigi").src = src; $("bigi").alt = label || ""; $("bigs").hidden = !saveAs; $("big").hidden = false; $("bigx").focus(); }
export const shut = () => { if ($("big").hidden) return; $("big").hidden = true; was?.focus?.(); };
export const keepBig = () => keepIt?.();
// ---- voice notes: one plays at a time. data-play is an address, or f:ID for a person's own file.
const au = new Audio(); let btn = null, src = "";
export const playing = () => !au.paused;
const paint = () => { if (!btn?.isConnected) btn = [...document.querySelectorAll("[data-play]")].find((b) => b.dataset.play === src) || null; if (!btn) return; const d = isFinite(au.duration) && au.duration || +btn.dataset.s, p = d ? Math.min(1, au.currentTime / d) : 0; btn.style.setProperty("--p", Math.round(p * 100) + "%"); btn.firstElementChild.textContent = au.paused ? "▶" : "❚❚"; btn.setAttribute("aria-pressed", !au.paused); };
for (const e of ["timeupdate", "pause", "play"]) au.addEventListener(e, paint);
au.addEventListener("ended", () => { au.currentTime = 0; paint(); });
export async function play(b, fail) {
  if (src === b.dataset.play && !au.paused) return au.pause();
  try {
    if (src !== b.dataset.play) { au.pause(); if (btn?.isConnected) btn.firstElementChild.textContent = "▶"; src = b.dataset.play; btn = b; au.src = src.startsWith("f:") ? await url(src.slice(2)) : src; }
    btn = b; await au.play();
  } catch (e) { if (e.name !== "AbortError") { src = ""; toast(fail); } }
}
export const hush = () => au.pause();
export const clock = (s) => `${Math.floor(s / 60)}:${String(Math.round(s) % 60).padStart(2, "0")}`;
const WAVE = [7, 13, 9, 18, 11, 16, 22, 12, 8, 17, 21, 10, 15, 19, 9, 14, 20, 11, 7, 12, 16, 8];
export const voice = (from, secs, name = "") => `<button type="button" class="vn" data-play="${esc(from)}" data-s="${secs || 0}" aria-label="🎤 ${esc(name)} ${secs ? clock(secs) : ""}"><i aria-hidden="true">▶</i><span class="wave" aria-hidden="true">${WAVE.map((h) => `<u style="height:${h}px"></u>`).join("")}</span><b>${secs ? clock(secs) : "🎤"}</b></button>`;
// One file of a message or a class.
export const bit = (f) => f.mime === "image/jpeg" ? `<button type="button" class="mimg" data-zoom><img data-f="${f.id}" alt="📷"></button>` : f.mime.startsWith("audio/") ? voice("f:" + f.id, f.secs) : `<button type="button" class="pdf" data-pdf="${f.id}" data-name="${esc(f.name || "file.pdf")}"><i aria-hidden="true">📄</i><span>${esc(f.name || "PDF")}</span><b>PDF</b></button>`;
// ---- record a voice note, one minute at most
let rec = null;
export const recording = () => !!rec;
export const stopRec = () => rec?.stop();
export async function record(tick, done, no) {
  let s; try { s = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { return no(); }
  const parts = [], from = Date.now(); rec = new MediaRecorder(s, { audioBitsPerSecond: 32000 }); const r = rec, iv = setInterval(() => { const n = (Date.now() - from) / 1000; tick(n); if (n >= 60 && r.state === "recording") r.stop(); }, 300);
  r.ondataavailable = (e) => parts.push(e.data);
  r.onstop = () => { clearInterval(iv); s.getTracks().forEach((x) => x.stop()); rec = null; done(new Blob(parts, { type: r.mimeType }), Math.max(1, (Date.now() - from) / 1000)); };
  r.start(); tick(0);
}
