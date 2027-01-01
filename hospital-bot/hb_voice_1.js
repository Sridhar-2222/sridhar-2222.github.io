const HBV = (() => { const window = {};
// Every word on the pages: [Telugu, English].
window.HB_WORDS = {
  title: ["హాస్పిటల్ బుకింగ్", "Hospital booking"], lang: ["English", "తెలుగు"],
  t_mine: ["నా బుకింగ్", "My booking"], t_desk: ["హాస్పిటల్", "Hospital"],
  open: ["WhatsApp లో తెరవండి", "Open in WhatsApp"], open_note: ["hi అని పంపి, హాస్పిటల్ బుకింగ్ నొక్కండి.", "Send hi, then tap Hospital booking."],
  linkold: ["ఈ లింక్ పాతది. మళ్ళీ WhatsApp లో తెరవండి.", "This link is old. Open it again from WhatsApp."],
  newb: ["డాక్టర్‌ను బుక్ చేయండి", "Book a doctor"], none: ["ఇంకా బుకింగ్ లేదు", "No booking yet"], nohosp: ["ఇంకా హాస్పిటల్ లేదు", "No hospital yet"],
  asked: ["హాస్పిటల్ జవాబు కోసం ఆగండి", "Waiting for the hospital"], confirmed: ["ఖరారు అయింది", "Confirmed"], refused: ["ఈ సమయం కుదరలేదు. మళ్ళీ బుక్ చేయండి.", "Not possible. Please book again."], cancelled: ["రద్దు అయింది", "Cancelled"],
  late: ["జవాబు రాలేదు. హాస్పిటల్‌కు కాల్ చేయండి.", "No answer came. Call the hospital."], done: ["పూర్తయింది", "Over"],
  token: ["టోకెన్", "Token"], changed: ["సమయం మారింది. ముందు:", "Time changed. Earlier:"], fee: ["ఫీజు", "Fee"], payat: ["హాస్పిటల్‌లో చెల్లించండి", "Pay at the hospital"],
  cancel: ["రద్దు చేయండి", "Cancel"], sure: ["రద్దు చేయాలా?", "Cancel it?"], yes: ["అవును", "Yes"], no: ["వద్దు", "No"], call: ["కాల్", "Call"],
  pickh: ["హాస్పిటల్ ఎంచుకోండి", "Choose the hospital"], pickd: ["డాక్టర్‌ను ఎంచుకోండి", "Choose the doctor"], pickt: ["రోజు, సమయం ఎంచుకోండి", "Choose day and time"], pname: ["పేషెంట్ పేరు", "Patient name"], book: ["బుక్ చేయండి", "Book"], back: ["వెనక్కి", "Back"],
  seen: ["మీ పేరు, ఫోన్ నంబర్ హాస్పిటల్‌కు కనిపిస్తాయి.", "The hospital will see your name and phone number."], notimes: ["ఈ రోజు ఖాళీ లేదు", "No free time this day"], sent: ["హాస్పిటల్‌కు పంపాము", "Sent to the hospital"],
  today: ["ఈరోజు", "Today"], tomorrow: ["రేపు", "Tomorrow"], am: ["ఉదయం", "Morning"], noon: ["మధ్యాహ్నం", "Afternoon"], eve: ["సాయంత్రం", "Evening"], night: ["రాత్రి", "Night"],
  s_book: ["బుకింగ్‌లు", "Bookings"], s_doc: ["డాక్టర్లు", "Doctors"], s_hosp: ["వివరాలు", "Details"], nobook: ["ఈ రోజు బుకింగ్ లేదు", "No bookings this day"],
  confirm: ["ఖరారు", "Confirm"], move: ["సమయం మార్చు", "Change time"], refuse: ["కుదరదు", "Not possible"], away: ["డాక్టర్ సెలవు. సమయం మార్చండి.", "Doctor on leave. Change the time."], waiting: ["కొత్తది", "New"],
  addd: ["డాక్టర్‌ను చేర్చండి", "Add doctor"], addh: ["హాస్పిటల్ చేర్చండి", "Add hospital"], edit: ["మార్చు", "Edit"], save: ["సేవ్", "Save"], saved: ["సేవ్ అయింది", "Saved"], leave: ["సెలవు రోజులు", "Leave days"],
  dname: ["డాక్టర్ పేరు", "Doctor's name"], dept: ["విభాగం", "Department"], rs: ["ఫీజు ₹", "Fee ₹"], days: ["వచ్చే రోజులు", "Days"], first: ["మొదటి సమయం", "First timing"], second: ["రెండవ సమయం (ఉంటే)", "Second timing (if any)"], mins: ["ఒక్కొక్కరికి నిమిషాలు", "Minutes for each patient"], active: ["బుకింగ్ తీసుకుంటారు", "Takes bookings"],
  hname: ["హాస్పిటల్ పేరు", "Hospital name"], place: ["ఊరు, ఏరియా", "Town, area"], hphone: ["రిసెప్షన్ ఫోన్", "Reception phone"], staff: ["సిబ్బంది WhatsApp నంబర్లు (లైన్‌కు ఒకటి)", "Staff WhatsApp numbers (one on each line)"], consent: ["హాస్పిటల్ రాసి ఇచ్చిన అనుమతి నా దగ్గర ఉంది", "I have the hospital's written yes"], show: ["పేషెంట్లందరికీ చూపించు", "Show to all patients"], hidden: ["పేషెంట్లకు ఇంకా కనిపించదు", "Not shown to patients yet"],
  signout: ["బయటకు", "Sign out"], wait: ["ఆగండి...", "Please wait..."], retry: ["మళ్ళీ ప్రయత్నించండి", "Try again"],
  e_net: ["ఇంటర్నెట్ లేదు. మళ్ళీ నొక్కండి.", "No internet. Tap again."], e_server: ["ఇప్పుడు కుదరలేదు. మళ్ళీ నొక్కండి.", "That did not work. Tap again."], e_taken: ["ఆ సమయం ఇప్పుడే అయిపోయింది. మరొకటి ఎంచుకోండి.", "That time was just taken. Choose another."], e_many: ["ఒకేసారి 3 బుకింగ్‌లు మాత్రమే.", "Only 3 bookings at a time."], e_name: ["పేరు సరిగ్గా రాయండి.", "Please write the name correctly."], e_phone: ["ఫోన్ నంబర్ సరిచూడండి.", "Please check the phone number."], e_time: ["సమయం సరిచూడండి.", "Please check the timings."], e_days: ["రోజులు ఎంచుకోండి.", "Please choose the days."], e_fee: ["ఫీజు సరిచూడండి.", "Please check the fee."], e_consent: ["ముందు హాస్పిటల్ రాసి ఇచ్చిన అనుమతి కావాలి.", "The hospital's written yes is needed first."], e_gone: ["ఈ బుకింగ్ ఇప్పుడే మారింది.", "This booking has just changed."], e_missing: ["అది ఇప్పుడు లేదు.", "That is not there now."], e_pick: ["సమయం ఎంచుకోండి.", "Please choose a time."],
  v_open: ["మాట్లాడి బుక్ చేయండి", "Book by voice"], v_sub: ["మాట్లాడండి, లేదా హాస్పిటల్ గురించి అడగండి", "Speak to book, or ask about the hospital"], v_title: ["వాయిస్ సహాయం", "Voice help"], v_mic: ["మాట్లాడండి", "Speak"], v_stop: ["ఆపండి", "Stop"], v_hear: ["వింటున్నాను...", "Listening..."], v_say: ["చెబుతున్నాను...", "Speaking..."], v_send: ["పంపండి", "Send"], v_type: ["లేదా ఇక్కడ రాయండి", "Or type here"],
  v_nomic: ["మైక్ పని చేయలేదు. మైక్‌కు అనుమతి ఇవ్వండి, లేదా కింద రాయండి.", "The microphone did not work. Allow the microphone, or type below."], v_allow: ["మైక్ అనుమతి అడిగితే \"Allow\" నొక్కండి.", "If the phone asks about the microphone, tap \"Allow\"."], v_dead: ["ఇక్కడ మైక్ పని చేయడం లేదు. పైన ⋮ నొక్కి, Chrome లో తెరవండి. లేదా బటన్లు నొక్కండి, కింద రాయండి.", "The microphone does not work here. Tap ⋮ at the top and open this in Chrome. Or tap the buttons, or type below."], v_none: ["ఇక్కడ మైక్ లేదు. Chrome లో తెరవండి, లేదా కింద రాయండి.", "No microphone here. Open this in Chrome, or type below."], v_quiet: ["ఏమీ వినిపించలేదు. మైక్ నొక్కి మళ్ళీ చెప్పండి.", "I heard nothing. Tap the microphone and say it again."], v_novoice: ["ఈ ఫోన్‌లో తెలుగు వాయిస్ లేదు. జవాబులు ఇక్కడ చదవండి.", "This phone has no voice for this language. Read the answers here."],
  v_note: ["మీ మాటలను ఫోన్ బ్రౌజర్ (Google) రాతగా మారుస్తుంది. ఆరోగ్య వివరాలు చెప్పవద్దు.", "Your phone's browser (Google) turns your speech into text. Do not say health details."], listen: ["ఈ పేజీ వినండి", "Listen to this page"],
  week: [["ఆది", "సోమ", "మంగళ", "బుధ", "గురు", "శుక్ర", "శని"], ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]],
  depts: { general: ["జనరల్", "General"], children: ["పిల్లలు", "Children"], women: ["స్త్రీలు", "Women"], bones: ["ఎముకలు", "Bones"], heart: ["గుండె", "Heart"], eye: ["కళ్ళు", "Eyes"], dental: ["పళ్ళు", "Teeth"], ent: ["చెవి, ముక్కు, గొంతు", "Ear, nose, throat"], skin: ["చర్మం", "Skin"], nerves: ["నరాలు", "Nerves"], kidney: ["కిడ్నీ", "Kidney"], surgery: ["సర్జరీ", "Surgery"], other: ["ఇతర", "Other"] },
};

// The spoken conversation: book a doctor, ask about a hospital, hear or cancel a booking. Telugu and English.
// No page and no microphone in here: it takes words and gives words, so the WhatsApp bot can use the same file.
//   turn(st, text, { me, api, l }) -> { t: reply, o: options (said or tapped), st: next state (plain JSON), me?, done? }
// Facts come only from `me` (hospitals, doctors, bookings) and api({do:"slots"}). It never gives health advice.
(() => {
  const W = typeof window === "undefined" ? globalThis.HB_WORDS : window.HB_WORDS;
  const EMERG = /\b(chest|heart attack|breathless|can'?t breathe|bleeding|unconscious|accident|emergency|poison\w*|seizure|stroke|faint\w*)\b|ఛాతి|ఛాతీ|ఊపిరి|రక్తం కార|రక్తస్రావ|బ్లీడింగ్|స్పృహ|ప్రమాదం|యాక్సిడెంట్|అత్యవసర|ఎమర్జెన్సీ|విషం|ఫిట్స్|పక్షవాతం|గుండె ?నొప్పి|గుండె ?పోటు/i;
  const SELF = /suicid|kill myself|end my life|ఆత్మహత్య|చనిపోవాల|చచ్చిపోవాల/i;
  const MED = /\b(medicines?|tablets?|dose|dosage|syrup|injection)\b|మందు|టాబ్లెట్|మాత్ర|సిరప్|ఇంజెక్షన్/i;
  const SYMPTOM = /\b(pain|fever|cough|vomit\w*|headache|dizz\w*|swelling|cold)\b|నొప్పి|జ్వరం|దగ్గు|వాంతు|విరేచన|వాపు|జలుబు|కళ్ళు తిరుగు/i;
  const YES = /^(yes|yeah|ok|okay|sure|correct|right|confirm|book|అవును|ఔను|సరే|ఓకే|కరెక్ట్|చేయండి|చెయ్యండి|బుక్|ఎస్|యస్)/i;
  const NO = /^(no\b|nope|don'?t|change|wrong|not\b|కాదు|వద్దు|లేదు|మార్చ|తప్పు|నో($|\s))/i;
  const ASK = {
    mine: /\bmy (booking|appointment)s?\b|\btoken\b|\bstatus\b|నా (బుకింగ్|అపాయింట్)|టోకెన్|ఖరారు అయిందా/i,
    fee: /\b(fees?|cost|charges?|how much)\b|ఫీజు|ఫీజ్|ఖర్చు|ఎంత/i,
    where: /\b(address|where|location)\b|అడ్రస్|చిరునామా|ఎక్కడ/i,
    phone: /\b(phone|contact|reception|staff|call)\b|ఫోన్|నంబర్|రిసెప్షన్|సిబ్బంది|కాల్/i,
    times: /\b(timings?|hours|when|what time|which days?)\b|టైమింగ్|సమయాలు|ఎప్పుడు|ఎన్ని గంటల|ఏ రోజు|ఏ టైం/i,
    docs: /\b(doctors|departments?|services|who)\b|డాక్టర్లు|ఏ డాక్టర్|ఎవరు|విభాగ|సేవలు/i,
    nodata: /insurance|aarogyasri|arogyasri|\b(lab|scan|x-?ray|parking|ambulance|report)\b|ఇన్సూరెన్స్|ఆరోగ్యశ్రీ|ల్యాబ్|స్కాన్|ఎక్స్|పార్కింగ్|అంబులెన్స్|రిపోర్ట్/i,
  };
  const BOOK = /\b(book|booking|appointment|visit|doctor|see)\b|బుక్|అపాయింట్|డాక్టర్|చూపించ/i, CANCEL = /\b(cancel|stop)\b|రద్దు|క్యాన్సిల్|క్యాన్సల్/i;
  const DEPT = { children: /child|pediatric|paediatric|\bbaby\b|పిల్లల|చిన్నపిల్ల|చైల్డ్/i, women: /gyn|women|maternity|pregnan|స్త్రీ|గైనిక్|ప్రసూతి|గర్భ/i, bones: /\bbones?\b|ortho|ఎముక|ఆర్థో/i, heart: /\bheart\b|cardio|గుండె|కార్డియ/i,
    eye: /\beyes?\b|ophthal|కంటి|కళ్ళ|కళ్ల(?! ?తిరు)/i, dental: /dent|teeth|tooth|పంటి|పళ్ళ|పళ్ల|దంత|డెంట/i, ent: /\bent\b|\bear\b|nose|throat|చెవి|ముక్కు|గొంతు|ఈఎన్టీ/i, skin: /skin|derma|చర్మ|స్కిన్/i,
    nerves: /neuro|nerve|నరాల|న్యూరో/i, kidney: /kidney|nephro|కిడ్నీ/i, surgery: /surg|సర్జ|ఆపరేషన్/i, general: /general|physician|జనరల్|ఫిజీషియన్/i };

  // ---- words to numbers, days and times
  const TE = { ఒంటి: 1, ఒకటి: 1, రెండు: 2, రెండి: 2, మూడు: 3, మూడి: 3, నాలుగు: 4, నాలుగి: 4, ఐదు: 5, ఐది: 5, అయిదు: 5, ఆరు: 6, ఆరి: 6, ఏడు: 7, ఏడి: 7, ఎనిమిది: 8, తొమ్మిది: 9, పది: 10, పదకొండు: 11, పదకొండి: 11, పన్నెండు: 12, పన్నెండి: 12, పదిహేను: 15, ముప్పై: 30, నలభై: 40 };
  const TEN = new RegExp(`^(${Object.keys(TE).sort((a, b) => b.length - a.length).join("|")})(ంటికి|ంటికే|ంటి|న్నర\\S*|ంపావు\\S*|ంబావు\\S*|కి|కు|గంట\\S*)?$`);
  const EN = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, thirty: 30, forty: 40 };
  const digits = (s) => s.replace(/[౦-౯]/g, (c) => c.charCodeAt(0) - 0x0c66).replace(/[\u200b-\u200d]/g, "");
  // "ఐదున్నర", "half past five", "5.30", "five forty five" all become h:mm marks
  function numbers(s) {
    let x = ` ${digits(s).toLowerCase().replace(/(\d)\s*[:.]\s*(\d\d)(?!\d)/g, "$1:$2").replace(/[,?!।]|\.(?!\d)/g, " ").replace(/-/g, " ")} `.replace(/\s+/g, " ");
    x = x.split(" ").map((w) => {
      if (Object.hasOwn(EN, w)) return EN[w];
      const m = TEN.exec(w); if (!m) return w.replace(/^(\d{1,2})న్నర\S*$/, "$1:30").replace(/^(\d{1,2})(గంట\S*|కి|కు|ంటికి)$/, "$1 గంట");
      const n = TE[m[1]], e = m[2] ?? "";
      return /న్నర/.test(e) ? `${n}:30` : /పావు|బావు/.test(e) ? `${n}:15` : /గంట|ంటి/.test(e) ? `${n} గంట` : n;
    }).join(" ");
    return x.replace(/half past (\d{1,2})\b/g, "$1:30").replace(/quarter past (\d{1,2})\b/g, "$1:15").replace(/quarter to (\d{1,2})\b|పావు తక్కువ (\d{1,2})(?!\d)/g, (_, a, b) => `${(+(a ?? b) + 10) % 12 + 1}:45`)
      .replace(/(\d{1,2}) (?:గంట )?ముప్పావు/g, "$1:45").replace(/(\d{1,2}) (?:గంట )?పావు/g, "$1:15").replace(/\b40 5\b/g, "45").replace(/(^| )(\d{1,2}) (?:గంటల? )?(15|30|45)(?= )/g, "$1$2:$3");
  }
  const PART = { am: /\bmorning\b|\ba\.? ?m\b|ఉదయ|పొద్దున/i, noon: /\b(after)?noon\b|మధ్యాహ్న/i, eve: /\bevening\b|సాయంత్ర|సాయంకాల/i, night: /\bnight\b|రాత్రి/i };
  const partOf = (t) => { const h = +t.slice(0, 2); return h < 12 ? "am" : h < 16 ? "noon" : h < 19 ? "eve" : "night"; };
  const MONTH = ["jan|జనవరి", "feb|ఫిబ్రవరి", "mar|మార్చి", "apr|ఏప్రిల్", "may|మే ", "jun|జూన్", "jul|జూలై|జులై", "aug|ఆగస్ట", "sep|సెప్టెంబ", "oct|అక్టోబ", "nov|నవంబ", "dec|డిసెంబ"];
  const WEEK = [/\bsun(day)?\b|ఆదివార|(^|\s)ఆది(\s|$)/i, /\bmon(day)?\b|సోమ/i, /\btue(s|sday)?\b|మంగళ/i, /\bwed(nesday)?\b|బుధ/i, /\bthu(rs|rsday)?\b|గురు/i, /\bfri(day)?\b|శుక్ర/i, /\bsat(urday)?\b|శనివార|(^|\s)శని(\s|$)/i];
  const plus = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
  function dayIn(s, today) {
    if (/day after tomorrow|ఎల్లుండి/i.test(s)) return [plus(today, 2), s.replace(/day after tomorrow|ఎల్లుండి/i, " ")];
    if (/\btoday\b|ఈ ?రోజు|ఇవాళ|ఇవ్వాళ|నేడు/i.test(s)) return [today, s];
    if (/\btomorrow\b|రేపు|రేపటి/i.test(s)) return [plus(today, 1), s];
    const d = / (\d{1,2})\/(\d{1,2})(?= )/.exec(s), mi = MONTH.findIndex((m) => new RegExp(`(^|\\s)(${m})`, "i").test(s)), n = d ? [0, d[1]] : / (\d{1,2}) ?(?:st|nd|rd|th|వ)? ?(?:తేదీ|తారీఖు|date)/i.exec(s) ?? / (\d{1,2})(?:st|nd|rd|th)(?= )/i.exec(s) ?? (mi >= 0 ? / (\d{1,2})(?= )/.exec(s) : null);
    if (n) { for (let i = 0; i < 31; i++) { const x = plus(today, i); if (+x.slice(8) === +n[1] && (!d || +x.slice(5, 7) === +d[2])) return [x, s.replace(n[0] || d[0], " ").replace(d?.[0] ?? "\u0000", " ")]; } }
    const w = WEEK.findIndex((r) => r.test(s));
    if (w >= 0) for (let i = 0; i < 7; i++) if (new Date(plus(today, i)).getUTCDay() === w) return [plus(today, i), s];
    return [null, s];
  }
  // a time as spoken: hour 1-12 (or 0-23), minutes, part of the day. loose: a bare number counts as a time.
  function timeIn(s, loose) {
    const part = Object.keys(PART).find((p) => PART[p].test(s)) ?? (/\bp\.? ?m\b/i.test(s) ? "pm" : null);
    const a = / (\d{1,2}):(\d\d)/.exec(s), b = a ? null : / (\d{1,2})(?= ?(?:గంట|o'? ?clock|a\.? ?m\b|p\.? ?m\b))/i.exec(s) ?? /\bat (\d{1,2})(?= )/.exec(s) ?? (loose || part ? / (\d{1,2})(?= )/.exec(s) : null);
    const h = a ? +a[1] : b ? +b[1] : null;
    return h !== null && h < 24 && (!a || +a[2] < 60) ? { h, m: a ? +a[2] : 0, part } : part ? { h: null, part } : null;
  }
  const fits = (t, w) => (w.h === null || (+t.slice(0, 2) % 12 === w.h % 12 && (w.h < 13 || +t.slice(0, 2) === w.h) && +t.slice(3) === w.m)) && (!w.part || (w.part === "pm" ? t >= "12" : w.part === "am" ? t < "12" : w.h === null ? partOf(t) === w.part : t >= "12"));
  const mins = (t) => +t.slice(0, 2) * 60 + +t.slice(3);

  // ---- names heard in Telugu letters, saved in English letters (or the other way)
  const C = { క: "k", ఖ: "k", గ: "g", ఘ: "g", చ: "c", ఛ: "c", జ: "j", ఝ: "j", ట: "t", ఠ: "t", త: "t", థ: "t", డ: "d", ఢ: "d", ద: "d", ధ: "d", ణ: "n", న: "n", ఞ: "n", ఙ: "n", ప: "p", ఫ: "p", బ: "b", భ: "b", మ: "m", య: "y", ర: "r", ఱ: "r", ల: "l", ళ: "l", వ: "v", శ: "s", ష: "s", స: "s", హ: "h" };
  const V = { "ా": "a", "ి": "i", "ీ": "i", "ు": "u", "ూ": "u", "ృ": "ru", "ె": "e", "ే": "e", "ై": "ai", "ొ": "o", "ో": "o", "ౌ": "av", అ: "a", ఆ: "a", ఇ: "i", ఈ: "i", ఉ: "u", ఊ: "u", ఋ: "ru", ఎ: "e", ఏ: "e", ఐ: "ai", ఒ: "o", ఓ: "o", ఔ: "av", "ం": "n" };
  function sound(w) {
    let o = "", s = digits(w).toLowerCase();
    for (let i = 0; i < s.length; i++) { const c = s[i]; if (C[c]) { o += C[c]; const n = s[i + 1]; if (n === "్") i++; else if (!n || !"ాిీుూృెేైొోౌ".includes(n)) o += "a"; } else o += V[c] ?? (/[a-z]/.test(c) ? c : ""); }
    return o.replace(/ch/g, "c").replace(/ph|f/g, "p").replace(/([kgtdbs])h/g, "$1").replace(/ck|q/g, "k").replace(/x/g, "ks").replace(/w/g, "v").replace(/z/g, "j").replace(/ee/g, "i").replace(/oo/g, "u").replace(/y$/, "i").replace(/m(?=[pb])/g, "n").replace(/(avu|ao|au)$/, "av").replace(/(.)\1+/g, "$1");
  }
  function far(a, b) { let p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = q; } return p[b.length]; }
  const PLAIN = /^(dr|doctor|hospital|hospitals|clinic|test|the|and|డా|డాక్టర్|హాస్పిటల్|హాస్పటల్|ఆసుపత్రి|క్లినిక్|పరీక్ష|నర్సింగ్|హోమ్)$/i;
  const parts = (n) => n.split(/[\s.,()&-]+/).filter((w) => w && !PLAIN.test(w)).map(sound).filter((x) => x.length > 2);
  // the items whose name was said; the best match only, or several when they tie
  function named(text, list) {
    const said = text.split(/[\s.,?!]+/).filter((w) => w && !PLAIN.test(w)).flatMap((w) => [sound(w), sound(w.replace(/(గారి\S*|గారు|ని|కి|ను|తో|లో)$/, ""))]);
    const score = list.map((x) => parts(x.name).filter((p) => said.some((s) => s.length > 2 && (s === p || far(s, p) <= (Math.min(s.length, p.length) < 4 ? 0 : Math.min(s.length, p.length) < 7 ? 1 : 2)))).length), best = Math.max(0, ...score);
    return best ? list.filter((_, i) => score[i] === best) : [];
  }
  const ORD = [/^(first|1|1st|మొదట\S*)$/i, /^(second|2|2nd|రెండ(వ|ో)\S*)$/i, /^(third|3|3rd|మూడ(వ|ో)\S*)$/i, /^(fourth|4|4th|నాలుగ(వ|ో)\S*)$/i, /^(fifth|5|5th|ఐద(వ|ో)\S*)$/i];

  async function turn(st0, text, { me, api, l }) {
    const x = (a, b) => l ? b : a, w = (k) => W[k][l], dept = (k) => (W.depts[k] ?? W.depts.other)[l];
    const clock = (t) => `${(+t.slice(0, 2) + 11) % 12 + 1}:${t.slice(3)}`, time = (t) => l ? `${clock(t)} ${t < "12" ? "AM" : "PM"}` : `${w(partOf(t))} ${clock(t)}`;
    const day = (d) => { const g = Math.round((Date.parse(d) - Date.parse(me.today)) / 864e5); return `${g === 0 ? w("today") : g === 1 ? w("tomorrow") : W.week[l][new Date(d).getUTCDay()]} ${+d.slice(8)}/${+d.slice(5, 7)}`; };
    const hs = me.hospitals.filter((h) => h.doctors.length), said = String(text ?? "").trim().slice(0, 200), s = numbers(said);
    let st = { ...st0, o: [] }, pre = "";
    const hosp = () => hs.find((h) => h.id === st.hosp), doc = () => hosp()?.doctors.find((d) => d.id === st.doc);
    const out = (t, o = [], more = {}) => { st.o = o; return { t: pre + t, o: o.map((a) => a[0]), st, ...more }; };
    const HOME = () => [[w("newb"), "book"], [x("డాక్టర్లు, ఫీజు", "Doctors and fees"), "ask", "docs"], ...(live().length ? [[w("t_mine"), "ask", "mine"]] : [])];
    const live = () => { const n = new Date(Date.now() + 330 * 6e4).toISOString(), now = n.slice(0, 10) + n.slice(11, 16); return me.bookings.filter((b) => (b.status === "asked" || b.status === "confirmed") && b.day + b.at >= now).reverse(); };
    const line = (b) => `${b.name}: ${b.doctor}, ${b.hospital}. ${day(b.day)}, ${time(b.at)}. ${w(b.status)}.${b.status === "confirmed" && b.token ? ` ${w("token")} ${b.token}.` : ""}`;
    const about = (d) => `${d.name}, ${dept(d.dept)}, ${w("fee")} ₹${d.fee}`;
    const hours = (d) => `${d.days.length === 7 ? x("ప్రతి రోజు", "every day") : d.days.map((n) => W.week[l][n]).join(", ")}, ${time(d.t1_from)} ${x("నుంచి", "to")} ${time(d.t1_to)}${x(" వరకు", "")}${d.t2_from ? `, ${time(d.t2_from)} ${x("నుంచి", "to")} ${time(d.t2_to)}${x(" వరకు", "")}` : ""}`;
    const reception = (h) => h?.phone ? x(`రిసెప్షన్ నంబర్ ${h.phone}.`, `Reception: ${h.phone}.`) : x("రిసెప్షన్ నంబర్ ఇంకా ఇవ్వలేదు.", "The reception number is not given yet.");
    const clear = () => { st = { o: [] }; };

    // ask for the next missing thing
    async function next() {
      if (!hs.length) { clear(); return out(x("ఇంకా హాస్పిటల్ లేదు.", "There is no hospital yet.")); }
      if (!hosp()) { const c = hs.filter((h) => !st.dept || h.doctors.some((d) => d.dept === st.dept)); if (c.length === 1) st.hosp = c[0].id; else if (!c.length) { pre += x(`${dept(st.dept)} డాక్టర్ ఇక్కడ లేరు.\n`, `There is no doctor here for: ${dept(st.dept)}.\n`); st.dept = null; return next(); } else { st.k = "hosp"; return out(x("ఏ హాస్పిటల్ కావాలి?", "Which hospital?"), c.slice(0, 10).map((h) => [h.name, "hosp", h.id])); } }
      if (st.q) { const q = st.q; st.q = null; return answer(q); }
      if (!doc()) {
        const all = hosp().doctors; let c = st.dept ? all.filter((d) => d.dept === st.dept) : all;
        if (!c.length && hs.some((h) => h.doctors.some((d) => d.dept === st.dept))) { pre += x(`${hosp().name}లో ${dept(st.dept)} డాక్టర్ లేరు. వేరే చోట ఉన్నారు.\n`, `${hosp().name} has no doctor for: ${dept(st.dept)}. Another place has.\n`); st.hosp = null; const a = await next(); return a; }
        if (!c.length) { pre += x(`${hosp().name}లో ${dept(st.dept)} డాక్టర్ లేరు.\n`, `${hosp().name} has no doctor for: ${dept(st.dept)}.\n`); st.dept = null; c = all; }
        if (c.length === 1) { st.doc = c[0].id; pre += about(c[0]) + ".\n"; } else { st.k = "doc"; return out(x("ఏ డాక్టర్ కావాలి?", "Which doctor?") + "\n" + c.slice(0, 10).map((d) => about(d) + ".").join("\n"), c.slice(0, 10).map((d) => [d.name, "doc", d.id])); }
      }
      if (st.at) { if (st.name) return confirm(); return askName(); }
      const { days } = await api({ do: "slots", doctor: st.doc }), open = days.filter((d) => d.times.length);
      if (!open.length) { const d = doc(); st.doc = st.day = st.want = null; st.k = null; return out(x(`${d.name} దగ్గర ఈ వారం ఖాళీ లేదు. `, `${d.name} has no free time this week. `) + reception(hosp()), HOME()); }
      let f = days.find((d) => d.day === st.day);
      if (!f?.times.length) { if (st.day) pre += f ? x(`${day(st.day)} ఖాళీ లేదు.\n`, `No free time on ${day(st.day)}.\n`) : x("7 రోజుల లోపు మాత్రమే బుక్ చేయవచ్చు.\n", "You can book only within 7 days.\n"); st.day = null; st.k = "day"; return out(x("ఏ రోజు రావాలి?", "Which day?"), open.map((d) => [day(d.day), "day", d.day])); }
      st.k = "at";
      const pick = (c) => c.map((t) => [time(t), "at", t]), some = (c, n = 6) => c.length <= n ? c : Array.from({ length: n }, (_, i) => c[Math.round(i * (c.length - 1) / (n - 1))]);
      if (st.want) {
        const want = st.want, c = f.times.filter((t) => fits(t, want)); st.want = null;
        if (c.length === 1) { st.at = c[0]; return next(); }
        if (c.length) return out(x(`${day(f.day)}, ఏ సమయం?`, `${day(f.day)}, what time?`), pick(some(c)));
        if (want.h !== null) { const aim = (want.h % 12 + (want.part ? (want.part === "am" ? 0 : 12) : f.times.some((t) => t >= "12") && !f.times.some((t) => +t.slice(0, 2) === want.h % 12) ? 12 : 0)) * 60 + want.m; const c3 = [...f.times].sort((a, b) => Math.abs(mins(a) - aim) - Math.abs(mins(b) - aim)).slice(0, 3).sort(); return out(x("ఆ సమయం ఖాళీ లేదు. దగ్గరలో ఇవి ఉన్నాయి. ఏది కావాలి?", "That time is not free. These are near it. Which one?"), pick(c3)); }
        pre += x(`${w(want.part === "pm" ? "eve" : want.part)} ఖాళీ లేదు.\n`, `Nothing free then.\n`);
      }
      return out(x(`${day(f.day)}, ఏ సమయం? ${time(f.times[0])} నుంచి ${time(f.times.at(-1))} వరకు ఖాళీలు ఉన్నాయి.`, `${day(f.day)}, what time? There are free times from ${time(f.times[0])} to ${time(f.times.at(-1))}.`), pick(some(f.times)));
    }
    const askName = () => { st.k = "name"; return out(x("పేషెంట్ పేరు చెప్పండి.", "What is the patient's name?"), me.name ? [[me.name, "name", me.name]] : []); };
    const confirm = () => { st.k = "ok"; const d = doc(); return out(x(`${st.name} పేరుతో, ${d.name}, ${hosp().name}, ${day(st.day)}, ${time(st.at)}. ఫీజు ₹${d.fee}, హాస్పిటల్‌లో చెల్లించండి. మీ పేరు, ఫోన్ నంబర్ హాస్పిటల్‌కు కనిపిస్తాయి. బుక్ చేయాలా?`, `For ${st.name}: ${d.name}, ${hosp().name}, ${day(st.day)}, ${time(st.at)}. Fee ₹${d.fee}, pay at the hospital. The hospital will see the name and your phone number. Shall I book it?`), [[x("అవును, బుక్ చేయండి", "Yes, book it"), "yes"], [x("మార్చాలి", "Change"), "no"]]); };
    async function book() {
      try { const r = await api({ do: "book", doctor: st.doc, day: st.day, at: st.at, name: st.name }); me = r.me ?? me; clear(); return out(x("హాస్పిటల్‌కు పంపాను. వాళ్ళు ఖరారు చేసిన తర్వాత టోకెన్ నంబర్ నా బుకింగ్‌లో కనిపిస్తుంది.", "I have sent it to the hospital. After they confirm, the token number shows in My booking."), HOME(), { me: r.me, done: true }); }
      catch (e) {
        if (e.message === "taken") { const t = st.at; st.at = null; st.want = { h: +t.slice(0, 2), m: +t.slice(3), part: null }; return next(); }
        if (e.message === "many") { clear(); return out(w("e_many"), HOME()); }
        if (e.message === "name") { st.name = null; pre = w("e_name") + "\n"; return askName(); }
        throw e;
      }
    }
    // answer a question from saved facts, then go back to where the booking was
    async function answer(q) {
      let t;
      if (q === "mine") { const b = live(); t = b.length ? b.map(line).join("\n") : w("none") + "."; }
      else {
        if (!hosp()) { if (hs.length === 1) st.hosp = hs[0].id; else { st.q = q; return next(); } }
        const h = hosp(), d = doc(), of = d ? [d] : st.dept && h.doctors.some((y) => y.dept === st.dept) ? h.doctors.filter((y) => y.dept === st.dept) : h.doctors;
        t = q === "fee" ? of.map((y) => `${y.name}: ${w("fee")} ₹${y.fee}.`).join("\n") : q === "docs" ? `${h.name}:\n` + h.doctors.map((y) => about(y) + ".").join("\n") : q === "times" ? of.map((y) => `${y.name}: ${hours(y)}.`).join("\n")
          : q === "where" ? (h.place ? `${h.name}, ${h.place}. ` : x("చిరునామా ఇంకా ఇవ్వలేదు. ", "The address is not given yet. ")) + reception(h) : q === "phone" ? reception(h) : x("ఆ వివరం నా దగ్గర లేదు. ", "I do not have that. ") + reception(h);
      }
      if (st.k && !["hosp", "cancel", "cancelok"].includes(st.k)) { pre += t + "\n"; return again(); }
      st.k = null; return out(t, q === "mine" && live().length ? [[w("cancel"), "cancel"], [w("newb"), "book"]] : HOME());
    }
    const again = () => st.k === "name" ? askName() : st.k === "ok" || st.k === "which" ? confirm() : next();
    const which = () => { st.k = "which"; return out(x("ఏది మార్చాలి?", "What should I change?"), [[x("డాక్టర్", "Doctor"), "fix", "doc"], [x("రోజు", "Day"), "fix", "day"], [x("సమయం", "Time"), "fix", "at"], [x("పేరు", "Name"), "fix", "name"], [x("బుకింగ్ వద్దు", "Do not book"), "drop"]]); };
    const drop = () => { clear(); return out(x("సరే, బుక్ చేయలేదు.", "Okay, I did not book anything."), HOME()); };
    const cancel = () => { const b = live(); if (!b.length) { clear(); return out(w("none") + ".", HOME()); } if (b.length === 1) { st.id = b[0].id; st.k = "cancelok"; return out(line(b[0]) + "\n" + w("sure"), [[w("yes"), "yes"], [w("no"), "no"]]); } st.k = "cancel"; return out(x("ఏది రద్దు చేయాలి?", "Which one should I cancel?"), b.map((y) => [`${y.name}, ${day(y.day)}, ${time(y.at)}`, "cid", y.id])); };
    const DO = {
      book: () => { st.k ||= "start"; return next(); }, ask: (v) => answer(v), hosp: (v) => { st.hosp = v; return st.q ? next() : next(); }, doc: (v) => { st.doc = v; return next(); },
      day: (v) => { st.day = v; st.at = null; return next(); }, at: (v) => { st.at = v; return next(); }, name: (v) => { st.name = v; return confirm(); }, drop, cancel, cid: (v) => { const b = live().find((y) => y.id === v); if (!b) return cancel(); st.id = v; st.k = "cancelok"; return out(line(b) + "\n" + w("sure"), [[w("yes"), "yes"], [w("no"), "no"]]); },
      fix: (v) => { if (v === "name") return askName(); if (v === "doc") { st.doc = st.dept = null; st.day = st.at = null; } if (v === "day") st.day = st.at = null; if (v === "at") st.at = null; return next(); },
      yes: async () => { if (st.k === "cancelok") { const r = await api({ do: "cancel", id: st.id }).catch((e) => { if (e.message === "missing") return {}; throw e; }); me = r.me ?? me; clear(); return out(w("cancelled") + ".", HOME(), { me: r.me }); } return book(); },
      no: () => { if (st.k === "cancelok") { clear(); return out(x("సరే, రద్దు చేయలేదు.", "Okay, I did not cancel it."), HOME()); } return which(); },
    };

    if (!said) { clear(); return out(x("నమస్తే. డాక్టర్‌ను బుక్ చేయాలా, లేదా హాస్పిటల్ గురించి అడగాలా? మాట్లాడండి.", "Namaste. Do you want to book a doctor, or ask about the hospital? Please speak."), HOME()); }
    if (SELF.test(said)) { clear(); return out(x("మీరు ఒంటరిగా లేరు. ఇప్పుడే 14416 కి కాల్ చేయండి. ఇది టెలి మానస్, ఉచితం, 24 గంటలు. వెంటనే ప్రమాదం ఉంటే 108 కి కాల్ చేయండి.", "You are not alone. Please call 14416 now. It is Tele MANAS, free, 24 hours. If you are in danger right now, call 108."), [], { urgent: "14416" }); }
    const tap = (st0.o ?? []).find((a) => a[0].toLowerCase() === said.toLowerCase().replace(/[.!]$/, ""));
    if (tap) return DO[tap[1]](tap[2]);
    if (EMERG.test(said)) { const h = hosp(); clear(); return out(x("ఇది అత్యవసరం కావచ్చు. వెంటనే 108 కి కాల్ చేయండి.", "This may be an emergency. Call 108 now.") + (h?.phone ? " " + reception(h) : ""), [], { urgent: "108" }); }
    const num = said.split(/\s+/).length < 4 ? ORD.findIndex((r) => said.replace(/[.!]/g, "").split(/\s+/).some((y) => r.test(y))) : -1;
    if (num >= 0 && ["hosp", "doc", "cancel", "ok", "cancelok", "which"].includes(st.k) && st0.o?.[num]) return DO[st0.o[num][1]](st0.o[num][2]);
    if (st.k === "ok" || st.k === "cancelok") { if (NO.test(said) && !/\d/.test(s)) return DO.no(); if (YES.test(said)) return DO.yes(); }
    if (CANCEL.test(said)) return st.k && !st.k.startsWith("cancel") && !ASK.mine.test(said) ? drop() : (clear(), cancel());
    if (NO.test(said) && st.k && st.k !== "name") return /^(change|wrong|మార్చ|తప్పు)/i.test(said) && !st.k.startsWith("cancel") ? which() : drop();
    if (MED.test(said)) { pre = x("మందుల గురించి నేను చెప్పలేను. డాక్టర్‌ను అడగండి.\n", "I cannot advise on medicines. Please ask the doctor.\n"); return st.k ? again() : out("", HOME()); }
    const isName = /^(my name is|the name is|patient'?s? name is|name is|(నా|పేషెంట్) పేరు) *(?=\S)/i.test(said) && (st.k === "ok" || st.k === "which");
    const q = Object.keys(ASK).find((k) => ASK[k].test(said));
    if ((isName || (st.k === "name" && !/\d/.test(s))) && !(q && /\?\s*$|ఎంత|ఎక్కడ|ఎప్పుడు|ఫీజు|\b(fees?|where|when|how)\b/i.test(said))) {
      const n = YES.test(said) && me.name ? me.name : said.replace(/^(my name is|the name is|patient'?s? name is|name is|i am|it is|(నా|పేషెంట్|మా \S+) పేరు|పేరు)\s*/i, "").replace(/\s*(అండి|పేరుతో|అని)$/, "").replace(/[.,!?]+$/, "").trim();
      if (n.length < 2 || n.length > 60 || !/^[\p{L}\p{M}][\p{L}\p{M}\s.'\u200c\u200d-]*$/u.test(n)) { pre = x("పేరు సరిగ్గా వినిపించలేదు.\n", "I did not hear the name properly.\n"); return askName(); }
      st.name = n; return confirm();
    }

    // fill in whatever was said: hospital, doctor, department, day, time
    let hit = false;
    const [d, rest] = dayIn(s, me.today), t = timeIn(d ? rest : s, ["at", "ok", "name"].includes(st.k));
    const nh = hs.length > 1 ? named(said, hs) : []; if (nh.length === 1 && nh[0].id !== st.hosp) { st.hosp = nh[0].id; st.doc = st.at = null; hit = true; }
    const pool = hosp() && !nh.length ? hosp().doctors : hosp()?.doctors ?? hs.flatMap((h) => h.doctors), nd = named(said, pool);
    if (nd.length === 1) { if (nd[0].id !== st.doc) { st.doc = nd[0].id; st.at = null; } st.hosp = hs.find((h) => h.doctors.some((y) => y.id === st.doc)).id; hit = true; }
    const dp = Object.keys(DEPT).find((k) => DEPT[k].test(said)); if (dp && nd.length !== 1) { st.dept = dp; if (doc() && doc().dept !== dp) st.doc = st.at = null; hit = true; }
    const sick = SYMPTOM.test(said); if (sick) pre = x("ఆరోగ్య సలహా నేను ఇవ్వలేను. డాక్టర్‌ను కలవండి.\n", "I cannot give health advice. Please see a doctor.\n");
    if (q && !(d && BOOK.test(said))) return answer(q);
    if (d) { if (d !== st.day) st.at = null; st.day = d; hit = true; }
    if (t && (t.h !== null || t.part)) { st.at = null; st.want = t; hit = true; }
    if (hit || sick || BOOK.test(said)) { st.k ||= "start"; return next(); }
    if (st.k && st.k !== "start") { pre = x("అర్థం కాలేదు. ", "I did not understand. "); return st.k === "which" ? which() : st.k.startsWith("cancel") ? cancel() : again(); }
    st.k = null; const h = hosp() ?? (hs.length === 1 ? hs[0] : null);
    return out(x("ఆ వివరం నా దగ్గర లేదు. ", "I do not have that. ") + (h ? reception(h) + " " : "") + x("డాక్టర్ బుకింగ్, ఫీజు, సమయాల గురించి అడగవచ్చు.", "You can ask about booking a doctor, fees and timings."), HOME());
  }
  (typeof window === "undefined" ? globalThis : window).HB_TALK = { turn, numbers, dayIn, timeIn, sound };
})();

return window.HB_TALK; })();
// Hospital booking by voice note or typing inside WhatsApp. Starts after the person taps "Hospital booking"; real bookings go through the
// booking app's own server (function hospital-booking), signed in as this WhatsApp number. Answers are text. HBV is hospital/talk.js.
function VBw(n, f) {
  const OPEN = /^(hb\.open|hospital booking|hospital appointment|హాస్పిటల్ బుకింగ్|ఆసుపత్రి బుకింగ్)$/iu, EXIT = /^(exit|bye|ముగించు|బయటకు)[\s.!]*$/i;
  const OTHER = /^(samples?|నమూనా\S*|శాంపిల్)[\s.!]*$|^(biz|hos|ho|ch)\s|jobs\s+login|bharos|భరోస/i;
  const x = (l, a, b) => l ? b : a, env = (k) => Deno.env.get(k);
  let sb;
  async function post(d) {
    const r = await fetch(env("SUPABASE_URL") + "/functions/v1/hospital-booking", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(d), signal: AbortSignal.timeout(8000) });
    const j = await r.json().catch(() => ({ error: "server" }));
    if (!r.ok) throw new Error(j.error || "server");
    return j;
  }
  async function enter(m) {
    sb ??= Ny(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
    const r = await sb.rpc("hb_login_link", { p_number: m.from, p_name: m.name ?? "" });
    if (r.error) throw new Error(r.error.message);
    return r.data ? post({ do: "enter", code: r.data }) : null; // null: this number may not use it yet
  }
  const show = (t, o, tag, l) => !o.length ? [{ text: t }] : o.length <= 3 && o.every((v) => v.length <= 20) ? [{ text: t, buttons: o.map((v, i) => ({ id: `vb.${tag}.${i}`, title: v })) }]
    : [{ text: t, list: { button: x(l, "ఎంచుకోండి", "Choose"), rows: o.slice(0, 10).map((v, i) => ({ id: `vb.${tag}.${i}`, title: v.length > 24 ? v.slice(0, 23) + "…" : v, ...(v.length > 24 ? { description: v.slice(0, 72) } : {}) })) } }];
  async function keep(m, vb) { const tag = Date.now().toString(36); await n.biz.setState(m.from, { biz: null, word: "", name: x(vb.l, "హాస్పిటల్ బుకింగ్", "Hospital booking"), kind: "hospital", role: "customer", turns: 0, misses: 0, vb: { ...vb, tag } }); return tag; }

  return async (m, L) => {
    if (!n.biz || m.flow) return f(m, L);
    const text = (m.text || "").trim(), typed = !m.media && (m.kind === "text" || m.kind === "interactive" || m.kind === "button"), lang = L === "en" ? 1 : 0;
    if (typed && OPEN.test(text.replace(/[.!?।]+$/u, ""))) {
      const o = await f(m, L);
      if (o === null || o === undefined) return o;
      try {
        const s = await enter(m); if (!s) return o;
        const r = await HBV.turn({}, "", { me: s.me, l: lang }), tag = await keep(m, { st: r.st, tok: s.token, l: lang, o: r.o });
        n.log("vb_open", {});
        return [...(Array.isArray(o) ? o : [typeof o === "string" ? { text: o } : o]), ...show(x(lang, "🎤 లేదా ఇక్కడే చెప్పండి: వాయిస్ నోట్ పంపండి, లేదా రాయండి. ఆరోగ్య వివరాలు వద్దు. ముగించడానికి EXIT.\n\nడాక్టర్‌ను బుక్ చేయాలా, లేదా హాస్పిటల్ గురించి అడగాలా?", "🎤 Or do it right here: send a voice note, or type. No health details, please. Send EXIT to finish.\n\nDo you want to book a doctor, or ask about the hospital?"), r.o, tag, lang)];
      } catch (e) { n.log("vb_error", { e: String(e?.message ?? e).slice(0, 120) }); return o; }
    }
    const old = /^vb\.(\w+)\.(\d+)$/.exec(text);
    let st = null;
    if (typed || m.kind === "audio") try { st = await n.biz.state(m.from); } catch (e) { n.log("vb_error", { e: String(e?.message ?? e).slice(0, 120) }); }
    if (!st?.vb) return old ? [{ text: x(lang, "ఈ చాట్ ముగిసింది. hi అని పంపి, హాస్పిటల్ బుకింగ్ నొక్కండి.", "This chat has ended. Send hi, then tap Hospital booking.") }] : f(m, L);
    const vb = st.vb, l = vb.l;
    try {
      if (typed && EXIT.test(text)) { await n.biz.setState(m.from, null); post({ do: "leave", token: vb.tok }).catch(() => {}); return [{ text: x(l, "సరే, హాస్పిటల్ బుకింగ్ చాట్ ముగిసింది.", "Okay, the hospital booking chat is closed.") }]; }
      if (typed && !old && (m.kind !== "text" || Fg.test(text) || OTHER.test(text))) { await n.biz.setState(m.from, null); return f(m, L); }
      if (!typed) return [{ text: x(l, "వినిపించలేదు. మళ్ళీ చెప్పండి లేదా రాయండి.", "I could not hear that. Please say it again or type.") }];
      if (old && (old[1] !== vb.tag || !vb.o[+old[2]])) return [{ text: x(l, "అది పాత బటన్. దయచేసి చివరి సందేశానికి జవాబు ఇవ్వండి.", "That is an old button. Please answer the last message.") }];
      let tok = vb.tok, me;
      try { me = (await post({ do: "me", token: tok })).me; } catch (e) { if (e.message !== "enter") throw e; const s = await enter(m); if (!s) throw e; tok = s.token; me = s.me; }
      const r = await HBV.turn(vb.st, old ? vb.o[+old[2]] : text, { me, l, api: (d) => post({ ...d, token: tok }) });
      const tag = await keep(m, { st: r.st, tok, l, o: r.o });
      n.log("vb_turn", { step: r.st.k ?? "", voice: !!m.viaVoice, done: !!r.done });
      return show(r.t, r.o, tag, l);
    } catch (e) {
      n.log("vb_error", { e: String(e?.message ?? e).slice(0, 120) });
      return [{ text: x(l, "ఇప్పుడు కుదరలేదు. కొద్దిసేపటి తర్వాత మళ్ళీ పంపండి.", "That did not work just now. Please send it again in a little while.") }];
    }
  };
}
