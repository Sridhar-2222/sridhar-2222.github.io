(() => {
  const W = window.HB_WORDS, $ = (id) => document.getElementById(id);
  const keep = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} } };
  let facts = {}, qa = {}, lang = keep.get("hb_lang") === "en" ? 1 : 0, token = keep.get("hb_token"), me = null, desk = null, busy = false;
  const st = { view: "home", tab: "book", hosp: null, doc: null, days: null, day: null, at: null, name: "", ask: null, desk: null, dday: null, form: null, move: null, note: "" };
  const w = (k) => (W[k] ?? [k, k])[lang], dept = (k) => (W.depts[k] ?? W.depts.other)[lang];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const btn = (a, label, cls = "", v = "") => `<button type="button" class="${cls}" data-a="${a}" data-v="${esc(v)}">${label}</button>`;

  // times and days in plain words
  const part = (t) => { const h = +t.slice(0, 2); return h < 12 ? "am" : h < 16 ? "noon" : h < 19 ? "eve" : "night"; };
  const clock = (t) => `${(+t.slice(0, 2) + 11) % 12 + 1}:${t.slice(3)}`;
  const time = (t) => lang ? `${clock(t)} ${+t.slice(0, 2) < 12 ? "AM" : "PM"}` : `${w(part(t))} ${clock(t)}`;
  const gap = (d, t) => Math.round((Date.parse(d) - Date.parse(t)) / 864e5);
  const date = (d) => `${+d.slice(8)}/${+d.slice(5, 7)}`;
  const day = (d, today) => { const g = gap(d, today); return g === 0 ? w("today") : g === 1 ? w("tomorrow") : W.week[lang][new Date(d).getUTCDay()]; };
  const when = (b, today) => `${day(b.day, today)} ${date(b.day)}, ${time(b.at)}`;
  const india = () => new Date(Date.now() + 330 * 6e4).toISOString();

  async function api(d) {
    if (window.HB_DEMO) return window.HB_DEMO(d);
    let r;
    try { r = await fetch(d.do === "ask" ? window.HB.ai : ["facts", "marks", "mark", "unmark", "missed", "forget"].includes(d.do) ? window.HB.facts : window.HB.api, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(d.do === "facts" ? { ...d, do: d.facts ? "save" : "get" } : d) }); } catch { throw new Error("net"); }
    const j = await r.json().catch(() => ({ error: "server" }));
    if (!r.ok) throw new Error(j.error || "server");
    return j;
  }
  // the details each hospital filled in, kept beside the hospitals. Without them the page still works and gives the reception number.
  const put = (m) => { m.hospitals.forEach((h) => { h.facts = facts[h.id] ?? {}; h.qa = qa[h.id] ?? []; }); return m; };
  async function loadFacts() { if (!token || !me) return; try { const r = await api({ do: "facts", token }); facts = r.facts ?? {}; qa = r.qa ?? {}; if (me) put(me); } catch {} }
  let hide;
  const toast = (m) => { $("toast").textContent = m; $("toast").hidden = false; clearTimeout(hide); hide = setTimeout(() => { $("toast").hidden = true; }, 5000); };
  function out() { token = null; facts = {}; qa = {}; check.reset(); me = desk = null; keep.set("hb_token", null); st.view = "home"; st.move = st.form = null; }
  // One action at a time, so a double tap never sends twice.
  async function go(d, then) {
    if (busy) return; busy = true; document.body.classList.add("busy");
    document.querySelectorAll("main button, #sheet button").forEach((b) => { b.disabled = true; });
    try {
      const r = await api({ ...d, token });
      if (r.facts) { facts = r.facts; qa = r.qa ?? qa; if (me) put(me); } if (r.me) me = put(r.me); if (r.desk) desk = r.desk;
      busy = false; await then?.(r);
    } catch (e) {
      busy = false;
      if (e.message === "enter") out(); else toast(w(W["e_" + e.message] ? "e_" + e.message : "e_server"));
      if (e.message === "taken" && (st.doc || st.move)) await loadDays(!!st.move);
    }
    busy = false; document.body.classList.remove("busy"); draw();
  }

  // pieces. the map and the calendar open in the phone's own apps, and only when tapped
  window.HB_MAP = (a) => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(a.filter(Boolean).join(", "));
  const calendar = (b) => { const end = new Date(Date.parse(`${b.day}T${b.at}:00Z`) + 30 * 6e4).toISOString(), f = (x) => x.slice(0, 16).replace(/[-:]/g, "") + "00"; return "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent(`${w("m_appt")}: ${b.doctor}`) + `&dates=${f(b.day + "T" + b.at)}/${f(end)}&ctz=Asia/Kolkata&location=` + encodeURIComponent([b.hospital, b.place].filter(Boolean).join(", ")); };
  const dayChips = (days, on, a, extra = () => "") => `<div class="chips">${days.map((d) => btn(a, `${day(d, days[0])}<small>${date(d)}</small>${extra(d)}`, d === on ? "on" : "", d)).join("")}</div>`;
  function timeGrid(list, on, a) {
    if (!list.length) return `<p class="soft">${w("notimes")}</p>`;
    return ["am", "noon", "eve", "night"].map((p) => { const x = list.filter((t) => part(t) === p); return x.length ? `<h3>${w(p)}</h3><div class="grid">${x.map((t) => btn(a, clock(t), t === on ? "on" : "", t)).join("")}</div>` : ""; }).join("");
  }
  const over = (b) => { const n = india(); return b.day + b.at < n.slice(0, 10) + n.slice(11, 16); };

  function home() {
    const card = (b) => {
      const live = b.status === "asked" || b.status === "confirmed", past = over(b), k = live && past ? (b.status === "asked" ? "late" : "done") : b.status;
      return `<section class="card ${live && !past ? "" : "old"}"><div class="row"><div class="grow"><b>${esc(b.name)}</b><p>${esc(b.doctor)} · ${dept(b.dept)}</p><p class="soft">${esc(b.hospital)}</p></div>
        ${b.status === "confirmed" ? `<div class="token">${w("token")}<strong>${b.token}</strong></div>` : ""}</div>
        <p><b>${when(b, me.today)}</b></p>${b.was_day && b.status === "confirmed" ? `<p class="tag hot">${w("changed")} ${when({ day: b.was_day, at: b.was_at }, me.today)}</p>` : ""}
        <p><span class="tag ${k === "confirmed" ? "ok" : k === "asked" ? "" : "bad"}">${w(k)}</span></p>
        ${live && !past ? `<p class="soft">${w("fee")} ₹${b.fee}. ${w("payat")}.</p>` + (st.ask === b.id ? `<p>${w("sure")}</p><div class="acts">${btn("cancel2", w("yes"), "warn", b.id)}${btn("ask", w("no"), "", "")}</div>`
          : `<div class="acts many">${b.phone ? `<a class="btn" href="tel:${esc(b.phone)}">📞 ${w("call")}</a>` : ""}${b.place ? `<a class="btn" target="_blank" rel="noopener" href="${esc(window.HB_MAP([b.hospital, b.place]))}">📍 ${w("m_map")}</a>` : ""}${b.status === "confirmed" ? `<a class="btn" target="_blank" rel="noopener" href="${esc(calendar(b))}">📅 ${w("m_cal")}</a>` : ""}${btn("share", "📤 " + w("m_share"), "", b.id)}${btn("ask", w("cancel"), "", b.id)}</div>`) : ""}</section>`;
    };
    const live = me.bookings.filter((b) => (b.status === "asked" || b.status === "confirmed") && !over(b)).reverse(), old = me.bookings.filter((b) => !live.includes(b)).slice(0, 5);
    const can = me.hospitals.some((h) => h.doctors.length);
    return (can ? btn("talk", `<span>🎤 ${w("v_open")}<small>${w("v_sub")}</small></span>`, "main talk") + btn("new", "+ " + w("newb"), "wide") : `<p>${w("nohosp")}</p>`) + (live.length + old.length ? live.map(card).join("") + old.map(card).join("") : can ? `<p class="soft">${w("none")}</p>` : "") + `<p>${btn("signout", w("signout"))}</p>`;
  }
  function book() {
    const hs = me.hospitals.filter((h) => h.doctors.length), h = hs.find((x) => x.id === st.hosp);
    if (!h) return btn("home", "‹ " + w("back")) + `<h2>${w("pickh")}</h2>` + hs.map((x) => btn("hosp", `<b>${esc(x.name)}</b><br><span class="soft">${esc(x.place)}</span>`, "card", x.id)).join("");
    const d = h.doctors.find((x) => x.id === st.doc);
    const line = (x) => `<b>${esc(x.name)}</b><br>${dept(x.dept)} · ${w("fee")} ₹${x.fee}`;
    if (!d) return btn(hs.length > 1 ? "hosp" : "home", "‹ " + w("back")) + `<h2>${esc(h.name)}</h2><h3>${w("pickd")}</h3>` + h.doctors.map((x) => btn("doc", line(x), "card", x.id)).join("");
    const f = st.days?.find((x) => x.day === st.day);
    return btn("doc", "‹ " + w("back")) + `<section class="card">${line(d)}</section><h3>${w("pickt")}</h3>` + (st.days ? dayChips(st.days.map((x) => x.day), st.day, "day") + timeGrid(f.times, st.at, "at") : `<p>${w("wait")}</p>`)
      + `<label for="pname">${w("pname")}</label><input id="pname" data-n="name" maxlength="60" autocomplete="name" value="${esc(st.name)}"><p class="soft">${w("seen")}</p><p>${btn("book", st.at ? `${w("book")} · ${when(st, me.today)}` : w("book"), "main")}</p>`;
  }
  async function loadDays(forDesk) {
    const r = await api({ do: "slots", doctor: forDesk ? st.move.doctor_id : st.doc, desk: !!forDesk, token }).catch((e) => { toast(w(e.message === "net" ? "e_net" : "e_server")); return null; });
    if (!r) { if (forDesk) st.move = null; else st.doc = null; return; }
    st.days = r.days; st.at = null;
    if (!r.days.some((d) => d.day === st.day && d.times.length)) st.day = (r.days.find((d) => d.times.length) ?? r.days[0]).day;
  }

  function hospital() {
    const names = me.desks.map((id) => me.hospitals.find((h) => h.id === id)).filter(Boolean);
    const pick = names.length > 1 ? `<select data-n="desk" aria-label="${w("t_desk")}">${names.map((h) => `<option value="${h.id}" ${h.id === st.desk ? "selected" : ""}>${esc(h.name)}</option>`).join("")}</select>` : "";
    if (st.form) return st.form.kind === "doctor" ? doctorForm() : st.form.kind === "facts" ? factsForm() : hospitalForm();
    const add = me.owner ? `<p>${btn("addh", "+ " + w("addh"))}</p>` : "";
    if (!desk) return (names.length ? `<p>${w("wait")}</p>` : "") + add;
    const h = desk.hospital, tabs = `<nav>${["book", "doc", "facts", "check", ...(me.owner ? ["hosp"] : [])].map((t) => btn("tab", w("s_" + t), st.tab === t ? "on" : "", t)).join("")}</nav>`;
    let body = "";
    if (st.tab === "book") {
      if (!desk.days.includes(st.dday)) st.dday = desk.days[0];
      const live = desk.bookings.filter((b) => b.status === "asked" || b.status === "confirmed"), fresh = (d) => live.filter((b) => b.day === d && (b.status === "asked" || b.away)).length;
      const rows = live.filter((b) => b.day === st.dday);
      body = dayChips(desk.days, st.dday, "dday", (d) => fresh(d) ? `<i>${fresh(d)}</i>` : "") + (rows.map((b) => `<section class="card"><div class="row"><div class="grow"><b>${time(b.at)}</b> <span class="tag ${b.status === "asked" ? "hot" : "ok"}">${b.status === "asked" ? w("waiting") : w("confirmed")}</span><p><b>${esc(b.name)}</b></p><p class="soft">${esc(b.doctor)}</p></div>
        ${b.token && b.status === "confirmed" ? `<div class="token">${w("token")}<strong>${b.token}</strong></div>` : ""}</div>${b.away ? `<p class="tag bad">${w("away")}</p>` : ""}
        <div class="acts">${b.status === "asked" && !b.away ? btn("confirm", w("confirm"), "on", b.id) : ""}${btn("move", w("move"), "", b.id)}<a class="btn" href="tel:+${esc(b.phone)}">📞 ${w("call")}</a></div></section>`).join("") || `<p class="soft">${w("nobook")}</p>`);
    }
    if (st.tab === "doc") body = desk.doctors.map((d) => `<section class="card ${d.active ? "" : "old"}"><div class="row"><div class="grow"><b>${esc(d.name)}</b><p>${dept(d.dept)} · ₹${d.fee}</p><p class="soft">${d.days.map((x) => W.week[lang][x]).join(" ")}<br>${time(d.t1_from)} - ${time(d.t1_to)}${d.t2_from ? `<br>${time(d.t2_from)} - ${time(d.t2_to)}` : ""}</p></div>${btn("editd", w("edit"), "", d.id)}</div>
        <h3>${w("leave")}</h3><div class="chips">${desk.days.map((x) => btn("off", `${day(x, desk.days[0])}<small>${date(x)}</small>`, d.off.includes(x) ? "warn on" : "", d.id + "|" + x)).join("")}</div></section>`).join("") + btn("addd", "+ " + w("addd"), "main");
    if (st.tab === "facts") { const f = facts[h.id] ?? {}; body = `<p class="soft">${w("f_note")}</p>${btn("editf", w("edit"), "main")}` + W.facts.map(([g, o]) => `<section class="card"><h3>${g[lang]}</h3>${Object.entries(o).map(([k, v]) => `<p>${v[0][lang]}<br>${f[k] ? `<b>${esc(f[k])}</b>` : `<span class="soft">${w("f_empty")}</span>`}</p>`).join("")}</section>`).join(""); }
    if (st.tab === "check") body = check.view(h.id);
    if (st.tab === "hosp") body = `<section class="card"><div class="row"><div class="grow"><b>${esc(h.name)}</b><p class="soft">${esc(h.place)}</p></div>${btn("edith", w("edit"))}</div><p><span class="tag ${h.open ? "ok" : "hot"}">${w(h.open ? "show" : "hidden")}</span></p></section>` + add;
    return (pick || `<h2>${esc(h.name)}</h2>`) + tabs + body;
  }
  const field = (k, v, type = "text", more = "") => `<label for="f_${k}">${w(k)}</label><input id="f_${k}" type="${type}" data-f="${k}" value="${esc(v)}" ${more}>`;
  const tick = (k, v) => `<label class="tick"><input type="checkbox" data-f="${k}" ${v ? "checked" : ""}>${w(k)}</label>`;
  function doctorForm() {
    const f = st.form;
    return btn("noform", "‹ " + w("back")) + field("dname", f.dname, "text", 'maxlength="60"') + `<label for="f_dept">${w("dept")}</label><select id="f_dept" data-f="dept">${Object.keys(W.depts).map((k) => `<option value="${k}" ${k === f.dept ? "selected" : ""}>${dept(k)}</option>`).join("")}</select>`
      + field("rs", f.rs, "number", 'min="0" inputmode="numeric"') + `<label>${w("days")}</label><div class="grid">${W.week[lang].map((n, i) => btn("wday", n, f.days.includes(i) ? "on" : "", i)).join("")}</div>`
      + `<label>${w("first")}</label><div class="pair"><input type="time" aria-label="${w("first")} 1" data-f="t1_from" value="${f.t1_from}"><input type="time" aria-label="${w("first")} 2" data-f="t1_to" value="${f.t1_to}"></div><label>${w("second")}</label><div class="pair"><input type="time" aria-label="${w("second")} 1" data-f="t2_from" value="${f.t2_from ?? ""}"><input type="time" aria-label="${w("second")} 2" data-f="t2_to" value="${f.t2_to ?? ""}"></div>`
      + field("mins", f.mins, "number", 'min="5" max="60" inputmode="numeric"') + tick("active", f.active) + `<p>${btn("saved", w("save"), "main")}</p>`;
  }
  function hospitalForm() {
    const f = st.form;
    return btn("noform", "‹ " + w("back")) + field("hname", f.hname, "text", 'maxlength="80"') + field("place", f.place, "text", 'maxlength="80"') + field("hphone", f.hphone, "tel") + `<label for="f_staff">${w("staff")}</label><textarea id="f_staff" data-f="staff" rows="4" inputmode="tel">${esc(f.staff)}</textarea>`
      + tick("consent", f.consent) + tick("show", f.show) + (f.was ? "" : `<p class="soft">${w("c_first")}</p>`) + `<p>${btn("saveh", w("save"), "main")}</p>` + (st.gate ? `<section class="card"><p>${esc(st.gate).replace(/\n/g, "<br>")}</p></section>` : "");
  }
  function factsForm() {
    return btn("noform", "‹ " + w("back")) + `<p class="soft">${w("f_note")}</p>` + W.facts.map(([g, o]) => `<section class="card"><h3>${g[lang]}</h3>${Object.entries(o).map(([k, v]) => `<label for="f_${k}">${v[0][lang]}</label><input id="f_${k}" data-f="${k}" maxlength="160" value="${esc(st.form[k])}" placeholder="${esc(v[1][lang])}">`).join("")}</section>`).join("") + `<p>${btn("savef", w("save"), "main")}</p>`;
  }
  function moveSheet() {
    const b = st.move, f = st.days?.find((x) => x.day === st.day);
    return `<div role="dialog" aria-modal="true"><div class="row"><div class="grow"><b>${esc(b.name)}</b><p class="soft">${esc(b.doctor)} · ${when(b, desk.today)}</p></div>${btn("nomove", "✕")}</div>`
      + (st.days ? dayChips(st.days.map((x) => x.day), st.day, "day") + timeGrid(f.times, st.at, "at") : `<p>${w("wait")}</p>`)
      + `<p>${btn("move2", st.at ? `${w("save")} · ${when(st, desk.today)}` : w("save"), "main")}</p>` + (st.ask === b.id ? `<p>${w("sure")}</p><div class="acts">${btn("refuse2", w("yes"), "warn", b.id)}${btn("ask", w("no"))}</div>` : btn("ask", w("refuse"), "warn", b.id)) + "</div>";
  }

  function draw() {
    document.documentElement.lang = lang ? "en" : "te"; document.title = $("title").textContent = w("title"); $("lang").textContent = w("lang"); $("listen").setAttribute("aria-label", w("listen")); $("listen").hidden = !me || st.view === "talk" || !window.speechSynthesis;
    const staff = me && (me.owner || me.desks.length); $("tabs").hidden = !staff;
    if (staff) $("tabs").innerHTML = btn("home", w("t_mine"), st.view !== "desk" ? "on" : "") + btn("desk", w("t_desk"), st.view === "desk" ? "on" : "");
    const scroll = [...document.querySelectorAll(".chips")].map((c) => c.scrollLeft);
    $("main").innerHTML = me ? (st.view === "talk" ? voice.view() : st.view === "desk" ? hospital() : st.view === "book" ? book() : home())
      : token ? `<p>${w("wait")}</p>${btn("again", w("retry"))}` : `${st.note ? `<p>${w(st.note)}</p>` : ""}<p><a class="btn main" href="${window.HB.bot}">${w("open")}</a></p><p class="soft">${w("open_note")}</p>`;
    $("sheet").hidden = !st.move; $("sheet").innerHTML = st.move ? moveSheet() : "";
    document.querySelectorAll(".chips").forEach((c, i) => { c.scrollLeft = scroll[i] ?? 0; });
  }
  // Voice help (voice.js). Anything else the person opens stops it.
  const voice = window.HB_VOICE({ w, esc, btn, draw: () => draw(), lang: () => lang, me: () => me, open: () => st.view === "talk", toast,
    api: async (d) => { try { const r = await api({ ...d, token }); if (r.me) me = put(r.me); return r; } catch (e) { if (e.message === "enter") { out(); draw(); } throw e; } } });
  const check = window.HB_CHECK({ w, esc, btn, draw: () => { if (st.view === "desk" && st.tab === "check" && !st.form) redraw(); }, lang: () => lang, me: () => me, read: (t) => voice.read(t), hush: () => voice.stop(), toast,
    api: async (d) => { const r = await api({ ...d, token }); if (r.marks && r.facts) { facts = r.facts; qa = r.qa ?? {}; if (me) put(me); } return r; } });
  // what is being typed stays when the screen is drawn again
  function redraw() { const v = $("ckq")?.value; draw(); if (v && $("ckq")) $("ckq").value = v; }
  const top = () => { draw(); window.scrollTo?.(0, 0); };
  async function openDesk(id) { st.desk = id; desk = null; draw(); if (id) await go({ do: "desk", hospital: id }); }

  const on = {
    lang() { voice.stop(); lang = 1 - lang; keep.set("hb_lang", lang ? "en" : "te"); if (st.view === "talk") return voice.start(); draw(); },
    talk() { st.view = "talk"; top(); voice.start(); }, mic: () => voice.mic(), opt: (v) => voice.opt(v), retry: () => voice.retry(), listen: () => voice.listen(), speed: () => voice.speed(), auto: () => voice.auto(), moreq: () => voice.more(), q: (v) => voice.q(v),
    async share(id) { const b = me.bookings.find((x) => x.id === id); if (!b) return; const text = `${w("m_appt")} (${w(b.status)})\n${b.name}\n${b.doctor}, ${b.hospital}${b.place ? ", " + b.place : ""}\n${when(b, null)}${b.token ? `\n${w("token")} ${b.token}` : ""}${b.phone ? "\n" + b.phone : ""}`;
      if (navigator.share) { try { await navigator.share({ text }); } catch (e) { if (e.name !== "AbortError") window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank", "noopener"); } return; }
      window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank", "noopener"); },
    home() { st.view = "home"; st.ask = st.form = null; st.doc = null; top(); refresh(); },
    again: () => go({ do: "me" }),
    signout: () => go({ do: "leave" }, out),
    async desk() { st.view = "desk"; st.ask = st.form = st.doc = null; await openDesk(me.desks.includes(st.desk) ? st.desk : me.desks[0]); },
    new() { const hs = me.hospitals.filter((h) => h.doctors.length); Object.assign(st, { view: "book", hosp: hs.length === 1 ? hs[0].id : null, doc: null, days: null, day: null, at: null, name: window.HB_TALK.okName(me.name) ? me.name : "" }); top(); },
    hosp(v) { st.hosp = v || null; st.doc = null; top(); },
    async doc(v) { st.doc = v || null; st.days = null; st.day = st.at = null; top(); if (v) { await loadDays(); draw(); } },
    day(v) { st.day = v; st.at = null; draw(); }, at(v) { st.at = v; draw(); },
    book() { if (!st.at) return toast(w("e_pick")); if (st.name.trim().length < 2) { toast(w("e_name")); return $("pname").focus(); }
      return go({ do: "book", doctor: st.doc, day: st.day, at: st.at, name: st.name }, () => { st.view = "home"; st.doc = null; toast(w("sent")); window.scrollTo?.(0, 0); }); },
    ask(v) { st.ask = v || null; draw(); }, cancel2: (v) => go({ do: "cancel", id: v }, () => { st.ask = null; }),
    tab(v) { st.tab = v; check.reset(); draw(); }, dday(v) { st.dday = v; draw(); }, confirm: (v) => go({ do: "confirm", id: v }),
    async move(v) { st.move = desk.bookings.find((b) => b.id === v); st.ask = null; st.days = null; st.day = st.move.day; st.at = null; draw(); await loadDays(true); draw(); },
    ck: (v) => check.act(v), ck2(v) { const [a, i] = v.split("|"); return check.act(a, i); },
    nomove() { st.move = st.ask = null; draw(); },
    move2() { if (!st.at) return toast(w("e_pick")); return go({ do: "move", id: st.move.id, day: st.day, at: st.at }, () => { st.move = null; toast(w("saved")); }); },
    refuse2: (v) => go({ do: "refuse", id: v }, () => { st.move = st.ask = null; }),
    off(v) { const [d, x] = v.split("|"); return go({ do: "off", doctor: d, day: x, off: !desk.doctors.find((y) => y.id === d).off.includes(x) }); },
    addd() { st.form = { kind: "doctor", id: null, dname: "", dept: "general", rs: "", days: [1, 2, 3, 4, 5, 6], t1_from: "10:00", t1_to: "13:00", t2_from: null, t2_to: null, mins: 15, active: true }; top(); },
    editd(v) { const d = desk.doctors.find((x) => x.id === v); st.form = { kind: "doctor", ...d, days: [...d.days], dname: d.name, rs: d.fee }; top(); },
    wday(v) { const n = +v, f = st.form; f.days = f.days.includes(n) ? f.days.filter((x) => x !== n) : [...f.days, n]; draw(); },
    noform() { st.form = null; st.gate = ""; top(); },
    saved() { const f = st.form; return go({ do: "doctor", hospital: st.desk, id: f.id, doctor: { name: f.dname, dept: f.dept, fee: f.rs === "" ? null : Number(f.rs), days: f.days, mins: Number(f.mins), active: f.active, t1_from: f.t1_from, t1_to: f.t1_to, t2_from: f.t2_from || null, t2_to: f.t2_to || null } }, () => { st.form = null; toast(w("saved")); }); },
    async editf() { if (busy) return; const id = st.desk; busy = true; try { const r = await api({ do: "facts", token }); facts = r.facts; if (me) put(me); } catch (e) { busy = false; return toast(w(e.message === "net" ? "e_net" : "e_server")); } busy = false; if (st.desk !== id || st.view !== "desk") return; st.form = { ...(facts[id] ?? {}), kind: "facts" }; top(); },
    savef() { const { kind: _, ...f } = st.form; return go({ do: "facts", hospital: st.desk, facts: f }, () => { st.form = null; toast(w("saved")); window.scrollTo?.(0, 0); }); },
    addh() { st.gate = ""; st.form = { kind: "hospital", id: null, hname: "", place: "", hphone: "", staff: "", consent: false, show: false, was: false }; top(); },
    edith() { st.gate = ""; const h = desk.hospital; st.form = { kind: "hospital", id: h.id, hname: h.name, place: h.place, hphone: h.phone, staff: h.staff.join("\n"), consent: !!h.consent_on, show: h.open, was: h.open }; top(); },
    // a hospital opens to patients only after its check is complete
    async saveh() { const f = st.form; if (busy) return;
      if (f.show && !f.was) { let no = w("c_gate"); if (f.id) { busy = true; toast(w("c_run")); try { await loadFacts(); no = await check.gate(f.id); } catch (e) { no = w(e.message === "net" ? "e_net" : e.message === "missing" ? "c_gate" : "e_server"); } busy = false; if (st.form !== f) return; } if (no) { f.show = false; st.gate = no; draw(); return; } }
      st.gate = ""; return go({ do: "hospital", id: f.id, name: f.hname, place: f.place, phone: f.hphone, staff: f.staff.split(/[\n,]+/).map((x) => x.trim()).filter(Boolean), consent: f.consent, open: f.show }, (r) => { st.desk = r.desk.hospital.id; st.form = null; st.tab = "doc"; toast(w("saved")); }); },
  };
  document.addEventListener("click", (e) => { const b = e.target.closest?.("[data-a]"); if (b && !b.disabled && Object.hasOwn(on, b.dataset.a)) { if (!["mic", "opt", "retry", "listen", "speed", "auto", "moreq", "q", "talk", "share"].includes(b.dataset.a)) { voice.stop(); check.stop(); } on[b.dataset.a](b.dataset.v); } });
  document.addEventListener("submit", (e) => { e.preventDefault(); if (e.target.id === "ckform") { voice.stop(); check.act("ask"); } else voice.typed(); });
  document.addEventListener("input", (e) => { const t = e.target; if (t.dataset.n === "name") st.name = t.value; if (t.dataset.c) check.input(t); if (t.dataset.f && st.form) st.form[t.dataset.f] = t.type === "checkbox" ? t.checked : t.value; });
  document.addEventListener("change", (e) => { if (e.target.dataset.n === "desk") openDesk(e.target.value); });

  // Fresh answers while the page is open and nobody is typing or choosing.
  async function refresh() {
    if (busy || !token || !me || document.hidden || st.form || st.move || st.ask || (st.view === "desk" && st.tab === "check")) return;
    const d = st.view === "desk" ? (st.desk ? { do: "desk", hospital: st.desk } : null) : st.view === "home" ? { do: "me" } : null;
    if (!d) return;
    const was = st.view + st.desk; if (voice.busy()) return;
    try { const r = await api({ ...d, token }); if (busy || st.form || st.move || st.ask || was !== st.view + st.desk) return; if (r.me) me = put(r.me); if (r.desk) desk = r.desk; draw(); } catch (e) { if (e.message === "enter") { out(); draw(); } }
  }
  setInterval(refresh, 20000); document.addEventListener("visibilitychange", refresh);

  async function start() {
    const u = new URL(location.href), code = u.searchParams.get("wl");
    if (code) { // the one-time code leaves the address bar at once
      history.replaceState(null, "", u.pathname); draw();
      try { const r = await api({ do: "enter", code }); token = r.token; me = put(r.me); keep.set("hb_token", token); st.note = ""; }
      catch (e) { if (e.message === "net" || e.message === "server") toast(w("e_" + e.message)); st.note = "linkold"; }
    }
    draw();
    if (!me && token) await go({ do: "me" });
    loadFacts();
    if (me && !me.owner && me.desks.length) await on.desk(); // hospital staff land on their own page
  }
  start();
})();
