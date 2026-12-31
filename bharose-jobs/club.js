// Training channels, live classes, polls, circles, auto timings, delivery and profile.
// app.js gives this file its helpers once, with start().
import { API } from "./config.js";
const $ = (i) => document.getElementById(i);
const TE = {
  tTrain: ["ట్రైనింగ్", "Training"], tCircles: ["సర్కిల్స్", "Circles"], tProfile: ["ప్రొఫైల్", "Profile"], tHome: ["హోమ్", "Home"],
  trainH: ["యూత్ టూల్స్, ట్రైనింగ్", "Youth tools and training"], trainP: ["ఛానెల్స్, లైవ్ క్లాసులు, పోల్స్", "Channels, live classes and polls"],
  channels: ["ఛానెల్స్", "Channels"], meets: ["మీటింగ్స్", "Meetings"], vault: ["సేవ్డ్ వాల్ట్", "Saved vault"],
  circH: ["సర్కిల్స్, గ్రామ టూల్స్", "Circles and village tools"], circP: ["కరీంనగర్ జిల్లా, మండలం, గ్రామం", "Karimnagar district, mandal, village"],
  work: ["💼 పని", "💼 Work"], know: ["📚 నాలెడ్జ్", "📚 Knowledge"], fun: ["😄 ఫన్", "😄 Fun"],
  open: ["తెరవండి", "Open"], lessons: ["పాఠాలు", "lessons"], nolesson: ["ఇంకా పాఠాలు లేవు. త్వరలో వస్తాయి.", "No lessons yet. They will come soon."],
  pollH: ["📊 పోల్", "📊 Poll"], votes: ["ఓట్లు", "votes"], nopoll: ["ఇప్పుడు పోల్ లేదు.", "No poll now."], tapvote: ["ఓటు వేయడానికి ఒకటి నొక్కండి. తర్వాత మార్చవచ్చు.", "Tap one to vote. You can change it later."],
  live: ["లైవ్", "LIVE NOW"], hand: ["✋ నేను వస్తాను", "✋ I will come"], handon: ["✋ మీరు వస్తున్నారు", "✋ You are coming"], coming: ["మంది వస్తున్నారు", "coming"], join: ["లైవ్‌లో చేరండి", "Join live"], joinat: ["సమయానికి ఇక్కడ \"చేరండి\" బటన్ వస్తుంది.", "The Join button comes here at class time."],
  nomeet: ["ఇప్పుడు లైవ్ క్లాస్ లేదు. కొత్త క్లాస్ పెట్టగానే ఇక్కడ కనిపిస్తుంది.", "No live class now. A new class will show here."],
  people: ["మంది", "people"], msgs: ["మెసేజ్‌లు", "messages"], nochat: ["ఇంకా మెసేజ్‌లు లేవు. మీరు మొదలుపెట్టండి.", "No messages yet. Start the talk."], write: ["మెసేజ్ రాయండి", "Write a message"], send: ["పంపండి", "Send"],
  rule: ["మర్యాదగా రాయండి. ఫోన్ నంబర్లు, లింకులు రాయకండి. మీ పేరు మాత్రమే కనిపిస్తుంది.", "Be polite. No phone numbers or links. People see only your first name."], report: ["⚑ ఫిర్యాదు", "⚑ Report"], del: ["తీసేయండి", "Delete"], reported: ["ధన్యవాదాలు. ఓనర్ చూస్తారు.", "Thank you. The owner will look."], you: ["మీరు", "You"],
  autoH: ["🛺 ఆటో టైమింగ్స్", "🛺 Auto timings"], autoP: ["కరీంనగర్, గ్రామాలు", "Karimnagar and villages"], noauto: ["టైమింగ్స్ ఇంకా పెట్టలేదు. త్వరలో వస్తాయి.", "Timings are not added yet. They will come soon."], upd: ["మార్చిన తేదీ: ", "Updated: "],
  delH: ["🛵 గ్రామ ఐటమ్ డెలివరీ", "🛵 Village item delivery"], delP: ["చిన్న వస్తువులు ఊరి నుండి పట్టణానికి. మందులు వద్దు.", "Small items between village and town. No medicines."], delOff: ["మీ డెలివరీ ఆఫ్‌లో ఉంది. ఆన్ చేస్తే పంపాల్సినవారు మిమ్మల్ని చూస్తారు.", "Your delivery is off. Turn it on and people who need it will see you."], delOn: ["మీ డెలివరీ ఆన్‌లో ఉంది: ", "Your delivery is on: "], on: ["ఆన్", "ON"], off: ["ఆఫ్", "OFF"], delAsk: ["వస్తువు పంపాలి", "Send an item"], delWho: ["తీసుకెళ్లేవారు", "Who can carry"], delReq: ["పంపాల్సినవి", "Items to carry"],
  toolsBadge: ["✈️ టెలిగ్రామ్ లాంటి టూల్స్", "✈️ TELEGRAM-STYLE TOOLS"], toolsBig: ["యువత ఎక్కువగా వాడే ఫీచర్లు", "What young people use most"],
  h_train: ["ట్రైనింగ్ ఛానెల్స్", "Training channels"], h_train2: ["వాయిస్ నోట్స్, PDF", "Voice notes, PDF"], h_circ: ["కమ్యూనిటీ సర్కిల్స్", "Community circles"], h_circ2: ["గ్రూప్ చాట్, షిఫ్ట్ స్వాప్", "Group chat, shift swap"], h_meet: ["లైవ్ మీటింగ్స్", "Live meetings"], h_meet2: ["ఇంటర్వ్యూ ప్రాక్టీస్", "Interview practice"], h_vault: ["సేవ్డ్ వాల్ట్, రెజ్యూమ్", "Saved vault, resume"], h_vault2: ["నోట్స్, బయోడేటా", "Notes, biodata"], h_auto: ["ఆటో టైమింగ్స్, డెలివరీ", "Auto timings, delivery"],
  s_live: ["లైవ్ క్లాస్", "Live class"], s_today: ["అర్జెంట్ ఉద్యోగాలు", "Urgent jobs"], s_auto: ["ఆటో టైమ్", "Auto times"], s_poll: ["పోల్", "Poll"],
  verified: ["✓ WhatsApp నంబర్ సరిచూశాం", "✓ WhatsApp number checked"], ready: ["ప్రొఫైల్ పూర్తి", "Profile ready"], complete: ["ప్రొఫైల్ పూర్తి చేయండి", "Complete profile"], change: ["ప్రొఫైల్ మార్చండి", "Change profile"], need: ["ఇంకా నింపాల్సినవి: ", "Still to fill: "],
  fname: ["పేరు", "name"], fjob: ["ఉద్యోగం", "job"], fplace: ["ఊరు", "place"], fedu: ["చదువు", "education"], fwork: ["అనుభవం", "experience"],
  resumeB: ["📄 రెజ్యూమ్, PDF", "📄 Resume, PDF"], vaultB: ["🔖 సేవ్డ్ వాల్ట్", "🔖 Saved vault"], m_appl: ["📋 నా అప్లికేషన్లు", "📋 My applications"], m_jobs: ["🏥 నేను పోస్ట్ చేసిన ఉద్యోగాలు", "🏥 Jobs I posted"], m_work: ["🔧 నా పని పోస్టులు", "🔧 My work posts"], m_biz: ["🧾 నా వ్యాపార పోస్టులు", "🧾 My business posts"],
  guest: ["మీరు ఇంకా లాగిన్ కాలేదు", "You are not logged in yet"], guestP: ["WhatsApp చాట్‌లోని ఉద్యోగాల బటన్ నొక్కి యాప్ తెరిస్తే లాగిన్ అవుతారు.", "Open the app with the jobs button in the WhatsApp chat to log in."],
  listen: ["చదివి వినిపించండి", "Read aloud"], stop: ["ఆపండి", "Stop"], mic: ["మాట్లాడండి", "Speak"], nomic: ["వాయిస్ రాలేదు. మైక్ అనుమతి చూసి మళ్లీ ప్రయత్నించండి.", "No voice came. Check the microphone permission and try again."],
  neterr: ["రాలేదు. ఇంటర్నెట్ చూసి మళ్లీ ప్రయత్నించండి.", "It did not load. Check your internet and try again."], retry: ["మళ్లీ ప్రయత్నించండి", "Try again"], wait: ["తెస్తున్నాం…", "Loading…"],
  muted: ["ఓనర్ మీ మెసేజ్‌లను ఆపారు.", "The owner has stopped your messages."], slow: ["కొంచెం ఆగి మళ్లీ పంపండి.", "Please wait a little and send again."], nonum: ["ఫోన్ నంబర్ లేదా లింక్ రాయకండి.", "Do not write a phone number or link."], edetails: ["ముందు మీ పేరు రాయండి.", "Write your name first."], yname: ["మీ పేరు", "Your name"], esrv: ["పని కాలేదు. మళ్లీ ప్రయత్నించండి.", "It did not work. Please try again."],
  // owner
  oH: ["ట్రైనింగ్, క్లాసులు, పోల్స్, ఆటోలు", "Training, classes, polls, autos"], oLesson: ["పాఠం పెట్టండి (వాయిస్, PDF, నోట్)", "Add a lesson (voice, PDF, note)"], oMeet: ["లైవ్ క్లాస్ పెట్టండి", "Add a live class"], oPoll: ["పోల్ పెట్టండి", "Add a poll"], oAuto: ["ఆటో టైమింగ్ పెట్టండి", "Add an auto timing"], oChats: ["సర్కిల్ మెసేజ్‌లు", "Circle messages"],
  lch: ["ఛానెల్", "Channel"], ltitle: ["పేరు", "Title"], lbody: ["వివరాలు", "Details"], lfile: ["వాయిస్ లేదా PDF ఫైల్ (3 MB లోపు)", "Voice or PDF file (up to 3 MB)"], lrec: ["🎤 ఇక్కడే రికార్డ్ చేయండి", "🎤 Record here"], lrecstop: ["⏹ రికార్డింగ్ ఆపండి", "⏹ Stop recording"], lrecok: ["రికార్డ్ అయింది. విని చూడండి.", "Recorded. Listen to check."], llink: ["YouTube లేదా Drive లింక్ (ఉంటే)", "YouTube or Drive link (if any)"], lpin: ["📌 పైన ఉంచండి", "📌 Keep on top"],
  mteach: ["ఎవరు చెబుతారు", "Who teaches"], mtime: ["తేదీ, సమయం (భారత సమయం)", "Date and time (India)"], mmins: ["ఎన్ని నిమిషాలు", "How many minutes"], mlink: ["Google Meet, Zoom లేదా YouTube లింక్", "Google Meet, Zoom or YouTube link"],
  pq: ["ప్రశ్న", "Question"], po: ["జవాబులు (ఒక్కో లైన్‌లో ఒకటి)", "Answers (one on each line)"], ar: ["రూట్", "Route"], at: ["టైమింగ్స్", "Timings"], af: ["ఛార్జీ", "Fare"],
  addit: ["పెట్టండి", "Add"], added: ["పెట్టాం. యాప్‌లో కనిపిస్తోంది.", "Added. It shows in the app now."], hide: ["దాచండి", "Hide"], showb: ["మళ్లీ చూపండి", "Show again"], mute: ["ఈ వ్యక్తిని ఆపండి", "Stop this person"], unmute: ["మళ్లీ అనుమతించండి", "Allow again"], reports: ["ఫిర్యాదులు", "reports"],
  e_title: ["పేరు లేదా ప్రశ్న రాయండి.", "Write the title or question."], e_body: ["వివరాలు, ఫైల్ లేదా లింక్ ఒకటి పెట్టండి.", "Add details, a file or a link."], e_file: ["ఈ ఫైల్ పనికిరాదు. 3 MB లోపు వాయిస్ లేదా PDF పెట్టండి.", "This file cannot be used. Use a voice or PDF file up to 3 MB."], e_size: ["ఫైల్ చాలా పెద్దది. 3 MB లోపు ఉండాలి.", "The file is too big. Keep it under 3 MB."], e_link: ["లింక్ సరిగ్గా లేదు. పైన చెప్పిన వెబ్‌సైట్ల https లింక్ పెట్టండి.", "The link is not right. Use an https link from the sites named above."], e_time: ["సరైన తేదీ, సమయం, నిమిషాలు (10 నుండి 300) పెట్టండి.", "Enter a right date, time and minutes (10 to 300)."], e_teacher: ["ఎవరు చెబుతారో రాయండి.", "Write who teaches."], e_options: ["2 నుండి 6 జవాబులు రాయండి.", "Write 2 to 6 answers."], e_route: ["రూట్ రాయండి.", "Write the route."], e_times: ["టైమింగ్స్ రాయండి.", "Write the timings."], e_login: ["మళ్లీ ఓనర్ లాగిన్ చేయండి.", "Log in as owner again."],
};
export const CHANNELS = [["pharmacy", "💊", "ఫార్మసీ స్కిల్స్", "Pharmacy skills"], ["nursing", "🩺", "నర్సింగ్ స్కిల్స్", "Nursing skills"], ["lab", "🔬", "ల్యాబ్ స్కిల్స్", "Lab skills"], ["interview", "🎤", "ఇంటర్వ్యూ, ఇంగ్లీష్", "Interview and English"]];
export const CIRCLES = [["health", "work", "🏥", "కరీంనగర్ హెల్త్ వర్కర్స్", "Karimnagar health workers"], ["shift", "work", "⚡", "అర్జెంట్ షిఫ్ట్ స్వాప్", "Urgent shift swap"], ["homework", "work", "🔧", "ఇంటి పని, రోజు పని", "Home and daily work"], ["pharma", "know", "🎓", "ఫార్మసీ స్టూడెంట్స్", "Pharmacy students"], ["nurse", "know", "👩‍⚕️", "నర్సింగ్ స్టూడెంట్స్", "Nursing students"], ["fun", "fun", "😄", "సరదా కబుర్లు", "Fun talk"]];
const FACES = ["🔥", "👍", "🙏"];
let C, club = null, bad = false, seg = "channels", ring = "work", chan = "", circle = "", chat = null, chatErr = "", timer = 0, oc = null, rec = null, blob = null;
const t = (k) => TE[k][C.st.l];
const esc = (s) => C.esc(s ?? "");
const date = (d, o) => new Date(d).toLocaleString(C.st.l ? "en-IN" : "te-IN", { timeZone: "Asia/Kolkata", ...o });
const day = (d) => date(d, { day: "numeric", month: "short" }), when = (d) => date(d, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const mineHas = (k, i, m) => !!C.me()?.club?.marks.includes(`${k}-${i}-${m}`);
const total = (k, i, m) => (club?.marks || []).filter((x) => x.kind === k && String(x.item) === String(i) && (m === undefined || x.mark === m)).reduce((a, x) => a + x.n, 0);
const faces = (k, i) => `<div class="faces">${FACES.map((f, m) => { const on = mineHas(k, i, m); return `<button data-mark="${k}" data-item="${i}" data-m="${m}" aria-pressed="${on}" aria-label="${f} ${total(k, i, m)}">${f} ${total(k, i, m) || ""}</button>`; }).join("")}</div>`;
const nothing = () => bad ? `<div class="card"><p>${t("neterr")}</p><button class="solid foot" data-club>${t("retry")}</button></div>` : `<p class="spin">${t("wait")}</p>`;
const nm = (x, i) => esc(x[i + C.st.l]);

export async function loadClub() {
  try { club = await C.call("?club=1"); bad = false; } catch { bad = !club; }
  C.draw();
}
const segs = (now, list, attr) => `<div class="seg" role="group">${list.map(([k, w]) => `<button ${attr}="${k}" aria-pressed="${k === now}">${w}</button>`).join("")}</div>`;
function drawTrain() {
  let h = segs(seg, [["channels", t("channels")], ["meets", t("meets")], ["vault", t("vault")]], "data-seg");
  if (!club) return $("train").innerHTML = h + nothing();
  if (seg === "channels") {
    h += CHANNELS.map((c) => {
      const l = club.lessons.filter((x) => x.channel === c[0]), top = l[0];
      return `<article class="card chan"><div class="head"><i class="pic" aria-hidden="true">${c[1]}</i><div><h2>${nm(c, 2)}</h2><p class="mut">${l.length} ${t("lessons")}</p></div></div>${top ? `<p class="pin">${top.pinned ? "📌" : top.mime?.startsWith("audio") ? "🎤" : top.mime ? "📄" : "📝"} ${esc(top.title)}</p>` : ""}<button class="solid foot2" data-chan="${c[0]}">${t("open")}</button></article>`;
    }).join("") + polls();
  } else h += club.meets.map((m) => {
    const now = Date.now(), live = new Date(m.starts_at) - 6e5 <= now, link = C.me()?.club?.links[m.id], on = mineHas("hand", m.id, 0), n = total("hand", m.id);
    return `<article class="meet"><div class="head"><span class="badge ${live ? "live" : ""}">${live ? "● " + t("live") : esc(when(m.starts_at))}</span><span>👥 ${n} ${t("coming")}</span></div><h2>${esc(m.title)}</h2><p>${esc(m.teacher)}</p><p>${live ? esc(when(m.starts_at)) + ", " : ""}${m.mins} min</p><div class="row foot2"><button class="wide handb" data-mark="hand" data-item="${m.id}" data-m="0" aria-pressed="${on}">${t(on ? "handon" : "hand")}</button>${live ? (link ? `<a class="joinb wide" href="${esc(link)}" target="_blank" rel="noopener noreferrer">${t("join")}</a>` : `<button class="joinb wide" data-need>${t("join")}</button>`) : ""}</div>${live ? "" : `<p class="small">${t("joinat")}</p>`}</article>`;
  }).join("") || `<div class="card"><p>${t("nomeet")}</p></div>` + polls();
  $("train").innerHTML = h;
}
function polls() {
  return `<div id="polls">` + (club.polls.map((p) => {
    const all = total("vote", p.id), voted = p.options.some((_, m) => mineHas("vote", p.id, m));
    return `<article class="card"><h2>${t("pollH")}</h2><p class="q">${esc(p.question)}</p>${p.options.map((o, m) => { const n = total("vote", p.id, m), pc = all ? Math.round(100 * n / all) : 0; return `<button class="opt" data-mark="vote" data-item="${p.id}" data-m="${m}" aria-pressed="${mineHas("vote", p.id, m)}"><i style="width:${voted ? pc : 0}%"></i><span>${esc(o)}</span>${voted ? `<b>${pc}%</b>` : ""}</button>`; }).join("")}<p class="mut">${voted ? all + " " + t("votes") : t("tapvote")}</p>${faces("poll", p.id)}</article>`;
  }).join("") || `<div class="card"><h2>${t("pollH")}</h2><p class="mut">${t("nopoll")}</p></div>`) + `</div>`;
}
const fileUrl = (id) => API + "?file=" + encodeURIComponent(id);
function drawChannel() {
  const c = CHANNELS.find((x) => x[0] === chan); if (!c) return;
  const key = JSON.stringify([chan, C.st.l, club, C.me()?.club?.marks]); if ($("channel").dataset.key === key) return; // keep a voice note playing
  const y = [...$("channel").querySelectorAll("audio")].find((a) => !a.paused); if (y && $("channel").dataset.c === chan + C.st.l) { const f = y.closest("article"); f.querySelectorAll("[data-mark]").forEach((b) => { const o = mineHas("lesson", b.dataset.item, +b.dataset.m); b.setAttribute("aria-pressed", o); b.textContent = `${FACES[b.dataset.m]} ${total("lesson", b.dataset.item, +b.dataset.m) || ""}`; }); return; }
  $("channel").dataset.key = key; $("channel").dataset.c = chan + C.st.l;
  $("channel").innerHTML = `<h1>${c[1]} ${nm(c, 2)}</h1>` + (!club ? nothing() : club.lessons.filter((x) => x.channel === chan).map((l) => `<article class="card lesson">${l.pinned ? `<span class="tag">📌</span>` : ""}<h2>${esc(l.title)}</h2>${l.body ? `<p class="body">${esc(l.body)}</p>` : ""}${l.mime?.startsWith("audio") ? `<audio controls preload="none" src="${esc(fileUrl(l.file))}"></audio>` : l.mime ? `<a class="a" href="${esc(fileUrl(l.file))}" target="_blank" rel="noopener">📄 PDF</a>` : ""}${l.link ? `<a class="a" href="${esc(l.link)}" target="_blank" rel="noopener noreferrer">▶ ${t("open")}</a>` : ""}<p class="small">${esc(day(l.created_at))}</p>${faces("lesson", l.id)}</article>`).join("") || `<p class="mut foot">${t("nolesson")}</p>`);
}
function drawCircles() {
  const st = (k) => club?.circles.find((x) => x.circle === k), me = C.me(), posts = C.posts(), list = Array.isArray(posts) ? posts : [];
  const my = me?.posts.find((p) => p.cat === "delivery" && p.kind === "offer" && p.open);
  const line = (k) => list.filter((p) => p.cat === "delivery" && p.kind === k && !me?.posts.some((x) => x.id === p.id)).length;
  $("circ").innerHTML = segs(ring, ["work", "know", "fun"].map((k) => [k, t(k)]), "data-ring")
    + CIRCLES.filter((c) => c[1] === ring).map((c) => { const s = st(c[0]); return `<button class="card circle" data-circle="${c[0]}"><i class="pic" aria-hidden="true">${c[2]}</i><span><b>${nm(c, 3)}</b><small>${s ? `${s.people} ${t("people")}, ${s.n} ${t("msgs")}` : t("nochat")}</small></span><i aria-hidden="true">→</i></button>`; }).join("")
    + `<article class="card auto" id="autoc"><h2>${t("autoH")}</h2><p class="mut">${t("autoP")}</p>${!club ? nothing() : club.autos.map((a) => `<div class="line"><span>${esc(a.route)}<small>${t("upd")}${esc(day(a.updated_at))}</small></span><b>${esc(a.times)}${a.fare ? ` (${esc(a.fare)})` : ""}</b></div>`).join("") || `<p class="foot2">${t("noauto")}</p>`}</article>`
    + `<article class="card deliv" id="delc"><div class="head"><div><h2>${t("delH")}</h2><p class="mut">${t("delP")}</p></div><button class="switch" data-deliver role="switch" aria-checked="${!!my}" aria-label="${t("delH")}">${t(my ? "on" : "off")}</button></div><p class="foot2">${my ? t("delOn") + esc([my.note, my.place].filter(Boolean).join(", ")) : t("delOff")}</p><div class="row foot2"><button class="wide" data-delgo="need">${t("delWho")} (${line("offer")})</button><button class="wide" data-delgo="offer">${t("delReq")} (${line("need")})</button></div><button class="solid foot2" data-delask>${t("delAsk")}</button></article>`;
}
function drawChat() {
  const c = CIRCLES.find((x) => x[0] === circle); if (!c) return;
  $("chath").textContent = c[2] + " " + c[3 + C.st.l]; $("chatp").textContent = t("rule"); $("chatn").hidden = !C.me() || !!C.me().name; $("chat-name").placeholder = t("yname"); $("chat-name").setAttribute("aria-label", t("yname")); $("chat-t").placeholder = t("write"); $("chat-t").setAttribute("aria-label", t("write")); $("chatgo").textContent = t("send"); $("cerr").textContent = chatErr;
  $("chats").innerHTML = !chat ? `<p class="spin">${t("wait")}</p>` : chat.map((m) => `<div class="msg ${m.mine ? "me" : ""}"><b>${m.mine ? t("you") : esc(m.name)}</b><p>${esc(m.body)}</p><div class="faces">${FACES.map((f, i) => { const k = m.marks.find((x) => x.mark === i); return `<button data-mark="chat" data-item="${m.id}" data-m="${i}" aria-pressed="${!!k?.me}" aria-label="${f} ${k?.n || 0}">${f} ${k?.n || ""}</button>`; }).join("")}<button class="q2" data-${m.mine ? "unsay" : "report"}="${m.id}">${t(m.mine ? "del" : "report")}</button></div><small>${esc(when(m.created_at))}</small></div>`).join("") || `<p class="mut">${t("nochat")}</p>`;
}
const bottom = () => { const m = $("main"); m.scrollTop = m.scrollHeight; };
async function chatDo(body, down) {
  const was = circle;
  try { const r = await C.call("", { ...body, token: C.key() }); if (was !== circle || C.view() !== "chat") return true; const n = chat?.at(-1)?.id; chat = r.chat; if (body.do !== "chat") chatErr = ""; // the refresh every 8 seconds keeps a message on the screen
 if (r.name && C.me()) C.me().name = r.name; drawChat(); if (down || (n && n !== chat.at(-1)?.id && $("main").scrollHeight - $("main").scrollTop - $("main").clientHeight < 400)) bottom(); return true; }
  catch (e) { if (e.code === "enter") { C.lost(); return false; } if (body.do !== "chat" || !chat) { chatErr = t({ muted: "muted", slow: "slow", nonum: "nonum", details: "edetails" }[e.code] || "esrv"); $("cerr").textContent = chatErr; } return false; }
}
function drawProfile() {
  const m = C.me(), d = m?.details, need = m ? [["fname", m.name], ["fjob", d], ["fplace", d?.place], ["fedu", d?.edu], ["fwork", d && (d.years || d.work)]].filter((x) => !x[1]).map((x) => x[0]) : [], pc = 100 - need.length * 20;
  const own = `<div class="card list"><button data-tab="tools">${t("resumeB")}</button><button data-tab="saved">${t("vaultB")}</button>${m ? [["seek:mine", "m_appl"], ["staff:mine", "m_jobs"], ["wneed:posts", "m_work"], ["bneed:posts", "m_biz"]].map(([k, w]) => `<button data-mydoor="${k}">${t(w)}</button>`).join("") : ""}</div>`;
  $("prof").innerHTML = !m ? `<article class="card id"><i class="face" aria-hidden="true">👤</i><h1>${t("guest")}</h1><p class="mut">${t("guestP")}</p></article>${own}`
    : `<article class="card id"><i class="face" aria-hidden="true">${esc([...(m.name || "👤")][0])}</i><h1>${esc(m.name || "+" + m.phone)}</h1><p><span class="ok2">${t("verified")}</span></p><p class="mut">${esc([d?.edu, m.place].filter(Boolean).join(", "))}</p><p class="mut">ID: BU-KRM-${String(m.id).padStart(4, "0")}</p></article>
<article class="card"><div class="head"><h2>${t("ready")}</h2><b class="emp" style="flex:none">${pc}%</b></div><div class="prog"><i style="width:${pc}%"></i></div>${need.length ? `<p class="mut">${t("need")}${need.map((k) => t(k)).join(", ")}</p>` : ""}<button class="solid foot2" data-tab="details">${t(need.length ? "complete" : "change")}</button></article>${own}`;
}
function drawHome() {
  $("youth").innerHTML = `<span class="badge">${t("toolsBadge")}</span><h2>${t("toolsBig")}</h2><div class="y4">${[["train:channels", "📢", "h_train"], ["circles:work", "👥", "h_circ"], ["train:meets", "🎥", "h_meet"], ["saved", "🔖", "h_vault"]].map(([k, e, w]) => `<button data-to="${k}"><i aria-hidden="true">${e}</i><b>${t(w)}</b><small>${t(w + "2")}</small></button>`).join("")}</div><button class="ybar" data-to="circles:auto"><i aria-hidden="true">🛺</i><b>${t("h_auto")}</b><span aria-hidden="true">→</span></button>`;
}
// ---- owner
const F = { lesson: [["channel", "lch", "select"], ["title", "ltitle"], ["body", "lbody", "area"], ["file", "lfile", "file"], ["link", "llink", "url"], ["pinned", "lpin", "check"]], meet: [["title", "ltitle"], ["teacher", "mteach"], ["starts_at", "mtime", "datetime-local"], ["mins", "mmins", "number"], ["link", "mlink", "url"]], poll: [["question", "pq"], ["options", "po", "area"]], auto: [["route", "ar"], ["times", "at"], ["fare", "af"]] };
const NAMES = { lesson: "oLesson", meet: "oMeet", poll: "oPoll", auto: "oAuto" };
export function ownerForms(on) {
  if (!on) { $("oclub").innerHTML = $("oclubl").innerHTML = ""; $("oclub").dataset.l = ""; oc = null; return; }
  if ($("oclub").dataset.l !== "l" + C.st.l) {
    $("oclub").dataset.l = "l" + C.st.l; blob = null;
    $("oclub").innerHTML = `<h2 class="foot">${t("oH")}</h2>` + Object.keys(F).map((k) => `<details class="card" data-of="${k}"><summary>${t(NAMES[k])}</summary><form data-add="${k}" novalidate>${F[k].map(([n, w, ty]) => ty === "check" ? `<label class="check"><input type="checkbox" name="${n}"><span>${t(w)}</span></label>` : `<label><span>${t(w)}</span>${ty === "select" ? `<select name="${n}">${CHANNELS.map((c) => `<option value="${c[0]}">${nm(c, 2)}</option>`).join("")}</select>` : ty === "area" ? `<textarea name="${n}" rows="4" maxlength="1500"></textarea>` : `<input name="${n}" type="${ty || "text"}" ${ty === "file" ? 'accept="audio/*,application/pdf"' : ty === "number" ? 'value="60" min="10" max="300"' : 'maxlength="300"'}>`}</label>${ty === "file" && window.MediaRecorder ? `<button type="button" data-rec>${t("lrec")}</button><div data-recs></div>` : ""}`).join("")}<p class="err" role="alert"></p><button class="solid foot2">${t("addit")}</button><p class="ok" role="status"></p></form></details>`).join("");
  }
  if (!oc) return;
  const row = (kind, id, a, b = "") => `<div class="card"><h2>${esc(a)}</h2>${b ? `<p class="mut">${esc(b)}</p>` : ""}<button class="foot2" data-drop="${kind}" data-id="${id}">${t("del")}</button></div>`;
  $("oclubl").innerHTML = oc.club.lessons.map((l) => row("lessons", l.id, l.title, nmOf(l.channel))).join("") + oc.club.meets.map((m) => row("meets", m.id, m.title, when(m.starts_at))).join("") + oc.club.polls.map((p) => row("polls", p.id, p.question, p.options.join(", "))).join("") + oc.club.autos.map((a) => row("autos", a.id, a.route, [a.times, a.fare].filter(Boolean).join(", "))).join("")
    + (oc.chats.length ? `<h2 class="foot">${t("oChats")}</h2>` + oc.chats.map((c) => `<div class="card"><p>${esc(c.body)}</p><p class="mut">${esc(c.name)}, +${esc(c.phone)}${c.reports ? `, ${c.reports} ${t("reports")}` : ""}</p><div class="row foot2"><button class="wide" data-drop="chats" data-id="${c.id}" ${c.hidden ? 'data-back="1"' : ""}>${t(c.hidden ? "showb" : "hide")}</button><button class="wide" data-mute="${c.member_id}" ${c.muted ? "" : 'data-on="1"'}>${t(c.muted ? "unmute" : "mute")}</button></div></div>`).join("") : "");
}
const nmOf = (k) => CHANNELS.find((c) => c[0] === k)?.[2 + C.st.l] || k;
export const ownerData = (all) => { oc = all; club = all.club; };
const b64 = (f) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(",")[1] || ""); r.onerror = no; r.readAsDataURL(f); });
async function ownerCall(body) { await C.call("", { ...body, token: C.token() }, C.token()); await C.loadMine(); }
document.addEventListener("submit", async (e) => {
  const k = e.target.dataset.add; if (!k) return;
  e.preventDefault(); const f = e.target, err = f.querySelector(".err"), ok = f.querySelector(".ok"), b = f.querySelector("button.solid"); err.textContent = ok.textContent = ""; b.disabled = true;
  try {
    const x = Object.fromEntries(F[k].map(([n, , ty]) => [n, ty === "check" ? f[n].checked : ty === "file" ? "" : f[n].value.trim()]));
    if (k === "lesson") { const file = blob || f.file.files[0]; if (file) { if (file.size > 3e6) throw { code: "size" }; x.file = await b64(file); } }
    if (k === "meet") { x.mins = Number(x.mins); x.starts_at = x.starts_at ? x.starts_at + ":00+05:30" : ""; }
    if (k === "poll") x.options = x.options.split("\n");
    await ownerCall({ do: "add" + k, item: x }); f.reset(); blob = null; const r = f.querySelector("[data-recs]"); if (r) r.innerHTML = ""; ok.textContent = t("added");
  } catch (x) { err.textContent = TE["e_" + x.code] ? t("e_" + x.code) : t("esrv"); }
  b.disabled = false;
});
async function record(b) {
  if (rec) { rec.stop(); return; }
  try {
    const s = await navigator.mediaDevices.getUserMedia({ audio: true }), parts = []; rec = new MediaRecorder(s, { audioBitsPerSecond: 32000 });
    rec.ondataavailable = (e) => parts.push(e.data);
    rec.onstop = () => { s.getTracks().forEach((x) => x.stop()); blob = new Blob(parts, { type: rec.mimeType }); rec = null; b.textContent = t("lrec"); const d = b.parentNode.querySelector("[data-recs]"); d.innerHTML = `<p class="mut">${t("lrecok")}</p><audio controls></audio>`; d.querySelector("audio").src = URL.createObjectURL(blob); };
    rec.start(); b.textContent = t("lrecstop"); const mine = rec; setTimeout(() => { if (rec === mine) rec.stop(); }, 6e5); // 10 minutes at most
  } catch { rec = null; b.parentNode.querySelector("[data-recs]").textContent = t("nomic"); }
}

// ---- sound and mic
const synth = window.speechSynthesis; let talking = false;
export function quiet() { if (talking) { talking = false; synth.cancel(); face(); } }
function face() { $("sound").textContent = talking ? "⏹️" : "🔊"; $("sound").setAttribute("aria-label", t(talking ? "stop" : "listen")); }
function speak() {
  if (talking) return quiet();
  const s = [...document.querySelectorAll("#main > section")].find((x) => !x.hidden); if (!s) return;
  const words = s.innerText.replace(/\p{Extended_Pictographic}|[\u200d\ufe0f→›•●]/gu, " ").split(/\n+/).map((x) => x.trim()).filter(Boolean).slice(0, 60); if (!words.length) return;
  synth.cancel(); talking = true; face();
  words.forEach((w, i) => { const u = new SpeechSynthesisUtterance(w); u.lang = C.st.l ? "en-IN" : "te-IN"; u.rate = .95; if (i === words.length - 1) u.onend = u.onerror = () => { talking = false; face(); }; synth.speak(u); });
}
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
function listen(b) {
  const box = $(b.dataset.mic), r = new SR(); r.lang = C.st.l ? "en-IN" : "te-IN"; b.classList.add("hot2"); quiet();
  r.onresult = (e) => { box.value = (b.dataset.mic === "q" ? "" : box.value + " ").trimStart() + e.results[0][0].transcript; box.dispatchEvent(new Event("input", { bubbles: true })); };
  r.onerror = () => { box.placeholder = t("nomic"); }; r.onend = () => b.classList.remove("hot2"); try { r.start(); } catch { b.classList.remove("hot2"); }
}

// ---- frame
const VIEWS = ["train", "circles", "profile", "channel", "chat"];
export const isClub = (v) => VIEWS.includes(v);
export function clubRoute(h) { // gives the view for an address, or ""
  if (h === "train" || h === "circles" || h === "profile") return h;
  if (h.startsWith("channel-") && CHANNELS.some((c) => c[0] === h.slice(8))) { chan = h.slice(8); return "channel"; }
  if (h.startsWith("chat-") && CIRCLES.some((c) => c[0] === h.slice(5))) { if (!C.key()) return "circles"; if (circle !== h.slice(5)) { chat = null; chatErr = ""; } circle = h.slice(5); return "chat"; }
  return "";
}
export function clubEnter(view) {
  clearInterval(timer); quiet();
  if (view === "train" || view === "circles" || view === "channel") loadClub();
  if (view === "circles") C.loadPosts();
  if (view === "chat") { chatDo({ do: "chat", circle }, true); timer = setInterval(() => { if (!document.hidden) chatDo({ do: "chat", circle }); }, 8000); }
}
export function clubDraw(view) {
  document.querySelectorAll("[data-c]:not(#channel)").forEach((e) => { e.textContent = t(e.dataset.c); });
  document.querySelectorAll("[data-mic]").forEach((b) => { b.hidden = !SR; b.setAttribute("aria-label", t("mic")); });
  $("sound").hidden = !synth; face(); drawHome();
  const tab = { channel: "train", chat: "circles", details: "profile" }[view] || (["train", "circles", "profile"].includes(view) ? view : "home");
  for (const b of $("tabs").children) b.dataset.tab === tab ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current");
  if (view === "train") drawTrain(); if (view === "channel") drawChannel(); if (view === "circles") drawCircles(); if (view === "chat") drawChat(); if (view === "profile") drawProfile();
}
export const clubBack = (view) => view === "channel" ? "train" : view === "chat" ? "circles" : "";
const show = (id) => requestAnimationFrame(() => $(id)?.scrollIntoView({ block: "start" }));
async function openTo(k) {
  const [v, x] = k.split(":");
  if (v === "train") seg = x === "poll" ? "channels" : x; if (v === "circles" && x !== "auto") ring = x;
  C.go(v); if (x === "poll" || x === "auto") { if (!club) await loadClub(); show(x === "poll" ? "polls" : "autoc"); }
}
function deliver(kind, add) { C.st.door = kind === "need" ? "wneed" : "woffer"; C.keep(); if (add && !C.key()) return C.needLogin(); addEventListener("hashchange", () => { if (add) $("a-cat").value = C.cat("delivery"); else { $("bcat").value = "delivery"; C.draw(); } }, { once: true }); C.go(add ? "add" : "board"); }
document.addEventListener("click", async (e) => {
  const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
  if (b.id === "sound") speak();
  else if (d.mic) listen(b);
  else if (d.tab) { C.go(d.tab); if (d.tab === "home" || d.tab === "profile") C.loadMe(); }
  else if (d.to) openTo(d.to);
  else if (d.seg) { if (d.seg === "vault") C.go("saved"); else { seg = d.seg; C.draw(); } }
  else if (d.ring) { ring = d.ring; C.draw(); }
  else if (d.chan) C.go("channel-" + d.chan);
  else if (d.circle) C.key() ? C.go("chat-" + d.circle) : C.needLogin();
  else if ("need" in d) C.needLogin();
  else if ("club" in d) loadClub();
  else if (d.mydoor) { const [door, v] = d.mydoor.split(":"); C.st.door = door; C.keep(); C.go(v); C.loadMe(); }
  else if ("deliver" in d) { const my = C.me()?.posts.filter((p) => p.cat === "delivery" && p.kind === "offer" && p.open) || []; if (!my.length) deliver("offer", true); else { b.disabled = true; for (const p of my) await C.act({ do: "endpost", id: p.id }); C.draw(); } }
  else if ("delask" in d) deliver("need", true);
  else if (d.delgo) deliver(d.delgo);
  else if (d.unsay) chatDo({ do: "unsay", id: d.unsay });
  else if (d.report) { b.disabled = true; if (await chatDo({ do: "mark", kind: "report", item: d.report })) { chatErr = t("reported"); $("cerr").textContent = chatErr; } }
  else if (d.mark === "chat") chatDo({ do: "mark", kind: "chat", item: d.item, mark: +d.m });
  else if (d.mark) {
    if (!C.key()) return C.needLogin(); b.disabled = true;
    try { const r = await C.call("", { do: "mark", token: C.key(), kind: d.mark, item: d.item, mark: +d.m }); club = r.club; if (C.me()) C.me().club = r.mine; } catch (x) { if (x.code === "enter") return C.lost(); loadClub(); }
    const y = $("main").scrollTop; b.disabled = false; C.draw(); $("main").scrollTop = y;
  }
  else if ("rec" in d) record(b);
  else if (d.drop || d.mute) { b.disabled = true; try { await ownerCall(d.drop ? { do: "drop", kind: d.drop, id: d.id, back: !!d.back } : { do: "mute", id: d.mute, on: !!d.on }); } catch { b.disabled = false; $("oerr").textContent = t("esrv"); } }
});
export function start(ctx) {
  C = ctx;
  $("chatf").addEventListener("submit", async (e) => { e.preventDefault(); const body = $("chat-t").value.trim(); if (!body) return; $("chatgo").disabled = true; if (await chatDo({ do: "say", circle, body, name: $("chat-name").value }, true)) $("chat-t").value = ""; $("chatgo").disabled = false; });
}
