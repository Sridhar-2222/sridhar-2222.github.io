// The spoken conversation: book a doctor, ask about a hospital, hear or cancel a booking. Telugu and English.
// No page and no microphone in here: it takes words and gives words, so the WhatsApp bot can use the same file.
//   turn(st, text, { me, api, l }) -> { t: reply, say: a shorter reply to speak, o: options (said or tapped), st: next state (plain JSON), me?, done?, end? }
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
    nodata: /insurance|aarogyasri|arogyasri|\b(lab|scan|x-?ray|parking|ambulance|reports?|bring)\b|ఇన్సూరెన్స్|ఆరోగ్యశ్రీ|ల్యాబ్|స్కాన్|ఎక్స్|పార్కింగ్|అంబులెన్స్|రిపోర్ట్|తీసుకురా|తీసుకుని రా/i,
    pay: /\b(upi|cash|card|pay|payment|phonepe|gpay|google pay|paytm)\b|చెల్లించ|క్యాష్|కార్డ్|ఫోన్ ?పే|గూగుల్ ?పే|యూపీఐ|డబ్బు/i,
    hosps: /\b(which|what|list|all) (the )?hospitals\b|ఏ హాస్పిటల్స్|ఏ హాస్పిటల్లు|హాస్పిటల్స్ ఏ|ఏ ఆసుపత్రులు|ఎన్ని హాస్పిటల్/i,
  };
  const BOOK = /\b(book|booking|appointment|visit|doctor|see)\b|బుక్|అపాయింట్|డాక్టర్|చూపించ/i, CANCEL = /\b(cancel|stop)\b|రద్దు|క్యాన్సిల్|క్యాన్సల్/i;
  // other ways of asking
  const EARLY = /\b(earliest|soonest|asap|as soon as|(first|next) (available|free)|any ?time|any doctor|anyone)\b|త్వరగా|తొందరగా|వీలైనంత|మొదటి ఖాళీ|ఎవరైనా|ఎవరైన|ఏ డాక్టర్ ?అయినా|ఏ డాక్టరైనా|ఏ సమయమైనా|ఎప్పుడైనా|ఏ టైమ్? ?అయినా/i;
  const FREE = /\b(available|free|slots?|on duty)\b|\bis (there|the doctor)\b|ఖాళీ|ఉన్నార|ఉంటార|ఉండర|లేరా|వస్తార|వచ్చార|రారా/i;
  const AGAIN = /\b(repeat|say (it|that) again|pardon|what did you say|come again)\b|మళ్ళీ చెప్ప|మళ్లీ చెప్ప|మరోసారి|ఏమన్నార|ఏం ?చెప్పార|వినపడలేదు|వినిపించలేదు/i;
  const HELP = /^(help|help me)$|what can (you|i)|how does (this|it) work|సహాయం|హెల్ప్|ఏం ?చేయగల|ఏమి చేయగల|ఏం ?అడగ/i;
  const HELLO = /^(hi|hello|hey|namaste|నమస్తే|నమస్కారం|హలో|హాయ్)( అండి)?$/i, THANKS = /\bthank|\bthat'?s all\b|^(ok(ay)? )?bye|ధన్యవాద|థాంక్|థ్యాంక్|ఇక చాలు|^చాలు/i;
  const MOVE = /\b(change|move|shift|postpone|reschedule)\b.*\b(booking|appointment)|reschedule|postpone|(బుకింగ్|అపాయింట్\S*)( సమయం| రోజు| టైమ్?)? ?(ను |ని )?(మార్చ|వాయిదా)|వాయిదా/i;
  const FIX = [["doc", /(another|other|different|change( the)?) doctor|(వేరే|మరో|ఇంకో) డాక్టర్|డాక్టర్\S* మార్చ/i], ["day", /(another|other|different|change( the)?) (day|date)|(వేరే|మరో|ఇంకో) (రోజు|తేదీ)|(రోజు|తేదీ)\S* మార్చ/i], ["at", /(another|other|different|change( the)?) (time|timing|slot)|(వేరే|మరో|ఇంకో) (సమయం|టైమ్?)|(సమయం|టైమ్?)\S* మార్చ/i], ["name", /(another|other|different|change( the)?) name|(వేరే|మరో) పేరు|పేరు\S* మార్చ/i]];
  const DEPT = { children: /child|pediatric|paediatric|\bbaby\b|పిల్లల|చిన్నపిల్ల|చైల్డ్/i, women: /gyn|women|maternity|pregnan|స్త్రీ|గైనిక్|ప్రసూతి|గర్భ/i, bones: /\bbones?\b|ortho|ఎముక|ఆర్థో/i, heart: /\bheart\b|cardio|గుండె|కార్డియ/i,
    eye: /\beyes?\b|ophthal|కంటి|కళ్ళ|కళ్ల(?! ?తిరు)/i, dental: /dent|teeth|tooth|పంటి|పళ్ళ|పళ్ల|దంత|డెంట/i, ent: /\bent\b|\bear\b|nose|throat|చెవి|ముక్కు|గొంతు|ఈఎన్టీ/i, skin: /skin|derma|చర్మ|స్కిన్/i,
    nerves: /neuro|nerve|నరాల|న్యూరో/i, kidney: /kidney|nephro|కిడ్నీ/i, surgery: /surg|సర్జ|ఆపరేషన్/i, general: /general|physician|జనరల్|ఫిజీషియన్/i };

  // A patient's name, or someone talking? Telugu or English letters only, four words at most, and no words that belong to a sentence.
  const TALKING = /(^|\s)(లేదు|కాదు|వద్దు|అర్థం|అర్ధం|భాష|కావాలి|కావాల|చెప్ప\S*|చెబు\S*|ఏమి|ఏంటి|ఏం|ఏ|ఎందుకు|ఎలా|ఎవరు|ఎవరి|ఎప్పుడు|ఎక్కడ|ఉంది|ఉందా|ఉన్నా\S*|అవ్వడం|అవడం|అవుతు\S*|కావడం|రావడం|రావట్లేదు|చేయ\S*|చెయ్య\S*|డాక్టర్\S*|హాస్పిటల్\S*|హలో|సమయం|టైమ్|రోజు|రేపు|ఈరోజు|తెలుగు|తెలుగులో|ఇంగ్లీష్|లాంగ్వేజ్|బుక్|బుకింగ్|ఆగండి|నాకు|మీకు|మీరు|నేను)(?=\s|$)|\b(language|understand|understood|not|don'?t|what|why|how|who|when|where|is|are|was|can|could|want|need|please|doctor|hospital|hello|tomorrow|today|time|the|you|your|speak|speaking|english|telugu|book|booking|wait|yes|no)\b/i;
  const LETTERS = /^[\p{Script=Telugu}\p{Script=Latin}][\p{Script=Telugu}\p{Script=Latin}\s.'\u200c\u200d-]*$/u;
  const okName = (n) => typeof n === "string" && n.length > 1 && n.length <= 60 && LETTERS.test(n) && n.split(/\s+/).length < 5 && !TALKING.test(n);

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
  // "after 6", "before 11": side says which way, and an hour like 6 with no "morning" means the evening
  const aimOf = (w) => (w.h > 12 ? w.h : w.h % 12 + (w.part ? (w.part === "am" ? 0 : 12) : w.h < 8 || w.h === 12 ? 12 : 0)) * 60 + w.m;
  function sideIn(s) { const a = / (\d{1,2})(?::\d\d)? (?:గంట )?(తర్వాత|తరువాత|లోపు|లోగా|ముందు)/.exec(s), b = a ? null : /\b(after|before) (\d{1,2})/.exec(s); return a ? [a[1], /^త/.test(a[2]) ? 1 : -1] : b ? [b[2], b[1] === "after" ? 1 : -1] : null; }
  const fits = (t, w) => w.side ? (w.side > 0 ? mins(t) >= aimOf(w) : mins(t) <= aimOf(w)) : (w.h === null || (+t.slice(0, 2) % 12 === w.h % 12 && (w.h < 13 || +t.slice(0, 2) === w.h) && +t.slice(3) === w.m)) && (!w.part || (w.part === "pm" ? t >= "12" : w.part === "am" ? t < "12" : w.h === null ? partOf(t) === w.part : t >= "12"));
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

  async function turn(st0, text, { me, api, l, ai }) {
    const x = (a, b) => l ? b : a, w = (k) => W[k][l], dept = (k) => (W.depts[k] ?? W.depts.other)[l];
    const clock = (t) => `${(+t.slice(0, 2) + 11) % 12 + 1}:${t.slice(3)}`, time = (t) => l ? `${clock(t)} ${t < "12" ? "AM" : "PM"}` : `${w(partOf(t))} ${clock(t)}`;
    const day = (d) => { const g = Math.round((Date.parse(d) - Date.parse(me.today)) / 864e5); return `${g === 0 ? w("today") : g === 1 ? w("tomorrow") : W.week[l][new Date(d).getUTCDay()]} ${+d.slice(8)}/${+d.slice(5, 7)}`; };
    const hs = me.hospitals.filter((h) => h.doctors.length), said = String(text ?? "").trim().slice(0, 200), s = numbers(said);
    let st = { ...st0, o: [] }, pre = "";
    delete st.last;
    const hosp = () => hs.find((h) => h.id === st.hosp), doc = () => hosp()?.doctors.find((d) => d.id === st.doc);
    const out = (t, o = [], more = {}) => { const say = pre + (more.say ?? t); st.o = o; st.last = [pre + t, say]; return { t: pre + t, o: o.map((a) => a[0]), st, ...more, say }; };
    const HOME = () => [[w("newb"), "book"], [x("డాక్టర్లు, ఫీజు", "Doctors and fees"), "ask", "docs"], [x("మొదటి ఖాళీ సమయం", "Earliest free time"), "early"], ...(live().length ? [[w("t_mine"), "ask", "mine"]] : [])];
    const live = () => { const n = new Date(Date.now() + 330 * 6e4).toISOString(), now = n.slice(0, 10) + n.slice(11, 16); return me.bookings.filter((b) => (b.status === "asked" || b.status === "confirmed") && b.day + b.at >= now).reverse(); };
    const line = (b) => `${b.name}: ${b.doctor}, ${b.hospital}. ${day(b.day)}, ${time(b.at)}. ${w(b.status)}.${b.status === "confirmed" && b.token ? ` ${w("token")} ${b.token}.` : ""}`;
    const about = (d) => `${d.name}, ${dept(d.dept)}, ${w("fee")} ₹${d.fee}`;
    const hours = (d) => `${d.days.length === 7 ? x("ప్రతి రోజు", "every day") : d.days.map((n) => W.week[l][n]).join(", ")}, ${time(d.t1_from)} ${x("నుంచి", "to")} ${time(d.t1_to)}${x(" వరకు", "")}${d.t2_from ? `, ${time(d.t2_from)} ${x("నుంచి", "to")} ${time(d.t2_to)}${x(" వరకు", "")}` : ""}`;
    const reception = (h) => h?.phone ? x(`రిసెప్షన్ నంబర్ ${h.phone}.`, `Reception: ${h.phone}.`) : x("రిసెప్షన్ నంబర్ ఇంకా ఇవ్వలేదు.", "The reception number is not given yet.");
    const clear = () => { st = { o: [] }; };

    // ask for the next missing thing
    async function next() {
      if (!hs.length) { clear(); return out(x("ఇంకా హాస్పిటల్ లేదు.", "There is no hospital yet.")); }
      if (!hosp()) { const c = hs.filter((h) => !st.dept || h.doctors.some((d) => d.dept === st.dept)); if (c.length === 1) st.hosp = c[0].id; else if (!c.length) { pre += x(`${dept(st.dept)} డాక్టర్ ఇక్కడ లేరు.\n`, `There is no doctor here for: ${dept(st.dept)}.\n`); st.dept = null; return next(); } else { st.k = "hosp"; return out(x("ఏ హాస్పిటల్ కావాలి?", "Which hospital?"), c.slice(0, 10).map((h) => [h.name, "hosp", h.id]), { say: x("ఏ హాస్పిటల్? ", "Which hospital? ") + c.slice(0, 3).map((h) => h.name).join(", ") + "." }); } }
      if (st.q) { const q = st.q; st.q = null; return answer(q); }
      if (!doc()) {
        const all = hosp().doctors; let c = st.dept ? all.filter((d) => d.dept === st.dept) : all;
        if (!c.length && hs.some((h) => h.doctors.some((d) => d.dept === st.dept))) { pre += x(`${hosp().name}లో ${dept(st.dept)} డాక్టర్ లేరు. వేరే చోట ఉన్నారు.\n`, `${hosp().name} has no doctor for: ${dept(st.dept)}. Another place has.\n`); st.hosp = null; const a = await next(); return a; }
        if (!c.length) { pre += x(`${hosp().name}లో ${dept(st.dept)} డాక్టర్ లేరు.\n`, `${hosp().name} has no doctor for: ${dept(st.dept)}.\n`); st.dept = null; c = all; }
        if (c.length === 1) { st.doc = c[0].id; pre += about(c[0]) + ".\n"; } else { st.k = "doc"; return out(x("ఏ డాక్టర్ కావాలి?", "Which doctor?") + "\n" + c.slice(0, 10).map((d) => about(d) + ".").join("\n"), c.slice(0, 10).map((d) => [d.name, "doc", d.id]), { say: x("ఏ డాక్టర్? ", "Which doctor? ") + c.slice(0, 3).map((d) => d.name).join(", ") + "." }); }
      }
      if (st.at) { if (st.name) return confirm(); return askName(); }
      const { days } = await api({ do: "slots", doctor: st.doc }), open = days.filter((d) => d.times.length);
      if (!open.length) { const d = doc(); st.doc = st.day = st.want = null; st.k = null; return out(x(`${d.name} దగ్గర ఈ వారం ఖాళీ లేదు. `, `${d.name} has no free time this week. `) + reception(hosp()), HOME()); }
      let f = days.find((d) => d.day === st.day);
      if (!f?.times.length) { if (st.day) pre += f ? why(doc(), f) + "\n" : x("7 రోజుల లోపు మాత్రమే బుక్ చేయవచ్చు.\n", "You can book only within 7 days.\n"); st.day = null; st.k = "day"; return out(x("ఏ రోజు రావాలి?", "Which day?"), open.map((d) => [day(d.day), "day", d.day])); }
      st.k = "at";
      const pick = (c) => c.map((t) => [time(t), "at", t]), some = (c, n = 6) => c.length <= n ? c : Array.from({ length: n }, (_, i) => c[Math.round(i * (c.length - 1) / (n - 1))]);
      if (st.want) {
        const want = st.want, c = f.times.filter((t) => fits(t, want)); st.want = null;
        if (c.length === 1) { st.at = c[0]; return next(); }
        if (c.length) return out(x(`${day(f.day)}, ఏ సమయం?`, `${day(f.day)}, what time?`), pick(some(c)));
        if (want.h !== null) { const aim = want.side ? aimOf(want) : (want.h % 12 + (want.part ? (want.part === "am" ? 0 : 12) : f.times.some((t) => t >= "12") && !f.times.some((t) => +t.slice(0, 2) === want.h % 12) ? 12 : 0)) * 60 + want.m; const c3 = [...f.times].sort((a, b) => Math.abs(mins(a) - aim) - Math.abs(mins(b) - aim)).slice(0, 3).sort(); return out(x("ఆ సమయం ఖాళీ లేదు. దగ్గరలో ఇవి ఉన్నాయి. ఏది కావాలి?", "That time is not free. These are near it. Which one?"), pick(c3), { say: x(`అది ఖాళీ లేదు. ${c3.map(time).join(", ")} ఉన్నాయి.`, `Not free. I have ${c3.map(time).join(", ")}.`) }); }
        pre += x(`${w(want.part === "pm" ? "eve" : want.part)} ఖాళీ లేదు.\n`, `Nothing free then.\n`);
      }
      return out(x(`${day(f.day)}, ఏ సమయం? ${time(f.times[0])} నుంచి ${time(f.times.at(-1))} వరకు ఖాళీలు ఉన్నాయి.`, `${day(f.day)}, what time? There are free times from ${time(f.times[0])} to ${time(f.times.at(-1))}.`), pick(some(f.times)), { say: x(`${day(f.day)}, ఏ సమయం?`, `${day(f.day)}, what time?`) });
    }
    const askName = () => { st.k = "name"; return out(x("పేషెంట్ పేరు చెప్పండి.", "What is the patient's name?"), [...new Set([me.name, ...me.bookings.map((b) => b.name)])].filter(okName).slice(0, 4).map((n) => [n, "name", n])); };
    const confirm = () => { st.k = "ok"; const d = doc(); return out(x(`${st.name} పేరుతో, ${d.name}, ${hosp().name}, ${day(st.day)}, ${time(st.at)}. ఫీజు ₹${d.fee}, హాస్పిటల్‌లో చెల్లించండి. మీ పేరు, ఫోన్ నంబర్ హాస్పిటల్‌కు కనిపిస్తాయి. బుక్ చేయాలా?`, `For ${st.name}: ${d.name}, ${hosp().name}, ${day(st.day)}, ${time(st.at)}. Fee ₹${d.fee}, pay at the hospital. The hospital will see the name and your phone number. Shall I book it?`), [[x("అవును, బుక్ చేయండి", "Yes, book it"), "yes"], [x("పేరు మార్చండి", "Change the name"), "fix", "name"], [x("మార్చాలి", "Change"), "no"]], { say: x(`${st.name}, ${d.name}, ${day(st.day)}, ${time(st.at)}, ఫీజు ₹${d.fee}. బుక్ చేయాలా?`, `${st.name}, ${d.name}, ${day(st.day)}, ${time(st.at)}, fee ₹${d.fee}. Shall I book it?`) }); };
    async function book() {
      try { const r = await api({ do: "book", doctor: st.doc, day: st.day, at: st.at, name: st.name }); me = r.me ?? me; clear(); return out(x("హాస్పిటల్‌కు పంపాను. వాళ్ళు ఖరారు చేసిన తర్వాత టోకెన్ నంబర్ నా బుకింగ్‌లో కనిపిస్తుంది.", "I have sent it to the hospital. After they confirm, the token number shows in My booking."), HOME(), { me: r.me, done: true, say: x("హాస్పిటల్‌కు పంపాను.", "Sent to the hospital.") }); }
      catch (e) {
        if (e.message === "taken") { const t = st.at; st.at = null; st.want = { h: +t.slice(0, 2), m: +t.slice(3), part: null }; return next(); }
        if (e.message === "many") { clear(); return out(w("e_many"), HOME()); }
        if (e.message === "name") { st.name = null; pre = w("e_name") + "\n"; return askName(); }
        throw e;
      }
    }
    // whoever may be asked about now: the chosen doctor, the chosen department, or everyone
    const who = () => { const all = hs.flatMap((h) => h.doctors.map((d) => ({ h, d }))).filter((c) => !hosp() || c.h.id === st.hosp); const a = doc() ? all.filter((c) => c.d.id === st.doc) : st.dept ? all.filter((c) => c.d.dept === st.dept) : all; return (a.length ? a : all).slice(0, 8); };
    const withDays = () => Promise.all(who().map(async (c) => ({ ...c, days: (await api({ do: "slots", doctor: c.d.id })).days })));
    // the first free time, of any doctor asked about
    async function early() {
      if (!hs.length) return next();
      const list = await withDays(), want = st.want, find = (day, w) => list.flatMap((c) => c.days.filter((f) => !day || f.day === day).flatMap((f) => f.times.filter((t) => !w || fits(t, w)).slice(0, 1).map((t) => ({ ...c, day: f.day, t })))).sort((a, b) => (a.day + a.t).localeCompare(b.day + b.t))[0];
      const b = find(st.day, want) ?? find(st.day) ?? find(); st.want = null; st.k ||= "start";
      if (!b) { clear(); return out(x("ఈ వారం ఖాళీ లేదు. ", "Nothing is free this week. ") + reception(hosp() ?? hs[0]), HOME()); }
      st.hosp = b.h.id; st.doc = b.d.id; st.day = b.day; st.at = b.t;
      pre += x(`మొదటి ఖాళీ: ${b.d.name}, ${day(b.day)}, ${time(b.t)}.\n`, `First free time: ${b.d.name}, ${day(b.day)}, ${time(b.t)}.\n`);
      return next();
    }
    // why a doctor cannot be booked on a day, in words
    const on = (d) => { const g = Math.round((Date.parse(d) - Date.parse(me.today)) / 864e5); return g === 0 ? w("today") : g === 1 ? w("tomorrow") : `${+d.slice(8)}/${+d.slice(5, 7)}`; };
    function why(d, f) {
      const wd = new Date(f.day).getUTCDay(), now = new Date(Date.now() + 330 * 6e4).toISOString().slice(11, 16), end = d.t2_to ?? d.t1_to;
      if (!d.days.includes(wd)) return x(`లేదు, ${on(f.day)} ${W.full[0][wd]}. ${d.name} ${W.full[0][wd]} ఉండరు.`, `No. ${on(f.day)} is ${W.full[1][wd]}, and ${d.name} does not come on ${W.full[1][wd]}s.`);
      if (f.off) return x(`లేదు, ${d.name} ${on(f.day)} సెలవులో ఉన్నారు.`, `No, ${d.name} is on leave ${on(f.day).toLowerCase()}.`);
      if (f.day === me.today && now >= end) return x(`లేదు, ${d.name} ఈరోజు సమయం ${time(end)}కి అయిపోయింది.`, `No, ${d.name} finished today at ${time(end)}.`);
      return x(`${d.name} ${on(f.day)} వస్తారు, కానీ బుకింగ్ ఖాళీలు అయిపోయాయి.`, `${d.name} comes ${on(f.day).toLowerCase()}, but there is no free time left to book.`);
    }
    // a question the rules do not know goes to the AI, with the hospitals' saved facts, if it is switched on for this person
    async function think(miss) {
      if (!ai) return miss();
      const r = await api({ do: "ask", q: said, l, doctor: st.doc ?? null, day: st.day ?? null }).catch(() => null);
      if (!r?.answer) return miss();
      const c = hs.flatMap((h) => h.doctors).find((d) => d.id === r.doctor);
      if (st.k && st.k !== "start") { pre = r.answer + "\n"; return st.k === "which" ? which() : again(); }
      if (c && r.day) { st.k = "sug"; st.sug = [c.id, r.day]; return out(r.answer, [[x("బుక్ చేయండి", "Book"), "sug"], [w("no"), "drop"]]); }
      st.k = null; return out(r.answer, HOME());
    }
    // who is free on one day
    async function free() {
      const all = (await withDays()).map((c) => ({ ...c, f: c.days.find((y) => y.day === st.day) })), list = all.filter((c) => c.f?.times.length);
      if (!list.length) {
        const off = all.filter((c) => c.f), wd = new Date(st.day).getUTCDay();
        if (!off.length) pre += x("7 రోజుల లోపు మాత్రమే చెప్పగలను.\n", "I can tell only for the next 7 days.\n");
        else if (off.length > 1 && off.every((c) => !c.d.days.includes(wd))) pre += x(`లేదు, ${on(st.day)} ${W.full[0][wd]}. డాక్టర్లు ఉండరు.\n`, `No. ${on(st.day)} is ${W.full[1][wd]}, the doctors are not there.\n`);
        else pre += off.map((c) => why(c.d, c.f)).join("\n") + "\n";
        const b = all.flatMap((c) => c.days.filter((y) => y.times.length && y.day > st.day).slice(0, 1).map((y) => ({ c, y }))).sort((a, z) => (a.y.day + a.y.times[0]).localeCompare(z.y.day + z.y.times[0]))[0];
        st.want = null; if (!b) { clear(); return out(reception(hs[0]), HOME()); }
        st.k = "sug"; st.sug = [b.c.d.id, b.y.day]; st.day = null;
        return out(x(`${b.c.d.name} ${day(b.y.day)}, ${time(b.y.times[0])} నుంచి ఉంటారు. బుక్ చేయాలా?`, `${b.c.d.name} is there ${day(b.y.day).replace("Tom", "tom")}, from ${time(b.y.times[0])}. Shall I book?`), [[w("yes"), "sug"], [w("no"), "drop"]]);
      }
      if (list.length === 1) { st.hosp = list[0].h.id; st.doc = list[0].d.id; pre += x(`అవును, ${list[0].d.name} ఉంటారు.\n`, `Yes, ${list[0].d.name} is there.\n`); return next(); }
      st.k = "doc"; return out(x(`అవును, ${day(st.day)} డాక్టర్లు ఉంటారు:\n`, `Yes, doctors are there ${day(st.day)}:\n`) + list.map((c) => `${c.d.name}, ${dept(c.d.dept)}: ${time(c.f.times[0])} ${x("నుంచి", "to")} ${time(c.f.times.at(-1))}${x(" వరకు", "")}.`).join("\n") + "\n" + x("ఎవరిని బుక్ చేయాలి?", "Whom shall I book?"), list.map((c) => [c.d.name, "doc", c.d.id]), { say: x("అవును, ", "Yes, ") + list.slice(0, 3).map((c) => c.d.name).join(", ") + x(" ఉంటారు. ఎవరిని బుక్ చేయాలి?", ". Whom shall I book?") });
    }
    const help = () => x("డాక్టర్‌ను బుక్ చేయవచ్చు, రద్దు చేయవచ్చు. డాక్టర్లు, ఫీజు, సమయాలు, ఖాళీలు, చిరునామా అడగవచ్చు. ఇలా చెప్పండి: \"రేపు సాయంత్రం పిల్లల డాక్టర్\".", "You can book or cancel a doctor, and ask about doctors, fees, timings, free times and the address. Say it like: \"children's doctor tomorrow evening\".");
    // answer a question from saved facts, then go back to where the booking was
    async function answer(q) {
      let t;
      let brief; if (q === "mine") { const b = live(); brief = b.length > 1 ? x(`${b.length} బుకింగ్‌లు ఉన్నాయి. `, `You have ${b.length} bookings. `) + b.map((y) => `${y.name}, ${day(y.day)} ${time(y.at)}.`).join(" ") : undefined; t = b.length ? b.map(line).join("\n") : w("none") + "."; }
      else if (q === "pay") t = x("ఫీజు హాస్పిటల్‌లో చెల్లించండి. ఇక్కడ ఏమీ చెల్లించనవసరం లేదు. UPI, కార్డ్ తీసుకుంటారా అనేది రిసెప్షన్‌ను అడగండి.", "You pay the fee at the hospital, nothing here. Please ask the reception if they take UPI or card.");
      else if (q === "hosps") t = hs.map((h) => h.name + (h.place ? `, ${h.place}` : "") + ".").join("\n");
      else if (q === "help") t = help();
      else {
        if (!hosp()) { if (hs.length === 1) st.hosp = hs[0].id; else { st.q = q; return next(); } }
        const h = hosp(), d = doc(), of = d ? [d] : st.dept && h.doctors.some((y) => y.dept === st.dept) ? h.doctors.filter((y) => y.dept === st.dept) : h.doctors;
        t = q === "fee" ? of.map((y) => `${y.name}: ${w("fee")} ₹${y.fee}.`).join("\n") : q === "docs" ? `${h.name}:\n` + h.doctors.map((y) => about(y) + ".").join("\n") : q === "times" ? of.map((y) => `${y.name}: ${hours(y)}.`).join("\n")
          : q === "where" ? (h.place ? `${h.name}, ${h.place}. ` : x("చిరునామా ఇంకా ఇవ్వలేదు. ", "The address is not given yet. ")) + reception(h) : q === "phone" ? reception(h) : x("ఆ వివరం నా దగ్గర లేదు. ", "I do not have that. ") + reception(h);
      }
      if (st.k && !["hosp", "cancel", "cancelok"].includes(st.k)) { pre += t + "\n"; return again(); }
      st.k = null; return out(t, q === "mine" && live().length ? [[w("cancel"), "cancel"], [w("newb"), "book"]] : HOME(), { say: brief });
    }
    const again = () => st.k === "name" ? askName() : st.k === "ok" || st.k === "which" ? confirm() : next();
    const which = () => { st.k = "which"; return out(x("ఏది మార్చాలి?", "What should I change?"), [[x("డాక్టర్", "Doctor"), "fix", "doc"], [x("రోజు", "Day"), "fix", "day"], [x("సమయం", "Time"), "fix", "at"], [x("పేరు", "Name"), "fix", "name"], [x("బుకింగ్ వద్దు", "Do not book"), "drop"]]); };
    const drop = () => { clear(); return out(x("సరే, బుక్ చేయలేదు.", "Okay, I did not book anything."), HOME()); };
    const cancel = () => { const b = live(); if (!b.length) { clear(); return out(w("none") + ".", HOME()); } if (b.length === 1) { st.id = b[0].id; st.k = "cancelok"; return out(line(b[0]) + "\n" + w("sure"), [[w("yes"), "yes"], [w("no"), "no"]]); } st.k = "cancel"; return out(x("ఏది రద్దు చేయాలి?", "Which one should I cancel?"), b.map((y) => [`${y.name}, ${day(y.day)}, ${time(y.at)}`, "cid", y.id])); };
    const DO = {
      book: () => { st.k ||= "start"; return next(); }, ask: (v) => answer(v), hosp: (v) => { st.hosp = v; return st.q ? next() : next(); }, doc: (v) => { st.doc = v; st.hosp = hs.find((h) => h.doctors.some((y) => y.id === v))?.id ?? st.hosp; return next(); }, early, sug: () => { const [a, b] = st.sug; delete st.sug; st.at = null; st.k = "start"; DO.hospOf(a); st.doc = a; st.day = b; return next(); }, hospOf: (v) => { st.hosp = hs.find((h) => h.doctors.some((y) => y.id === v))?.id ?? null; },
      day: (v) => { st.day = v; st.at = null; return next(); }, at: (v) => { st.at = v; return next(); }, name: (v) => { st.name = v; return confirm(); }, drop, cancel, cid: (v) => { const b = live().find((y) => y.id === v); if (!b) return cancel(); st.id = v; st.k = "cancelok"; return out(line(b) + "\n" + w("sure"), [[w("yes"), "yes"], [w("no"), "no"]]); },
      fix: (v) => { if (v === "name") return askName(); if (v === "doc") { st.doc = st.dept = null; st.day = st.at = null; } if (v === "day") st.day = st.at = null; if (v === "at") st.at = null; return next(); },
      yes: async () => { if (st.k === "cancelok") { const r = await api({ do: "cancel", id: st.id }).catch((e) => { if (e.message === "missing") return {}; throw e; }); me = r.me ?? me; clear(); return out(w("cancelled") + ".", HOME(), { me: r.me }); } return book(); },
      no: () => { if (st.k === "cancelok") { clear(); return out(x("సరే, రద్దు చేయలేదు.", "Okay, I did not cancel it."), HOME()); } return which(); },
    };

    if (!said) { clear(); return out(x("నమస్తే. డాక్టర్‌ను బుక్ చేయాలా, లేదా హాస్పిటల్ గురించి అడగాలా? మాట్లాడండి.", "Namaste. Do you want to book a doctor, or ask about the hospital? Please speak."), HOME(), { say: x("నమస్తే. ఏం కావాలి?", "Namaste. What do you need?") }); }
    if (SELF.test(said)) { clear(); return out(x("మీరు ఒంటరిగా లేరు. ఇప్పుడే 14416 కి కాల్ చేయండి. ఇది టెలి మానస్, ఉచితం, 24 గంటలు. వెంటనే ప్రమాదం ఉంటే 108 కి కాల్ చేయండి.", "You are not alone. Please call 14416 now. It is Tele MANAS, free, 24 hours. If you are in danger right now, call 108."), [], { urgent: "14416" }); }
    const tap = (st0.o ?? []).find((a) => a[0].toLowerCase() === said.toLowerCase().replace(/[.!]$/, ""));
    if (tap) return DO[tap[1]](tap[2]);
    if (EMERG.test(said)) { const h = hosp(); clear(); return out(x("ఇది అత్యవసరం కావచ్చు. వెంటనే 108 కి కాల్ చేయండి.", "This may be an emergency. Call 108 now.") + (h?.phone ? " " + reception(h) : ""), [], { urgent: "108" }); }
    if (AGAIN.test(said) && st0.last) { st = st0; return { t: st0.last[0], say: st0.last[1], o: (st0.o ?? []).map((a) => a[0]), st }; }
    const plain = said.replace(/[.!?]+$/, "");
    if (HELLO.test(plain)) return st.k ? again() : (clear(), out(x("నమస్తే. ఏం కావాలి?", "Namaste. What do you need?"), HOME()));
    if (THANKS.test(plain) && !["ok", "cancelok"].includes(st.k)) { clear(); return out(x("సరే, ధన్యవాదాలు.", "You are welcome."), HOME(), { end: true }); }
    const num = EARLY.test(said) ? -1 : said.split(/\s+/).length < 4 ? ORD.findIndex((r) => said.replace(/[.!]/g, "").split(/\s+/).some((y) => r.test(y))) : -1;
    if (num >= 0 && ["hosp", "doc", "cancel", "ok", "cancelok", "which"].includes(st.k) && st0.o?.[num]) return DO[st0.o[num][1]](st0.o[num][2]);
    const fix = st.k && !st.k.startsWith("cancel") && FIX.find((a) => a[1].test(said))?.[0];
    if (fix && (st.doc || fix === "doc") && !/\d/.test(s) && !dayIn(s, me.today)[0]) return DO.fix(fix);
    if (!st.k && MOVE.test(said)) return out(live().length ? x("సమయం మార్చాలంటే, పాత బుకింగ్ రద్దు చేసి మళ్ళీ బుక్ చేయండి.", "To change it, cancel the old booking and book again.") : w("none") + ".", live().length ? [[w("cancel"), "cancel"], [w("newb"), "book"]] : HOME());
    if (st.k === "sug" && YES.test(said) && !dayIn(s, me.today)[0]) return DO.sug();
    if (st.k === "ok" || st.k === "cancelok") { if (NO.test(said) && !/\d/.test(s)) return DO.no(); if (YES.test(said)) return DO.yes(); }
    if (CANCEL.test(said)) return st.k && !st.k.startsWith("cancel") && !ASK.mine.test(said) ? drop() : (clear(), cancel());
    if (NO.test(said) && st.k && st.k !== "name") return /^(change|wrong|మార్చ|తప్పు)/i.test(said) && !st.k.startsWith("cancel") ? which() : drop();
    if (MED.test(said)) { pre = x("మందుల గురించి నేను చెప్పలేను. డాక్టర్‌ను అడగండి.\n", "I cannot advise on medicines. Please ask the doctor.\n"); return st.k ? again() : out("", HOME()); }
    const isName = /^(my name is|the name is|patient'?s? name is|name is|(నా|పేషెంట్) పేరు) *(?=\S)/i.test(said) && (st.k === "ok" || st.k === "which");
    const q = HELP.test(plain) ? "help" : ["hosps", ...Object.keys(ASK)].find((k) => ASK[k].test(said));
    if ((isName || (st.k === "name" && !/\d/.test(s))) && !(q && /\?\s*$|ఎంత|ఎక్కడ|ఎప్పుడు|ఫీజు|\b(fees?|where|when|how)\b/i.test(said))) {
      const n = YES.test(said) && okName(me.name) ? me.name : said.replace(/^(my name is|the name is|patient'?s? name is|name is|i am|it is|(నా|పేషెంట్|అతని|ఆమె|వారి|అమ్మ|నాన్న|బాబు|పాప|మా \S+) పేరు|పేరు)\s*/i, "").replace(/\s*(అండి|పేరుతో|అని)$/, "").replace(/[.,!?]+$/, "").trim();
      if (okName(n)) { st.name = n; return confirm(); }
      if (st.k !== "name" || !TALKING.test(n)) { pre = x("పేరు సరిగ్గా వినిపించలేదు. పేరు మాత్రమే చెప్పండి.\n", "I did not hear the name properly. Please say only the name.\n"); return st.k === "name" ? askName() : again(); }
    }

    // fill in whatever was said: hospital, doctor, department, day, time
    let hit = false;
    const [d, rest] = dayIn(s, me.today), side = sideIn(d ? rest : s), t = timeIn(d ? rest : s, side || ["at", "ok", "name"].includes(st.k));
    if (side && t && t.h !== null) t.side = side[1];
    const nm = /(?:^|\s)(\S{2,40}) (?:పేరుతో|పేరు మీద|పేరున)|\b(?:in the name of|(?:patient )?name is) ([\p{L} .]{2,40})$/iu.exec(plain), said1 = (nm?.[1] ?? nm?.[2] ?? "").trim(); if (okName(said1) && !/^(నా|మా)$/.test(said1)) st.name = said1;
    const nh = hs.length > 1 ? named(said, hs) : []; if (nh.length === 1 && nh[0].id !== st.hosp) { st.hosp = nh[0].id; st.doc = st.at = null; hit = true; }
    const pool = hosp() && !nh.length ? hosp().doctors : hosp()?.doctors ?? hs.flatMap((h) => h.doctors), nd = named(said, pool);
    if (nd.length === 1) { if (nd[0].id !== st.doc) { st.doc = nd[0].id; st.at = null; } st.hosp = hs.find((h) => h.doctors.some((y) => y.id === st.doc)).id; hit = true; }
    const dp = Object.keys(DEPT).find((k) => DEPT[k].test(said)); if (dp && nd.length !== 1) { st.dept = dp; if (doc() && doc().dept !== dp) st.doc = st.at = null; hit = true; }
    const sick = SYMPTOM.test(said); if (sick) pre = x("ఆరోగ్య సలహా నేను ఇవ్వలేను. డాక్టర్‌ను కలవండి.\n", "I cannot give health advice. Please see a doctor.\n");
    const free1 = FREE.test(said);
    if (EARLY.test(said)) { if (d) st.day = d; else if (!["at", "ok", "name"].includes(st.k)) st.day = null; st.at = null; st.want = t; return early(); }
    if (free1 && (d || !q) && !["ok", "name"].includes(st.k)) { st.day = d ?? st.day ?? me.today; st.at = null; st.want = t; return free(); }
    if (q && !(d && (BOOK.test(said) || free1))) return answer(q);
    if (free1) hit = true;
    if (d) { if (d !== st.day) st.at = null; st.day = d; hit = true; }
    if (t && (t.h !== null || t.part)) { st.at = null; st.want = t; hit = true; }
    if (hit || sick || BOOK.test(said)) { st.k ||= "start"; return next(); }
    if (st.k && st.k !== "start") return think(() => { pre = x("అర్థం కాలేదు. ", "I did not understand. "); return st.k === "which" ? which() : st.k.startsWith("cancel") ? cancel() : again(); });
    return think(() => { st.k = null; const h = hosp() ?? (hs.length === 1 ? hs[0] : null);
    return out(x("ఆ వివరం నా దగ్గర లేదు. ", "I do not have that. ") + (h ? reception(h) + " " : "") + x("డాక్టర్ బుకింగ్, ఫీజు, సమయాల గురించి అడగవచ్చు.", "You can ask about booking a doctor, fees and timings."), HOME()); });
  }
  (typeof window === "undefined" ? globalThis : window).HB_TALK = { okName,
    // of the phone's guesses at what was said, the first one that means something here
    best(list, me) { const ds = me.hospitals.flatMap((h) => [h, ...h.doctors]), t = (v) => { const s = numbers(v); return EMERG.test(v) || SELF.test(v) || YES.test(v) || NO.test(v) || BOOK.test(v) || CANCEL.test(v) || EARLY.test(v) || FREE.test(v) || Object.values(ASK).some((r) => r.test(v)) || Object.values(DEPT).some((r) => r.test(v)) || dayIn(s, me.today)[0] || timeIn(s) || named(v, ds).length; }; return list.find(t) ?? list[0]; },
    turn, numbers, dayIn, timeIn, sound };
})();
