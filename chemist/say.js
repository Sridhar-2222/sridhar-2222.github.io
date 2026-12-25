/* Telugu, Hindi and Urdu words, typed or spoken, made into the English the rules read (owner, 22 Dec 2026, 3:31 PM: the whole app in Telugu, English and Hindi).
   "డోలో 650 పది స్ట్రిప్స్" and "डोलो 650 दस पत्ते" become "Dolo 650 ten strips". Medicine names stay in English, as on the strip.
   Say.en(text): everything. Say.nums(text): only numbers and rupees, names left as he wrote them. Word lists by Claude; the Hindi and Urdu are not yet checked by a reader of them. */
(function (root) {
  'use strict';
  const INDIC = /[\u0900-\u097F\u0C00-\u0C7F\u0620-\u06FF]/, indic = s => INDIC.test(s || '');
  const flat = s => String(s == null ? '' : s).normalize('NFC').replace(/[\u200B-\u200D]/g, '').replace(/[\u0966-\u096F]/g, c => String(c.charCodeAt(0) - 0x966)).replace(/[\u0C66-\u0C6F]/g, c => String(c.charCodeAt(0) - 0xC66)).replace(/[\u06F0-\u06F9\u0660-\u0669]/g, c => String(c.charCodeAt(0) & 15)).replace(/[\u064B-\u0652\u0670]/g, '').replace(/[\u064A\u0649]/g, 'ی').replace(/\u0643/g, 'ک').replace(/[\u0647\u06C2]/g, 'ہ').replace(/\u0901/g, '\u0902').replace(/\u093C/g, '').replace(/[\u0958-\u095F]/g, c => 'कखगजडढफय'[c.charCodeAt(0) - 0x958]);
  const make = (o, to) => Object.entries(to).forEach(([en, l]) => l.split(' ').forEach(w => o.set(flat(w).replace(/_/g, ' '), en)));
  /* numbers */
  const NUM = new Map();
  make(NUM, { zero: 'సున్నా', one: 'ఒకటి ఒక', two: 'రెండు', three: 'మూడు', four: 'నాలుగు', five: 'ఐదు అయిదు', six: 'ఆరు', seven: 'ఏడు', eight: 'ఎనిమిది', nine: 'తొమ్మిది', ten: 'పది', eleven: 'పదకొండు', twelve: 'పన్నెండు పండ్రెండు', thirteen: 'పదమూడు', fourteen: 'పద్నాలుగు', fifteen: 'పదిహేను పదహైదు', sixteen: 'పదహారు', seventeen: 'పదిహేడు', eighteen: 'పద్దెనిమిది', nineteen: 'పంతొమ్మిది', twenty: 'ఇరవై', thirty: 'ముప్పై ముప్ఫై', forty: 'నలభై', fifty: 'యాభై', sixty: 'అరవై', seventy: 'డెబ్బై', eighty: 'ఎనభై', ninety: 'తొంభై', hundred: 'వంద వందలు వందల నూరు నూట सौ', thousand: 'వెయ్యి వేలు వేల हजार' });
  ('शून्य एक दो तीन चार पांच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस चालीस इकतालीस बयालीस तैंतालीस चवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास पचास इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ साठ इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उनासी अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी नब्बे इक्यानवे बानवे तिरानवे चौरानवे पचानवे छियानवे सत्तानवे अट्ठानवे निन्यानवे').split(' ').forEach((w, i) => NUM.set(flat(w), String(i)));
  ('صفر ایک دو تین چار پانچ چھ سات آٹھ نو دس گیارہ بارہ تیرہ چودہ پندرہ سولہ سترہ اٹھارہ انیس بیس اکیس بائیس تیئس چوبیس پچیس چھبیس ستائیس اٹھائیس انتیس تیس اکتیس بتیس تینتیس چونتیس پینتیس چھتیس سینتیس اڑتیس انتالیس چالیس اکتالیس بیالیس تینتالیس چوالیس پینتالیس چھیالیس سینتالیس اڑتالیس انچاس پچاس اکیاون باون ترپن چون پچپن چھپن ستاون اٹھاون انسٹھ ساٹھ اکسٹھ باسٹھ ترسٹھ چونسٹھ پینسٹھ چھیاسٹھ سڑسٹھ اڑسٹھ انہتر ستر اکہتر بہتر تہتر چوہتر پچہتر چھہتر ستتر اٹھہتر اناسی اسی اکیاسی بیاسی تراسی چوراسی پچاسی چھیاسی ستاسی اٹھاسی نواسی نوے اکیانوے بانوے ترانوے چورانوے پچانوے چھیانوے ستانوے اٹھانوے ننانوے').split(' ').forEach((w, i) => NUM.set(flat(w), String(i)));
  [['سو', 'hundred'], ['ہزار', 'thousand'], ['چھے', '6']].forEach(([w, i]) => NUM.set(flat(w), i));
  [['छः', 6], ['छ', 6], ['पाँच', 5], ['पन्द्रह', 15]].forEach(([w, i]) => NUM.set(flat(w), String(i)));
  /* words of the trade */
  const WORD = new Map();
  make(WORD, {
    strips: 'స్ట్రిప్ స్ట్రిప్స్ స్ట్రిప్‌లు స్ట్రిప్పులు స్ట్రిప్లు పట్టీ పట్టీలు पत्ता पत्ते पत्तों स्ट्रिप स्ट्रिप्स پتا پتہ پتے پتوں اسٹرپ سٹرپ اسٹرپس', packs: 'ప్యాక్ ప్యాక్స్ ప్యాక్‌లు ప్యాకులు ప్యాకెట్ ప్యాకెట్లు ప్యాకెట్స్ पैक पैकेट पैक्स پیک پیکٹ', boxes: 'డబ్బా డబ్బాలు బాక్స్ బాక్సులు డబ్బాలు डिब्बा डिब्बे बॉक्स ڈبہ ڈبا ڈبے باکس', bottles: 'సీసా సీసాలు బాటిల్ బాటిల్స్ బాటిళ్లు शीशी शीशियां बोतल बोतलें شیشی شیشیاں بوتل بوتلیں', tubes: 'ట్యూబ్ ట్యూబులు ట్యూబ్‌లు ట్యూబ్స్ ट्यूब ٹیوب', tablets: 'మాత్ర మాత్రలు టాబ్లెట్ టాబ్లెట్స్ టాబ్లెట్లు ట్యాబ్లెట్ ట్యాబ్లెట్లు ట్యాబ్లెట్స్ బిళ్ళలు బిళ్లలు గోళీలు गोली गोलियां गोलियों टैबलेट टेबलेट टैबलेट्स گولی گولیاں گولیوں ٹیبلٹ ٹیبلیٹ ٹیبلٹس', capsules: 'క్యాప్సూల్ క్యాప్సూల్స్ క్యాప్సూళ్లు कैप्सूल کیپسول',
    percent: 'శాతం పర్సెంట్ ప్రతిశతం प्रतिशत परसेंट फीसदी फ़ीसदी فیصد پرسنٹ', discount: 'తగ్గింపు డిస్కౌంట్ డిస్కౌంటు छूट डिस्काउंट رعایت ڈسکاؤنٹ',
    exp: 'గడువు ఎక్స్‌పైరీ ఎక్స్పైరీ ఎక్స్‌పైరి ఎక్స్‌పీ एक्सपायरी एक्सपाइरी एक्सपायर एक्सपी ایکسپائری ایکسپائر', mrp: 'ధర ఎమ్మార్పీ ఎంఆర్‌పీ ఎంఆర్పి ఎంఆర్‌పి कीमत दाम एमआरपी قیمت دام', batch: 'బ్యాచ్ బాచ్ बैच بیچ', rate: 'రేటు రేట్ भाव रेट ریٹ بھاؤ', free: 'ఫ్రీ ఉచితం ఉచితంగా फ्री मुफ्त فری مفت', rs: 'రూపాయలు రూపాయల రూపాయి రూ रुपये रुपए रुपया रुपयों रु روپے روپیہ روپیے روپئے', and: 'మరియు ఇంకా और اور', of: 'చొప్పున', mg: 'ఎంజి ఎంజీ మిల్లీగ్రాములు मिलीग्राम एमजी ملی گرام ملیگرام', ml: 'ఎంఎల్ ఎమ్ఎల్ एमएल', syrup: 'సిరప్ सिरप शरबत سیرپ شربت', injection: 'ఇంజెక్షన్ ఇంజెక్షన్లు इंजेक्शन انجکشن انجیکشن', cream: 'క్రీమ్ क्रीम کریم', drops: 'చుక్కలు డ్రాప్స్ बूंदें ड्रॉप्स قطرے ڈراپس', number: 'నంబర్ నెంబర్ नंबर نمبر',
    jan: 'జనవరి जनवरी جنوری', feb: 'ఫిబ్రవరి फरवरी فروری', mar: 'మార్చి मार्च مارچ', apr: 'ఏప్రిల్ अप्रैल اپریل', may: 'మే मई مئی', jun: 'జూన్ जून جون', jul: 'జూలై जुलाई جولائی', aug: 'ఆగస్టు ఆగస్ట్ अगस्त اگست', sep: 'సెప్టెంబర్ सितंबर ستمبر', oct: 'అక్టోబర్ अक्टूबर اکتوبر', nov: 'నవంబర్ नवंबर نومبر', dec: 'డిసెంబర్ दिसंबर دسمبر'
  });
  /* letters after a name: Pan D, Ascoril LS */
  const LETTER = new Map();
  make(LETTER, { A: 'ఎ ఏ ए اے', B: 'బి బీ बी بی', C: 'సి సీ सी سی', D: 'డి డీ डी ڈی', E: 'ఇ ఈ ई ای', F: 'ఎఫ్ एफ ایف', G: 'జి జీ जी جی', H: 'హెచ్ एच ایچ', K: 'కె కే के', L: 'ఎల్ एल ایل', M: 'ఎం ఎమ్ एम ایم', N: 'ఎన్ एन این', O: 'ఓ ओ او', P: 'పి పీ पी پی', R: 'ఆర్ आर آر', S: 'ఎస్ एस ایس', T: 'టి టీ टी ٹی', V: 'వి వీ वी وی', X: 'ఎక్స్ एक्स ایکس', Z: 'జెడ్ जेड', CV: 'సివి సీవీ सीवी', LS: 'ఎల్ఎస్ एलएस', SP: 'ఎస్పి ఎస్పీ एसपी', SR: 'ఎస్ఆర్ एसआर', DSR: 'డిఎస్ఆర్ డీఎస్ఆర్ डीएसआर', AM: 'ఎఎం ఏఎం एएम', MF: 'ఎంఎఫ్ एमएफ', LC: 'ఎల్సి ఎల్‌సి एलसी', Plus: 'ప్లస్ प्लस پلس', Forte: 'ఫోర్ట్ ఫోర్టే फोर्ट فورٹ', Gold: 'గోల్డ్ गोल्ड گولڈ' });

  /* ---- a word in Telugu or Hindi letters, as it sounds ---- */
  const CONS = { 0x15: 'k', 0x16: 'kh', 0x17: 'g', 0x18: 'gh', 0x19: 'n', 0x1A: 'ch', 0x1B: 'ch', 0x1C: 'j', 0x1D: 'jh', 0x1E: 'n', 0x1F: 't', 0x20: 'th', 0x21: 'd', 0x22: 'dh', 0x23: 'n', 0x24: 't', 0x25: 'th', 0x26: 'd', 0x27: 'dh', 0x28: 'n', 0x29: 'n', 0x2A: 'p', 0x2B: 'f', 0x2C: 'b', 0x2D: 'bh', 0x2E: 'm', 0x2F: 'y', 0x30: 'r', 0x31: 'r', 0x32: 'l', 0x33: 'l', 0x35: 'v', 0x36: 'sh', 0x37: 'sh', 0x38: 's', 0x39: 'h' };
  const VOW = { 0x05: 'a', 0x06: 'a', 0x07: 'i', 0x08: 'i', 0x09: 'u', 0x0A: 'u', 0x0B: 'ru', 0x0D: 'e', 0x0E: 'e', 0x0F: 'e', 0x10: 'e', 0x11: 'o', 0x12: 'o', 0x13: 'o', 0x14: 'au' }, SIGN = { 0x3E: 'a', 0x3F: 'i', 0x40: 'i', 0x41: 'u', 0x42: 'u', 0x43: 'ru', 0x45: 'e', 0x46: 'e', 0x47: 'e', 0x48: 'e', 0x49: 'o', 0x4A: 'o', 0x4B: 'o', 0x4C: 'au' };
  const URDU = { 'ا': 'a', 'آ': 'a', 'ب': 'b', 'پ': 'p', 'ت': 't', 'ٹ': 't', 'ث': 's', 'ج': 'j', 'چ': 'ch', 'ح': 'h', 'خ': 'kh', 'د': 'd', 'ڈ': 'd', 'ذ': 'z', 'ر': 'r', 'ڑ': 'r', 'ز': 'z', 'ژ': 'z', 'س': 's', 'ش': 'sh', 'ص': 's', 'ض': 'z', 'ط': 't', 'ظ': 'z', 'ع': 'a', 'غ': 'g', 'ف': 'f', 'ق': 'k', 'ک': 'k', 'گ': 'g', 'ل': 'l', 'م': 'm', 'ن': 'n', 'ں': 'n', 'و': 'o', 'ہ': 'h', 'ھ': 'h', 'ء': '', 'ئ': 'i', 'ی': 'i', 'ے': 'e', 'ؤ': 'o' };
  function sound(w) {
    if (/[\u0620-\u06FF]/.test(w)) return [...w.replace(/ووو/g, 'vov').replace(/^وو/, 'vo')].map((c, i) => (c === 'و' && (i === 0 || (w[i + 1] && /[اےیو]/.test(w[i + 1]))) ? 'v' : c in URDU ? URDU[c] : c.toLowerCase())).join('');
    let o = ''; const s = [...w];
    for (let i = 0; i < s.length; i++) {
      const c = s[i].charCodeAt(0); if (!INDIC.test(s[i])) { o += s[i].toLowerCase(); continue; }
      const te = c >= 0xC00, k = c - (te ? 0xC00 : 0x900), nx = i + 1 < s.length && INDIC.test(s[i + 1]) ? s[i + 1].charCodeAt(0) & 0x7F : -1;
      if (k === 0x02) o += /[\u0C2A-\u0C2E\u092A-\u092E]/.test(s[i + 1] || '') || i === s.length - 1 ? 'm' : 'n';
      else if (k === 0x10 || k === 0x48) o += te ? 'ai' : 'a'; /* पैन is pan */ else if (VOW[k]) o += VOW[k]; else if (SIGN[k]) o += SIGN[k];
      else if (CONS[k]) { o += CONS[k]; if (nx < 0 || !(SIGN[nx] || nx === 0x4D)) { if (te || (nx >= 0)) o += 'a'; } } /* Hindi drops the last "a" */
    }
    return o;
  }
  /* what stays of a name when only its sound counts: Azithral and ajitral, Crocin and krosin are the same */
  const core = w => w.toLowerCase().replace(/[^a-z]/g, '').replace(/ph/g, 'f').replace(/x/g, 'ks').replace(/ck|q/g, 'k').replace(/tch|ch/g, 'C').replace(/sh/g, 's').replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k').replace(/C/g, 'c').replace(/([kgtdbj])h/g, '$1').replace(/z/g, 'j').replace(/w/g, 'v').replace(/(.)\1+/g, '$1');
  const bones = c => (/^[aeiouy]/.test(c) ? 'a' : '') + c.replace(/[aeiouyh]/g, '').replace(/m(?=[^aeiou])/g, 'n');
  const far = (a, b) => { const r = Array.from({ length: b.length + 1 }, (x, i) => i); for (let i = 1; i <= a.length; i++) { let p = r[0]; r[0] = i; for (let j = 1; j <= b.length; j++) { const t = r[j]; r[j] = Math.min(r[j] + 1, r[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : /[aeiouy]/.test(a[i - 1]) && /[aeiouy]/.test(b[j - 1]) ? 0.5 : 1)); p = t; } } return r[b.length]; };
  let book = null, from = null;
  function index() { const M = root.MEDS || Say.meds; if (!M || from === M) return book; from = M; book = new Map(); const seen = new Set(); M.b.forEach(b => { const w = b[0].split(/[\s\-\/(]/)[0], k = w.toLowerCase(); if (k.length < 3 || seen.has(k) || !/^[a-z]+\d*$/i.test(w)) return; seen.add(k); const c = core(w), z = bones(c); if (!book.has(z)) book.set(z, []); book.get(z).push([w, c]); }); return book; }
  function brand(w) {
    const c = core(sound(w)), z = bones(c), own = root.Stock ? [...new Set(root.Stock.list().map(x => x.name.split(/[\s\-\/(]/)[0]))].map(x => [x, core(x), 1]).filter(x => bones(x[1]) === z) : [], l = own.concat((index() && book.get(z)) || []);
    if (c.length < 3 || !l.length) return ''; const s = l.map(x => [x[0], far(c, x[1]) - (x[2] ? 0.6 : 0)]).sort((a, b) => a[1] - b[1]); return s[0][1] <= Math.max(1, c.length * (/[\u0620-\u06FF]/.test(w) ? 0.45 : 0.34)) ? s[0][0] : '';
  }
  const cut = s => flat(s).split(/([\s,;.?!।،؛۔؟]+)/), cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  /* "రెండు వందల యాభై" = 250, "दो सौ पचास" = 250 */
  function count(t) {
    const N = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
    t = t.replace(/\u0001(\w+)\u0001/g, (x, w) => '\u0001' + (w in N ? N[w] : w) + '\u0001');
    t = t.replace(/\u0001([2-9]0)\u0001\s+\u0001([1-9])\u0001/g, (x, a, b) => '\u0001' + (+a + +b) + '\u0001');
    t = t.replace(/(?:\u0001?(\d{1,2})\u0001?\s+)?\u0001thousand\u0001/g, (x, a) => '\u0001' + (a || 1) * 1000 + '\u0001').replace(/(?:\u0001?\b([1-9])\u0001?\s+)?\u0001hundred\u0001(?:\s+\u0001(\d{1,2})\u0001)?/g, (x, a, b) => '\u0001' + ((a || 1) * 100 + (+b || 0)) + '\u0001').replace(/\u0001(\d+000)\u0001\s+\u0001(\d{1,3})\u0001/g, (x, a, b) => '\u0001' + (+a + +b) + '\u0001');
    return t.replace(/\u0001/g, '');
  }
  const nums = s => (indic(s) ? count(cut(s).map(w => (NUM.has(w) ? '\u0001' + NUM.get(w) + '\u0001' : WORD.get(w) === 'rs' ? 'rs' : w)).join('')) : String(s));
  /* the letters he used, for every word that was written in English letters from its sound */
  const heard = new Map();
  const Say = {
    back: (name, raw) => (indic(raw) && !indic(name) ? String(name).split(' ').map(w => heard.get(w.toLowerCase()) || w).join(' ') : name),
    indic, nums, sound, hit: false, digits: v => (indic(v) ? v.replace(/[\u0966-\u096F\u0C66-\u0C6F\u06F0-\u06F9\u0660-\u0669]/g, c => flat(c)) : v),
    en(s) {
      Say.hit = false; if (!indic(s)) return String(s); let last = '';
      const l = cut(s).map(w => {
        if (!indic(w)) { if (/\S/.test(w)) last = ''; return w; }
        let o; if (NUM.has(w)) { o = '\u0001' + NUM.get(w) + '\u0001'; last = ''; } else if (WORD.has(w)) { o = WORD.get(w); last = ''; } else if (LETTER.has(w)) { o = (last === 'L' ? '\u0002' : '') + LETTER.get(w); last = 'L'; } else { o = brand(w); if (o) Say.hit = true; else o = cap(sound(w)); last = ''; }
        if (!NUM.has(w)) { if (heard.size > 2000) heard.clear(); heard.set(String(o).replace(/\u0002/g, '').toLowerCase(), w); } return o;
      });
      return count(l.join('').replace(/\s*\u0002/g, '')).replace(/[।۔]/g, '.').replace(/[،؛]/g, ',');
    }
  };
  root.Say = Say; if (typeof module !== 'undefined' && module.exports) module.exports = Say;
})(typeof window !== 'undefined' ? window : globalThis);
