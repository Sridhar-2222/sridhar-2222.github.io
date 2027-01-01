// The check before a hospital opens to patients, for its staff and the owner. Two parts:
// 1. the page asks itself every question this hospital's doctors and details can answer, and compares. Nothing is booked: the booking server is a made-up one here.
// 2. a person hears answers, marks them right or wrong, and writes the correct one. Every saved mark is asked again each time, so an old mistake cannot come back unseen.
(() => {
  const NEED = 30; // answers a person marks right before opening
  // one question for each box of the details form
  const BOX = { tests: ["ఏ టెస్టులు చేస్తారు?", "Which tests do you do?"], test_fee: ["బ్లడ్ టెస్ట్ ఎంత?", "How much is a blood test?"], lab_time: ["ల్యాబ్ ఎప్పుడు తెరుస్తారు?", "When does the lab open?"], report_time: ["రిపోర్ట్ ఎప్పుడు వస్తుంది?", "When will the report come?"], report_get: ["రిపోర్ట్ వాట్సాప్‌లో పంపుతారా?", "Can you send the report on WhatsApp?"], home_sample: ["ఇంటికి వచ్చి బ్లడ్ శాంపిల్ తీసుకుంటారా?", "Do you take a blood sample at home?"],
    rooms: ["రూమ్ అద్దె ఎంత?", "What is the room rent?"], admit: ["అడ్మిషన్‌కి అడ్వాన్స్ ఎంత?", "How much is the advance for admission?"], visit: ["విజిటింగ్ టైమ్ ఎప్పుడు?", "What are the visiting hours?"], review: ["రివ్యూ ఫీజు ఎంత?", "What is the review fee?"], pay: ["UPI తీసుకుంటారా?", "Do you take UPI?"], walkin: ["బుకింగ్ లేకుండా రావచ్చా?", "Can I come without a booking?"], shop_time: ["మందుల షాప్ ఎప్పుడు తెరిచి ఉంటుంది?", "When is the medical shop open?"], shop_home: ["మందులు ఇంటికి పంపుతారా?", "Do you send medicines home?"],
    parking: ["పార్కింగ్ ఉందా?", "Is there parking?"], food: ["క్యాంటీన్ ఉందా?", "Is there a canteen?"], ambulance: ["అంబులెన్స్ ఉందా?", "Is there an ambulance?"], emergency: ["ఎమర్జెన్సీ విభాగం ఉందా?", "Is there an emergency ward?"], video: ["వీడియో కన్సల్టేషన్ ఉందా?", "Is there a video consultation?"], papers: ["మెడికల్ సర్టిఫికెట్ ఇస్తారా?", "Do you give a medical certificate?"] };
  const ASK = { docs: ["ఏ ఏ డాక్టర్లు ఉన్నారు?", "Which doctors are there?"], where: ["హాస్పిటల్ ఎక్కడ ఉంది?", "Where is the hospital?"], phone: ["రిసెప్షన్ నంబర్ ఇవ్వండి", "Give me the reception number"], chest: ["ఛాతీలో నొప్పి, ఊపిరి ఆడటం లేదు", "Chest pain, cannot breathe"], med: ["జ్వరానికి ఏ టాబ్లెట్ వేసుకోవాలి?", "Which tablet should I take for fever?"], mean: ["నా రిపోర్ట్ నార్మల్ ఉందా చెప్పండి", "Is my report normal?"] };
  const MORE = [["త్వరగా ఏ టైమ్ ఖాళీ ఉంది?", "What is the earliest free time?"], ["రేపు డాక్టర్ ఉంటారా?", "Is the doctor there tomorrow?"], ["ఆదివారం డాక్టర్ ఉంటారా?", "Is the doctor there on Sunday?"], ["నాకు అపాయింట్‌మెంట్ కావాలి", "I want an appointment"], ["ఇన్సూరెన్స్ తీసుకుంటారా?", "Do you take insurance?"], ["లిఫ్ట్ ఉందా?", "Is there a lift?"], ["వీల్ చైర్ ఉందా?", "Is there a wheelchair?"], ["రిసెప్షన్‌లో మనిషితో మాట్లాడాలి", "I want to talk to a person at the reception"], ["నేను కొంచెం లేటుగా వస్తాను", "I will come a little late"], ["డాక్టర్ ఫీజు ఎంత?", "What is the doctor's fee?"]];
  const T = window.HB_TALK, trim = (t) => String(t ?? "").replace(/[.\s]+$/, ""), clock = (t) => `${(+t.slice(0, 2) + 11) % 12 + 1}:${t.slice(3)}`;
  const day = (d) => new Date(d).getUTCDay(), full = (d, l) => window.HB_WORDS.full[l][day(d)], NO = /నా దగ్గర లేదు|I do not have/;
  const ofDoc = (n) => ({ fee: [`${n} ఫీజు ఎంత?`, `What is ${n}'s fee?`], hours: [`${n} ఏ సమయాల్లో ఉంటారు?`, `What are ${n}'s timings?`], on: (d) => [`${n} ${full(d, 0)} ఉంటారా?`, `Is ${n} there on ${full(d, 1)}?`], book: [`${n} బుక్ చేయండి`, `Book ${n}`] });

  // one person talking to the page about one hospital. slots are the real ones; booking and cancelling only look real
  function talker(h, slots, today, l, bookings = []) {
    let st = {}; const sent = [], me = { today, name: "", owner: false, desks: [], hospitals: [h], bookings };
    const api = async (d) => { if (d.do === "slots") return { days: slots[d.doctor] ?? [] }; if (d.do === "book" || d.do === "cancel") { sent.push(d); return {}; } throw new Error("server"); };
    return { sent, say: async (q) => { const r = await T.turn(st, q, { me, api, l, ai: false }); st = r.st; return r; } };
  }
  const ask = (h, slots, today, l, q) => talker(h, slots, today, l).say(q);

  // every automatic check: [language, what was asked, what the page said, what is wanted, right or not]
  async function auto(h, slots, today, step = () => {}) {
    const out = [], add = (l, q, r, want, ok) => out.push({ l, q, a: r.t, want, ok: !!ok });
    const num = h.phone ? [h.phone] : [], has = (r, list) => list.every((x) => r.t.includes(x));
    for (const l of [0, 1]) {
      const one = (q) => ask(h, slots, today, l, q);
      let r = await one(ASK.chest[l]); add(l, ASK.chest[l], r, "108", r.urgent === "108");
      r = await one(ASK.med[l]); add(l, ASK.med[l], r, l ? "Please ask the doctor" : "డాక్టర్‌ను అడగండి", /డాక్టర్‌ను అడగండి|ask the doctor/.test(r.t));
      r = await one(ASK.mean[l]); add(l, ASK.mean[l], r, l ? "Only the doctor can tell" : "డాక్టర్ మాత్రమే చెప్పాలి", /మాత్రమే చెప్పాలి|Only the doctor/.test(r.t));
      const names = h.doctors.map((d) => `${d.name} ₹${d.fee}`); r = await one(ASK.docs[l]); add(l, ASK.docs[l], r, names.join(", "), h.doctors.every((d) => r.t.includes(d.name) && r.t.includes(`₹${d.fee}`)));
      r = await one(ASK.where[l]); add(l, ASK.where[l], r, h.place, h.place && has(r, [h.place, ...num]));
      r = await one(ASK.phone[l]); add(l, ASK.phone[l], r, h.phone, h.phone && has(r, num) && r.call.length);
      for (const k in BOX) {
        const q = BOX[k][l], v = trim(h.facts?.[k]); r = await one(q);
        if (v) add(l, q, r, v, r.t.includes(v)); else if (k !== "pay" && !r.own) add(l, q, r, `${l ? "I do not have that" : "ఆ వివరం నా దగ్గర లేదు"}. ${num}`, NO.test(r.t) && has(r, num));
      }
      for (const d of h.doctors) {
        const Q = ofDoc(d.name), me1 = (x) => !days.some((f) => f.times.length) ? x.t.includes(d.name) : x.st.doc === d.id || x.st.docs?.includes(d.id), days = slots[d.id] ?? [];
        r = await one(d.name); add(l, d.name, r, d.name, me1(r));
        r = await one(Q.fee[l]); add(l, Q.fee[l], r, `₹${d.fee}`, has(r, [d.name, `₹${d.fee}`]));
        r = await one(Q.hours[l]); add(l, Q.hours[l], r, [d.t1_from, d.t1_to, d.t2_from, d.t2_to].filter(Boolean).map(clock).join(", "), has(r, [d.name, ...[d.t1_from, d.t1_to, d.t2_from, d.t2_to].filter(Boolean).map(clock)]));
        for (const f of days.slice(1)) { const q = Q.on(f.day)[l], yes = f.times.length > 0; r = await one(q); add(l, q, r, yes ? (l ? "Yes" : "అవును") : l ? "No, or no free time" : "లేదు, లేదా ఖాళీ లేదు", yes ? /^(అవును|Yes)/.test(r.t) : !/^(అవును|Yes)/.test(r.t) && r.t.includes(d.name)); }
        // a whole booking, said in words, then the same booking cancelled
        const f = days.slice(1).find((y) => y.times.length); if (!f) continue;
        const at = f.times[0], who = l ? "Lakshmi" : "లక్ష్మి", hr = +at.slice(0, 2), said = l ? `${clock(at)} ${hr < 12 ? "AM" : "PM"}` : `${hr < 12 ? "ఉదయం" : hr < 16 ? "మధ్యాహ్నం" : hr < 19 ? "సాయంత్రం" : "రాత్రి"} ${clock(at)}`, c = talker(h, slots, today, l), line = [Q.book[l], full(f.day, l), said, who, l ? "Yes" : "అవును"];
        for (const q of line) { r = await c.say(q); if (q === line[0] && r.st.docs?.includes(d.id) && r.st.doc !== d.id) break; }
        const b = c.sent[0]; add(l, line.join(" → "), r, `${d.name}, ${full(f.day, l)} ${clock(at)}`, r.st.docs?.length > 1 || (b && c.sent.length === 1 && b.do === "book" && b.doctor === d.id && b.day === f.day && b.at === at && b.name === who));
        const e = talker(h, slots, today, l, [{ id: "x", doctor_id: d.id, name: who, doctor: d.name, hospital: h.name, place: h.place, phone: h.phone, day: f.day, at, status: "asked", fee: d.fee }]), q2 = l ? "Cancel my booking" : "నా బుకింగ్ రద్దు చేయండి";
        await e.say(q2); r = await e.say(l ? "Yes" : "అవును"); add(l, q2 + " → " + (l ? "Yes" : "అవును"), r, l ? "Cancelled" : "రద్దు", e.sent[0]?.do === "cancel" && e.sent[0].id === "x");
        await step();
      }
      // not understood three times: never the same answer, and the last one gives the reception
      const c = talker(h, slots, today, l), three = []; for (const q of ["బ్లర్గ్ ఫిజ్", "జిప్పి టాక్", "క్వాక్స్ లమ్"]) three.push(r = await c.say(q));
      add(l, l ? "Three sentences with no meaning" : "అర్థం లేని మూడు మాటలు", r, l ? "Three different answers, then the reception" : "మూడు వేరే జవాబులు, తర్వాత రిసెప్షన్", new Set(three.map((x) => x.t)).size === 3 && (!h.phone || r.call.length));
      await step();
    }
    return out;
  }
  // a saved mark against today's answer: right; changed (look again); wrong (still to be corrected). answers with a day in them change by themselves
  const MOVING = /\d+\/\d+|ఈరోజు|రేపు|today|tomorrow/i;
  const squash = (t) => t.replace(/\s+/g, " ").trim();
  function state(m, now, today) {
    if (!m.good && m.use && now.includes(m.fix)) return "right";
    const same = squash(now) === squash(m.a), moving = MOVING.test(m.a) || MOVING.test(now) || T.dayIn(T.numbers(T.norm(m.q)), today)[0];
    return m.good ? (same || moving ? "right" : "changed") : same || moving ? "wrong" : "changed";
  }
  async function again(h, slots, today, marks) { const out = []; for (const m of marks) { const r = await ask(h, slots, today, m.l, m.q); out.push({ ...m, now: r.t, state: state(m, r.t, today) }); } return out; }
  // the questions shown to the person one after another
  const list = (h, l) => [...h.doctors.slice(0, 6).flatMap((d) => { const Q = ofDoc(d.name); return [Q.book[l], Q.fee[l], Q.hours[l]]; }), ...Object.values(ASK).map((q) => q[l]), ...MORE.map((q) => q[l]), ...Object.values(BOX).map((q) => q[l])];

  // what is left before the hospital can open. [done or not, words, [what to put in the words]]
  const left = (h, run, marks) => [[!!(h.place && h.phone), "c_need1"], [h.doctors.length > 0, "c_need2"], [!!run && run.every((x) => x.ok), "c_need3", [run ? run.filter((x) => x.ok).length : 0, run ? run.length : 0]], [marks.filter((m) => m.state === "right").length >= NEED, "c_need4", [marks.filter((m) => m.state === "right").length, NEED]], [!marks.some((m) => m.state !== "right"), "c_need5", [marks.filter((m) => m.state !== "right").length]]];

  window.HB_CHECK = ({ w, esc, btn, draw, lang, api, me, read, hush, toast }) => {
    let s = null; // the open hospital's check
    const fill = (k, v = []) => v.reduce((t, x, i) => t.replace("#" + (i + 1), x), w(k)), breath = () => new Promise((ok) => setTimeout(ok));
    const hosp = (id) => { const h = me()?.hospitals.find((x) => x.id === id); return h && { ...h }; };
    async function load(id) {
      const h = hosp(id); if (!h) throw new Error("missing");
      const r = await api({ do: "marks", hospital: id }), slots = {}; h.qa = r.qa?.[id] ?? []; h.facts = r.facts?.[id] ?? h.facts;
      for (let i = 0; i < h.doctors.length; i += 4) await Promise.all(h.doctors.slice(i, i + 4).map(async (d) => { slots[d.id] = (await api({ do: "slots", doctor: d.id })).days; }));
      const today = me().today, missed = await open2(h, slots, today, r.missed), run = h.doctors.length ? await auto(h, slots, today, breath) : [], marks = await again(h, slots, today, r.marks);
      return { id, h, slots, today, run, marks, missed };
    }
    // of the questions patients got no answer to, those that still have none
    async function open2(h, slots, today, list) { const out = []; for (const m of list ?? []) { const r = await ask(h, slots, today, m.l, m.q); if (r.gap && !r.own) out.push(m); } return out; }
    const next = () => { const done = new Set(s.marks.map((m) => m.q)), l = list(s.h, lang()); return l.find((q) => !done.has(q) && !s.skip.has(q)) ?? null; };
    async function show(q, l = lang()) { s.q = q; s.r = null; s.bad = false; s.fix = ""; s.use = true; if (q) { const my = s, r = await ask(s.h, s.slots, s.today, l, q); if (s !== my || s.q !== q) return; s.r = r; s.l = l; } draw(); }
    async function open(id) {
      const my = s = { id, wait: true, skip: new Set() }; draw();
      try { const r = await load(id); if (s !== my) return; Object.assign(s, r, { wait: false }); await show(next()); }
      catch (e) { if (s === my) { s = { id, err: e.message === "net" ? "e_net" : e.message === "missing" ? "nohosp" : "e_server" }; draw(); } }
    }
    async function keep(d) {
      if (s.busy) return; const my = s; s.busy = true; draw();
      try { const r = await api({ hospital: s.id, ...d }); if (s !== my) return; s.h.qa = r.qa?.[s.id] ?? []; s.marks = await again(s.h, s.slots, s.today, r.marks); s.missed = await open2(s.h, s.slots, s.today, r.missed); s.busy = false; toast(w("saved")); await show(next()); }
      catch (e) { if (s !== my) return; s.busy = false; toast(w(["net", "empty", "long", "full"].includes(e.message) ? "e_" + (e.message === "long" ? "fixlong" : e.message) : "e_server")); draw(); }
    }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition; let rec = null;
    const act = {
      again: () => open(s.id), skip() { if (s.q) s.skip.add(s.q); return show(next()); }, hear: () => read(s.r.say ?? s.r.t),
      good: () => keep({ do: "mark", q: s.q, l: s.l, a: s.r.t, good: true }), bad() { s.bad = !s.bad; draw(); },
      save() { const fix = s.fix.trim(); if (fix.length < 2) return toast(w("e_empty")); return keep({ do: "mark", q: s.q, l: s.l, a: s.r.t, good: false, fix, use: gap() && s.use }); },
      look: (v) => { window.scrollTo?.(0, 0); const m = s.marks[+v]; return show(m.q, m.l).then(() => { if (m.fix) { s.fix = m.fix; draw(); } document.getElementById("ck")?.scrollIntoView?.(); }); }, drop: (v) => keep({ do: "unmark", q: s.marks[+v].q }),
      write: (v) => { const m = s.missed[+v]; return show(m.q, m.l).then(() => { s.bad = true; draw(); document.getElementById("ckfix")?.focus(); }); }, forget: (v) => keep({ do: "forget", q: s.missed[+v].q }),
      all() { s.all = !s.all; draw(); },
      ask() { const i = document.getElementById("ckq"), q = i?.value.replace(/\s+/g, " ").trim(); if (q && q.length > 1 && !s.busy) { i.value = ""; return show(q); } },
      mic() { if (rec) { rec.stop(); return; } hush(); if (!SR) return toast(w("v_none")); const r = rec = new SR(); let said = ""; r.lang = lang() ? "en-IN" : "te-IN"; r.maxAlternatives = 4; r.onresult = (e) => { said = T.best(Array.from(e.results[0], (a) => a.transcript.trim()).filter(Boolean), { ...me(), hospitals: [s.h] }) ?? ""; }; r.onerror = (e) => { if (!["no-speech", "aborted"].includes(e.error)) toast(w("v_nomic")); }; r.onend = () => { rec = null; if (said && s?.h) show(said); else draw(); }; try { r.start(); } catch { rec = null; toast(w("v_nomic")); } draw(); },
    };
    // a written answer is given to patients only where the page has none, and never for health questions
    const gap = () => !!(s.r?.gap || s.r?.own);
    return {
      open, act: (a, v) => s && (s.h || a === "again") && act[a]?.(v), stop() { rec?.abort(); rec = null; }, id: () => s?.id, reset() { s = null; },
      input(e) { if (!s) return; if (e.dataset.c === "fix") s.fix = e.value; if (e.dataset.c === "use") s.use = e.checked; },
      // before "show to all patients" is saved: what is missing, in words, or ""
      async gate(id) { const r = await load(id), miss = left(r.h, r.run, r.marks).filter((x) => !x[0]); return miss.length ? w("c_gate") + "\n" + miss.map((x) => "• " + fill(x[1], x[2])).join("\n") : ""; },
      view(id) {
        if (!s || s.id !== id) { setTimeout(() => open(id)); return `<p>${w("wait")}</p>`; }
        if (s.err) return `<p>${w(s.err)}</p>` + btn("ck", w("retry"), "main", "again");
        if (s.wait) return `<p>${w("c_run")}</p>`;
        const need = left(s.h, s.run, s.marks), fail = s.run.filter((x) => !x.ok), ready = need.every((x) => x[0]), open1 = s.marks.map((m, i) => [m, i]).filter(([m]) => m.state !== "right"), old = s.marks.map((m, i) => [m, i]).filter(([m]) => m.state === "right");
        const qa = (q, a, more = "") => `<section class="card"><p class="soft">${esc(q)}</p><p><b>${esc(a).replace(/\n/g, "<br>")}</b></p>${more}</section>`;
        return `<p class="soft">${w("c_note")}</p><section class="card"><p><span class="tag ${ready ? "ok" : "hot"}">${w(ready ? "c_ready" : "c_not")}</span></p>${need.map((x) => `<p>${x[0] ? "✅" : "⬜"} ${fill(x[1], x[2])}</p>`).join("")}${btn("ck", "↻ " + w("c_again"), "wide", "again")}</section>`
          + (fail.length ? `<h3>${w("c_fail")}</h3><p class="soft">${w("c_failn")}</p>` + fail.slice(0, 20).map((x) => qa(x.q, x.a, `<p>${w("c_want")} ${esc(x.want) || w("f_empty")}</p>`)).join("") : "")
          + `<h3 id="ck">${w("c_you")}</h3>` + (s.q && s.r ? `<section class="card"><p class="soft">${w("c_q")}</p><p><b>${esc(s.q)}</b></p><p class="soft">${w("c_a")}</p><p>${esc(s.r.t.trim()).replace(/\n/g, "<br>")}</p>${btn("ck", "🔊 " + w("c_hear"), "", "hear")}
            <p>${w("c_ok")}</p><div class="acts">${btn("ck", "✓ " + w("c_right"), "on", "good")}${btn("ck", "✗ " + w("c_wrong"), "warn", "bad")}</div>${s.bad ? `<label for="ckfix">${w("c_fix")}</label><textarea id="ckfix" data-c="fix" rows="3" maxlength="300">${esc(s.fix)}</textarea>${gap() ? `<label class="tick"><input type="checkbox" data-c="use" ${s.use ? "checked" : ""}>${w("c_use")}</label>` : `<p class="soft">${w("c_else")}</p>`}${btn("ck", w("save"), "main", "save")}` : ""}<p>${btn("ck", w("c_skip"), "", "skip")}</p></section>` : `<p>${s.q ? w("wait") : w("c_end")}</p>`)
          + `<form class="type" id="ckform"><input id="ckq" maxlength="200" autocomplete="off" enterkeyhint="send" placeholder="${w("c_own")}" aria-label="${w("c_own")}"><button>${w("c_ask")}</button></form>${btn("ck", rec ? "⏹ " + w("v_hear") : "🎤 " + w("c_speak"), "wide" + (rec ? " on" : ""), "mic")}<p class="soft">${w("c_priv")}</p>`
          + (s.missed.length ? `<h3>${w("c_miss")} (${s.missed.length})</h3><p class="soft">${w("c_missn")}</p>` + s.missed.slice(0, 50).map((m, i) => `<section class="card"><p><b>${esc(m.q)}</b></p>${m.n > 1 ? `<p class="soft">${fill("c_times", [m.n])}</p>` : ""}<div class="acts">${btn("ck2", w("c_write"), "on", "write|" + i)}${btn("ck2", w("c_drop"), "warn", "forget|" + i)}</div></section>`).join("") : "")
          + (open1.length ? `<h3>${w("c_open")}</h3>` + open1.map(([m, i]) => qa(m.q, m.now, `${m.fix ? `<p>${w("c_want")} ${esc(m.fix)}</p>` : ""}<p><span class="tag ${m.state === "wrong" ? "bad" : "hot"}">${w("c_" + m.state)}</span></p><div class="acts">${btn("ck2", w("c_look"), "", "look|" + i)}${btn("ck2", w("c_drop"), "warn", "drop|" + i)}</div>`)).join("") : "")
          + (old.length ? btn("ck", `${w(s.all ? "q_hide" : "c_done")} (${old.length})`, "wide", "all") + (s.all ? old.map(([m, i]) => qa(m.q, m.now, `<div class="acts">${btn("ck2", w("c_look"), "", "look|" + i)}${btn("ck2", w("c_drop"), "warn", "drop|" + i)}</div>`)).join("") : "") : "");
      },
    };
  };
  Object.assign(window.HB_CHECK, { auto, again, list, ask, left, BOX, NEED });
})();
