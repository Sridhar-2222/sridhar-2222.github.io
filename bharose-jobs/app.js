import { API } from "./config.js";
import { T } from "./words.js";
import { ROLES, GROUPS, COMMON_QUESTIONS } from "./roles.js";

const $ = (i) => document.getElementById(i);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt() + ";");
const KEY = "bharose-jobs-1";
// Kept only on this phone: language, saved jobs, notes, resume.
let st = { l: 0, saved: [], notes: [], me: {} };
try { st = { ...st, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* first visit */ }
st.me = { jobs: [], sk: [], yrs: 0, name: "", phone: "", place: "", edu: "", work: "", own: "", ...st.me };
let token = "";
try { token = sessionStorage.getItem(KEY) || ""; } catch { /* private mode */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* full or blocked */ } };
const keepToken = (v) => { token = v; try { sessionStorage.setItem(KEY, v); } catch { /* private mode */ } };

let jobs = null, failed = false, extra = {}, mine = [], editing = "", view = "jobs", cur = "", filter = "all", at = -1, asking = "";
const t = (k) => T[k][st.l];

// ---- server
async function call(path, body) {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 12000);
  try {
    const r = await fetch(API + path, { signal: stop.signal, ...(body && { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }) });
    const d = await r.json();
    if (!r.ok) throw Object.assign(new Error(d.error), { code: d.error });
    return d;
  } finally { clearTimeout(timer); }
}
async function load() {
  failed = false;
  if (!jobs) draw();
  try { jobs = (await call("")).jobs; } catch { failed = !jobs; }
  draw();
}
async function loadOne(id) {
  try { extra[id] = (await call("?job=" + encodeURIComponent(id))).job || { gone: 1 }; } catch { extra[id] = { err: 1 }; }
  draw();
}

// ---- words about a job
const role = (id) => ROLES.find((r) => r[0] === id);
const roleName = (id) => role(id)?.[1 + st.l] ?? id;
const group = (id) => role(id)?.[3] ?? "gen";
const cat = (g) => (["pharmacy", "nursing", "lab"].includes(g) ? g : "other");
const title = (j) => j.title || roleName(j.role_id);
const count = (n) => (st.l ? n + (n === 1 ? " job" : " jobs") : n + (n === 1 ? " ఉద్యోగం" : " ఉద్యోగాలు"));

const I = { pin: '<path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', mark: '<path d="M6 3h12v18l-6-5-6 5z"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>', chat: '<path d="M4 20l1.300-4A8 8 0 1 1 8.500 19z"/>' };
const ic = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;

function card(j, full) {
  const s = st.saved.includes(j.id), tag = !j.open ? t("isfilled") : j.urgent ? t("urgent") : "";
  return `<article class="card"><div class="head"><div><h2>${esc(title(j))}</h2><p class="emp">${esc(j.employer)}</p></div>${tag && `<span class="tag">${tag}</span>`}</div><div class="facts"><div class="pay">${esc(j.pay)}</div><div>${ic("pin")}<span>${esc(j.place)}</span></div>${j.timing ? `<div>${ic("clock")}<span>${esc(j.timing)}</span></div>` : ""}</div><div class="row">${j.open ? `<button class="go wide" data-apply="${esc(j.id)}">${ic("chat")}${t("apply")}</button>` : ""}${full ? "" : `<button class="wide" data-job="${esc(j.id)}">${t("details")}</button>`}<button class="icon ${s ? "on" : ""}" data-save="${esc(j.id)}" aria-pressed="${s}" aria-label="${t(s ? "unsave" : "save")}: ${esc(title(j))}">${ic("mark")}</button></div></article>`;
}
const waiting = () => failed ? `<div class="card"><p>${t("neterr")}</p><button class="solid foot" data-retry>${t("retry")}</button></div>` : `<p class="spin">${t("loading")}</p>`;

// ---- screens
function drawList() {
  $("jobf").innerHTML = ["all", "urgent", "pharmacy", "nursing", "lab", "other"].map((k) => `<option value="${k}">${t(k === "all" ? "allj" : k)}</option>`).join("");
  $("jobf").value = filter;
  if (!jobs) { $("count").textContent = ""; $("list").innerHTML = waiting(); return; }
  const words = $("q").value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const r = jobs.filter((j) => {
    const g = cat(group(j.role_id)), all = [j.title, ...(role(j.role_id) || []), j.employer, j.place, ...T[g], ...(j.urgent ? T.urgent : [])].join(" ").toLowerCase();
    return (filter === "all" || (filter === "urgent" ? j.urgent : g === filter)) && words.every((w) => all.includes(w));
  });
  $("count").textContent = count(r.length);
  $("list").innerHTML = r.map((j) => card(j)).join("") || (jobs.length ? `<div class="card"><p>${t("none")}</p><button class="foot" data-clear>${t("clear")}</button></div>` : `<div class="card"><p>${t("nojobs")}</p></div>`);
}
function drawJob() {
  const back = `<button class="link" data-v="jobs">← ${t("back")}</button>`, j = jobs?.find((x) => x.id === cur) || extra[cur];
  if (!j) { $("v-job").innerHTML = back + waiting(); return; }
  if (j.err) { $("v-job").innerHTML = back + `<div class="card"><p>${t("neterr")}</p><button class="solid foot" data-retry>${t("retry")}</button></div>`; return; }
  const closed = j.gone || !j.open;
  $("v-job").innerHTML = back + (closed ? `<h1>${t(j.gone ? "missing" : "filled")}</h1>` : "") + (j.gone ? "" : card(j, true)) + (closed && jobs?.length ? `<h2 class="foot">${t("others")}</h2>${jobs.map((x) => card(x)).join("")}` : "");
}
function drawSaved() {
  $("notes").innerHTML = st.notes.map((n, i) => `<div class="note"><span>${esc(n)}</span><button class="icon" data-del="${i}" aria-label="${t("del")}: ${esc(n)}">${ic("x")}</button></div>`).join("");
  if (!st.saved.length) { $("sjobs").innerHTML = `<p class="mut foot">${t("nosaved")}</p>`; return; }
  $("sjobs").innerHTML = st.saved.map((id) => jobs?.find((j) => j.id === id) || extra[id]).filter((j) => j?.id).map((j) => card(j)).join("") || (jobs || failed ? "" : waiting());
  if (jobs && view === "saved") for (const id of st.saved) if (!jobs.some((j) => j.id === id) && !extra[id]) { extra[id] = {}; loadOne(id); }
}

// ---- resume tools
const groups = () => [...new Set(st.me.jobs.map(group))];
const skillList = () => groups().flatMap((g) => GROUPS[g][0].map((s, i) => [g + i, s]));
const skills = () => [...skillList().filter(([k]) => st.me.sk.includes(k)).map(([, s]) => s[st.l]), ...st.me.own.split(",").map((s) => s.trim()).filter(Boolean)];
const similar = () => (jobs || []).filter((j) => { const g = group(j.role_id); return st.me.jobs.includes(j.role_id) || groups().includes(g); });
const years = () => st.me.yrs ? `${st.me.yrs} ${st.me.yrs === 1 ? (st.l ? "year" : "సంవత్సరం") : t("yr")}` : t("fresher");
const wanted = () => st.me.jobs.map(roleName).join(", ");
function resumeText() {
  const m = st.me;
  return [m.name, wanted(), [m.phone, m.place].filter(Boolean).join(", "), m.edu && `${t("mEdu")}: ${m.edu}`, `${t("mExp").split(" (")[0]}: ${years()}`, m.work, skills().length && `${t("skH")}: ${skills().join(", ")}`].filter(Boolean).join("\n");
}
function drawResume() {
  const m = st.me, s = skills();
  $("cv").innerHTML = `<h3>${esc(m.name) || t("mName")}</h3><p class="j">${esc(wanted())}</p><p>${esc([m.phone, m.place].filter(Boolean).join(", "))}</p>${m.edu ? `<h4>${t("mEdu")}</h4><p>${esc(m.edu)}</p>` : ""}<h4>${t("mExp").split(" (")[0]}</h4><p>${esc(years())}</p>${m.work ? `<p>${esc(m.work)}</p>` : ""}${s.length ? `<h4>${t("skH")}</h4><ul>${s.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}`;
  $("cvsend").href = "https://wa.me/?text=" + encodeURIComponent(resumeText());
}
function drawTools() {
  const m = st.me;
  $("picked").innerHTML = m.jobs.map((i) => `<button data-unpick="${esc(i)}" aria-label="${t("rem")}: ${esc(roleName(i))}"><span>${esc(roleName(i))}</span>${ic("x")}</button>`).join("");
  $("tl").hidden = !m.jobs.length; $("tlnone").hidden = !!m.jobs.length; $("yrs").textContent = m.yrs; $("cvok").textContent = "";
  $("less").setAttribute("aria-label", t("less")); $("more").setAttribute("aria-label", t("more"));
  $("sk").innerHTML = skillList().map(([k, s]) => `<button data-sk="${k}" aria-pressed="${m.sk.includes(k)}">${s[st.l]}</button>`).join("");
  $("iq").innerHTML = [...groups().flatMap((g) => GROUPS[g][1]), ...COMMON_QUESTIONS].map((q) => `<li>${q[st.l]}</li>`).join("");
  const n = similar().length;
  $("simn").textContent = n ? count(n) : t("simno"); $("sim").hidden = !n;
  drawResume();
}
function openOptions() {
  const typed = $("cb").value.trim().slice(0, 60), words = typed.toLowerCase().split(/\s+/);
  const r = ROLES.filter((x) => !st.me.jobs.includes(x[0]) && words.every((w) => (x[1] + " " + x[2]).toLowerCase().includes(w)));
  const o = typed && !r.length ? [[typed, t("use") + esc(typed)]] : r.map((x) => [x[0], `${esc(x[1 + st.l])}<small>${esc(x[2 - st.l])}</small>`]);
  at = Math.min(at, o.length - 1);
  $("opts").innerHTML = o.map(([i, x], n) => `<li role="option" id="o${n}" aria-selected="${n === at}" class="${n === at ? "at" : ""}" data-pick="${esc(i)}">${x}</li>`).join("");
  $("opts").hidden = false; $("cb").setAttribute("aria-expanded", true);
  if (at >= 0) { $("cb").setAttribute("aria-activedescendant", "o" + at); $("o" + at).scrollIntoView({ block: "nearest" }); } else $("cb").removeAttribute("aria-activedescendant");
}
function closeOptions() { at = -1; $("opts").hidden = true; $("cb").setAttribute("aria-expanded", false); $("cb").removeAttribute("aria-activedescendant"); }
function pick(id) { if (!st.me.jobs.includes(id)) st.me.jobs.push(id); $("cb").value = ""; keep(); closeOptions(); $("cb").blur(); drawTools(); }

// ---- owner page
const FIELDS = ["role_id", "title", "employer", "place", "pay", "timing", "whatsapp"];
const ERR = { pin: "epin", wait: "ewait", pin_not_set: "eset", login: "elog", job: "ejob", title: "ejob", employer: "e1", place: "e1", pay: "e1", timing: "e1", whatsapp: "e2" };
const errText = (e) => t(ERR[e.code] || "esrv");
function drawOwner() {
  $("lock").hidden = !!token; $("desk").hidden = !token;
  const now = $("f-role_id").value;
  $("f-role_id").innerHTML = `<option value="">${t("pickph")}</option>` + ROLES.map((r) => `<option value="${r[0]}">${esc(r[1 + st.l])}</option>`).join("");
  $("f-role_id").value = now;
  $("jfh").textContent = t(editing ? "editH" : "add"); $("jsave").textContent = t(editing ? "saveBtn" : "addBtn"); $("jcancel").hidden = !editing;
  $("olist").innerHTML = mine.map((j) => `<div class="card"><div class="head"><div><h2>${esc(title(j))}</h2><p class="mut">${esc(j.employer)}, ${esc(j.place)}</p></div><span class="${j.open ? "emp" : "tag"}">${t(j.open ? "isopen" : "isfilled")}</span></div><div class="row foot"><button class="wide" data-fill="${esc(j.id)}">${t(j.open ? "mfill" : "reopen")}</button><button data-edit="${esc(j.id)}">${t("edit")}</button><button data-job="${esc(j.id)}">${t("view")}</button></div></div>`).join("");
}
function ownerFail(e, box) {
  if (e.code === "login") { keepToken(""); mine = []; editing = ""; drawOwner(); $("perr").textContent = t("elog"); } else $(box).textContent = errText(e);
}
async function loadMine() {
  if (!token) return;
  try { mine = (await call("", { do: "all", token })).jobs; $("oerr").textContent = ""; } catch (e) { ownerFail(e, "oerr"); }
  drawOwner();
}
function clearForm() { editing = ""; $("jf").reset(); $("ferr").textContent = ""; drawOwner(); }

// ---- apply
async function apply(id) {
  const j = jobs?.find((x) => x.id === id) || extra[id];
  asking = id;
  $("dto").textContent = t("to") + j.employer;
  const msg = st.l ? `Hello, I saw your ${title(j)} job (${j.place}) on Bharose. I am interested. Please share the details.` : `నమస్కారం, Bharose లో మీ "${title(j)}" ఉద్యోగం (${j.place}) చూశాను. నాకు ఆసక్తి ఉంది. దయచేసి వివరాలు చెప్పండి.`;
  $("dmsg").textContent = msg; $("dwait").textContent = t("getting"); $("dgo").hidden = $("dagain").hidden = true;
  if (!$("dlg").open) $("dlg").showModal();
  try {
    const { whatsapp } = await call("", { do: "contact", id });
    if (asking !== id) return;
    $("dgo").href = `https://wa.me/91${whatsapp}?text=${encodeURIComponent(msg)}`; $("dgo").hidden = false; $("dwait").textContent = "";
  } catch (e) {
    if (asking !== id) return;
    if (e.code === "filled") { $("dwait").textContent = t("filled"); load(); } else { $("dwait").textContent = t("nonum"); $("dagain").hidden = false; }
  }
}

// ---- page frame
function draw() {
  document.documentElement.lang = st.l ? "en" : "te";
  document.querySelectorAll("[data-i]").forEach((e) => { e.textContent = t(e.dataset.i); });
  document.querySelectorAll("[data-ph]").forEach((e) => { e.placeholder = t(e.dataset.ph); e.setAttribute("aria-label", t(e.dataset.ph)); });
  $("lang").textContent = st.l ? "తెలుగు" : "English"; $("go").setAttribute("aria-label", t("search"));
  for (const s of ["jobs", "job", "tools", "saved", "owner"]) $("v-" + s).hidden = s !== view;
  $("nav").hidden = view === "owner"; $("ask").hidden = view !== "jobs";
  for (const b of $("nav").children) b.dataset.v === (view === "job" ? "jobs" : view) ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current");
  drawList(); drawJob(); drawSaved(); drawTools(); drawOwner();
}
function go(name, id) { const h = name === "job" ? "job-" + id : name; if (location.hash !== "#" + h) location.hash = h; else route(); }
function route() {
  const h = location.hash.slice(1);
  if (h.startsWith("job-")) { view = "job"; cur = decodeURIComponent(h.slice(4)); if (!jobs?.some((j) => j.id === cur)) { delete extra[cur]; loadOne(cur); } }
  else view = ["tools", "saved", "owner"].includes(h) ? h : "jobs";
  $("fok").textContent = $("ferr").textContent = "";
  if (view === "owner") loadMine();
  draw(); $("main").scrollTop = 0;
}
const refocus = (sel) => $("v-" + view).querySelector(sel)?.focus({ preventScroll: true });

document.addEventListener("click", async (e) => {
  const b = e.target.closest("button"); if (!b) return;
  const d = b.dataset;
  if (d.v) go(d.v);
  else if (d.job) go("job", d.job);
  else if (d.apply) apply(d.apply);
  else if ("retry" in d) { delete extra[cur]; load(); if (view === "job") loadOne(cur); }
  else if ("clear" in d) { filter = "all"; $("q").value = ""; drawList(); }
  else if (d.save) { const y = $("main").scrollTop; st.saved = st.saved.includes(d.save) ? st.saved.filter((x) => x !== d.save) : [...st.saved, d.save]; keep(); draw(); $("main").scrollTop = y; refocus(`[data-save="${CSS.escape(d.save)}"]`); }
  else if (d.del) { st.notes.splice(+d.del, 1); keep(); drawSaved(); }
  else if (d.unpick) { st.me.jobs = st.me.jobs.filter((x) => x !== d.unpick); keep(); drawTools(); }
  else if (d.sk) { st.me.sk = st.me.sk.includes(d.sk) ? st.me.sk.filter((x) => x !== d.sk) : [...st.me.sk, d.sk]; keep(); b.setAttribute("aria-pressed", st.me.sk.includes(d.sk)); drawResume(); }
  else if (d.fill) {
    b.disabled = true;
    try { await call("", { do: "status", token, id: d.fill, open: !mine.find((j) => j.id === d.fill).open }); delete extra[d.fill]; load(); await loadMine(); refocus(`[data-fill="${CSS.escape(d.fill)}"]`); } catch (x) { b.disabled = false; ownerFail(x, "oerr"); }
  }
  else if (d.edit) { const j = mine.find((x) => x.id === d.edit); editing = j.id; $("ferr").textContent = $("fok").textContent = ""; drawOwner(); FIELDS.forEach((k) => { $("f-" + k).value = j[k]; }); $("f-urgent").checked = j.urgent; $("main").scrollTop = 0; $("f-role_id").focus(); }
  else if (b.id === "jcancel") clearForm();
  else if (b.id === "out") { keepToken(""); mine = []; clearForm(); }
  else if (b.id === "less" || b.id === "more") { st.me.yrs = Math.max(0, Math.min(45, st.me.yrs + (b.id === "more" ? 1 : -1))); keep(); $("yrs").textContent = st.me.yrs; drawResume(); }
  else if (b.id === "sim") { const c = new Set(similar().map((j) => cat(group(j.role_id)))); filter = c.size === 1 ? [...c][0] : "all"; $("q").value = ""; go("jobs"); }
  else if (b.id === "cvpdf") window.print();
  else if (b.id === "cvcopy") { try { await navigator.clipboard.writeText(resumeText()); $("cvok").textContent = t("copied"); } catch { $("cvok").textContent = t("nocopy"); } }
  else if (b.id === "dagain") apply(asking);
  else if (b.id === "dx") $("dlg").close();
  else if (b.id === "lang") { st.l = st.l ? 0 : 1; keep(); ["ferr", "fok", "perr", "oerr"].forEach((i) => { $(i).textContent = ""; }); draw(); }
});
$("dlg").addEventListener("close", () => { asking = ""; });
$("jobf").addEventListener("change", (e) => { filter = e.target.value; drawList(); });
$("q").addEventListener("input", () => { drawList(); $("main").scrollTop = 0; });
$("ask").addEventListener("submit", (e) => { e.preventDefault(); $("q").blur(); });
$("nf").addEventListener("submit", (e) => { e.preventDefault(); const n = $("note").value.trim(); if (!n) return; st.notes.unshift(n); $("note").value = ""; keep(); drawSaved(); });
for (const k of ["name", "phone", "place", "edu", "work", "own"]) { $("m-" + k).value = st.me[k]; $("m-" + k).addEventListener("input", (e) => { st.me[k] = e.target.value; keep(); drawResume(); }); }
for (const ev of ["focus", "click"]) $("cb").addEventListener(ev, openOptions);
$("cb").addEventListener("input", () => { at = -1; openOptions(); });
$("cb").addEventListener("blur", closeOptions);
$("cb").addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); at = Math.max(0, at + (e.key === "ArrowDown" ? 1 : -1)); openOptions(); }
  else if (e.key === "Enter") { e.preventDefault(); const l = $("opts").children[Math.max(0, at)]; if (!$("opts").hidden && l && (at >= 0 || $("cb").value.trim())) pick(l.dataset.pick); }
  else if (e.key === "Escape") closeOptions();
});
$("opts").addEventListener("mousedown", (e) => e.preventDefault());
$("opts").addEventListener("click", (e) => { const l = e.target.closest("li"); if (l) pick(l.dataset.pick); });
$("lock").addEventListener("submit", async (e) => {
  e.preventDefault(); $("perr").textContent = "";
  try { keepToken((await call("", { do: "login", pin: $("pin").value })).token); $("pin").value = ""; await loadMine(); } catch (x) { $("perr").textContent = errText(x); }
});
$("jf").addEventListener("submit", async (e) => {
  e.preventDefault(); $("ferr").textContent = $("fok").textContent = ""; $("jsave").disabled = true;
  const job = Object.fromEntries(FIELDS.map((k) => [k, $("f-" + k).value])); job.urgent = $("f-urgent").checked;
  try { const was = editing; await call("", { do: "save", token, id: editing, job }); clearForm(); $("fok").textContent = t(was ? "saved2" : "added"); load(); await loadMine(); } catch (x) { ownerFail(x, "ferr"); }
  $("jsave").disabled = false;
});
addEventListener("hashchange", route);
document.addEventListener("visibilitychange", () => { if (!document.hidden && view !== "owner") load(); });
route(); load();
