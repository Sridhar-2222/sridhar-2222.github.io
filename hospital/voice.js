// Microphone and speaker for the page: the phone browser's own speech, free. What to say comes from talk.js.
// After each spoken answer it listens again, until the person taps Stop, opens something else or says nothing.
window.HB_VOICE = ({ w, esc, btn, draw: paint, lang, me, api, open, toast }) => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition, S = window.speechSynthesis;
  let st = {}, log = [], opts = [], urgent = null, mode = "", note = "", rec = null, run = 0, hands = false, thinking = false, reading = false, mute = false, last = "", call = [], retry = null, quiet = 0;
  const RATE = [.9, 1.15, 1.4]; let pace = 1; try { pace = +(localStorage.getItem("hb_pace") ?? 1) in RATE ? +(localStorage.getItem("hb_pace") ?? 1) : 1; } catch {}
  // free times are fetched early and kept for a minute, so the answer does not wait for the internet
  const smart = () => !!window.HB.ai && !!me()?.owner; // questions to the AI: only the owner for now
  const kept = new Map();
  const ask = (d) => {
    if (d.do !== "slots") { if (d.do !== "ask") kept.clear(); return api(d); }
    const k = kept.get(d.doctor); if (k && Date.now() - k.at < 6e4) return k.p;
    const p = api(d); kept.set(d.doctor, { at: Date.now(), p }); p.catch(() => kept.delete(d.doctor)); return p;
  };
  // what the person is typing stays when the screen is drawn again
  function draw() { const i = document.getElementById("say"), v = i?.value, on = i && document.activeElement === i; paint(); const j = document.getElementById("say"); if (j && v) j.value = v; if (j && on) j.focus({ preventScroll: true }); }
  S?.getVoices(); // Chrome fills the list a little later
  const code = () => lang() ? "en-IN" : "te-IN";
  const words = (t) => t.replace(/₹ ?(\d+)/g, lang() ? "$1 rupees" : "$1 రూపాయలు").replace(/\b(\d{1,2})\/(\d{1,2})\b/g, (m, d) => lang() ? "the " + d : d + " వ తేదీ").replace(/\bDr\. ?/g, lang() ? "Doctor " : "డాక్టర్ ")
    .replace(/\b(\d{1,2}):00\b/g, "$1").replace(/\b(\d{1,2}):(\d\d)\b/g, "$1 $2").replace(/\d[\d ]{7,}\d/g, (n) => n.replace(/\D/g, "").split("").join(" ")).replace(/\b(108|14416)\b/g, (n) => n.split("").join(" "));

  // Sentence by sentence, all queued at once so there is no gap: some phones cut off long speech. A timer moves on if the phone never says it finished.
  let queue = []; // held here, or some phones forget to say that they finished
  async function speak(text) {
    const my = ++run; S?.cancel();
    if (!S) return my === run;
    const vs = S.getVoices(), v = vs.find((x) => x.lang.replace("_", "-").toLowerCase() === code().toLowerCase()) ?? vs.find((x) => x.lang.toLowerCase().startsWith(code().slice(0, 2)));
    mute = vs.length > 0 && !v;
    if (mute) return true; // the answer stays on the screen, with a line saying why it is silent
    const list = words(text).split(/\n|(?<=[.?!]) (?=\D)/).map((x) => x.trim()).filter((x) => /[\p{L}\d]/u.test(x));
    if (list.length) {
      await new Promise((ok) => {
        let left = list.length; const t = setTimeout(ok, 4000 + list.join("").length * 160);
        queue = list.map((part) => { const u = new SpeechSynthesisUtterance(part); u.lang = code(); if (v) u.voice = v; u.rate = RATE[pace]; u.onend = u.onerror = () => { if (!--left) { clearTimeout(t); ok(); } }; return u; });
        queue.forEach((u) => S.speak(u));
      });
      if (my !== run) return false;
    }
    return true;
  }
  function stop() { run++; hands = false; reading = false; S?.cancel(); const r = rec; rec = null; r?.abort(); mode = ""; }
  function hear() {
    if (!SR) { note = "v_none"; hands = false; mode = ""; return draw(); }
    const r = new SR(); let said = "", bad = "", live = false, t1, t2, t3;
    const end = (why) => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); if (rec !== r) return; rec = null; mode = ""; if (said) return answer(said); if (why === "v_quiet" && hands && quiet < 2) return hush(); hands = false; note = why; draw(); if (why === "v_nomic") speak(w(why)); };
    rec = r; r.lang = code(); r.interimResults = true; r.maxAlternatives = 4;
    r.onaudiostart = () => { live = true; };
    r.onresult = (e) => { const g = Array.from(e.results[e.results.length - 1], (a) => a.transcript.trim()).filter(Boolean); said = (st.k === "name" ? g[0] : window.HB_TALK.best(g, me())) || said; const m = document.getElementById("heard"); if (m) m.textContent = said; // the words show as they are heard
      // answer as soon as the person has finished, without waiting for the phone to close the microphone
      clearTimeout(t3); t3 = setTimeout(() => { if (rec === r && said) { end(""); r.abort(); } }, e.results[e.results.length - 1].isFinal ? 50 : 1300); };
    r.onerror = (e) => { bad = e.error; };
    r.onend = () => end(!bad && !live ? "v_dead" : bad && !["no-speech", "aborted"].includes(bad) ? "v_nomic" : "v_quiet");
    // Some in-app viewers say they can listen but never do, and never say so. Do not stay on "Listening".
    t1 = setTimeout(() => { if (rec === r && !live) { note = "v_allow"; draw(); } }, 4000);
    t2 = setTimeout(() => { if (rec === r) { end(live ? "v_quiet" : "v_dead"); r.abort(); } }, 12000);
    try { r.start(); mode = "v_hear"; note = ""; } catch { clearTimeout(t1); clearTimeout(t2); rec = null; hands = false; mode = ""; note = "v_nomic"; }
    draw();
  }
  // nothing was heard: ask once more aloud, then give an example, then wait for a tap
  async function hush() { last = window.HB_TALK.hush(st.k, ++quiet, lang()); log.push(["bot", last]); mode = "v_say"; note = ""; draw(); down(); if (!await speak(last)) return; mode = ""; if (hands) hear(); else draw(); }
  async function answer(text, again) {
    if (thinking) return;
    const my = ++run; thinking = true; note = ""; quiet = 0;
    if (text && !again) log.push(["you", text]);
    const had = opts; opts = []; urgent = retry = null; call = []; mode = "wait"; draw(); down();
    let r;
    try { r = await window.HB_TALK.turn(st, text, { me: me(), api: ask, l: lang(), ai: smart() }); }
    catch (e) { kept.clear(); if (st.k === "ok") st = { ...st, tried: true }; r = { t: w(e.message === "net" ? "v_net" : "v_server"), o: had, st }; retry = [text]; } // everything chosen is kept
    thinking = false;
    if (my !== run || !open()) return;
    st = r.st; opts = r.o; call = r.call ?? []; urgent = r.urgent ?? null; log.push(["bot", r.t]); log = log.slice(-30);
    if (urgent || r.end) hands = false;
    last = r.say ?? r.t;
    mode = "v_say"; draw(); down();
    if (!await speak(last)) return;
    mode = ""; if (hands) hear(); else draw();
  }
  const down = () => document.getElementById("mic")?.scrollIntoView?.({ block: "center" });
  const pause = () => { run++; S?.cancel(); const r = rec; rec = null; r?.abort(); mode = ""; };

  return {
    busy: () => reading, stop,
    start() { stop(); st = {}; log = []; opts = []; call = []; retry = null; quiet = 0; note = ""; hands = !!SR; kept.clear();
      const ds = me().hospitals.flatMap((h) => h.doctors); if (ds.length < 7) ds.forEach((d) => ask({ do: "slots", doctor: d.id }).catch(() => {}));
      return answer(""); },
    // the next speed; the last answer is said again so the person can hear it
    async speed() { if (thinking) return; pace = (pace + 1) % RATE.length; try { localStorage.setItem("hb_pace", pace); } catch {} pause(); mode = "v_say"; draw(); if (!await speak(last)) return; mode = ""; if (hands) hear(); else draw(); },
    retry() { if (thinking || !retry) return; pause(); hands = hands && !!SR; return answer(retry[0], true); },
    mic() { if (thinking) return; quiet = 0; if (mode === "v_hear") { stop(); return draw(); } pause(); hands = true; hear(); },
    opt(v) { if (thinking) return; pause(); hands = hands && !!SR; return answer(opts[+v]); },
    typed() { const i = document.getElementById("say"), t = i?.value.trim(); if (!t || thinking) return; i.value = ""; pause(); hands = false; return answer(t); },
    // the speaker button: reads the open page aloud, or stops
    async listen() {
      if (reading) return stop();
      const t = [...document.querySelectorAll("#main h2, #main h3, #main .card, #main .soft, #main .tag, #main .main, #main .wide")].filter((e) => !e.parentElement.closest(".card, .main, .wide")).map((e) => [...e.querySelectorAll("b, p, small, .token")].filter((x) => !x.querySelector("b, p, small, .token")).map((x) => x.textContent).join(". ") || e.textContent);
      reading = true; note = ""; await speak([...new Set(t)].join(".\n").replace(/[·🎤+‹]/gu, ",")); reading = false; if (mute) toast(w("v_novoice"));
    },
    view: () => btn("home", "‹ " + w("back")) + `<h2>${w("v_title")}</h2><p class="sos"><a href="tel:108">${w("v_sos")}</a></p><div id="log">${log.map(([k, t]) => `<p class="${k}">${esc(t)}</p>`).join("")}</div>`
      + (urgent ? `<a class="btn urgent" href="tel:${urgent}">📞 ${urgent}</a>` : "") + (urgent ? "" : call.map(([n, p]) => `<a class="btn call" href="tel:${esc(p)}">📞 ${n ? esc(n) : w("v_call")}</a>`).join("")) + (retry ? btn("retry", "↻ " + w("v_retry"), "main") : "") + `<div class="opts">${opts.map((o, i) => btn("opt", esc(o), "", i)).join("")}</div>`
      + `<div class="say"><button id="mic" type="button" data-a="mic" class="${mode === "v_hear" ? "live" : ""}" aria-label="${w(mode === "v_hear" ? "v_stop" : "v_mic")}">${mode === "v_hear" ? "⏹" : "🎤"}</button><p><b id="heard">${w(mode || "v_mic")}</b></p>${note ? `<p class="soft">${w(note)}</p>` : ""}${mute ? `<p class="soft">${w("v_novoice")}</p>` : ""}${S && !mute ? btn("speed", `🔉 ${w("v_speed")}: ${w("v_r" + pace)}`) : ""}</div>`
      + `<form class="type"><input id="say" maxlength="200" autocomplete="off" enterkeyhint="send" placeholder="${w("v_type")}" aria-label="${w("v_type")}"><button>${w("v_send")}</button></form><p class="soft">${w("v_note")}${smart() ? " " + w("v_ai") : ""}</p>`,
  };
};
