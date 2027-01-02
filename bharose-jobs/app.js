import { API } from "./config.js";
import { T } from "./words.js";
import { AREAS } from "./areas.js";
import { start, loadClub, clubRoute, clubEnter, clubDraw, clubBack, clubDoor, isClub, attIds, setAtt, strip, waitWord, ownerForms, ownerData } from "./club.js";
import { DOOR, HINTS, big, setBig } from "./doors.js";
import { forget } from "./kit.js";
import { startZone, zoneHome, zoneRoute, zoneEnter, zoneDraw, zoneBack, zoneColor, zonePlain, isZone, loadZone, zoneOwner, zoneOwnerData, ownResume, zoneWord } from "./zone.js";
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

// Logged in with the WhatsApp button: a key kept on this phone. me = what the server says about this person.
const KEY2 = KEY + "-in";
let key = "", me = null, pending = "", posting = "", note = null, wl = "";
try { key = localStorage.getItem(KEY2) || ""; } catch { /* private mode */ }
const keepKey = (v) => { key = v; try { v ? localStorage.setItem(KEY2, v) : localStorage.removeItem(KEY2); } catch { /* private mode */ } };
{ // Take the one-time code out of the address at once, so it is not kept in history or shared.
  const u = new URL(location.href);
  if (u.searchParams.has("wl")) { wl = u.searchParams.get("wl").trim(); u.searchParams.delete("wl"); history.replaceState(null, "", u.pathname + u.search + u.hash); }
}

let jobs = null, failed = false, extra = {}, mine = [], editing = "", view = "jobs", cur = "", filter = "all", at = -1;
const t = (k) => T[k][st.l];

// ---- server
async function call(path, body, big, who = "x-owner") {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), big ? 90000 : 12000);
  try {
    const r = await fetch(API + path, { signal: stop.signal, ...(body && { method: "POST", headers: { "content-type": "application/json", ...(big && { [who]: big }) }, body: JSON.stringify(body) }) });
    const d = await r.json();
    if (!r.ok) throw Object.assign(new Error(d.error), { code: d.error });
    return d;
  } finally { clearTimeout(timer); }
}
// A person's own photo, voice note or PDF.
async function file(body) {
  const r = await fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error("file"); return r.blob();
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

const I = { mark: '<path d="M6 3h12v18l-6-5-6 5z"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>' };
const ic = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;

const person = () => me.name || "+" + me.phone;
function applyButton(j) {
  if (!j.open || door() === "staff") return "";
  if (me?.applies.some((a) => a.job_id === j.id)) return `<span class="done wide">${t("applied")}</span>`;
  return `<button class="go wide" data-apply="${esc(j.id)}">${t("apply2")}</button>`;
}
const pic = (e) => `<i class="pic" aria-hidden="true">${e}</i>`;
const fact = (e, v, c = "") => v ? `<div class="${c}"><i aria-hidden="true">${e}</i><span>${esc(v)}</span></div>` : "";
function card(j, full) {
  const s = st.saved.includes(j.id), tag = !j.open ? t("isfilled") : j.urgent ? "⚡ " + t("urgent") : "";
  return `<article class="card ${j.open && j.urgent ? "hot" : ""}"><div class="head"><div><h2>${esc(title(j))}</h2><p class="emp">${esc(j.employer)}</p></div>${tag && `<span class="tag">${tag}</span>`}</div><div class="facts">${fact("📍", j.place)}${fact("💰", j.pay, "pay")}${fact("🕒", j.timing)}</div>${strip(j.pics)}<div class="row">${applyButton(j)}${full ? "" : `<button class="wide" data-job="${esc(j.id)}">${t("details")}</button>`}<button class="icon ${s ? "on" : ""}" data-save="${esc(j.id)}" aria-pressed="${s}" aria-label="${t(s ? "unsave" : "save")}: ${esc(title(j))}">${ic("mark")}</button></div></article>`;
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
  const j = jobs?.find((x) => x.id === cur) || extra[cur];
  if (!j) { $("v-job").innerHTML = waiting(); return; }
  if (j.err) { $("v-job").innerHTML = `<div class="card"><p>${t("neterr")}</p><button class="solid foot" data-retry>${t("retry")}</button></div>`; return; }
  const closed = j.gone || !j.open;
  $("v-job").innerHTML = (closed ? `<h1>${t(j.gone ? "missing" : "filled")}</h1>` : "") + (j.gone ? "" : card(j, true)) + (closed && jobs?.length ? `<h2 class="foot">${t("others")}</h2>${jobs.map((x) => card(x)).join("")}` : "");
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
// The resume as one page: from the resume tool, or from the details the person saved.
function cv() {
  const m = st.me, d = me?.details || {}, name = m.name || d.name || me?.name || "", want = wanted() || (d.role_id ? d.title || roleName(d.role_id) : ""); if (!name || !want) return null;
  const y = m.yrs || d.years || 0, w = (k, v) => v && `${t(k).split(" (")[0]}: ${v}`;
  return { name, sub: [want, m.place || d.place].filter(Boolean).join(", "), lines: [w("mPhone", m.phone || (me ? "+" + me.phone : "")), w("mEdu", m.edu || d.edu), w("mExp", y ? `${y} ${y === 1 ? (st.l ? "year" : "సంవత్సరం") : t("yr")}` : t("fresher")), m.work || d.work, w("skH", skills().join(", "))].filter(Boolean) };
}
function drawResume() {
  const m = st.me, s = skills();
  $("cv").innerHTML = `<h3>${esc(m.name) || t("mName")}</h3><p class="j">${esc(wanted())}</p><p>${esc([m.phone, m.place].filter(Boolean).join(", "))}</p>${m.edu ? `<h4>${t("mEdu")}</h4><p>${esc(m.edu)}</p>` : ""}<h4>${t("mExp").split(" (")[0]}</h4><p>${esc(years())}</p>${m.work ? `<p>${esc(m.work)}</p>` : ""}${s.length ? `<h4>${t("skH")}</h4><ul>${s.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}`;
}
function drawTools() {
  const m = st.me;
  $("picked").innerHTML = m.jobs.map((i) => `<button data-unpick="${esc(i)}" aria-label="${t("rem")}: ${esc(roleName(i))}"><span>${esc(roleName(i))}</span>${ic("x")}</button>`).join("");
  $("tl").hidden = !m.jobs.length; $("tlnone").hidden = !!m.jobs.length; $("yrs").textContent = m.yrs; $("cvok").textContent = "";
  $("less").setAttribute("aria-label", t("less")); $("more").setAttribute("aria-label", t("more"));
  $("sk").innerHTML = skillList().map(([k, s]) => `<button data-sk="${k}" aria-pressed="${m.sk.includes(k)}">${s[st.l]}</button>`).join("");
  drawTool();
  const n = similar().length;
  $("simn").textContent = n ? count(n) : t("simno"); $("sim").hidden = !n;
  drawResume();
}
// One tool at a time. Practice shows one question at a time.
let tool = "", qn = 0;
const questions = () => [...groups().flatMap((g) => GROUPS[g][1]), ...COMMON_QUESTIONS];
function drawTool() {
  for (const [k, c] of [["skills", "skcard"], ["resume", "cvcard"], ["practice", "iqcard"]]) $(c).hidden = tool !== k;
  const q = questions(), last = qn >= q.length - 1;
  qn = Math.min(qn, q.length - 1); $("iq").textContent = q[qn][st.l]; $("iqn").textContent = `${qn + 1} / ${q.length}`;
  $("iqback").hidden = tool !== "practice" || !qn; $("tdone").textContent = t(tool === "practice" && !last ? "next" : "finish");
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

// ---- login with the WhatsApp button
function say(k, good, extraText = "", again = false) { note = k && { k, good, extraText, again }; drawSay(); }
function drawSay() {
  $("say").hidden = !note || (view === "home" && note.extraText === "who" && !!me); if (!note) return;
  $("say").className = "say" + (note.good ? " good" : ""); $("sayt").textContent = t(note.k) + (note.extraText === "who" ? (me ? person() : "") : note.extraText); $("again").hidden = !note.again;
}
async function enter() {
  say("entering", true);
  try {
    const r = await call("", { do: "enter", code: wl }); wl = ""; keepKey(r.token); me = r.me; say("in1", true, "who");
    home();
  } catch (e) {
    const why = { used: "wused", expired: "wexp", bad_code: "wbad" }[e.code];
    if (!why) return say("wnet", false, "", true);
    wl = ""; await loadMe();
    // The same button tapped twice on a phone that is already logged in is not a problem.
    if (me && e.code !== "bad_code") { say("still", true, "who"); home(); } else say(why, false);
  }
}
// Six doors of the menu. The two jobs buttons in WhatsApp come in at "seek" or "staff"; any other way shows the menu.
const DOORS = { seek: "jobs", staff: "jobs", bneed: "business", boffer: "business", wneed: "work", woffer: "work" };
const DOORPIC = { seek: "👩‍⚕️", staff: "🏥", bneed: "🧾", boffer: "💼", wneed: "🔧", woffer: "👷" };
const door = () => DOORS[st.door] ? st.door : "seek", svc = () => DOORS[door()] !== "jobs", kindOf = () => door().slice(1);
let came = Object.hasOwn(DOORS, location.hash.slice(1));
const home = () => { if (came) openDoor(me.role === "employer" ? "staff" : "seek"); else go("home"); came = false; };
function openDoor(d) {
  if (d === "staff" && !me && !key) return needLogin();
  st.door = d; keep();
  go(d === "staff" ? (me && !me.jobs.length ? "post" : "mine") : d === "seek" ? (me && !me.details && came ? "details" : "jobs") : "board");
}
function needLogin() {
  if (!$("dlg").open) $("dlg").showModal();
}
async function loadMe() {
  if (!key) return;
  try { me = (await call("", { do: "me", token: key })).me; draw(); } catch (e) { if (e.code === "enter") lost(); else if (view === "mine") $("merr").textContent = t("esrv"); }
}
function lost() { keepKey(""); me = null; forget(); pending = ""; say("ended", false); setBig(""); go("home"); }
// One action by the person who is logged in. The answer always holds their fresh list.
async function act(body, box) {
  try { me = (await call("", { ...body, token: key })).me; if (box) $(box).textContent = ""; return true; } catch (e) {
    if (e.code === "enter") { lost(); return false; }
    if (box) $(box).textContent = t({ job: "ejob", details: ["addpost", "ask"].includes(body.do) ? "ename" : "edet", employer: "e1", place: "e1", pay: "e1", timing: "e1", title: "ejob", filled: "filled", many: "many", cat: "ecat", note: "enote", nonum: "enonum", medicine: "emed", manyposts: "emany", gone: "egone" }[e.code] || "esrv");
    if (e.code === "gone") loadPosts();
    if (e.code === "missing" || e.code === "filled") { load(); loadMe(); }
    return false;
  }
}
const roleOf = (v) => { const s = v.trim(), r = ROLES.find((x) => x[1] === s || x[2].toLowerCase() === s.toLowerCase()); return r ? { role_id: r[0], title: "" } : { role_id: s ? "other" : "", title: s }; };
const jobText = (d) => d.title || roleName(d.role_id);
const tel = (p) => "+" + p;
function peopleHtml(j) {
  return j.people.map((a) => `<div class="person"><b>${esc(a.name)}</b> <span class="tag">${t("p_" + a.status)}</span><p>${esc([jobText(a), a.years ? a.years + " " + t("yr") : t("fresher"), a.place].join(", "))}</p>${a.edu ? `<p class="mut">${esc(a.edu)}</p>` : ""}${a.work ? `<p class="mut">${esc(a.work)}</p>` : ""}${a.status === "new" && j.open ? `<div class="row foot"><button class="go wide" data-pick2="${a.id}" data-yes="1">${t("choose")}</button><button class="wide" data-pick2="${a.id}">${t("nosuit")}</button></div>` : ""}${a.phone ? `<a class="a call" href="tel:${tel(esc(a.phone))}">${tel(esc(a.phone))}</a>` : ""}</div>`).join("");
}
function drawMine() {
  $("roles").innerHTML = ROLES.map((r) => `<option value="${esc(r[1 + st.l])}">`).join("");
  $("dsave").textContent = t(pending ? "detGo" : "detBtn"); $("ph").textContent = t(posting ? "editH" : "postH"); $("psave").textContent = t(posting ? "saveBtn" : "postBtn");
  if (!me) { $("mlist").innerHTML = key ? waiting() : ""; $("who").textContent = $("mineh").textContent = ""; return; }
  const boss = door() === "staff";
  $("navmine").textContent = t(boss ? "myJobs" : "navAppl"); $("mineh").textContent = t(boss ? "myJobs" : "myAppl"); $("who").textContent = person();
  $("mlist").innerHTML = boss
    ? (me.jobs.map((j) => `<article class="card"><div class="head"><div><h2>${esc(title(j))}</h2><p class="mut">${esc([j.employer, j.place, j.pay].join(", "))}</p></div><span class="${j.open ? "emp" : "tag"}">${t(j.open ? "isopen" : j.stopped ? "stoppedT" : "isfilled")}</span></div>${peopleHtml(j) || (j.open ? `<p class="mut foot">${t("noPeople")}</p>` : "")}${j.stopped ? "" : `<div class="row foot"><button class="wide" data-close="${esc(j.id)}">${t(j.open ? "mfill" : "reopen")}</button><button data-edit2="${esc(j.id)}">${t("edit")}</button></div>`}</article>`).join("") || `<p class="mut foot">${t("noMine")}</p>`) + `<button class="solid foot" data-new>${t(me.jobs.length ? "another" : "postH")}</button>`
    : (me.applies.map((a) => `<article class="card"><h2>${esc(title(a))}</h2><p class="mut">${esc([a.employer, a.place, a.pay].join(", "))}</p><p class="emp foot">${t("s_" + a.status)}</p>${a.status === "chosen" ? `<p>${t("askNo")}</p><div class="row foot"><button class="go wide" data-reply="${a.id}" data-yes="1">${t("yes")}</button><button class="wide" data-reply="${a.id}">${t("no")}</button></div>` : ""}</article>`).join("") || `<p class="mut foot">${t("noAppl")}</p>`) + `<button class="foot" data-v="details">${t("detEdit")}</button>`;
}
// ---- services: business services, and home and daily work
let posts = null, askId = "";
async function loadPosts() { try { posts = (await call("?posts=1")).posts; } catch { posts = posts || { bad: 1 }; } draw(); }
const catName = (a, c) => AREAS[a].find((x) => x[0] === c)?.[1 + st.l] ?? c;
const catPic = (a, c) => AREAS[a].find((x) => x[0] === c)?.[3] ?? "🛠️";
const postText = (p) => `<div class="head">${pic(catPic(p.area, p.cat))}<div><h2>${esc(catName(p.area, p.cat))}</h2>${p.note ? `<p>${esc(p.note)}</p>` : ""}</div></div><div class="facts">${fact("📍", p.place)}${fact("💰", p.rate, "pay")}${fact("👤", p.name)}</div>${strip(p.pics)}`;
const callBtn = (p) => p ? `<a class="a call" href="tel:${tel(esc(p))}">${tel(esc(p))}</a>` : "";
function drawServices() {
  $("homep").textContent = me ? t("in1") + person() : key ? "" : t("homeP1"); $("leave2").hidden = !me;
  zoneHome($("doors"));
  if (!svc()) return;
  const area = DOORS[door()], k = kindOf(), other = k === "need" ? "offer" : "need";
  const pickd = $("bcat").value; $("bcat").innerHTML = `<option value="">${t("allc")}</option>` + AREAS[area].map((c) => `<option value="${c[0]}">${esc(c[1 + st.l])}</option>`).join(""); $("bcat").value = AREAS[area].some((c) => c[0] === pickd) ? pickd : "";
  $("cats").innerHTML = AREAS[area].map((c) => `<option value="${esc(c[1 + st.l])}">`).join("");
  $("bpic").textContent = DOORPIC[{ bneed: "boffer", boffer: "bneed", wneed: "woffer", woffer: "wneed" }[door()]]; $("bh").textContent = t("b_" + door()); $("bp").textContent = t(area === "work" ? "gWork" : "gBiz"); $("badd").textContent = $("ah").textContent = t("a_" + k); $("acl").textContent = t("c_" + k);
  const seen = Array.isArray(posts) ? posts.filter((p) => p.area === area && p.kind === other && (!$("bcat").value || p.cat === $("bcat").value)) : null;
  $("blist").innerHTML = !posts ? `<p class="spin">…</p>` : !seen ? `<div class="card"><p>${t("neterr")}</p><button class="solid foot" data-posts>${t("retry")}</button></div>` : seen.map((p) => {
    const mineP = me?.posts.some((x) => x.id === p.id), a = me?.asks.find((x) => x.post_id === p.id);
    return `<article class="card">${postText(p)}${mineP ? `<span class="done">${t("yours")}</span>` : a ? `<span class="done">${t("k_" + a.status)}</span>` : `<button class="go" data-keen="${esc(p.id)}">${t("keenS")}</button>`}</article>`;
  }).join("") || `<p class="mut foot">${t("noposts")}</p>`;
  const p = Array.isArray(posts) && posts.find((x) => x.id === askId);
  $("keen").innerHTML = p ? postText(p) + `<p>${t("keenP")}</p><p class="safe">${t("safe")}</p>` : posts ? `<p>${t("egone")}</p>` : ""; $("ksend").hidden = !p; $("knl").hidden = !p || !!me?.name;
  if (!me) { $("plist").innerHTML = key ? waiting() : ""; return; }
  const mineL = me.posts.filter((x) => x.area === area), asks = me.asks.filter((x) => x.area === area);
  $("plist").innerHTML = (mineL.map((x) => `<article class="card"><span class="${x.open ? "emp" : "tag"}">${t(x.stopped ? "stoppedT" : x.open ? "isopen" : "isend")}</span>${postText(x)}${x.people.map((q) => `<div class="person"><b>${esc(q.name)}</b> <span class="tag">${t("w_" + q.status)}</span>${q.status === "new" ? `<div class="row foot"><button class="go wide" data-share="${q.id}" data-yes="1">${t("shareB")}</button><button class="wide" data-share="${q.id}">${t("no")}</button></div>` : ""}${callBtn(q.phone)}</div>`).join("")}${x.open ? `<button class="foot" data-end="${x.id}">${t("endB")}</button>` : ""}</article>`).join("") || `<p class="mut foot">${t("nomine")}</p>`)
    + (asks.length ? `<h2 class="foot">${t("sentH")}</h2>` + asks.map((x) => `<article class="card">${postText(x)}<p class="emp">${t("k_" + x.status)}</p>${callBtn(x.phone)}</article>`).join("") : "");
}
function fillDetails() {
  const d = me?.details, m = st.me;
  const v = d ? { ...d, job: jobText(d) } : { job: m.jobs[0] ? roleName(m.jobs[0]) : "", name: m.name || me?.name || "", place: m.place, years: m.yrs || "", edu: m.edu, work: m.work };
  for (const k of ["job", "name", "place", "years", "edu", "work"]) $("d-" + k).value = v[k] ?? "";
}
function fillPost() {
  const j = me?.jobs?.find((x) => x.id === posting), last = me?.jobs?.[0];
  $("p-job").value = j ? title(j) : ""; for (const k of ["pay", "timing"]) $("p-" + k).value = j?.[k] ?? ""; for (const k of ["employer", "place"]) $("p-" + k).value = (j || last)?.[k] ?? ""; $("p-urgent").checked = !!j?.urgent;
}

// ---- owner page
let oposts = [];
const FIELDS = ["role_id", "title", "employer", "place", "pay", "timing", "whatsapp"];
const ERR = { pin: "epin", wait: "ewait", pin_not_set: "eset", login: "elog", job: "ejob", title: "ejob", employer: "e1", place: "e1", pay: "e1", timing: "e1", whatsapp: "e2" };
const errText = (e) => t(ERR[e.code] || "esrv");
function drawOwner() {
  $("lock").hidden = !!token; $("desk").hidden = !token;
  const now = $("f-role_id").value;
  $("f-role_id").innerHTML = `<option value="">${t("pickph")}</option>` + ROLES.map((r) => `<option value="${r[0]}">${esc(r[1 + st.l])}</option>`).join("");
  $("f-role_id").value = now;
  $("jfh").textContent = t(editing ? "editH" : "add"); $("jsave").textContent = t(editing ? "saveBtn" : "addBtn"); $("jcancel").hidden = !editing;
  $("oposts").innerHTML = token ? zoneOwner() + ownerPosts() : ""; ownerForms(!!token);
  $("olist").innerHTML = mine.map((j) => `<div class="card"><div class="head"><div><h2>${esc(title(j))}</h2><p class="mut">${esc(j.employer)}, ${esc(j.place)}</p></div><span class="${j.open ? "emp" : "tag"}">${t(j.open ? "isopen" : "isfilled")}</span></div>${j.member_id ? `<p class="mut">${t("byEmp")}+${esc(j.member_phone)}</p>` : peopleHtml(j)}<div class="row foot"><button class="wide" data-fill="${esc(j.id)}">${t(j.open ? "mfill" : "reopen")}</button>${j.member_id ? "" : `<button data-edit="${esc(j.id)}">${t("edit")}</button>`}<button data-job="${esc(j.id)}">${t("view")}</button></div></div>`).join("");
}
function ownerPosts() { return oposts.length ? `<h2 class="foot">${t("oPosts")}</h2>` + oposts.map((p) => `<div class="card">${postText(p)}<p class="mut">+${esc(p.phone)}</p><button class="foot" data-stop="${p.id}">${t("endB")}</button></div>`).join("") : ""; }
function ownerFail(e, box) {
  if (e.code === "login") { keepToken(""); mine = []; editing = ""; drawOwner(); $("perr").textContent = t("elog"); } else $(box).textContent = errText(e);
}
async function loadMine() {
  if (!token) return;
  try { const all = await call("", { do: "all", token }); mine = all.jobs; oposts = all.posts; ownerData(all); zoneOwnerData(all); $("oerr").textContent = ""; } catch (e) { ownerFail(e, "oerr"); }
  drawOwner();
}
function clearForm() { editing = ""; $("jf").reset(); $("ferr").textContent = ""; drawOwner(); }

// ---- apply
async function apply(id) {
  if (me) {
    if (!me.details) { pending = id; return go("details"); }
    const ok = await act({ do: "apply", id });
    if (ok) go("mine"); else if (me) { say("esrv", false); draw(); }
    return;
  }
  needLogin();
}

// ---- page frame
function draw() {
  document.documentElement.lang = st.l ? "en" : "te";
  document.querySelectorAll("[data-i]").forEach((e) => { e.textContent = t(e.dataset.i); });
  document.querySelectorAll("[data-ph]").forEach((e) => { e.placeholder = t(e.dataset.ph); e.setAttribute("aria-label", t(e.dataset.ph)); });
  const plain = ["job", "details", "post", "tool", "add", "keen", "channel", "chat", "room", "newmeet"].includes(view) || zonePlain(view), three = view === "home" && !big();
  // Each part has its own colour.
  document.body.classList.toggle("plain", plain); document.body.dataset.a = isZone(view) ? zoneColor(view) || DOOR[big() || "jobs"].a : view === "owner" || three ? "" : view === "home" || isClub(view) ? DOOR[big() || "jobs"].a : DOORS[door()];
  document.body.classList.toggle("doors", three); document.body.classList.toggle("nohint", !HINTS); $("three").hidden = three || view === "owner"; $("three").setAttribute("aria-label", zoneWord("three")); $("appn").textContent = three || view === "owner" ? t("app") : DOOR[big() || "jobs"].n[st.l]; $("appt").textContent = three || view === "owner" ? t("tag") : zoneWord("three"); $("plusq").setAttribute("aria-label", zoneWord("plusp")); $("bar").hidden = !plain;
  document.querySelectorAll("[data-who]").forEach((e) => { e.textContent = me ? person() : ""; });
  document.documentElement.dataset.theme = st.dark ? "dark" : "light"; $("dark").textContent = st.dark ? "☀️" : "🌙"; $("dark").setAttribute("aria-label", t(st.dark ? "lightB" : "darkB")); $("quick").hidden = view === "owner" || three || isZone(view); $("v-zone").hidden = !isZone(view);
  $("lang2").textContent = $("lang").textContent = st.l ? "తెలుగు" : "English"; $("go").setAttribute("aria-label", t("search"));
  for (const s of ["jobs", "job", "tools", "saved", "owner", "mine", "details", "post", "tool", "home", "board", "add", "posts", "keen", "train", "circles", "newmeet", "profile"]) $("v-" + s).hidden = s !== view;
  $("nav").hidden = view === "owner" || view === "home" || isClub(view) || isZone(view); $("tabs").hidden = view === "owner" || three; $("leave3").hidden = !me; $("ask").hidden = view !== "jobs";
  for (const b of $("nav").children) { const f = b.dataset.for; b.hidden = f === "svc" ? !svc() : f === "jobs" ? svc() || !me : f ? door() !== f : false; }
  for (const b of $("nav").children) b.dataset.v === (view === "job" ? "jobs" : view) ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current");
  drawList(); drawJob(); drawSaved(); drawTools(); drawOwner(); drawMine(); drawServices(); drawSay(); clubDraw(view); zoneDraw(view); if (isZone(view)) $("say").hidden = true;
}
function go(name, id) { if (name === "home" && big()) name = "d-" + big(); const h = name === "job" ? "job-" + id : name; if (location.hash !== "#" + h) location.hash = h; else route(); }
function route() {
  const h = location.hash.slice(1); let z = "";
  if (h.startsWith("job-")) { view = "job"; cur = decodeURIComponent(h.slice(4)); if (!jobs?.some((j) => j.id === cur)) { delete extra[cur]; loadOne(cur); } }
  else if (["skills", "resume", "practice"].includes(h) && st.me.jobs.length) { view = "tool"; if (tool !== h) qn = 0; tool = h; }
  else if (h.startsWith("d-") && Object.hasOwn(DOOR, h.slice(2))) { view = "home"; setBig(h.slice(2)); }
  else if (h === "home" || h === "") { view = "home"; setBig(""); }
  else if (clubRoute(h)) view = clubRoute(h);
  else if ((z = zoneRoute(h))) view = z;
  else if (Object.hasOwn(DOORS, h)) { st.door = h; view = h === "staff" ? (key ? "mine" : "home") : h === "seek" ? "jobs" : "board"; }
  else if (h.startsWith("keen-")) { askId = h.slice(5); view = svc() && key ? "keen" : "home"; }
  else view = ["jobs", "tools", "saved", "owner"].includes(h) || (["mine", "details", "post"].includes(h) && key) || (svc() && (h === "board" || (["add", "posts"].includes(h) && key))) ? h : "home";
  if (["jobs", "job", "tools", "tool", "saved", "details"].includes(view) && door() !== "seek") st.door = "seek";
  if (view === "post") st.door = "staff";
  if (view === "mine" && svc()) st.door = "seek";
  // Every page belongs to one door, also when it is opened from a link.
  if (["jobs", "job", "tools", "tool", "saved", "details", "mine", "post"].includes(view)) setBig("jobs"); else if (["board", "add", "posts", "keen"].includes(view)) setBig(DOORS[door()] === "business" ? "biz" : "work"); else if (view !== "home" && view !== "owner" && (clubDoor(view) || !big())) setBig(clubDoor(view) || "jobs");
  if (["board", "keen"].includes(view)) loadPosts();
  if (view === "add") { $("af").reset(); $("a-name").value = me?.name || ""; $("a-place").value = me?.posts?.[0]?.place || me?.place || ""; }
  $("aerr").textContent = $("kerr").textContent = $("serr").textContent = "";
  if (view !== "details") pending = "";
  if (view !== "post") posting = "";
  if (view === "details") fillDetails();
  if (view === "post") fillPost();
  $("derr").textContent = $("pperr").textContent = $("merr").textContent = "";
  $("fok").textContent = $("ferr").textContent = "";
  if (view === "owner") loadMine();
  clubEnter(view); if (view === "post" && posting) setAtt(me?.jobs.find((x) => x.id === posting)?.pics || []); zoneEnter(view); draw(); $("main").scrollTop = 0;
}
const refocus = (sel) => $("v-" + view).querySelector(sel)?.focus({ preventScroll: true });

document.addEventListener("click", async (e) => {
  const b = e.target.closest("button"); if (!b) return;
  const d = b.dataset;
  if (d.v || d.job || d.apply) { if (note && !note.again) note = null; }
  if (d.v === "add" && !key || d.v === "posts" && !key) needLogin();
  else if (d.v) { go(d.v); if (["mine", "posts", "home"].includes(d.v)) loadMe(); }
  else if (b.id === "again") enter();
  else if (["leave", "leave2", "leave3"].includes(b.id)) { const k = key; keepKey(""); me = null; forget(); setBig(""); call("", { do: "leave", token: k }).catch(() => {}); go("home"); }
  else if ("new" in d) go("post");
  else if (d.edit2) { posting = d.edit2; go("post"); }
  else if (d.reply || d.close || (d.pick2 && view === "mine")) {
    b.disabled = true;
    await act(d.reply ? { do: "reply", id: d.reply, yes: !!d.yes } : d.close ? { do: "close", id: d.close, open: !me.jobs.find((j) => j.id === d.close).open } : { do: "pick", id: d.pick2, yes: !!d.yes }, "merr");
    b.disabled = false; if (d.close) load(); const y = $("main").scrollTop; draw(); $("main").scrollTop = y;
  }
  else if (d.pick2) { b.disabled = true; try { await call("", { do: "pick", token, id: d.pick2, yes: !!d.yes }); await loadMine(); } catch (x) { b.disabled = false; ownerFail(x, "oerr"); } }
  else if (d.job) go("job", d.job);
  else if (d.apply) apply(d.apply);
  else if (b.id === "back") { if (note?.good) note = null; go(zoneBack(view) || clubBack(view) || (view === "add" || view === "keen" ? "board" : view === "tool" ? "tools" : view === "post" && me?.jobs.length ? "mine" : view === "details" && me?.details && !pending ? "mine" : view === "post" ? "home" : "jobs")); }
  else if (b.id === "dark") { st.dark = !st.dark; keep(); const y = $("main").scrollTop; draw(); $("main").scrollTop = y; }
  else if (d.q) { came = false; filter = d.q === "urgent" ? "urgent" : "all"; if (d.q === "resume") go("tools"); else { openDoor(d.q === "urgent" ? "seek" : d.q); draw(); $("main").scrollTop = 0; } }
  else if (d.door) openDoor(d.door);
  else if (d.big) { if (note?.good) note = null; setBig(d.big); go("home"); }
  else if (b.id === "three") { setBig(""); go("home"); }
  else if ("posts" in d) loadPosts();
  else if (d.keen) { if (key) go("keen-" + d.keen); else needLogin(); }
  else if (b.id === "ksend") { b.disabled = true; const ok = await act({ do: "ask", id: askId, name: $("k-name").value }, "kerr"); b.disabled = false; if (ok) { say("keenOk", true); go("posts"); } }
  else if (d.share || d.end) { b.disabled = true; await act(d.share ? { do: "share", id: d.share, yes: !!d.yes } : { do: "endpost", id: d.end }, "serr"); b.disabled = false; const y = $("main").scrollTop; draw(); $("main").scrollTop = y; }
  else if (d.stop) { b.disabled = true; try { await call("", { do: "stoppost", token, id: d.stop }); await loadMine(); } catch (x) { b.disabled = false; ownerFail(x, "oerr"); } }
  else if (d.tool) { qn = 0; go(d.tool); }
  else if (b.id === "iqback") { qn--; drawTool(); }
  else if (b.id === "tdone") { if (tool === "practice" && qn < questions().length - 1) { qn++; drawTool(); } else go("tools"); }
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
  else if (b.id === "dx") $("dlg").close();
  else if (b.id === "lang" || b.id === "lang2") { st.l = st.l ? 0 : 1; keep(); ["ferr", "fok", "perr", "oerr"].forEach((i) => { $(i).textContent = ""; }); draw(); }
});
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
$("df").addEventListener("submit", async (e) => {
  e.preventDefault(); $("dsave").disabled = true;
  const v = (k) => $("d-" + k).value.trim(), then = pending;
  const ok = await act({ do: "details", details: { ...roleOf(v("job")), name: v("name"), place: v("place"), years: v("years") === "" ? 0 : Number(v("years")), edu: v("edu"), work: v("work") } }, "derr");
  $("dsave").disabled = false; if (!ok) return;
  if (then) { pending = ""; await apply(then); } else go("jobs");
});
$("pf").addEventListener("submit", async (e) => {
  e.preventDefault(); $("psave").disabled = true;
  const v = (k) => $("p-" + k).value, files = attIds(); if (!files) { $("pperr").textContent = waitWord(); $("psave").disabled = false; return; }
  const ok = await act({ do: "post", id: posting, files, job: { ...roleOf(v("job")), employer: v("employer"), place: v("place"), pay: v("pay"), timing: v("timing"), urgent: $("p-urgent").checked } }, "pperr");
  $("psave").disabled = false; if (ok) { say(posting ? "saved2" : "posted", true); load(); go("mine"); }
});
$("bcat").addEventListener("change", drawServices);
$("af").addEventListener("submit", async (e) => {
  e.preventDefault(); $("asave").disabled = true;
  const v = (k) => $("a-" + k).value.trim(), area = DOORS[door()], c = AREAS[area].find((x) => x[1] === v("cat") || x[2].toLowerCase() === v("cat").toLowerCase());
  const files = attIds(); if (!files) { $("aerr").textContent = waitWord(); $("asave").disabled = false; return; }
  // A name that is not in the list goes as "Other" with the name in the details.
  const ok = await act({ do: "addpost", name: v("name"), files, post: { area, kind: kindOf(), cat: c ? c[0] : v("cat") ? "other" : "", note: c ? v("note") : [v("cat"), v("note")].filter(Boolean).join(": "), place: v("place"), rate: v("rate") } }, "aerr");
  $("asave").disabled = false; if (ok) { say("postOk", true); go("posts"); }
});
addEventListener("hashchange", route);
document.addEventListener("visibilitychange", () => { if (!document.hidden && view !== "owner") { load(); loadMe(); if (view === "board") loadPosts(); if (isClub(view)) loadClub(); if (["home", "zone", "zmine"].includes(view)) loadZone(); } });
const ctx = { st, esc, call, file, cv, ownResume, keep, go, draw, act, lost, needLogin, loadMe, loadMine, loadPosts, me: () => me, key: () => key, token: () => token, view: () => view, posts: () => posts, cat: (c) => catName("work", c) };
start(ctx); startZone(ctx);
route(); load(); wl ? enter() : loadMe();
