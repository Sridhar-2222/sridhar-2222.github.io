// Training channels, live classes, polls, circles, auto timings, delivery and profile.
// app.js gives this file its helpers once, with start().
import { API } from "./config.js";
import * as K from "./kit.js";
import { DOOR, big, doorOf } from "./doors.js";
import { challenge, stars } from "./zone.js";
const $ = (i) => document.getElementById(i);
const TE = {
  tTrain: ["ట్రైనింగ్", "Training"], tCircles: ["సర్కిల్స్", "Circles"], tProfile: ["ప్రొఫైల్", "Profile"], tHome: ["హోమ్", "Home"],
  trainH: ["యూత్ టూల్స్, ట్రైనింగ్", "Youth tools and training"], trainP: ["ఛానెల్స్, లైవ్ క్లాసులు, పోల్స్", "Channels, live classes and polls"],
  channels: ["ఛానెల్స్", "Channels"], meets: ["మీటింగ్స్", "Meetings"], vault: ["సేవ్డ్ వాల్ట్", "Saved vault"],
  circH: ["సర్కిల్స్, గ్రామ టూల్స్", "Circles and village tools"], circP: ["కరీంనగర్ జిల్లా, మండలం, గ్రామం", "Karimnagar district, mandal, village"],
  work: ["💼 పని", "💼 Work"], know: ["📚 నాలెడ్జ్", "📚 Knowledge"], fun: ["🏆 ఛాలెంజ్", "🏆 Challenge"], tZone: ["జోన్", "Zone"], zmine: ["⚡ నా జోన్ పోస్టులు", "⚡ My Zone posts"], zsaved: ["🔖 సేవ్ చేసిన జోన్ పోస్టులు", "🔖 Saved Zone posts"], stars: ["స్టార్స్", "stars"],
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
  s_live: ["లైవ్ క్లాస్", "Live class"], s_today: ["అర్జెంట్", "Urgent"], s_chan: ["ఛానెల్స్", "Channels"], s_circ: ["సర్కిల్స్", "Circles"], s_vault: ["వాల్ట్", "Vault"], s_quiz: ["ఛాలెంజ్", "Challenge"], s_auto: ["ఆటో టైమ్", "Auto times"], s_poll: ["పోల్", "Poll"],
  verified: ["✓ WhatsApp నంబర్ సరిచూశాం", "✓ WhatsApp number checked"], ready: ["ప్రొఫైల్ పూర్తి", "Profile ready"], complete: ["ప్రొఫైల్ పూర్తి చేయండి", "Complete profile"], change: ["ప్రొఫైల్ మార్చండి", "Change profile"], need: ["ఇంకా నింపాల్సినవి: ", "Still to fill: "],
  fname: ["పేరు", "name"], fjob: ["ఉద్యోగం", "job"], fplace: ["ఊరు", "place"], fedu: ["చదువు", "education"], fwork: ["అనుభవం", "experience"],
  resumeB: ["📄 రెజ్యూమ్, PDF", "📄 Resume, PDF"], vaultB: ["🔖 సేవ్డ్ వాల్ట్", "🔖 Saved vault"], savedjobs: ["💼 సేవ్ చేసిన ఉద్యోగాలు, నోట్స్", "💼 Saved jobs and notes"], m_appl: ["📋 నా అప్లికేషన్లు", "📋 My applications"], m_jobs: ["🏥 నేను పోస్ట్ చేసిన ఉద్యోగాలు", "🏥 Jobs I posted"], m_work: ["🔧 నా పని పోస్టులు", "🔧 My work posts"], m_biz: ["🧾 నా వ్యాపార పోస్టులు", "🧾 My business posts"],
  guest: ["మీరు ఇంకా లాగిన్ కాలేదు", "You are not logged in yet"], guestP: ["WhatsApp చాట్‌లోని ఉద్యోగాల బటన్ నొక్కి యాప్ తెరిస్తే లాగిన్ అవుతారు.", "Open the app with the jobs button in the WhatsApp chat to log in."],
  listen: ["చదివి వినిపించండి", "Read aloud"], stop: ["ఆపండి", "Stop"], mic: ["మాట్లాడండి", "Speak"], nomic: ["వాయిస్ రాలేదు. మైక్ అనుమతి చూసి మళ్లీ ప్రయత్నించండి.", "No voice came. Check the microphone permission and try again."],
  neterr: ["రాలేదు. ఇంటర్నెట్ చూసి మళ్లీ ప్రయత్నించండి.", "It did not load. Check your internet and try again."], retry: ["మళ్లీ ప్రయత్నించండి", "Try again"], wait: ["తెస్తున్నాం…", "Loading…"],
  muted: ["ఓనర్ మీ మెసేజ్‌లను ఆపారు.", "The owner has stopped your messages."], slow: ["కొంచెం ఆగి మళ్లీ పంపండి.", "Please wait a little and send again."], nonum: ["ఫోన్ నంబర్ లేదా లింక్ రాయకండి.", "Do not write a phone number or link."], edetails: ["ముందు మీ పేరు రాయండి.", "Write your name first."], yname: ["మీ పేరు", "Your name"], esrv: ["పని కాలేదు. మళ్లీ ప్రయత్నించండి.", "It did not work. Please try again."],
  wait: ["తెస్తున్నాం…", "Loading…"], owner: ["⏳ ఓనర్ చూస్తారు", "⏳ Owner checks first"], sending: ["ఫోటో వెళ్తోంది. ఒక్క క్షణం ఆగండి.", "The file is going up. Wait a moment."], plus: ["ఫోటో, వాయిస్ లేదా PDF పెట్టండి", "Add a photo, voice note or PDF"], unatt: ["తీసేయండి", "Remove"], stoprec: ["ఆపండి", "Stop recording"], close: ["మూసేయండి", "Close"],
  e_big: ["2 MB లోపు ఫైల్ పెట్టండి.", "Use a file under 2 MB."], e_bad: ["ఈ ఫైల్ తెరవలేకపోయాం. ఫోటో, వాయిస్ లేదా PDF పెట్టండి.", "That file did not open. Use a photo, voice note or PDF."], e_full: ["ఇప్పుడు ఫైల్స్‌కు చోటు లేదు. కొన్ని రోజుల తర్వాత ప్రయత్నించండి.", "There is no space for files now. Please try after some days."], e_myfull: ["మీ ఫైల్స్ ఎక్కువ అయ్యాయి. పాత మెసేజ్ ఒకటి తీసేయండి.", "You have too many files. Delete an old message first."], noplay: ["ఈ వాయిస్ ప్లే కాలేదు.", "This voice note did not play."], micno: ["మైక్ పని చేయలేదు. ఫోన్‌లో మైక్ అనుమతి ఇవ్వండి.", "The mic did not work. Allow the microphone on your phone."],
  savel: ["సేవ్", "Save"], savedl: ["సేవ్ అయింది", "Saved"], vsaved: ["✓ ఫోన్‌లో సేవ్ చేశాం", "✓ Saved to your phone"], bigsave: ["⬇️ సేవ్", "⬇️ Save"], screen: ["స్లైడ్స్", "Slides"], slide: ["స్లైడ్", "Slide"], prevs: ["ముందు స్లైడ్", "Previous slide"], nexts: ["తర్వాత స్లైడ్", "Next slide"], leave: ["బయటికి", "Leave"], video: ["🎥 వీడియో తెరవండి", "🎥 Open the video"],
  newm: ["＋ క్లాస్ పెట్టండి", "＋ Add a class"], mtopic: ["ఏ క్లాస్?", "Which class?"], mneed: ["క్లాస్ పేరు, సరైన సమయం రాయండి.", "Write the class name and a right time."], mlink2: ["Google Meet, Zoom లేదా YouTube లింక్ (ఉంటే)", "Google Meet, Zoom or YouTube link (if any)"], addm: ["పెట్టండి", "Add"], madded: ["✓ పెట్టాం. ఓనర్ చూశాక అందరికీ కనిపిస్తుంది.", "✓ Added. Everyone sees it after the owner checks it."],
  facep: ["మీ ఫోటో పెట్టండి", "Add your photo"], resq: ["రెజ్యూమ్", "Resume"], vneed: ["మీ సొంత వాల్ట్ కోసం లాగిన్ అవ్వండి.", "Log in to use your own vault."], login: ["లాగిన్", "Log in"], quizb: ["ఈ రోజు పని ఛాలెంజ్", "Today's work challenge"],
  oWait: ["⏳ మీరు చూడాల్సినవి", "⏳ Waiting for you"], okay: ["✓ సరే, చూపండి", "✓ OK, show it"], odoor: ["ఏ విభాగం", "Which part"],
  // owner
  oH: ["ట్రైనింగ్, క్లాసులు, పోల్స్, ఆటోలు", "Training, classes, polls, autos"], oLesson: ["పాఠం పెట్టండి (వాయిస్, PDF, నోట్)", "Add a lesson (voice, PDF, note)"], oMeet: ["లైవ్ క్లాస్ పెట్టండి", "Add a live class"], oPoll: ["పోల్ పెట్టండి", "Add a poll"], oAuto: ["ఆటో టైమింగ్ పెట్టండి", "Add an auto timing"], oChats: ["సర్కిల్ మెసేజ్‌లు", "Circle messages"],
  lch: ["ఛానెల్", "Channel"], ltitle: ["పేరు", "Title"], lbody: ["వివరాలు", "Details"], lfile: ["వాయిస్ లేదా PDF ఫైల్ (3 MB లోపు)", "Voice or PDF file (up to 3 MB)"], lrec: ["🎤 ఇక్కడే రికార్డ్ చేయండి", "🎤 Record here"], lrecstop: ["⏹ రికార్డింగ్ ఆపండి", "⏹ Stop recording"], lrecok: ["రికార్డ్ అయింది. విని చూడండి.", "Recorded. Listen to check."], llink: ["YouTube లేదా Drive లింక్ (ఉంటే)", "YouTube or Drive link (if any)"], lpin: ["📌 పైన ఉంచండి", "📌 Keep on top"],
  mteach: ["ఎవరు చెబుతారు", "Who teaches"], mtime: ["తేదీ, సమయం (భారత సమయం)", "Date and time (India)"], mmins: ["ఎన్ని నిమిషాలు", "How many minutes"], mlink: ["Google Meet, Zoom లేదా YouTube లింక్", "Google Meet, Zoom or YouTube link"],
  pq: ["ప్రశ్న", "Question"], po: ["జవాబులు (ఒక్కో లైన్‌లో ఒకటి)", "Answers (one on each line)"], ar: ["రూట్", "Route"], at: ["టైమింగ్స్", "Timings"], af: ["ఛార్జీ", "Fare"],
  addit: ["పెట్టండి", "Add"], added: ["పెట్టాం. యాప్‌లో కనిపిస్తోంది.", "Added. It shows in the app now."], hide: ["దాచండి", "Hide"], showb: ["మళ్లీ చూపండి", "Show again"], mute: ["ఈ వ్యక్తిని ఆపండి", "Stop this person"], unmute: ["మళ్లీ అనుమతించండి", "Allow again"], reports: ["ఫిర్యాదులు", "reports"],
  e_title: ["పేరు లేదా ప్రశ్న రాయండి.", "Write the title or question."], e_body: ["వివరాలు, ఫైల్ లేదా లింక్ ఒకటి పెట్టండి.", "Add details, a file or a link."], e_file: ["ఈ ఫైల్ పనికిరాదు. 3 MB లోపు వాయిస్ లేదా PDF పెట్టండి.", "This file cannot be used. Use a voice or PDF file up to 3 MB."], e_size: ["ఫైల్ చాలా పెద్దది. 3 MB లోపు ఉండాలి.", "The file is too big. Keep it under 3 MB."], e_link: ["లింక్ సరిగ్గా లేదు. పైన చెప్పిన వెబ్‌సైట్ల https లింక్ పెట్టండి.", "The link is not right. Use an https link from the sites named above."], e_time: ["సరైన తేదీ, సమయం, నిమిషాలు (10 నుండి 300) పెట్టండి.", "Enter a right date, time and minutes (10 to 300)."], e_teacher: ["ఎవరు చెబుతారో రాయండి.", "Write who teaches."], e_options: ["2 నుండి 6 జవాబులు రాయండి.", "Write 2 to 6 answers."], e_route: ["రూట్ రాయండి.", "Write the route."], e_times: ["టైమింగ్స్ రాయండి.", "Write the timings."], e_login: ["మళ్లీ ఓనర్ లాగిన్ చేయండి.", "Log in as owner again."],
};
export const CHANNELS = [["pharmacy", "💊", "ఫార్మసీ స్కిల్స్", "Pharmacy skills"], ["nursing", "🩺", "నర్సింగ్ స్కిల్స్", "Nursing skills"], ["lab", "🔬", "ల్యాబ్ స్కిల్స్", "Lab skills"], ["interview", "🎤", "ఇంటర్వ్యూ, ఇంగ్లీష్", "Interview and English"], ["trade", "🛠️", "పని స్కిల్స్", "Work skills"], ["shop", "🏪", "షాప్ స్కిల్స్", "Shop skills"]];
export const CIRCLES = [["trade", "work", "🛠️", "ప్లంబర్, ఎలక్ట్రీషియన్, మేస్త్రీ", "Plumbers, electricians, masons"], ["shops", "work", "🏪", "షాప్ యజమానులు", "Shop owners"], ["sell", "know", "📸", "ఫోటోలు, అమ్మకాలు", "Photos and sales"], ["health", "work", "🏥", "కరీంనగర్ హెల్త్ వర్కర్స్", "Karimnagar health workers"], ["shift", "work", "⚡", "అర్జెంట్ షిఫ్ట్ స్వాప్", "Urgent shift swap"], ["homework", "work", "🔧", "ఇంటి పని, రోజు పని", "Home and daily work"], ["pharma", "know", "🎓", "ఫార్మసీ స్టూడెంట్స్", "Pharmacy students"], ["nurse", "know", "👩‍⚕️", "నర్సింగ్ స్టూడెంట్స్", "Nursing students"]];
const FACES = ["🔥", "👍", "🙏"];
let C, club = null, bad = false, seg = "channels", ring = "work", chan = "", circle = "", chat = null, chatErr = "", timer = 0, room = "", slide = 0, att = [], gift = null, busy = 0, formL = "", oc = null, rec = null, blob = null;
const t = (k) => TE[k][C.st.l];
const esc = (s) => C.esc(s ?? "");
const date = (d, o) => new Date(d).toLocaleString(C.st.l ? "en-IN" : "te-IN", { timeZone: "Asia/Kolkata", ...o });
const day = (d) => date(d, { day: "numeric", month: "short" }), when = (d) => date(d, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const mineHas = (k, i, m) => !!C.me()?.club?.marks.includes(`${k}-${i}-${m}`);
const total = (k, i, m) => (club?.marks || []).filter((x) => x.kind === k && String(x.item) === String(i) && (m === undefined || x.mark === m)).reduce((a, x) => a + x.n, 0);
const faceBtns = (k, i) => `${FACES.map((f, m) => { const on = mineHas(k, i, m); return `<button data-mark="${k}" data-item="${i}" data-m="${m}" aria-pressed="${on}" aria-label="${f} ${total(k, i, m)}">${f} ${total(k, i, m) || ""}</button>`; }).join("")}`, faces = (k, i) => `<div class="faces">${faceBtns(k, i)}</div>`;
const nothing = () => bad ? `<div class="card"><p>${t("neterr")}</p><button class="solid foot" data-club>${t("retry")}</button></div>` : `<p class="spin">${t("wait")}</p>`;
const dr = () => big() || "jobs", chans = () => CHANNELS.filter((c) => DOOR[dr()].ch.includes(c[0])), circs = () => CIRCLES.filter((c) => DOOR[dr()].ci.includes(c[0])), mine = () => C.me()?.club;
const nm = (x, i) => esc(x[i + C.st.l]);

export async function loadClub() {
  try { club = await C.call("?club=1"); bad = false; } catch { bad = !club; }
  C.draw();
}
const segs = (now, list, attr) => `<div class="seg" role="group">${list.map(([k, w]) => `<button ${attr}="${k}" aria-pressed="${k === now}">${w}</button>`).join("")}</div>`;
const fileUrl = (id) => API + "?file=" + encodeURIComponent(id);
const kept = (id) => (C.st.lsave || []).includes(id), keepB = (l) => `<button data-lsave="${l.id}" aria-pressed="${kept(l.id)}">🔖 ${t(kept(l.id) ? "savedl" : "savel")}</button>`;
// The voice note, PDF or link of a lesson. A written lesson can be opened as one page and saved as PDF.
const media = (l) => (l.mime?.startsWith("audio") ? K.voice(fileUrl(l.file), 0, l.title) : l.mime ? `<a class="pdf" href="${esc(fileUrl(l.file))}" target="_blank" rel="noopener"><i aria-hidden="true">📄</i><span>${esc(l.title)}</span><b>PDF</b></a>` : "")
  + (l.body && (!l.mime || l.mime.startsWith("audio")) ? `<button type="button" class="pdf" data-lpdf="${l.id}"><i aria-hidden="true">📄</i><span>${esc(l.title)}</span><b>PDF</b></button>` : "") + (l.link ? `<a class="a foot2" href="${esc(l.link)}" target="_blank" rel="noopener noreferrer">▶ ${t("open")}</a>` : "");
const pdfL = (id) => club?.lessons.find((l) => String(l.id) === String(id));
const liveNow = (m) => new Date(m.starts_at) - 6e5 <= Date.now(), meetsHere = () => (club?.meets || []).filter((m) => m.door === dr()), pollsHere = () => (club?.polls || []).filter((p) => p.door === dr());
// The row of round buttons at the top of every main page. A dot shows only when there is something real behind it.
function drawStrip() {
  const dots = { "train:meets": meetsHere().some(liveNow) && "red", "circles:auto": club?.autos.length && "green" };
  const h = [["train:meets", "🎥", "s_live"], ["zone", "⚡", "s_today"], ["circles:auto", "🛺", "s_auto"], ["poll", "📊", "s_poll"], ["train:channels", "📢", "s_chan"], ["circles:work", "👥", "s_circ"], ["train:vault", "🔖", "s_vault"], ["circles:fun", "🏆", "s_quiz"]].filter((x) => x[1] !== "🛺" || dr() !== "biz")
    .map(([k, e, w], i) => `<button ${k === "zone" ? 'data-z="look" data-g="all"' : `data-to="${k}"`} class="c${i % 4}"><i aria-hidden="true">${e}</i>${dots[k] ? `<u class="${dots[k]}"></u>` : ""}<span>${t(w)}</span></button>`).join("");
  if ($("quick").dataset.h !== h) { $("quick").dataset.h = h; $("quick").innerHTML = h; }
}
const vaultOn = () => C.view() === "train" && seg === "vault";
function drawTrain() {
  let h = segs(seg, [["channels", t("channels")], ["meets", t("meets")], ["vault", t("vault")]], "data-seg");
  if (!club) return $("train").innerHTML = h + nothing();
  if (seg === "vault") h += club.lessons.filter((l) => kept(l.id)).map((l) => `<article class="card lesson"><h2>${esc(l.title)}</h2>${media(l)}<div class="faces">${keepB(l)}</div></article>`).join("")
    + `<div class="card list"><button data-tab="zsaved">${t("zsaved")}</button>${dr() === "jobs" ? `<button data-tab="saved">${t("savedjobs")}</button><button data-tab="tools">${t("resumeB")}</button>` : ""}</div>${C.key() ? "" : `<div class="card"><p>${t("vneed")}</p><button class="solid foot2" data-need>${t("login")}</button></div>`}`;
  else if (seg === "channels") h += chans().map((c) => {
    const l = club.lessons.filter((x) => x.channel === c[0]), top = l[0];
    return `<article class="card chan"><button class="head plainb" data-chan="${c[0]}"><i class="pic" aria-hidden="true">${c[1]}</i><span><h2>${nm(c, 2)}</h2><small class="mut">${l.length} ${t("lessons")}</small></span><i aria-hidden="true">→</i></button>${top ? `<p class="pin">${top.pinned ? "📌" : top.mime?.startsWith("audio") ? "🎤" : top.mime ? "📄" : "📝"} ${esc(top.title)}</p>${media(top)}<div class="faces">${faceBtns("lesson", top.id)}${keepB(top)}</div>` : ""}</article>`;
  }).join("") + polls();
  else h += (meetsHere().map(meetCard).join("") || `<div class="card"><p>${t("nomeet")}</p></div>`)
    + (mine()?.own || []).filter((m) => m.wait && m.door === dr()).map((m) => `<article class="meet"><div class="head"><span class="badge">${esc(when(m.starts_at))}</span><span>${t("owner")}</span></div><h2>${esc(m.title)}</h2>${slidesOf(m.id).map(K.bit).join("")}<button class="wide handb foot2 full" data-unmeet="${m.id}">${t("del")}</button></article>`).join("")
    + `<button class="wide foot full" data-newm>${t("newm")}</button>`;
  $("train").innerHTML = h;
}
const slidesOf = (id) => (mine()?.slides || []).filter((f) => String(f.meet_id) === String(id)), handB = (id, c = "handb") => { const on = mineHas("hand", id, 0); return `<button class="wide ${c}" data-mark="hand" data-item="${id}" data-m="0" aria-pressed="${on}">${t(on ? "handon" : "hand")}</button>`; };
function meetCard(m) {
  const live = liveNow(m), n = slidesOf(m.id).length, my = mine()?.own.some((x) => x.id === m.id);
  return `<article class="meet"><div class="head"><span class="badge ${live ? "live" : ""}">${live ? "● " + t("live") : esc(when(m.starts_at))}</span><span>👥 ${total("hand", m.id)} ${t("coming")}</span></div><h2>${esc(m.title)}</h2><p>${esc(m.teacher)}</p><p>${live ? esc(when(m.starts_at)) + ", " : ""}${m.mins} min</p>${n ? `<div class="ppt"><b>PPT</b><span>${t("screen")}<small>${n}</small></span></div>` : ""}<div class="row foot2">${handB(m.id)}${live ? `<button class="joinb wide" data-join="${m.id}">${t("join")}</button>` : ""}</div>${live ? "" : `<p class="small hint">${t("joinat")}</p>`}${my ? `<button class="wide handb foot2 full" data-unmeet="${m.id}">${t("del")}</button>` : ""}</article>`;
}
function polls() {
  return `<div id="polls">` + (pollsHere().slice(0, 5).map((p) => {
    const all = total("vote", p.id), voted = p.options.some((_, m) => mineHas("vote", p.id, m));
    return `<article class="card poll"><h2>${t("pollH")}</h2><p class="q">${esc(p.question)}</p>${p.options.map((o, m) => { const n = total("vote", p.id, m), pc = all ? Math.round(100 * n / all) : 0; return `<button class="opt" data-mark="vote" data-item="${p.id}" data-m="${m}" aria-pressed="${mineHas("vote", p.id, m)}"><i style="width:${voted ? pc : 0}%"></i><span>${esc(o)}</span>${voted ? `<b>${pc}%</b>` : ""}</button>`; }).join("")}<p class="mut ${voted ? "" : "hint"}">${voted ? all + " " + t("votes") : t("tapvote")}</p>${faces("poll", p.id)}</article>`;
  }).join("") || `<div class="card poll"><h2>${t("pollH")}</h2><p class="mut">${t("nopoll")}</p></div>`) + `</div>`;
}
function drawPop() { if (!$("popw").hidden) $("pop").innerHTML = `<button class="x" data-shutpoll aria-label="${t("close")}">✕</button>${club ? polls() : nothing()}`; }
function drawCircles() {
  const st = (k) => club?.circles.find((x) => x.circle === k), me = C.me(), posts = C.posts(), list = Array.isArray(posts) ? posts : [];
  const my = me?.posts.find((p) => p.cat === "delivery" && p.kind === "offer" && p.open);
  const line = (k) => list.filter((p) => p.cat === "delivery" && p.kind === k && !me?.posts.some((x) => x.id === p.id)).length;
  const rings = ["work", "know"].filter((k) => circs().some((c) => c[1] === k)).concat("fun"); if (!rings.includes(ring)) ring = "work";
  $("circ").innerHTML = segs(ring, rings.map((k) => [k, t(k)]), "data-ring")
    + (ring === "fun" ? challenge() : "") + circs().filter((c) => c[1] === ring).map((c) => { const s = st(c[0]), l = me?.club.last.find((x) => x.circle === c[0]); return `<article class="card"><button class="circle plainb" data-circle="${c[0]}"><i class="pic" aria-hidden="true">${c[2]}</i><span><b>${nm(c, 3)}</b><small>${s ? `${s.people} ${t("people")}, ${s.n} ${t("msgs")}` : t("nochat")}</small></span><i aria-hidden="true">→</i></button>${l ? `<div class="msg peek"><b>${l.mine ? t("you") : esc(l.name)}</b><p>${esc(l.body || l.files.map((f) => f.mime === "image/jpeg" ? "📷" : f.mime.startsWith("audio") ? "🎤" : "📄").join(" "))}</p><div class="faces">${msgFaces(l)}</div></div>` : ""}</article>`; }).join("")
    + (dr() === "biz" ? "" : `<article class="card auto" id="autoc"><h2>${t("autoH")}</h2><p class="mut hint">${t("autoP")}</p>${!club ? nothing() : club.autos.map((a) => `<div class="line"><span>${esc(a.route)}<small>${t("upd")}${esc(day(a.updated_at))}</small></span><b>${esc(a.times)}${a.fare ? ` (${esc(a.fare)})` : ""}</b></div>`).join("") || `<p class="foot2">${t("noauto")}</p>`}</article>`)
    + (dr() !== "work" ? "" : `<article class="card deliv" id="delc"><div class="head"><div><h2>${t("delH")}</h2><p class="mut">${t("delP")}</p></div><button class="switch" data-deliver role="switch" aria-checked="${!!my}" aria-label="${t("delH")}">${t(my ? "on" : "off")}</button></div><p class="foot2 ${my ? "" : "hint"}">${my ? t("delOn") + esc([my.note, my.place].filter(Boolean).join(", ")) : t("delOff")}</p><div class="row foot2"><button class="wide" data-delgo="need">${t("delWho")} (${line("offer")})</button><button class="wide" data-delgo="offer">${t("delReq")} (${line("need")})</button></div><button class="solid foot2" data-delask>${t("delAsk")}</button></article>`);
}
// ---- one message page for circles, channels, the room of a class and the vault
const spot = (v = C.view()) => v === "chat" ? circle : v === "channel" ? "ch_" + chan : v === "room" ? "room" + room : v === "train" && seg === "vault" ? "vault" : "";
const msgFaces = (m) => FACES.map((f, i) => { const k = m.marks.find((x) => x.mark === i); return `<button data-mark="chat" data-item="${m.id}" data-m="${i}" aria-pressed="${!!k?.me}" aria-label="${f} ${k?.n || 0}">${f} ${k?.n || ""}</button>`; }).join("");
function drawTop() {
  const v = C.view(), meet = v === "room" && club?.meets.find((m) => String(m.id) === room), pics = meet ? slidesOf(room).filter((f) => f.mime === "image/jpeg") : []; slide = Math.min(slide, Math.max(0, pics.length - 1));
  const c = v === "chat" ? CIRCLES.find((x) => x[0] === circle) : v === "channel" ? CHANNELS.find((x) => x[0] === chan) : null, link = mine()?.links[room];
  const h = v === "chat" ? `<h1>${c[2]} ${nm(c, 3)}</h1><p class="mut hint">${t("rule")}</p>`
    : v === "channel" ? `<h1>${c[1]} ${nm(c, 2)}</h1>` + (!club ? nothing() : club.lessons.filter((x) => x.channel === chan).map((l) => `<article class="card lesson">${l.pinned ? `<span class="tag">📌</span>` : ""}<h2>${esc(l.title)}</h2>${media(l)}${l.body ? `<p class="body">${esc(l.body)}</p><button class="foot2" data-read="${l.id}">🔊 ${t("listen")}</button>` : ""}<p class="small">${esc(day(l.created_at))}</p><div class="faces">${faceBtns("lesson", l.id)}${keepB(l)}</div></article>`).join("") || `<p class="mut foot">${t("nolesson")}</p>`)
    : v === "room" ? (!club ? nothing() : !meet ? `<h1>${t("nomeet")}</h1>` : `<div class="stage"><span class="badge live">● ${t("live")}</span><span>${esc(meet.teacher)}</span><h2>${esc(meet.title)}</h2>${pics.length ? `<button type="button" class="mimg" data-zoom><img data-f="${pics[slide].id}" alt="${t("slide")} ${slide + 1}"></button><div class="steps"><button data-step="-1" ${slide ? "" : "disabled"} aria-label="${t("prevs")}">‹</button><span>${t("slide")} ${slide + 1}/${pics.length}</span><button data-step="1" ${slide < pics.length - 1 ? "" : "disabled"} aria-label="${t("nexts")}">›</button></div>` : ""}</div>${slidesOf(room).filter((f) => f.mime !== "image/jpeg").map(K.bit).join("")}${link ? `<a class="joinb foot2" href="${esc(link)}" target="_blank" rel="noopener noreferrer">${t("video")}</a>` : ""}<div class="row foot2">${handB(room, "")}<button class="wide" data-leave>${t("leave")}</button></div>`) : "";
  const key = JSON.stringify([v, h]); if ($("chath").dataset.key === key) return; $("chath").dataset.key = key; $("chath").innerHTML = h;
}
function drawChat() {
  const me = C.me(), v = C.view(), s = spot(), open = s && (s !== "vault" || C.key()) && !(v === "room" && club && !club.meets.some((m) => String(m.id) === room));
  $("chatf").hidden = !open; $("chatn").hidden = !me || !!me.name || s === "vault"; $("chat-name").placeholder = t("yname"); $("chat-name").setAttribute("aria-label", t("yname")); $("chat-t").placeholder = t("write"); for (const [i, w] of [["chat-t", "write"], ["cfile", "plus"], ["chatgo", "send"]]) $(i).setAttribute("aria-label", t(w)); if (!K.recording()) { $("cmic").textContent = "🎤"; $("cmic").setAttribute("aria-label", t("mic")); } $("cerr").textContent = chatErr;
  const h = !C.key() || !s ? "" : !chat ? `<p class="spin">${t("wait")}</p>` : chat.map((m) => `<div class="msg ${m.mine ? "me" : ""}">${s === "vault" ? "" : `<b>${m.mine ? t("you") : esc(m.name)}</b>`}${m.body ? `<p>${esc(m.body)}</p>` : ""}${m.files.map(K.bit).join("")}<div class="faces">${s === "vault" || m.wait ? "" : msgFaces(m)}<button class="q2" data-${m.mine ? "unsay" : "report"}="${m.id}">${t(m.mine ? "del" : "report")}</button>${m.wait ? `<span class="small">${t("owner")}</span>` : ""}</div><small>${esc(when(m.created_at))}</small></div>`).join("") || (v === "chat" ? `<p class="mut">${t("nochat")}</p>` : "");
  if ($("chats").dataset.h !== h) { $("chats").dataset.h = h; $("chats").innerHTML = h; } K.fillPics();
}
// What is waiting to be sent: each file goes up as soon as it is chosen.
const ATT = { newmeet: "natt", post: "patt", add: "aatt" }, ERR = { newmeet: "nerr", post: "pperr", add: "aerr" }, most = () => ["post", "add"].includes(C.view()) ? 3 : 5;
const showAtt = () => { for (const i of ["att", "natt", "patt", "aatt"]) if ($(i)) $(i).innerHTML = i === (ATT[C.view()] || "att") ? att.map((a, n) => `<span class="att ${a.id ? "" : "up"}">${a.mime === "image/jpeg" ? `<img src="${a.src}" alt="📷">` : `<em>${a.mime.startsWith("audio") ? "🎤" : "📄"}<small>${esc(a.mime.startsWith("audio") ? (a.secs ? K.clock(a.secs) : "") : a.name)}</small></em>`}<button type="button" data-unatt="${n}" aria-label="${t("unatt")}">✕</button></span>`).join("") : ""; for (const l of document.querySelectorAll("[data-plus]")) l.hidden = att.length >= most(); const e = $(ERR[C.view()] || "cerr"); if (e) e.textContent = chatErr; };
async function putFile(blob, more = {}) {
  const r = await C.call("", { do: "fput", token: C.key(), file: await K.b64(blob), ...more }, C.key(), "x-member"); K.own(r.id, blob); return r.id;
}
const upErr = (e) => e.code === "enter" ? C.lost() : t({ size: "e_big", file: "e_bad", full: "e_full", myfull: "e_myfull", slow: "slow" }[e.code] || "esrv");
async function addAtt(blob, mime, more = {}) {
  if (att.length >= most()) return; const a = { mime, ...more, src: mime === "image/jpeg" ? URL.createObjectURL(blob) : "" }; att.push(a); busy++; showAtt();
  try { a.id = await putFile(blob, more); } catch (e) { att = att.filter((x) => x !== a); chatErr = upErr(e) || ""; }
  busy--; showAtt();
}
async function addFiles(list) {
  const at = C.view(); chatErr = "";
  await Promise.all([...list].slice(0, most() - att.length).map(async (f) => {
    try {
      if (f.type.startsWith("image/")) { const b = K.unb64(await K.small(f), "image/jpeg"); if (C.view() === at) await addAtt(b, "image/jpeg"); }
      else if (/^audio\/|^video\/(webm|mp4)$|pdf$/.test(f.type)) { if (f.size > 2e6) { chatErr = t("e_big"); return; } const a = !f.type.endsWith("pdf"); await addAtt(f, a ? "audio/" : "application/pdf", a ? {} : { name: f.name.slice(0, 60) }); }
      else throw 0;
    } catch { chatErr = t("e_bad"); }
  }));
  showAtt();
}
const clearAtt = () => { att = []; chatErr = ""; if ($("chat-t")) $("chat-t").value = ""; if (K.recording()) K.stopRec(); showAtt(); };
// Photos of a monthly job or a service post (the forms are in app.js).
export const waitWord = () => t("sending");
export const attIds = () => busy ? null : att.map((a) => a.id);
export const setAtt = (ids) => { att = ids.map((id) => ({ id, mime: "image/jpeg", src: picUrl(id) })); showAtt(); };
export const picUrl = (id) => API + "?pic=" + encodeURIComponent(id);
export const strip = (ids) => ids?.length ? `<div class="more3">${ids.map((x) => `<button type="button" class="mimg" data-zoom><img src="${picUrl(x)}" alt="📷" loading="lazy"></button>`).join("")}</div>` : "";
// Photos chosen with the plus in the bottom bar, on their way to a channel or circle.
export const give = (l) => { gift = l; };
export const lists = (d) => (d === "train" ? chans().map((c) => `<button data-z="into" data-g="channel-${c[0]}"><i aria-hidden="true">${c[1]}</i><span><b>${nm(c, 2)}</b></span></button>`) : circs().map((c) => `<button data-z="into" data-g="chat-${c[0]}"><i aria-hidden="true">${c[2]}</i><span><b>${nm(c, 3)}</b></span></button>`)).join("");
export async function setFace(data) {
  try { const id = await putFile(K.unb64(data, "image/jpeg")), r = await C.call("", { do: "face", token: C.key(), id }); if (C.me()) C.me().club = r.mine; C.draw(); return true; } catch (e) { const m = upErr(e); if (m) K.toast(m); return false; }
}
const bottom = () => { const m = $("main"); m.scrollTop = m.scrollHeight; };
async function chatDo(body, down) {
  const was = spot();
  try {
    const r = await C.call("", { ...body, token: C.key() }); if (r.name && C.me()) C.me().name = r.name; if (was !== spot()) return true;
    if (!was) return r; // a tap on a circle's last message
    const n = chat?.at(-1)?.id; chat = r.chat; if (body.do !== "chat") chatErr = ""; // the refresh every 8 seconds keeps a message on the screen
    drawChat(); if (down || (n && n !== chat.at(-1)?.id && $("main").scrollHeight - $("main").scrollTop - $("main").clientHeight < 400)) bottom(); return true;
  } catch (e) { if (e.code === "enter") { C.lost(); return false; } if (was === spot() && (body.do !== "chat" || !chat)) { chatErr = t({ muted: "muted", slow: "slow", nonum: "nonum", details: "edetails" }[e.code] || "esrv"); $("cerr").textContent = chatErr; } return false; }
}
async function sendChat() {
  const box = $("chat-t"), body = box.value.trim(); if (!body && !att.length) return box.focus();
  if (busy) { chatErr = t("sending"); return showAtt(); }
  $("chatgo").disabled = true; if (await chatDo({ do: "say", circle: spot(), body, files: att.map((a) => a.id), name: $("chat-name").value }, true)) { box.value = ""; att = []; showAtt(); } $("chatgo").disabled = false;
}
function mic() {
  if (K.recording()) return K.stopRec();
  const at = spot(), face = (s) => { $("cmic").textContent = s; $("cmic").classList.toggle("on", s !== "🎤"); $("cmic").setAttribute("aria-label", t(s === "🎤" ? "mic" : "stoprec")); };
  K.hush(); quiet(); K.record((n) => face("■ " + K.clock(n)), (f, s) => { face("🎤"); if (at && at === spot()) { chatErr = ""; addAtt(f, "audio/", { secs: Math.round(s) }); } }, () => { face("🎤"); K.toast(t("micno")); });
}
// ---- add a class
function drawNew() {
  if (formL === String(C.st.l) && $("newf").firstChild) return; const old = Object.fromEntries([...$("newf").querySelectorAll("input[name]")].map((i) => [i.name, i.value])); formL = String(C.st.l);
  $("newf").innerHTML = `<h1>🎥 ${t("newm").slice(2)}</h1><label class="plus wideplus"><input type="file" id="nfile" multiple accept="image/*,application/pdf" aria-label="${t("plus")}">${K.PLUS}</label><div id="natt" class="atts"></div><label><span>${t("mtopic")}</span><input name="title" maxlength="100" autocomplete="off"></label><label><span>${t("mtime")}</span><input name="starts_at" type="datetime-local"></label><label><span>${t("mmins")}</span><input name="mins" type="number" inputmode="numeric" value="60" min="10" max="300"></label><label><span>${t("mlink2")}</span><input name="link" type="url" maxlength="300" autocomplete="off"></label>${C.me()?.name ? "" : `<label><span>${t("yname")}</span><input name="name" maxlength="60" autocomplete="name"></label>`}<p class="err" id="nerr" role="alert"></p><button class="solid full">${t("addm")}</button>`;
  for (const [k, v] of Object.entries(old)) if ($("newf")[k]) $("newf").elements[k].value = v; showAtt();
}
async function addMeet() {
  const f = $("newf").elements, v = (k) => f.namedItem(k)?.value.trim() || "", b = $("newf").querySelector("button.solid"), no = (m) => { chatErr = m; $("nerr").textContent = m; };
  if (busy) return no(t("sending")); if (v("title").length < 2 || !v("starts_at")) return no(t("mneed"));
  b.disabled = true;
  try { const r = await C.call("", { do: "newmeet", token: C.key(), name: v("name"), item: { door: dr(), title: v("title"), starts_at: v("starts_at") + ":00+05:30", mins: Number(v("mins")), link: v("link"), files: att.map((a) => a.id) } }); club = r.club; if (C.me()) { C.me().club = r.mine; C.me().name = r.name; } att = []; formL = ""; $("newf").innerHTML = ""; seg = "meets"; K.toast(t("madded")); C.go("train"); }
  catch (e) { if (e.code === "enter") return C.lost(); no(t({ muted: "muted", slow: "slow", nonum: "nonum", details: "edetails", link: "e_link", time: "e_time", title: "mneed" }[e.code] || "esrv")); }
  b.disabled = false;
}
async function lessonPdf(id) {
  const l = pdfL(id); if (!l) return; const jpg = await K.sheet(l.title, "భరోసే ఉపాధి · Bharose Upadhi", l.body.split("\n")); $("bigs").textContent = t("bigsave");
  K.show(jpg, l.title, () => { K.save(K.pdf(jpg), `bharose-${l.channel}.pdf`); K.toast(t("vsaved")); });
}
async function resumePdf() {
  const r = C.cv(); if (!r) return C.go(C.key() ? "details" : "tools"); let pic = null; try { if (mine()?.face) pic = await K.get(mine().face); } catch { /* no picture */ }
  const jpg = await K.sheet(r.name, r.sub, r.lines, pic); $("bigs").textContent = t("bigsave"); K.show(jpg, r.name, () => { K.save(K.pdf(jpg), "resume.pdf"); K.toast(t("vsaved")); });
}
function drawProfile() {
  const m = C.me(), d = m?.details, need = m ? [["fname", m.name], ["fjob", d], ["fplace", d?.place], ["fedu", d?.edu], ["fwork", d && (d.years || d.work)]].filter((x) => !x[1]).map((x) => x[0]) : [], pc = 100 - need.length * 20;
  const d2 = dr(), docs = d2 !== "jobs" ? "" : `<article class="card"><h2>${t("resq")}</h2><div class="row foot2"><button class="wide" data-respdf>📄 PDF</button>${m ? `<button class="wide" data-reswa>📤 WhatsApp</button>` : ""}</div></article>`;
  const own = `${docs}<div class="card list">${m ? `<button data-tab="zmine">${t("zmine")}</button>` + { jobs: [["seek:mine", "m_appl"], ["staff:mine", "m_jobs"]], work: [["wneed:posts", "m_work"]], biz: [["bneed:posts", "m_biz"]] }[d2].map(([k, w]) => `<button data-mydoor="${k}">${t(w)}</button>`).join("") : ""}<button data-tab="zsaved">${t("zsaved")}</button><button data-to="train:vault">${t("vaultB")}</button>${d2 === "jobs" ? `<button data-tab="tools">${t("resumeB")}</button>` : ""}</div>`;
  $("prof").innerHTML = !m ? `<article class="card id"><i class="face" aria-hidden="true">👤</i><h1>${t("guest")}</h1><p class="mut">${t("guestP")}</p></article>${own}`
    : `<article class="card id"><label class="facel" for="facef" title="${t("facep")}">${m.club.face ? `<img class="face" data-f="${m.club.face}" alt="">` : `<i class="face" aria-hidden="true">${esc([...(m.name || "👤")][0])}</i>`}<span class="plus mini">${K.PLUS}</span></label><h1>${esc(m.name || "+" + m.phone)}</h1><p><span class="ok2">${t("verified")}</span></p><p class="mut">${esc([d?.edu, m.place].filter(Boolean).join(", "))}</p><p class="mut">ID: BU-KRM-${String(m.id).padStart(4, "0")} · ⭐ ${stars()} ${t("stars")}</p></article>
${d2 !== "jobs" ? "" : `<article class="card"><div class="head"><h2>${t("ready")}</h2><b class="emp" style="flex:none">${pc}%</b></div><div class="prog"><i style="width:${pc}%"></i></div>${need.length ? `<p class="mut hint">${t("need")}${need.map((k) => t(k)).join(", ")}</p>` : ""}<button class="solid foot2" data-tab="details">${t(need.length ? "complete" : "change")}</button></article>`}${own}`;
}
function drawHome() {
  $("youth").hidden = !big(); if (!big()) return;
  $("youth").innerHTML = `<span class="badge">${t("toolsBadge")}</span><h2>${t("toolsBig")}</h2><div class="y4">${[["train:channels", "📢", "h_train"], ["circles:work", "👥", "h_circ"], ["train:meets", "🎥", "h_meet"]].map(([k, e, w]) => `<button data-to="${k}"><i aria-hidden="true">${e}</i><b>${t(w)}</b>${dr() === "jobs" ? `<small class="hint">${t(w + "2")}</small>` : ""}</button>`).join("")}<button data-to="circles:fun"><i aria-hidden="true">🏆</i><b>${t("quizb")}</b></button></div>${dr() === "biz" ? "" : `<button class="ybar" data-to="circles:auto"><i aria-hidden="true">🛺</i><b>${dr() === "work" ? t("h_auto") : t("autoH").slice(3)}</b><span aria-hidden="true">→</span></button>`}`;
}
// ---- owner
const F = { lesson: [["channel", "lch", "select"], ["title", "ltitle"], ["body", "lbody", "area"], ["file", "lfile", "file"], ["link", "llink", "url"], ["pinned", "lpin", "check"]], meet: [["door", "odoor", "door"], ["title", "ltitle"], ["teacher", "mteach"], ["starts_at", "mtime", "datetime-local"], ["mins", "mmins", "number"], ["link", "mlink", "url"]], poll: [["door", "odoor", "door"], ["question", "pq"], ["options", "po", "area"]], auto: [["route", "ar"], ["times", "at"], ["fare", "af"]] };
const NAMES = { lesson: "oLesson", meet: "oMeet", poll: "oPoll", auto: "oAuto" };
export function ownerForms(on) {
  if (!on) { $("oclub").innerHTML = $("oclubl").innerHTML = ""; $("oclub").dataset.l = ""; oc = null; return; }
  if ($("oclub").dataset.l !== "l" + C.st.l) {
    $("oclub").dataset.l = "l" + C.st.l; blob = null;
    $("oclub").innerHTML = `<h2 class="foot">${t("oH")}</h2>` + Object.keys(F).map((k) => `<details class="card" data-of="${k}"><summary>${t(NAMES[k])}</summary><form data-add="${k}" novalidate>${F[k].map(([n, w, ty]) => ty === "check" ? `<label class="check"><input type="checkbox" name="${n}"><span>${t(w)}</span></label>` : `<label><span>${t(w)}</span>${ty === "door" ? `<select name="${n}">${Object.entries(DOOR).map(([k, x]) => `<option value="${k}">${x.n[C.st.l]}</option>`).join("")}</select>` : ty === "select" ? `<select name="${n}">${CHANNELS.map((c) => `<option value="${c[0]}">${nm(c, 2)}</option>`).join("")}</select>` : ty === "area" ? `<textarea name="${n}" rows="4" maxlength="1500"></textarea>` : `<input name="${n}" type="${ty || "text"}" ${ty === "file" ? 'accept="audio/*,application/pdf"' : ty === "number" ? 'value="60" min="10" max="300"' : 'maxlength="300"'}>`}</label>${ty === "file" && window.MediaRecorder ? `<button type="button" data-rec>${t("lrec")}</button><div data-recs></div>` : ""}`).join("")}<p class="err" role="alert"></p><button class="solid foot2">${t("addit")}</button><p class="ok" role="status"></p></form></details>`).join("");
  }
  if (!oc) return;
  const row = (kind, id, a, b = "") => `<div class="card"><h2>${esc(a)}</h2>${b ? `<p class="mut">${esc(b)}</p>` : ""}<button class="foot2" data-drop="${kind}" data-id="${id}">${t("del")}</button></div>`;
  const people = (c, kind) => `<p class="mut">${esc(c.name || c.teacher || "")}, +${esc(c.phone)}${c.reports ? `, ${c.reports} ${t("reports")}` : ""}</p>`, mute = (c) => `<button class="wide" data-mute="${c.member_id}" ${c.muted ? "" : 'data-on="1"'}>${t(c.muted ? "unmute" : "mute")}</button>`, okay = (kind, c) => `<div class="row foot2"><button class="go wide" data-okay="${kind}" data-id="${c.id}">${t("okay")}</button><button class="wide" data-drop="${kind}" data-id="${c.id}">${t("hide")}</button></div><div class="row foot2">${mute(c)}</div>`;
  const wc = oc.chats.filter((c) => c.wait && !c.hidden), rest = oc.chats.filter((c) => !wc.includes(c));
  $("oclubl").innerHTML = (wc.length + oc.waits.length ? `<h2 class="foot">${t("oWait")}</h2>` : "") + oc.waits.map((m) => `<div class="card"><h2>🎥 ${esc(m.title)}</h2><p>${DOOR[m.door].n[C.st.l]}, ${esc(when(m.starts_at))}, ${m.mins} min</p>${m.link ? `<p><a href="${esc(m.link)}" target="_blank" rel="noopener noreferrer">${esc(m.link)}</a></p>` : ""}${people(m)}<div class="ofiles">${m.files.map(K.bit).join("")}</div>${okay("meets", m)}</div>`).join("") + wc.map((c) => `<div class="card"><p class="mut">${esc(nmOf(c.circle))}</p><p>${esc(c.body)}</p>${people(c)}<div class="ofiles">${c.files.map(K.bit).join("")}</div>${okay("chats", c)}</div>`).join("") + oc.club.lessons.map((l) => row("lessons", l.id, l.title, nmOf(l.channel))).join("") + oc.club.meets.map((m) => row("meets", m.id, m.title, when(m.starts_at))).join("") + oc.club.polls.map((p) => row("polls", p.id, p.question, p.options.join(", "))).join("") + oc.club.autos.map((a) => row("autos", a.id, a.route, [a.times, a.fare].filter(Boolean).join(", "))).join("")
    + (rest.length ? `<h2 class="foot">${t("oChats")}</h2>` + rest.map((c) => `<div class="card"><p class="mut">${esc(nmOf(c.circle))}</p><p>${esc(c.body)}</p>${people(c)}<div class="ofiles">${c.files.map(K.bit).join("")}</div><div class="row foot2"><button class="wide" data-drop="chats" data-id="${c.id}" ${c.hidden ? 'data-back="1"' : ""}>${t(c.hidden ? "showb" : "hide")}</button>${mute(c)}</div></div>`).join("") : ""); K.fillPics();
}
const nmOf = (k) => k.startsWith("room") ? t("meets") : CHANNELS.find((c) => c[0] === k.replace(/^ch_/, ""))?.[2 + C.st.l] && !CIRCLES.some((c) => c[0] === k) ? CHANNELS.find((c) => c[0] === k.replace(/^ch_/, ""))[2 + C.st.l] : CIRCLES.find((c) => c[0] === k)?.[3 + C.st.l] || k;
export const ownerData = (all) => { oc = all; club = all.club; };
async function ownerCall(body) { await C.call("", { ...body, token: C.token() }, C.token()); await C.loadMine(); }
document.addEventListener("submit", async (e) => {
  const k = e.target.dataset.add; if (!k) return;
  e.preventDefault(); const f = e.target, err = f.querySelector(".err"), ok = f.querySelector(".ok"), b = f.querySelector("button.solid"); err.textContent = ok.textContent = ""; b.disabled = true;
  try {
    const x = Object.fromEntries(F[k].map(([n, , ty]) => [n, ty === "check" ? f[n].checked : ty === "file" ? "" : f[n].value.trim()]));
    if (k === "lesson") { const file = blob || f.file.files[0]; if (file) { if (file.size > 3e6) throw { code: "size" }; x.file = await K.b64(file); } }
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
function speak(given) {
  if (talking) return quiet();
  const s = [...document.querySelectorAll("#main > section")].find((x) => !x.hidden); if (!s) return;
  const words = (given || s.innerText).replace(/\p{Extended_Pictographic}|[\u200d\ufe0f→›•●]/gu, " ").split(/\n+/).map((x) => x.trim()).filter(Boolean).slice(0, 60); if (!words.length) return;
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
const VIEWS = ["train", "circles", "profile", "channel", "chat", "room", "newmeet"];
export const isClub = (v) => VIEWS.includes(v);
export function clubRoute(h) { // gives the view for an address, or ""
  if (h === "train" || h === "circles" || h === "profile") return h;
  const [v, x = ""] = h.split(/-(.*)/);
  if (v === "channel" && CHANNELS.some((c) => c[0] === x)) { chan = x; return v; }
  if (v === "chat" && CIRCLES.some((c) => c[0] === x)) { if (!C.key()) return "circles"; circle = x; return v; }
  if (v === "room" && /^\d{1,15}$/.test(x)) { seg = "meets"; if (!C.key()) return "train"; if (room !== x) slide = 0; room = x; return v; }
  if (h === "newmeet") { seg = "meets"; return C.key() ? h : "train"; }
  return "";
}
// A channel or circle brings its own door with it, for example after a page is loaded again.
export const clubDoor = (view) => view === "channel" ? doorOf("ch", chan) : view === "chat" ? doorOf("ci", circle) : view === "room" ? club?.meets.find((m) => String(m.id) === room)?.door || "" : "";
let wasAt = "";
function openSpot(view) { // the messages of the page that was opened
  clearInterval(timer); const s = spot(view); if (s !== wasAt) { chat = null; clearAtt(); } wasAt = s; if (!s || !C.key()) return;
  chatDo({ do: "chat", circle: s }, view === "chat"); if (view === "chat" || view === "room") timer = setInterval(() => { if (!document.hidden) chatDo({ do: "chat", circle: s }); }, 8000);
}
export function clubEnter(view) {
  quiet(); K.hush(); K.shut(); $("popw").hidden = true;
  if (view !== "owner") loadClub(); if (["train", "circles", "channel", "room", "profile"].includes(view)) C.loadMe();
  if (view === "circles") C.loadPosts();
  if (view === "newmeet") { formL = ""; $("newf").innerHTML = ""; }
  openSpot(view); if (ATT[view]) clearAtt();
  if (gift && ["chat", "channel"].includes(view)) { const l = gift; gift = null; for (const d of l) addAtt(K.unb64(d, "image/jpeg"), "image/jpeg"); }
}
export function clubDraw(view) {
  document.querySelectorAll("[data-c]").forEach((e) => { e.textContent = t(e.dataset.c); });
  document.querySelectorAll("[data-mic]").forEach((b) => { b.hidden = !SR; b.setAttribute("aria-label", t("mic")); });
  $("sound").hidden = !synth; face(); drawHome();
  const tab = { channel: "train", room: "train", chat: "circles", details: "profile", zone: "zone", zup: "zone", zmine: "profile", zsaved: "profile" }[view] || (["train", "circles", "profile"].includes(view) ? view : "home");
  for (const b of $("tabs").children) b.dataset.tab === tab ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current");
  if (view === "train") drawTrain(); if (view === "circles") drawCircles(); if (view === "profile") drawProfile(); if (view === "newmeet") drawNew();
  drawStrip(); drawPop(); $("v-chat").hidden = !(["chat", "channel", "room"].includes(view) || vaultOn()); if (!$("v-chat").hidden) { drawTop(); drawChat(); } else { $("chath").dataset.key = ""; }
  K.fillPics();
}
export const clubBack = (view) => ["channel", "room", "newmeet"].includes(view) ? "train" : view === "chat" ? "circles" : "";
const show = (id) => requestAnimationFrame(() => $(id)?.scrollIntoView({ block: "start" }));
async function openTo(k) {
  if (k === "poll") { $("popw").hidden = false; drawPop(); return $("pop").firstElementChild.focus(); }
  const [v, x] = k.split(":");
  if (v === "train") seg = x; if (v === "circles" && x !== "auto") ring = x;
  C.go(v); if (x === "auto") { if (!club) await loadClub(); show("autoc"); }
}
function deliver(kind, add) { C.st.door = kind === "need" ? "wneed" : "woffer"; C.keep(); if (add && !C.key()) return C.needLogin(); addEventListener("hashchange", () => { if (add) $("a-cat").value = C.cat("delivery"); else { $("bcat").value = "delivery"; C.draw(); } }, { once: true }); C.go(add ? "add" : "board"); }
document.addEventListener("click", async (e) => {
  const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
  if (b.id === "sound") speak();
  else if (d.mic) listen(b);
  else if (d.tab) { C.go(d.tab); if (d.tab === "home" || d.tab === "profile") C.loadMe(); }
  else if (d.to) openTo(d.to);
  else if (d.seg) { seg = d.seg; quiet(); K.hush(); openSpot("train"); C.draw(); }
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
  else if (d.play) { quiet(); K.play(b, t("noplay")); }
  else if (d.pdf) { try { K.save(await K.get(d.pdf), /\.pdf$/i.test(d.name) ? d.name : d.name + ".pdf"); K.toast(t("vsaved")); } catch { K.toast(t("e_bad")); } }
  else if (d.lpdf) lessonPdf(d.lpdf);
  else if (d.lsave) { const a = C.st.lsave || []; C.st.lsave = a.includes(d.lsave) ? a.filter((x) => x !== d.lsave) : [...a, d.lsave]; C.keep(); const y = $("main").scrollTop; C.draw(); $("main").scrollTop = y; }
  else if (d.read) { const l = pdfL(d.read); if (l) speak(l.title + "\n" + l.body); }
  else if ("zoom" in d) { const i = b.querySelector("img"); if (i?.src) K.show(i.src, i.alt); }
  else if (b.id === "bigx") K.shut();
  else if (b.id === "bigs") K.keepBig();
  else if ("shutpoll" in d) $("popw").hidden = true;
  else if (d.join) C.key() ? C.go("room-" + d.join) : C.needLogin();
  else if ("leave" in d) C.go("train");
  else if (d.step) { slide = Math.max(0, slide + +d.step); C.draw(); }
  else if ("newm" in d) C.key() ? C.go("newmeet") : C.needLogin();
  else if (d.unmeet) { b.disabled = true; try { const r = await C.call("", { do: "unmeet", token: C.key(), id: d.unmeet }); club = r.club; C.me().club = r.mine; } catch (x) { if (x.code === "enter") return C.lost(); K.toast(t("esrv")); } C.draw(); }
  else if (d.unatt) { att.splice(+d.unatt, 1); showAtt(); }
  else if (b.id === "cmic") mic();
  else if ("respdf" in d) resumePdf();
  else if ("reswa" in d) { const r = C.ownResume(); C.go(r ? "zshare-" + r : "znew-resume"); }
  else if (d.okay) { b.disabled = true; try { await ownerCall({ do: "okay", kind: d.okay, id: d.id }); } catch { b.disabled = false; $("oerr").textContent = t("esrv"); } }
  else if (d.mark === "chat" && !spot()) { try { const r = await C.call("", { do: "mark", token: C.key(), kind: "chat", item: d.item, mark: +d.m }), m = r.chat.find((x) => String(x.id) === d.item), l = mine()?.last; if (l && m) C.me().club.last = l.map((x) => String(x.id) === d.item ? m : x); } catch (x) { if (x.code === "enter") return C.lost(); } const y = $("main").scrollTop; C.draw(); $("main").scrollTop = y; }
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
  K.startKit(async (id) => { const own = C.view() === "owner" && C.token(); return C.file(own ? { do: "ofget", token: own, id } : { do: "fget", token: C.key(), id }); });
  $("chatf").addEventListener("submit", (e) => { e.preventDefault(); if (C.key()) sendChat(); });
  $("newf").addEventListener("submit", (e) => { e.preventDefault(); addMeet(); });
  $("plush").insertAdjacentHTML("beforeend", K.PLUS); for (const l of document.querySelectorAll("[data-plus]")) l.insertAdjacentHTML("beforeend", K.PLUS); $("cplus").insertAdjacentHTML("beforeend", K.PLUS); $("cmic").hidden = !window.MediaRecorder;
  document.addEventListener("change", async (e) => {
    const i = e.target.id; if (!["cfile", "nfile", "facef", "pfile", "afile"].includes(i)) return; const l = [...e.target.files]; e.target.value = "";
    if (i !== "facef") return addFiles(l); if (l[0]) try { await setFace(await K.small(l[0])); } catch { K.toast(t("e_bad")); }
  });
  $("popw").addEventListener("click", (e) => { if (e.target.id === "popw") $("popw").hidden = true; });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { K.shut(); $("popw").hidden = true; } });
}
