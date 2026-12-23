/* Finds the ready answer for a question about the app (help.js). Words are compared by their sound, so Telugu, Hindi, Urdu, English and Telugu in English letters all meet.
   Nothing is guessed: not sure = the nearest three questions. Dose and treatment are never answered here (owner, 23 Dec 2026, 9:29 AM) */
(function (root) {
  'use strict';
  const Say = root.Say || (typeof require === 'function' ? require('./say.js') : null);
  /* is this a question about how to use the app, and not a medicine name? */
  const Q = /\b(how|what|where|why|which|who|when|can i|help me|show me how)\b|\b(ela|yela|ekkada|enduku|emiti|enti|kaise|kaha+n?|kyu+n?|kyon|kya)\b|ఎలా|ఏమిటి|ఏంటి|ఎక్కడ|ఎందుకు|ఏం చేయ|ఏమి చేయ|సహాయం|कैसे|कहाँ|कहां|क्यों|क्या कर|क्या है|मदद|کیسے|کہاں|کیوں|کیا کر|کیا ہے|مدد/i;
  /* dose, treatment, side effects, pregnancy: for the pharmacist or the doctor */
  const D = /\b(dose|dosage|side effects?|treat(ment)?|cure|pregnan\w*|overdose)\b|\b(for|in) (fever|cough|cold|pain|headache|acidity|diabetes|vomiting|infection|bp|sugar)\b|\b(medicine|tablet|syrup)s? for\b(?! (a |my |the )?(patient|customer))|\b(can|should|may) (i|he|she|we|they|a child|the patient|patients?) (take|eat|drink)\b|\bhow many (tablets?|times|ml|drops)\b.*\b(take|day|daily|child|baby|adult)\b|మోతాదు|జ్వర|దగ్గు|నొప్పి|సైడ్ ఎఫెక్ట్|దుష్ప్రభావ|గర్భ|చికిత్స|వేసుకోవ|వాడవచ్చా|వాడొచ్చా|ఏ మందు వాడ|खुराक|ख़ुराक|डोज|बुखार|बुख़ार|खांसी|खाँसी|दर्द|साइड इफेक्ट|इलाज|गर्भ|कौन सी दवा (लूँ|लूं|दूँ|दूं|ले|खा)|(गोली|गोलियाँ|दवा) (खाऊ|खानी|खा सक|ले सक)|خوراک|ڈوز|بخار|کھانسی|درد|سائیڈ ایفیکٹ|علاج|حاملہ|حمل|کون سی دوا (لوں|دوں|لے|کھا)|(گولی|گولیاں|دوا) (کھاؤ|کھانی|کھا سک|لے سک)/i;

  const SAME = { delete: 'cancel', remove: 'cancel', erase: 'cancel', tab: 'tablet', tabs: 'tablet', tablets: 'tablet', strips: 'strip', drug: 'medicine', drugs: 'medicine', medicines: 'medicine', customers: 'customer', client: 'customer', patients: 'patient', bills: 'bill', invoice: 'bill', supplier: 'distributor', agency: 'distributor', stockist: 'distributor', wholesaler: 'distributor', mobile: 'phone', cellphone: 'phone', printing: 'print', printout: 'print', orders: 'order', expired: 'expiry', expiring: 'expiry', expire: 'expiry', expires: 'expiry', returns: 'return', returned: 'return', sales: 'sale', sold: 'sell', selling: 'sell', brands: 'brand', substitutes: 'substitute', reports: 'report', expenses: 'expense', spent: 'expense', pics: 'photo', picture: 'photo', pictures: 'photo', photos: 'photo', image: 'photo', images: 'photo', computers: 'computer', pc: 'computer', laptop: 'computer', desktop: 'computer', profits: 'profit', lang: 'language', created: 'make', create: 'make', prepare: 'make', making: 'make', record: 'write', enter: 'add', put: 'add', insert: 'add', note: 'write', edit: 'change', correct: 'change', modify: 'change', loan: 'credit', udhar: 'credit', udhaar: 'credit' };
  const core = w => w.toLowerCase().replace(/ph/g, 'f').replace(/x/g, 'ks').replace(/ck|q/g, 'k').replace(/ch/g, 'c').replace(/sh/g, 's').replace(/([kgtdbj])h/g, '$1').replace(/z/g, 'j').replace(/w/g, 'v').replace(/(.)\1+/g, '$1');
  const bones = c => (/^\d/.test(c) ? c : (/^[aeiouy]/.test(c) ? 'a' : '') + c.replace(/[aeiouyh]/g, '').replace(/m(?=[^aeiou])/g, 'n'));
  const words = s => { const l = String(s).normalize('NFC').replace(/[\u200B-\u200D]/g, '').replace(/['’]s\b/g, '').split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean).map(w => { const x = Say.indic(w) ? Say.sound(w) : SAME[w.toLowerCase()] || w; const c = core(x); return { c, b: bones(c) }; }).filter(x => x.b); return l.filter((x, i) => l.findIndex(y => y.c === x.c) === i); };
  const far = (a, b) => { let r = Array.from({ length: b.length + 1 }, (x, i) => i); for (let i = 1; i <= a.length; i++) { let p = r[0]; r[0] = i; for (let j = 1; j <= b.length; j++) { const t = r[j]; r[j] = Math.min(r[j] + 1, r[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } } return r[b.length]; };
  /* how far two words sound the same, 0 to 1; a word with an ending (billu, billulo) still counts */
  const near = (x, y) => { if (x.c === y.c) return 1; const [s, l] = x.b.length <= y.b.length ? [x, y] : [y, x], m = Math.max(x.c.length, y.c.length); if (x.b === y.b) { const d = far(x.c, y.c) / m; return d <= 0.34 ? 0.95 : d <= 0.5 ? 0.7 : 0; } if (s.b.length >= 2 && l.b.startsWith(s.b) && l.b.length - s.b.length <= 2 && l.c.startsWith(s.c.slice(0, 3))) return 0.8; if (m >= 5 && far(x.c, y.c) <= 1) return 0.75; return 0; };

  /* A dose question seldom says "dose": how much, how many times, for a child, in pregnancy, is it safe. The signs are read together, in English words and in the sound of Telugu, Hindi and Urdu
     (Telugu or Hindi in English letters has the same sound). When unsure between a dose and app work, only app words (bill, stock, price, write) send it to the app */
  const EN = {
    sure: /\b(dos(e|es|age|ing)|overdos\w*|side ?effects?|pregnan\w*|breast ?-?feed\w*|lactat\w*|symptoms?|cure|times (a|per|in a|each) day|times daily|empty stomach|how many times|how often)\b/i,
    many: /\bhow (much|many|often|long)\b|\bwhat (quantity|amount)\b|\bwhen (to|should|can|do)\b/i, may: /\b(can|could|should|may|is it|are|ok(ay)? to|which|what|how)\b/i,
    take: /\b(tak(e|es|ing)|giv(e|en|ing)|eat|drink|swallow|consume|need(s|ed)?|use|feed)\b/i, how: /\bhow (to|do i|should i|can i|do we|should we|should \w+) (take|give|eat|drink|swallow)\b/i,
    who: /\b(child\w*|kids?|bab(y|ies)|infants?|new ?born|toddlers?|adults?|elderly|old (man|woman|people|person|age)|mother|\d+ ?-?(kgs?|years?|yrs?|months?|mths?|weeks?)|(years?|months?|weeks?) old|(boy|girl|son|daughter)s?)\b/i,
    ill: /\b(fever|cough|cold|pains?|headache|migraine|acidity|ulcer|diabet\w*|vomit\w*|infections?|loose motions?|diarrh\w*|allergy|asthma|throat|rash|itching|gas|burns?|wound|weakness|stomach|dengue|malaria|typhoid|pressure|thyroid|bp|sugar|worms?)\b/i,
    safe: /\b(safe|unsafe|harm\w*|danger\w*)\b/i, with: /\b(together|alcohol|milk|mix|(before|after|with) (food|meals?|eating))\b/i, day: /\b(a|per|each|every) day\b|\bdaily\b/i, fr: /\bfor\b/i, med: /\b(tablets?|tabs?|medicines?|syrups?|drops?|capsules?|injections?|antibiotics?|ointment|cream|\d+ ?(mg|ml))\b/i,
    shop: /\b(stock|bill\w*|app|sales?|sell\w*|sold|orders?|purchas\w*|prices?|mrp|rate|cost\w*|writ\w*|not(e|es|ing)|record|add|sav\w*|shop|print\w*|vaccin\w*|dates?|batch|expir\w*|customers?|distributors?|discount|returns?|returned|gives? back|money|pay\w*|paid|owes?|dues?|gst|account\w*|reports?|list|phone|excel|files?|backup|photos?|pictures?|cash|upi|rent|left|open|page|button|mic|voice|printer|call|pack|check|keep|loose tablets|brands?|find)\b/i
  };
  const W = l => new RegExp(' (' + l + ')'), T = {
    sure: W('motad|modad|doj |dos |doju|said efek|saidefek|side efek|dusprab|dusfal|garb|palice tal|pal ice tal|cikits|kurak|ilaj|hamila|haml|cati ka dud|eni sar|yeni sar|eni sal|kitni bar|kitani bar|kitne bar|kitane bar|ktni bar|ktne bar|kitni daf|ktni dfa'),
    many: W('enta|yenta|entha|eni |yeni |epud|yepud|eplagun|kitn|kitan|ktn|kab |kb '), may: W('vac|voc|icac|a |em |ey |e |ye |kya |kia |kaun|kon |kvn '),
    take: W('veyal|veya |veyac|veyoc|veyi|veyava|vesuk|vesko|veskov|vesik|vadal|vadac|vadoc|vadava|vadav|ival|ivac|ivoc|ivav|icoc|tagal|tagac|tagoc|tagic|tagin|mingal|tinal|tisuk|tisko|leni |lena |lene |lun |lum |loon |le sak|deni |dena |dene |dun |dum |doon |de sak|kani |kana |kilan|kilau|pilan|pilau|pini |pina |lini |lina |lin |dini |dina |din caiye|kla|pla'),
    who: W('pilal|pilav|pilad|pilod|pila |papak|papa |papay|babuk|babu |bidak|bida |bidal|sisuv|cinar|cinapil|pasi|\\d+ y?el|\\d+ (samva|nela|sal|mahin|mhin|mah)|vayas|vayasu|mudus|musal|vrd|pedaval|bace |ba?c[ai] (?!ha |he |hai |hua |h )|bacom |bacon |baco |bce |bcum |bcon |bco |sisu|cote b|umr|amr |bujurg|bjrg|budo|bude|sir kvar|dod pla|dud pil'),
    ill: W('jvar|jvrn|jar(am|an) |dagu|jalub|nop|vant(i|u)|virec|virac|mosan|asidi|bukar|kansi|kasi |dard|jukam|ulti|dast |sardi|bkar|kansi|drd |jkam|alti|dst |kujali|durad|gas |sugar|bipi |tala nop|tal nop|kadup|pet dard|sar dard|sir dard'),
    safe: W('suraks|pramad|hani |parvaled|nukas|nuks|nksan|mhfo|mehfu|mahfu'), with: W('kalipi|kali kad|paragad|tina tar|tin(e|i) mun|bojan|kali pet|kali pit|kane se|kane ke|dud ke sat|sarab|madyam|sat le|sat li|sat me|sat min|sat mn'), day: W('roju |rojuk|roj |din me|din mem|din min|dn min|dn mn|din mn'),
    med: W('matr|mandu|tablet|teblet|tyablet|goli|dava |davai|dva |dvai|sirap|sirp|tanik|caps|kyaps|kapsul|injek|drap|cukal|bund'),
    shop: W('bil|bl |stok|stak|estok|am(i|a|u|e)|ama|ordar|order|ardar|ardr|kon(u|a|i|e|n)|darak|dara |dar |daralu|rayal|rayac|raya |raas|ras(e|i|u|k)|raduk|cerc|sap |sapu|sapl|tik|vyak|vaks|vyks|ted|tarik|gaduv|bac |byac|bec|bic |bica|bikr|bikri|bikau|frokt|karid|krid|dam |kimat|kimt|likn|likun|likum|likna|lik|lkn|lku|jod|samil|saml|dukan|dkan|kastam|grahak|gahk|gahak|distr|dist|dstr|diskau|disko|cut |cot |cuta|paisa|pise|pese|dabu|apu|baki|baka|bakaya|migil|baci|bci |bka|gst|ekau|akau|eksp|eksap|aiksp|gadu|kyas|kas |kis |nakad|nkd|nagad|kat|foto|fotu|fto|print|byak|bekap|bek ap|excel|eksel|yap |yaplo|ap |aip|aep|pyak|paik|pack|udaram|kiray|adde|vapa|vaps|sampad|kamay|cek|viluv|laba|lab |munaf|karc|krc|open|dabai|noki')
  };
  const sound = s => ' ' + String(s).normalize('NFC').replace(/[\u200B-\u200D]/g, '').split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean).flatMap(w => (Say.indic(w) ? [core(Say.sound(w))] : w.replace(/(\d)(\p{L})/gu, '$1 $2').split(' ').map(core))).join(' ') + ' ';
  function dose(s) {
    if (D.test(s)) return true; const C = sound(s), is = k => EN[k].test(s) || (T[k] && T[k].test(C)); if (EN.sure.test(s) || T.sure.test(C)) return true;
    const take = is('take'), many = is('many'), who = is('who'); if (who && take && many) return true; if (is('shop')) return false;
    const med = is('med'), safe = is('safe'); return (who && (take || many || med || safe || EN.fr.test(s))) || (is('ill') && (med || take || many || safe || is('may'))) || (many && take) || (safe && (med || take)) || (is('with') && (take || is('may')) && !/\b(open|see)\b/i.test(s)) || (many && is('day')) || (med && take && is('may')) || EN.how.test(s);
  }
  const ASK = s => { const C = sound(s); return EN.many.test(s) || EN.may.test(s) || T.many.test(C) || /[vc][ao]c[aeo]? | saka?t| skt/.test(C); };
  const isQ = s => { const l = String(s).trim().split(/\s+/).length > 1; return l && (Q.test(s) || (ASK(s) && dose(s))); };

  let IX = null;
  function build(list) {
    const all = list.flatMap(x => ['en', 'te', 'hi', 'ur'].map(k => ({ x, k, v: x[k][0].map(words) }))), df = {}; list.forEach(x => { const seen = new Set(all.filter(d => d.x === x).flatMap(d => d.v.flat().map(w => w.b))); seen.forEach(b => { df[b] = (df[b] || 0) + 1; }); });
    return { list, all, w: b => Math.log(1 + list.length / (df[b] || 0.7)) };
  }
  function rank(s, list) {
    if (!IX || IX.list !== list) IX = build(list); const q = words(s); if (!q.length) return []; const w = IX.w, sum = q.reduce((a, x) => a + w(x.b), 0), best = new Map();
    const hit = (x, V) => V.reduce((a, y) => Math.max(a, near(x, y)), 0);
    IX.all.forEach(d => {
      const U = d.v.flat(), pu = q.reduce((a, x) => a + w(x.b) * hit(x, U), 0) / sum; if (pu < 0.2) return;
      d.v.forEach(V => { const p = q.reduce((a, x) => a + w(x.b) * hit(x, V), 0) / sum, r = V.reduce((a, y) => a + w(y.b) * q.reduce((m, x) => Math.max(m, near(x, y)), 0), 0) / V.reduce((a, y) => a + w(y.b), 0), f = p + r ? 2 * p * r / (p + r) : 0, z = 0.7 * f + 0.3 * pu; if (z > (best.get(d.x) || 0)) best.set(d.x, z); });
    });
    return [...best].map(([x, z]) => ({ x, z })).sort((a, b) => b.z - a.z || a.x.n - b.x.n);
  }
  function find(s, list) {
    if (dose(s)) return { dose: true, near: [] }; const l = rank(s, list), a = l[0], b = l[1], sure = a && (a.z >= 0.8 || (a.z >= 0.6 && (!b || a.z - b.z >= 0.05)));
    return { sure: sure ? a.x : null, near: l.slice(0, 3).filter(x => x.z >= 0.18).map(x => x.x), score: l.slice(0, 3).map(x => [x.x.n, +x.z.toFixed(2)]) };
  }
  /* the language he asked in, by its letters; English letters say nothing */
  const tongue = s => (/[\u0C00-\u0C7F]/.test(s) ? 'te' : /[\u0900-\u097F]/.test(s) ? 'hi' : /[\u0600-\u06FF]/.test(s) ? 'ur' : '');
  root.Ask = { isQ, dose, find, rank, tongue, words, near, sound, asks: s => Q.test(s) || ASK(s) }; if (typeof module !== 'undefined' && module.exports) module.exports = root.Ask;
})(typeof window !== 'undefined' ? window : globalThis);
