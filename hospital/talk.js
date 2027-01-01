// The spoken conversation: book a doctor, ask about a hospital, hear or cancel a booking. Telugu and English.
// No page and no microphone in here: it takes words and gives words, so the WhatsApp bot can use the same file.
//   turn(st, text, { me, api, l }) -> { t: reply, say: a shorter reply to speak, o: options (said or tapped), st: next state (plain JSON), me?, done?, end? }
// Facts come only from `me` (hospitals, doctors, bookings) and api({do:"slots"}). It never gives health advice.
(() => {
  const W = typeof window === "undefined" ? globalThis.HB_WORDS : window.HB_WORDS;
  const EMERG = /\b(chest|heart attack|breathless|can'?t breathe|bleeding|unconscious|accident|emergency|poison\w*|seizure|stroke|faint\w*)\b|ఛాతి|ఛాతీ|ఊపిరి|రక్తం కార|రక్తస్రావ|బ్లీడింగ్|స్పృహ|ప్రమాదం|యాక్సిడెంట|అత్యవసర|ఎమర్జెన్సీ|విషం|ఫిట్స్|పక్షవాతం|గుండె ?నొప్పి|గుండె ?పోటు|శ్వాస|చాతి|ఛాతి|చెస్ట్|హార్ట్ ?[ఎఅ]టాక్|బ్రీతింగ్|బ్రీత్|ఊపిర|రక్తం ఆగ|పాము|తేలు కుట్ట|మూతి వంకర|మాట రావడం లేదు|కాలిపోయ|కరెంట్ షాక్|మునిగి|అన్ ?కాన్షి|ఎమర్జన్సీ|ప్రసవ నొప్పు|నొప్పులు వస్తున్నాయి.*డెలివరీ|డెలివరీ నొప్పు|పురిటి నొప్పు|\b(breath\w*|suffocat\w*|choking|snake|scorpion|burn(t|s|ed)|drown\w*|electric shock|swallowed|paraly\w*|labou?r pains?|not waking|collapsed)\b|(గుండె|ఛాతి|ఛాతీ|రొమ్ము|గుండెల)\S*( \S+)? ?(నొప్పి|మంట|బరువు|పట్టేస|ఒత్తిడి)|రక్తం (వస్తు|పోతు|చాలా|ఎక్కువ|ఆపలే)|రక్తం\S* కక్క|కళ్ళు తెరవ|లేవట్లేదు|లేవడం లేదు|స్పందించ|మాట్లాడలేక|(చేయి|కాలు|చెయ్యి|చేతులు|కాళ్ళు|ఒక వైపు)( కాలు| చేయి)? పడిపోయ|మూతి (పక్క|వంక)|మింగే?[సశ]|మింగాడు|మింగింది|నీలం(గా| రంగు)|నీలిరంగు|ఆపస్మారక|కోమా|మూర్ఛ|వణుకుతూ పడి|తలకి దెబ్బ|తలకు దెబ్బ|పై నుంచి పడ|పైనుంచి పడ|బండి మీద నుంచి పడ|ఉరి|కత్తితో|కుక్క కరిచ|గొంతులో (ఇరుక్కు|అడ్డు)|హార్ట్ (అట్టాక్|స్ట్రోక్)|స్ట్రోక్|అంబులెన్స్ (పంప|కావాలి|తొందర|వెంటనే)|ప్రాణా|సీరియస్|\b(turn(ing|ed) blue|blue lips|lot of blood|blood (is )?(coming|everywhere|won'?t stop)|vomiting blood|coughing blood|blood vomit|droop\w*|slurred|one side|not respond\w*|unresponsive|won'?t wake|not breathing|gasping|overdose|too many (tablets|pills)|sleeping pills|hit (his|her|my) head|head injury|dog bite|hanging|stabbed|heart (pain|stroke)|convuls\w*|fits|water broke|dying|serious condition|very serious|(need|send|call) (an? )?ambulance|can'?t (move|speak|feel))\b|(పడిపోయి|పడిపోయిన)\S* (\S+ )?(లేవ|మాట్లాడ)|లేవలేక|ఇరుక్కుంది|ఇరుక్కుపోయ|రక్తపు|రక్త వాంతు|కరెంటు? ?(షాక్|కొట్ట)|ఉమ్మనీరు|కిరోసిన్|యాసిడ్|ఫినాయిల్|పురుగుల మందు|\b(kerosene|acid|phenyl|pesticide|stuck in (his|her|my|the) throat|water (has |is )?(broke|broken|breaking|leaking)|fell (down )?and (can'?t|cannot|not)|fell from|drank (poison|something))\b/i;
  const SELF = /suicid|kill myself|end my life|ఆత్మహత్య|చనిపోవాల|చచ్చిపోవాల|want to die|(don'?t|do not) want to live|hurt myself|harm myself|బతకాలని లేదు|బతకాలనిపించ|చావాలని|చచ్చిపోవ|సూసైడ్|బతక(డం|టం) (వేస్ట్|అనవసరం|ఇష్టం|వృధా)|బతికి (ఏం|లాభం|వేస్ట్)|బ్రతక|చచ్చిపోత|చనిపోవాల|ప్రాణం తీసుకో|no (point|reason) (in|to) liv\w*|ending (it all|my life)|end it all|better off dead|wish i (was|were) dead|cut myself/i;
  const MED = /\b(medicines?|tablets?|dose|dosage|syrup|injection)\b|మందు(?!ల షాప)|టాబ్లెట్|మాత్ర(?!మ|ం)|సిరప్|ఇంజెక్షన్|ట్యాబ్లెట్|పారాసిటమాల్|యాంటీ ?బయాటిక్|\b(paracetamol|antibiotics?|dolo|crocin)\b|డోలో|క్రోసిన్|వేసుకోవచ్చా|వేసుకోవాలి/i;
  const SYMPTOM = /\b(pain|fever|cough|vomit\w*|headache|dizz\w*|swelling|cold)\b|నొప్పి|జ్వరం|దగ్గు|వాంతు|నొప్పు|విరేచన|వాపు|జలుబు|కళ్ళు తిరుగు|ఫీవర్|పెయిన్|జరం|జొరం|బాగాలేదు|బాగా లేదు|బాగోలేదు|షుగర్|బీపీ|విరిగ|వామిట్|కాఫ్|నీరసం|దురద|అలర్జీ|సమస్య|ప్రాబ్లం|నలత|\b(not (feeling )?well|unwell|sick|ill|sugar|bp|diabet\w*|problems?|allergy|rash|itching|weakness|fracture|broken|ache|backache|toothache)\b|బెణికి|మచ్చ|తిరుగుతున్న|కళ్ళు తిరుగ|నలత|పుండు|గాయం|దెబ్బ|\b(twisted|sprain\w*|giddy|weak|nausea|loose motions?|diarrh\w*|infection|injur\w*|wound|hurts?|hurting|coughing|vomiting|pains)\b/i;
  const YES = /^(yes|yeah|ok|okay|sure|correct|right|confirm|book|అవున|ఔను|సరే|ఓకే|కరెక్ట్|చేయండి|చెయ్యండి|బుక్|ఎస్|యస్)|^(ఆ|ఆఁ|హా|హాఁ|ఊ)(\s|$)|^(please (book|do|confirm|go)|go ahead|that'?s (right|correct|fine)|fine\b|done\b|యా(\s|$)|కన్ఫ(ర్|)మ్|చేసేయ|చేసేయ్|పెట్టండి|ఖరారు)/i;
  const NO = /^(no\b|nope|don'?t|change|wrong|not\b|కాదు|వద్దు|లేదు|మార్చ|తప్పు|నో($|\s))/i;
  // "do not book", "wait": never taken as a yes
  const DONT = /వద్దు|అవసరం లేదు|అక్కర్లేదు|తర్వాత (చూ|చే|చెప్)|later\b|చేయ్యకండి|చెయ్యకండి|ొద్దు|ోద్దు|చేయకండి|\b(don'?t|do not|dont|not|no|cheyy?akandi|cheyy?aku|never mind|stop)\b/i, WAIT = /^(wait|one (minute|second)|hold on|just a (minute|moment|second)|ఆగండి|ఆగు|ఒక్క ?నిమిషం|ఒక నిమిషం|ఉండండి)/i;
  // things people ask that have nothing to do with booking, or an opinion we do not give
  const OFF = /వర్షం|క్రికెట్|స్కోర్|బంగారం|సినిమా|బస్సు|రైలు|ఉద్యోగ|జోక్|ఎన్నికల|మంచి ?(డాక్టర|వార|హాస్పిటల్)|డాక్టర్ మంచివా|మీ పేరు|\b(rain(ing)?|weather|cricket|score|gold|movie|joke|jobs?|vacanc\w*|prime minister|election|bus|train|your name|good doctor|best doctor|better doctor)\b|పెట్రోల్|బ్యాంక(?!ింగ్)|ఇల్లు|వయసు|పెళ్లి|జీతం|(personal|own) (number|phone)|సొంత నంబర్|పర్సనల్|\b(salary|petrol|bank|robot|married|age of|his house|her house|politic\w*|song)\b|దూరం|మ్యాచ్|చదువు|డిగ్రీ|\b(match|how far|qualifications?|degree|experience)\b/i;
  // someone is talking about a person: if it was not understood, 108 is mentioned too
  const KINW = /(నాన్న|అమ్మ|బాబు|పాప|భార్య|భర్త|కొడుకు|కూతురు|తాత|అవ్వ|ఆయన|ఆమె|అతన)|\b(father|mother|husband|wife|son|daughter|baby|he|she|grand\w+)\b/i;
  const ASK = {
    mine: /\bmy (booking|appointment|token)s?\b|\bstatus\b|^(what|which).*\btoken\b|(నా|మై|మా) (బుకి|అపాయి|అప్పాయి|టోకెన్|నంబర్|నెంబర్|booking|appointment|token)|నేను బుక్ చేసి(న|ం)ది|బుక్ చేసుకున్న(ది|ాను)|ఖరారు అయిందా|కన్ఫర్మ్ అయ్యిందా|booking confirm|టోకెన్( నంబర్| నెంబర్)? (ఎంత|ఎప్పుడు|చెప్ప|ఏంటి|వచ్చిందా)|^(టోకెన్|token)$|(ఏ టైమ్?|ఎప్పుడ\S*|ఏ రోజు)\S*( కి)? బుక్ అయ|బుక్ అయిందా|\bam i booked|\b(did|has) the hospital (accept|confirm)|my (slot|visit)(?! time)|confirmation|కన్ఫర్మేషన్|(బుకింగ్|అపాయింట్\S*|టోకెన్)\S* .*(మెసేజ్|SMS).*రాలే|బుక్ చేశా\S* .*(రాలే|అయిందో|తెలియ)|లిస్ట్లో ఉందా|పేరు .*ఉందా చూడ|booking (went|go|confirm)|బుకింగ్ .*(కాలేదా|ఓకే అయ)|^no (reschedule )?sms|(మార్చి|మారి)\S* మెసేజ్|^(token|టోకెన్) (number|నంబర్|నెంబర్)[?.!]*$/i,
    nodata: /insur[ae]nce|aa?rogyasri|\b(lab|laboratory|blood tests?|scan\w*|mri|x-?ray|ct|ecg|icu|parking|ambulance|(my|the|test|lab) reports?|reports?|bring|documents?|rooms?|beds?|pharmacy|medical shop|vaccin\w*|canteen|empty stomach|admitted|admission|delivery|package|dialysis|wheelchair|home visit|video call|aadha?ar|health card)\b|(how much|cost|price|charges?) .*\b(operation|surgery)\b|\b(operation|surgery)\b.*(cost|price|how much)|ఇన్సూ?రెన్స్|ఆరోగ్య ?శ్రీ|ల్యాబ్|లాబ్|రక్త ?పరీక్ష|బ్లడ్ ?టెస్ట్|స్కాన్|ఎక్స్ ?రే|ఎంఆర్ఐ|ఈసీజీ|ఐసీయూ|పార్కింగ్|అంబులెన్స్|రిపోర్ట్|తీసుకురా|తీసుకుని రా|తేవాల|రూమ్|రూం|అద్దె|బెడ్|డెలివరీ|ప్యాకేజ్?|(ఆపరేషన్|సర్జరీ)\S*( కి)? ?(ఎంత|ఖర్చు|కాస్ట్)|మెడికల్ షాప్|ఫార్మసీ|టీకా|వ్యాక్సి|క్యాంటీన్|ఖాళీ కడుపు|ఆధార్|హెల్త్ కార్డ్|బీపీ చెక్|షుగర్ టెస్ట్|అడ్మిట్|వీడియో కాల్|గది|షాపు|టెస్ట్ (చేస్తార|చేయిస్తార)|టెస్ట్ ఇక్కడ|\b(tested|tests|generator|lift|wi-?fi|toilet|attender|stay with|food)\b|లిఫ్ట్|జనరేటర్|టాయిలెట్|భోజనం|వైఫై|డయాలసిస్|ఉండటానికి|ఉండడానికి/i,
    pay: /^(?!.*(how much|ఎంత)).*(\b(upi|cash|cards?|phone ?pe|gpay|google pay|paytm|online payment|payment (mode|method|option)s?)\b|(where|when|how|should|can|do) (do |can |should |to )?(i |we )?(have to )?pay\b(?!.*how much)|క్యాష్|కార్డ్|కార్డు|QR|నెట్ బ్యాంక|స్వైప్|పేటీఎం|ఆన్ ?లైన్\S* కట్ట|డబ్బులు (ఆన్ ?లైన్|పంప)|after (seeing|the visit)|[ఫప]ోన్ ?పే|గూగుల్ ?పే|యూపీఐ|పేమెంట్|(ఎలా|ఎక్కడ|ముందే|ముందుగా|ఇప్పుడే|ఆన్ ?లైన్)( డబ్బు\S*| ఫీజు)? (కట్ట|చెల్లించ|పే ))/i,
    docs: /\b(doctors|docters|departments?|services|speciali[sz]ations?|specialists|specialities)\b|డాక్టర్లు|డాక్టర్స్|డాక్టర్ల\S* (పేర|లిస్ట్|వివర)|ఎంత ?మంది|డాక్టర్ల? లిస్ట్|ఎవరెవరు|విభాగ|సేవలు|సర్వీస|డిపార్ట్(?!\S* డాక్టర్)|స్పెషాలిటీ|స్పెషలిస్టులు|స్పెషలిస్ట్స్|\bdoctors'? names\b/i,
    fee: /\b(fees?|cost|charges?|price)\b|[ఫప]ీజు|[ఫప]ీజ్|(?<!ఆ)ఫీస్|ఖర్చు|ఛార్జ్|చార్జ్|రూపాయ|\b(costly|expensive)\b|రేటు|\bamount\b|ఇవ్వాల్సింది/i,
    times: /\b(timings?|hours|when|what time|which days?|until|closing|opening|schedule of|close(?! to))\b|టైమింగ్|సమయాలు|ఎప్పుడ|ఎపుడ|ఎప్పుడొ|ఎన్ని (గంటల|రోజులు|రోజుల)|ఎన్నింటి|ఏ ?రోజు|ఏయే రోజు|విజిటింగ్ (డేస్|టైమ|అవర్స్)|బంద్|\bsessions?\b|ఏ ?టైం|ఏ time|ఏ ?టైమ్|ఏ ?సమయ|ఏ వారాల|తెరుస్తార|మూసే|మూస్తార|ఓపెనింగ్|అవర్స్|ఓపీ టైమ్?|టైమ్ ఏంటి|సమయం ఏంటి|from what time|how late|గంటల నుంచి/i,
    much: /\bhow much\b|ఎంత/i,
    where: /\b(add?ress|where|location|directions?|reach|get there|maps?|landmark|which area|route)\b|అడ్ర[సె]|చిరునామా|ఎక్కడ|దారి|ఏరియా|లొకేషన్|ల్యాండ్ ?మార్క్|మ్యాప్|ఎలా రావాల|ఎలా వెళ్ల|ఎలా చేరు|వీధి|దగ్గరలో ఏ|ఎలా వెళ్ళ|\b(find you|near your|near (the|which)|which (street|road)|nearby)\b|\b(close|next) to\b|పక్కన ఉంది|మ్యాప్స్|లొకేష/i,
    phone: /\b(phone|contact|reception|staff|call|mobile|number)\b|\b(talk|speak) (to|with)\b|\b(human|real person)\b|[ఫప]ోన్|నంబర్|నెంబర్|నంబరు|రిసెప్షన్|సిబ్బంది|స్టాఫ్|కాల్|కాంటాక్ట్|మాట్లాడా|మాట్లాడించ|కస్టమర్ కేర్|\b(speak|ring) (with|me|to)\b|\bspeak with\b|వాళ్ళతో మాట్లాడ|(give|get) me a person|మనిషి/i,
    pay2: /\b(pay|payment)\b|చెల్లించ|డబ్బు|కట్టాల/i,
    who: /\bwho (all|is|are|will|comes|sits)\b|ఏ డాక్టర్|ఎవరు/i,
    hosps: /\b(which|what|list|all) (the )?hospitals\b|ఏ హాస్పిటల్స్|ఏ హాస్పిటల్లు|హాస్పిటల్స్ ఏ|ఏ ఆసుపత్రులు|ఎన్ని హాస్పిటల్/i,
  };
  // what people ask that no hospital has filled in yet: bills, insurance, wards, tests, medicine shop, rules of the place. Checked before anything else can take it for a booking, a fee or a cancellation.
  const FACTS = new RegExp([
    "\\b(send|deliver\\w*|bring|get|give) (us |me )?(the |my )?(medicines?|tablets?)\\b.*\\b(home|house|door)\\b",
    // bills, receipts, refunds, advance, discounts
    "బిల్ల|రసీదు|రిసిప్ట్|రిసీట్|రీఫండ్|రిఫండ్|వాపస్|డిపాజిట్|అడ్వాన్స్|డిస్కౌంట్|తిరిగి తీసుకుం|తగ్గిస్త|తగ్గింపు|ప్యాకేజ|ఎస్టిమేట్|జీఎస్టీ|డబ్బులు (కట్ అ|ఇస్త|వస్తాయా|తిరిగి)|\\b(bills?|billing|receipts?|invoice|refund\\w*|deposit|advance (amount|refund|booking)|admission advance|discount\\w*|concession|packages?|estimate|instal\\w*|part payment|interim|co-?pay|overcharged|mrp|combo)\\b|ఎక్కువ వేశా|కో-? ?పే",
    // fees other than the doctor's one fee
    "(రివ్యూ|ఫాలో ?-?అప్|రెండోసారి|రెండవసారి|రీ ?-?విజిట్|పాత పేషెంట్|గడువు|ఏడు రోజుల తర్వాత|7 రోజుల తర్వాత|వారం తర్వాత వస్తే|(లోపు|రోజుల్లో|లోగా) వస్తే|మళ్ళీ|మళ్లీ).*(ఫీజు|ఫీసు|ఎంత|ఫ్రీ|కట్టాల|వాలిడ)|(ఫీజు|ఫ్రీ).*(రివ్యూ|ఫాలో ?-?అప్)|\\b(review|follow ?-?up|revisit)\\b.*\\b(fees?|free|charge|valid|days)\\b|\\b(fees?|free|valid)\\b.*\\b(review|follow ?-?up|coming back|again)\\b|\\b(new|full) fee\\b|కొత్త ఫీజు|ఫుల్ ఫీజు|ఫస్ట్ టైమ్ .*ఫీజు.*(వేరు|రివ్యూ)|ఫీజు స్ట్రక్చర్|fee structure",
    "(రాత్రి|ఆదివారం|అర్జెంట్|ఎమర్జెన్సీ|అత్యవసర)\\S* .*(ఫీజు|ఛార్జ|చార్జ|కట్టాల)|\\b(night|sunday|emergency|urgent)\\b.*\\b(fees?|charges?)\\b|(అదనపు|ఎక్స్ట్రా|రిజిస్ట్రేషన్) ?(ఫీ|ఛా|చా)|\\b(extra|registration|separate|adjust) (\\w+ )?(fees?|charges?|cost)\\b|ఎంత ఎక్కువ|ఫీజు (తగ్గ|తక్కువ|వేరు|తిరిగి)|ఒకే ఫీజా|booking fee|బుక్ చేసిన ఫీజు|ఫీజు కట్టా(మ|న)|ఫీజు కట్టిన|\\bwe paid\\b|పాత (ఫీజు|రికార్డ్|ప్రిస్క్రి|చీటీ)|referral|రిఫర్|రెఫర్|రిఫరల్|మళ్ళీ కట్టాల",
    // insurance and cards
    "ఇన్సూ?రెన్స|బీమా|సీజీహెచ్ఎస్|\\bCGHS\\b|medi assist|blood donation|మత్తు|పడుకోవ|sleep in|from your shop|మందులు మార్చు|డాక్టర్తో ఫోన్|(come|visit) (to )?(our|my) (house|home)|ఎక్కడ పనిచే|క్యాష్ ?-?లెస్|పాలసీ|క్లెయిమ్|రీ ?-?యింబర్స్|ఆథరైజ|అప్రూవల్|\\bTPA\\b|\\bEHS\\b|PM-?JAY|ఆయుష్మాన్|ఆరోగ్య ?శ్రీ|ఆరోగ్య కార్డు|కవరేజ|కవర్ అవు|ఓచర్|(కంపెనీ|హెల్త్|గవర్నమెంట్|ఫ్యామిలీ|కార్పొరేట్|ఆఫీస్)( కంపెనీ)?( హెల్త్)? కార్డు|సాఫ్ట్ కాపీ|హార్డ్ కాపీ|\\b(insur\\w+|cash ?-?less|polic(y|ies)|claims?|reimburse\\w*|pre-?auth\\w*|ayushman|aa?rogyasri|empanel\\w*|voucher|coverage|soft copy|hard copy)\\b|\\b(star health|hdfc ergo|icici lombard)\\b",
    // staying in the hospital
    "వార్డు|వార్డ్|డిశ్చార్జ్|అడ్మి[టషస]|ఐపీడీ|ఇన్ ?-?పేషెంట్|అటెండర్|అటెండెంట్|పేషెంట్ని ఎ|రౌండ్స్|స్ట్రెచర్|వీల్ ?చైర్|ఆక్సిజన్ |వెంటిలేటర్|ఐసీయూ|ఐసోలేషన్|కర్టెన్|ప్రైవసీ|మంచం|బెడ్|నర్స్|నర్సింగ్|కేస్ షీట్|సమ్మరీ|(పేషెంట్|బంధువుల)\\S* .*(ఎంత ?మంది|ఇద్దరు|ఎక్కడ ఉండాల|కలిసి లోపల)|ఎంత ?మంది (అటెం|పేషెం)|ఇద్దరు (ఉండొ|వెళ్ళొ)|\\b(wards?|discharge\\w*|admit\\w*|admission|ipd?|in-?patients?|attend[ae]nts?|attenders?|rounds|stretcher|wheel ?chair|oxygen|ventilator|icu|nicu|picu|isolation|curtains?|nurs(e|ing)|case sheet|mortuary|freezer|summary)\\b|మార్చురీ|ఫ్రీజర్|డెడ్ బాడీ",
    // things in the building, rules of the place
    "సౌకర్య|సదుపాయ|వసతి|క్యాంటీన్|టిఫిన్|తాగునీ|ప్రార్థన|ఏటీఎం|వై-? ?ఫై|టీవీ|బాత్రూమ్|పవర్ బ్యాకప్|కరెంట్ పోతే|ఫ్లోర్|వెయిటింగ్|కూర్చునే|కూర్చోవాల్సి|పార్కింగ్|లిఫ్ట్|\\b(facilit\\w+|canteen|food|drinking water|atm|wi-?fi|tv|bathroom|power backup|generator|floor|waiting|parking|lift|counters?|help ?desk|helpdesk|desk)\\b|కౌంటర్ |డెస్క్|ఇంకో బ్రాంచ్|(వేరే|మరో|ఏ|ఏరియా) (ఏ )?బ్రాంచ్|బ్రాంచ్\\S* (రివ్యూ|కూర్చ)|\\b(other|another|which) (\\w+ )?branch\\b|వాక్ ?-?ఇన్|walk-?in|(బుకింగ్|అపాయింట్\\S*) లేకుండా|నేరుగా (వస్తే|రావ)|without (a )?booking|ప్రియారిటీ|priority|ముందుగా పిలు|ముందే బుక్ చేస్తే|క్యూ |ముసలివాళ్ళ|(సీనియర్ సిటిజ|పెద్దవాళ్ళ)\\S* .*(త్వరగా|ప్రత్యేక|తొందర|హెల్త్)|senior citizen|పండుగ|festival|holiday list|మాకు తెలుగు|తెలుగు\\S* (మాట్లాడే|చెప్పే)|\\w+-speaking",
    // papers and records
    "సర్టిఫికె|సర్టిఫికే|స్టాంప్|సంతకం|సైన్ (చే|లే)|పాస్ ?పోర్ట్|విదేశీ|ఐడీ కార్డు|ఆధార్|యూహెచ్|రిజిస్ట్రేషన్|రిజిస్టర్|పోర్టల్|రికార్డు|డాక్యుమెంట్|పేపర్లు|ప్రిస్క్రిప్షన్|చీటీ|పోయిన సారి|గత (సారి|నెల|అపాయి)|IP నంబర్|నంబర్ (మార్చ|మర్చి)|\\b(certificates?|stamp\\w*|passport|foreign|nri|id (proof|card|number)|reg(istration)? (no|number|process)|portal|records?|documents?|papers|last visit|prescription|accredit\\w*|nabl|update (my )?phone)\\b|NABL",
    // tests and check-ups that are not a visit to the doctor
    "టెస్ట|పరీక్ష|శాంపిల్|స్కాన్|స్కానింగ్|ఎక్స్ ?-?రే|ఎకో(?= |$)|యాంజియో|ఆంజియో|బయాప్సీ|ల్యాబ్|లాబ్|మామోగ్ర|కల్చర్|ఫిల్మ్|అల్ట్రాసౌండ్|బ్లడ్ (కోసం|ఎప్పుడు|బ్యాంక్|కలెక్షన్|తీ|అవసరం|ఇవ్వ)|రక్తం (దొరుకు|ఛార్జ|చార్జ|ఎక్కి)|హోమ్ కలెక్షన్|రిజల్ట్|డయాగ్నస్టిక్|ఆవిరి|నెబ్యు|డ్రెస్సింగ్|డే ?-?కేర్|ఇంప్లాంట్|స్కోపీ|కీమో|డయాలసిస్|ఫిజియో|డైట్|డైటీ|న్యూట్రి|కాన్పు|డెలివరీ|(బీపీ|షుగర్)\\S*( మరియు షుగర్)? (చెక్|చూపించుకో|పరీక్ష|మెషిన్)|(హెల్త్|బాడీ|మెడికల్|మాస్టర్|నార్మల్|సాధారణ|కంపెనీ) (చెకప్|ఫిట్|సర్టి)|కొద్ది సేపు|డ్రాప్ చేసి|హోమ్ విజిట్|ఇంటికి (వచ్చి|వస్తే|వచ్చే|మందు|పంప)|ఇంటి నుండి|నైట్ ఛార్జ|రాత్రి ఛార్జ|\\b(tests?|lab|laboratory|scans?|scanning|x-?rays?|mri|ct|ecg|eeg|echo|angio\\w*|biops\\w*|culture|ultrasound|mammo\\w*|sample|blood (bank|draw|report\\w*|group\\w*|cross\\S*|transfusion)|home (sample|collection|visit|delivery)|diagnostic|phlebotom\\w*|nebuli\\w*|dressing|procedure|day-? ?care|implant|endoscopy|chemo\\w*|physio\\w*|diet\\w*|nutrition\\w*|health check ?-?up|(full|whole) body|medical check ?-?up|check ?up (packages?|cost|discount)|eye checkup|hormon\\w*|pcod|[kr]ft|lft|hb ?a1c|c-section|observation|second opinion|supply|dexa|pft|tmt|ppbs)\\b",
    "రాడ్|(బీపీ|bp|sugar)\\S* check|రిపోర్టు?\\S* (స్పెల్లింగ్|తప్పు|రెడీ|వచ్చి|రాలే|ఇంకా|పంప|లింక్|కాపీ|కలెక్|డౌన్|ఎప్పుడు|ఇస్త|వాట్సాప్|ఆన్|తీసుక|తేవా|చూపి\\S* (ఎంత|ఫీజు|మళ్ళీ))|రిపోర్టు?\\S* ?(కలెక్షన్|సాయంత్రం)|(పాత|గత) రిపోర్ట|\\breports?\\b",
    // the medicine shop
    "ఫార్మసీ|మెడికల్ షాప్|మందుల షాప్|షాప్|ఆయుర్వేద|హోమియో|డైపర్|బేబీ ఫుడ్|థర్మామీటర్|ఆక్సీమీటర్|మిషన్ ఉందా|చుక్కల మందు|డ్రాప్స్|స్ట్రిప్|జనరిక్|స్టాక్|ఆర్డర్|బ్రాండ్|వస్తువు|\\b(pharmacy|medical shop|ayurved\\w*|homeo\\w*|diapers?|formula|oximeter|bp monitor|thermometer|(eye|ear) drops|loose tablets|generic|in stock|out-? ?of-? ?stock|surgical items|strips|cold storage)\\b",
    "(మందు|టాబ్లెట్|ఇన్సులిన్|ఇంజెక్షన్)\\S* .*(దొరుకు|ఇస్తారా|ఉంటాయా|ఉన్నాయా|కొన|కొను|తీసుకోవచ్చా|పంపి|వస్తే|తెప్పి|కలుస్తా|వేస్తారా|డెలివరీ|ఎక్కడ|విడిగా|వద్దు|పోయి)|\\b(medicines?|tablets?)\\b.*\\b(available|stock|deliver\\w*|return|discount|without|outside|whatsapp|exchange|subscription|buy|order|open|after \\d+)\\b|\\b(buy|order|deliver\\w*|return|exchange|cancel|available|discount|price|pre-?pack)\\b.*\\b(medicines?|tablets?)\\b",
    // what is happening there right now, and how the place works
    "ఒకే (ఫోన్ )?నంబర్|same (phone|number)|(complaint|feedback|ఫిర్యాదు|కంప్లైంట్)|ముందే వెళ్ళిపో|leave early|ఎంత కట్టాలో|మారిందని|మార్చినట్టు|reschedule sms|(ఈ నెల|this month).*(సెలవు|లీవ్|leave|ఉండర)|leave dates|exact time doctor|\\bcome back\\b|wait for (the )?doctor|(ఎన్నో|ఏ నంబర్) టోకెన్|టోకెన్( నంబర్)? .*(నడుస్త|పిలుస్త)|ముందు ఇంకా ఎన్ని|ఎన్ని టోకెన్|ఎంత ?మంది .*(వెయిట|పరిమితి|పేషెంట్ల)|ఎంత సేప[ుట]|ఎన్ని నిమిషా|ఒక్కో (పేషెంట్|స్లాట్)|స్లాట్ ఎంత సమయం|\\b(running (now|token)|token (number )?is running|how many patients|patient limit|how (much )?delayed|duration|cut-? ?off)\\b|ఎంత లేట్|(డాక్టర్|సార్) .*లేట్|ముందు చెప్పాల|(ఫోన్|మెసేజ్|ముందే) ?(చేస్తారా|చెప్తారా|వస్తుందా)|మారితే|(inform|alert|notify|sms) (if|when)|రాకపోతే|లీవ్ వల్ల|if doctor (absent|cancels)|(ఒకే|ఒక్క) (అపాయింట్\\S*|టోకెన్\\S*) ఇద్దర|(two|2) patients on|ఇద్దరికీ చూపి|మరొకరిని పంప|someone else on my",
    // about a doctor, but not in our list
    "ఓటీ|\\bOT\\b|సర్జరీ(కి వెళ్|\\S* అయిపోయి)|కాన్ఫరెన్స్|ఊరెళ్|out of station|conference|visiting consultant|(వేరే హాస్పిటల్ నుండి|పర్మనెంట్ డాక్టర)|క్వాలిఫికే|అనుభవం|సీనియర్ .*జూనియర్|senior vs|వీడియో|ఆన్ ?లైన్ (ఫాలో|కన్సల్|డాక్టర్)|\\b(video|online) consult\\w*|(ఫోన్లో|ఫోన్ లో) డాక్టర్|ఏ వయసు|పెద్దవాళ్ళనే|(kids|children) and adults|(లేడీ|మహిళా) (నర్స్|స్టాఫ్|టెక్|అసి)|\\b(female|lady) (attend\\w*|staff|nurse|technician)|(సర్జరీ|ఆపరేషన్|ప్లాన్డ్)\\S* .*(ఎంత|ఖర్చు|ధర|ప్యాకేజ|ముందే|ఏయే|లెటర్|ముందుగా|అడ్వైజ్)|\\b(surger\\w*|operation)\\b.*\\b(cost|price|covered|if)\\b|\\bif surgery\\b",
  ].join("|"), "i");
  // the same kind of question, where the person may also be in a hurry: 108 is said with it
  const CARE = /ఎమర్జెన్సీ|అత్యవసర|క్యాజువాలిటీ|వెంటిలేటర్|ఐసీయూ|(రాత్రి|ఇప్పుడే)\S* .*అడ్మి|\b(emergency|casualty|ventilator|icu|nicu|picu)\b|\bnight admission\b/i;
  const CALM = /ఎమర్జెన్సీ\S*|అత్యవసర\S*|ఊపిరితిత్తు\S*|క్యాజువాలిటీ|\b(emergency|casualty)\b/gi, PLACE = /ఫీజు|ఛార్జ|చార్జ|ఎంత|ఉందా|ఉంటుందా|రావచ్చా|24|కాల్స్|పరీక్ష|టెస్ట|వస్తారా|\b(fees?|charges?|available|open|unda|entha|cost|ward|department|section)\b/i;
  // on the way, late, or the turn has passed: only the reception can help
  const LATE = /\b(be|am|are|coming) late\b|(ట్రైన్|బస్సు|బండి) .*(లేట్|పాడై)|లేట్ (అవు|అయి|అయ)|ఆలస్య|దారిలో|చేరుకుంట|(టైమ్|సమయం) (దాటి|అయిపో)|(టోకెన్|నంబర్|పేరు) (వెళ్ళిపో|వెళ్లిపో|పిలిచే|దాటి)|ట్రాఫిక్|\b(stuck in|on the way|mins? late|minutes late|running late|delayed|already called|missed (my|token|the))\b/i;
  // a plain wish to book ("book me, I have old reports") stays a booking, unless the thing itself is not ours to book
  const WANT = /(బుక్ చె(య్|య్యండి)|బుక్ చేయ(ండి|ాలి)|అపాయింట్\S* (కావాల|పెట్ట|ఇవ్వ)|(డాక్టర్|గారి)\S* (ని |కి )?(చూపించాల|కలవాల|చూడాల))|\b(book (a|an|the|me)|(want|need) (to (see|meet)|an? (appointment|doctor)|.*token))\b/i, HARD = /స్కాన్|ల్యాబ్|టెస్ట|ఇన్సూ|బిల్ల|రూమ్|బెడ్|అడ్మి|డెలివరీ|శాంపిల్|\b(scan|lab|mri|ct|tests?|insurance|bill|room|bed|package|sample)\b|ఫీజు|ఎంత/i;
  const VISIT = /(విజిటింగ్|సందర్శన) ?(టైమ|సమయ|అవర్స్)|\bvisiting (hours|time\w*)/i;
  // which of the details a hospital can fill in (words.js, facts) a question is about. Insurance, bills, stock, and what is happening right now have no place to be filled: null.
  const T_ = "ఎప్పుడ|ఎప్పటి|ఎన్నింటి|ఎన్ని (గంట|రోజు)|ఎంత (సేప|వరకు|టైమ)|టైమ|సమయ|తెరు|తెరిచి|ఓపెన్|క్లోజ్|మూసే|ఉదయం|రాత్రి|సాయంత్రం|ఆదివారం|24|\\b(when|how long|hours|time|timings?|open\\w*|clos\\w*|night|sunday|morning)\\b";
  const LAB = "టెస్ట|పరీక్ష|ల్యాబ్|లాబ్|స్కాన్|స్కానింగ్|ఎక్స్ ?-?రే|ఈసీజీ|ఎంఆర్ఐ|ఎకో(?= |$)|యాంజియో|ఆంజియో|మామోగ్ర|అల్ట్రాసౌండ్|చెకప్|డయాగ్నస్టిక్|శాంపిల్|\\b(tests?|lab|laboratory|scans?|scanning|x-?rays?|mri|ct|ecg|eeg|echo|ultrasound|mammo\\w*|diagnostic|check ?-?up|angio\\w*)\\b";
  const PRICE = "ఎంత|ధర|రేటు|ఖర్చు|ఫీజు|ఛార్జ|చార్జ|\\b(cost|price|fees?|charges?|rates?|how much)\\b", REP = "రిపోర్ట|రిజల్ట్|\\b(reports?|results?)\\b", SHOP = "ఫార్మసీ|మెడికల్ షాప్|మందుల షాప్|\\b(pharmacy|medical shop|chemist)\\b";
  const re = (a) => new RegExp(a, "i"), both = (a, b) => [re(a), re(b)];
  const NOT_KEPT = /ఇన్సూ?రెన్స|బీమా|క్యాష్ ?-?లెస్|క్లెయిమ్|పాలసీ|రీ ?-?యింబర్స్|ఆరోగ్య ?శ్రీ|ఆయుష్మాన్|కార్పొరేట్|బిల్ల|రసీదు|రిసిప్ట్|రిఫండ్|వాపస్|డిస్కౌంట్|తగ్గి|స్టాక్|ఖాళీ (ఉందా|ఉన్నాయా)|బెడ్ (దొరుకు|ఉందా)|రెడీ|వచ్చిందా|రాలేదు|పంపారా|తప్పు|పోతే|పోయింది|ముందు ఏం|ఖాళీ కడుపు|నీళ్ళు|ఫాస్టింగ్|తిన్న|మెటల్|ఇంప్లాంట్|లేడీ|బ్రాంచ్|తిరిగి ఇస్త|మిగిలిన|మార్చ|మారిత|మారత|అప్ ?గ్రేడ్|క్యాన్సిల్|రీషెడ్యూల్|ఐడీ|అప్డేట్|రౌండ్స్|వార్డుకి ఎప్పుడు|టీవీ|వై-? ?ఫై|కర్టెన్|ప్రైవసీ|బాత్రూమ్|జనరేటర్|పవర్|వెంటిలేటర్|ఐసోలేషన్|నర్సింగ్|ఫిల్మ్|(స్కాన్|మెషిన్)\S* .*ఎంత (సేపు|సమయం)|డాక్టర్\S* .*(గది|రూమ్)|ఫోన్ నంబర్|(అడ్మిషన్|IP) నంబర్|\b(insur\w+|cash ?-?less|claims?|polic(y|ies)|reimburse\w*|aa?rogyasri|ayushman|corporate|bills?|billing|receipts?|refund\w*|discount\w*|in stock|vacant|beds? available|ready\?|lost|wrong|nabl|preparation|empty stomach|fasting|after meal|metal|implant|female|lady|branch|cancel\w*|reschedule|upgrade|update|rounds|tv|wi-?fi|curtains?|bathroom|generator|ventilator|isolation|nursing|film|waiting room|ip number|container)\b|\bis my\b|\bhow long does\b.*\btake\b|\b(dr|doctor)\b.*\broom\b|\broom\b.*\b(dr|doctor)\b/i;
  const DETAIL = [
    ["emergency", /ఎమర్జెన్సీ(?!.*(ఫీజు|ఛార్జ|చార్జ|కట్టాల))|క్యాజువాలిటీ|\b(emergency|casualty)\b(?!.*\b(fees?|charges?)\b)/i], ["ambulance", /అంబులెన్స్|\bambulance\b/i],
    ["home_sample", ...both("ఇంటికి|ఇంట్లో|హోమ్|\\bhome\\b", "శాంపిల్|బ్లడ్|రక్త|ల్యాబ్|కలెక్షన్|టెస్ట|\\b(sample|blood|lab|collection|tests?)\\b")],
    ["shop_home", ...both("ఇంటికి|హోమ్|డోర్|డెలివరీ|\\b(home|door|delivery)\\b", "మందు|ఫార్మసీ|టాబ్లెట్|డోర్ డెలివరీ|\\b(medicines?|tablets?|pharmacy)\\b")],
    ["shop_time", ...both(SHOP, T_ + "|ఉందా|ఉంటుందా|\\b(is there|available|have)\\b")], ["shop_time", /(రాత్రి|ఆదివారం|24)\S* .*మందులు దొరుకు|medicines? available (after|at|on)/i],
    ["report_get", ...both(REP, "వాట్సాప్|ఆన్ ?లైన్|కలెక్ట్|తీసుకో|పంప|ఎక్కడ|ఎలా|\\b(whats ?app|online|collect|where|how (do|can|to)|email|download|send)\\b")], ["report_time", ...both(REP, T_ + "|అదే రోజు|same day")],
    ["papers", /సర్టిఫి|రికార్డు|కేస్ షీట్|\b(certificates?|records?|case sheet)\b/i],
    ["visit", /డర్|అటెండెంట్|విజిటింగ్|పేషెంట్ని ఎ|పేషెంట్\S* .*(ఎవరైనా|ఇద్దరు|ఎంత ?మంది)|పడుకోవ|\b(attend[ae]nts?|attenders?|visiting|sleep in|stay with)\b/i],
    ["rooms", /రూమ్|రూం|గది|వార్డు|వార్డ్|ఐసీయూ|\b(rooms?|wards?|icu)\b/i], ["admit", /అడ్మి|అడ్వాన్స్|డిపాజిట్|\b(admi\w+|deposit|advance (amount|payment))\b/i],
    ["lab_time", ...both(LAB, T_)], ["test_fee", ...both(LAB, PRICE)], ["tests", re(LAB)],
    ["review", /రివ్యూ|రిపోర్ట\S* చూపి\S* .*(ఫీజు|ఎంత)|ఫాలో ?-?అప్|రెండోసారి|రీ ?-?విజిట్|(మళ్ళీ|మళ్లీ|తర్వాత|లోపు|రోజుల్లో) .*(ఫీజు|ఫ్రీ|కట్టాల)|పాత పేషెంట్|\b(review|follow ?-?up|revisit)\b|\b(new|full) fee\b|coming back/i],
    ["walkin", /వాక్ ?-?ఇన్|walk-?in|లేకుండా|నేరుగా|without (a )?booking|ప్రియారిటీ|priority/i], ["parking", /పార్కింగ్|\bparking\b/i], ["food", /క్యాంటీన్|భోజనం|టిఫిన్|\b(canteen|food|meals?)\b/i],
    ["video", /వీడియో|ఆన్ ?లైన్ (కన్సల్|డాక్టర్|ఫాలో)|ఇంటికి|హోమ్ విజిట్|డాక్టర్తో ఫోన్|\b(video|online) (consult\w*|call)|home visit|(our|my) (house|home)/i],
  ];
  const detail = (t) => NOT_KEPT.test(t) ? null : DETAIL.find(([, ...r]) => r.every((x) => x.test(t)))?.[0] ?? null;
  // what a report says is for the doctor to tell
  const MEAN = /(రిపోర్ట|రిజల్ట్|\breports?\b|\bresults?\b).*(అర్థం|అంటే ఏ|నార్మల్|ఏం ఉంది|ఏముంది|చదివి|వివరించ|బాగుందా|బాగున్నా|ఎక్కువ|తక్కువ|పాజిటివ్|నెగటివ్|\b(normal|means?|meaning|explain|understand|high|low|bad|good|positive|negative)\b)|\b(explain|read|understand) (my |the |this )?(\w+ )?(report|result)/i;
  const KIN = { much: "fee", pay2: "pay", who: "docs" }, asked = (t) => { const k = ["hosps", ...Object.keys(ASK)].find((y) => ASK[y].test(t)); return KIN[k] ?? k; };
  const BOOK = /\b(book|booking|appointment|visit|doctor|see)\b|బుక్|బుకింగ్|పేరు (రాసుకో|రాయండి)|టైమ్ ఇవ్వ|అపాయింట్|డాక్టర్|చూపించ|అపాయిట్|అప్పాయి|బుక్కు|చూడాల|కలవాల|మీట్|కన్సల్ట|స్లాట్|చెకప్|చెక్ ?అప్|టోకెన్|టికెట్|రావచ్చా|రావాల|రావొచ్చా|వస్తామ?ు?(ము|ను)(\s|$)|సీరియల్|నంబర్ రాయ|\b(ap+oin\w*|consult\w*|slot|check ?up|token|ticket|come|meet|schedule|reserve)\b/i, CANCEL = /\b(cancel\w*|cancil|stop|delete my|delete the)\b|రద్దు|(క్యా|కా|కే|కె)న్స[ిె]?ల్(?!ట)|(బుకింగ్|అపాయింట్\S*) ?(ని |ను )?(తీసేయ|తీసెయ్|కట్ చే|ఆపే)|టోకెన్ వద్దు|ఒకటి తీసే|remove one|double book/i;
  // only when no booking is being made: "I cannot come", "I do not want the appointment"
  const UNDO = /రాలేను|రాలేం|రాలేక|\b(can ?not|can'?t|won'?t|not able to) (come|make it)\b|(don'?t|do not|no longer) (want|need) (the |my |that )?(appointment|booking)|(బుకింగ్|అపాయింట్\S*|booking|appointment) ?వద్దు|అక్కర్లేదు|అవసరం లేదు|not coming|రావట్లేదు|రావడం లేదు|రారు ఇవాళ|రాను(?=[ ,.]|$)|(slot|token) ?(ని )?వద్దు|(don'?t|do not) need .*(slot|token|booking|appointment)|remove my name|forget (my|the) (appointment|booking)|(remove|drop) (the|my|this) (booking|appointment)/i;
  // other ways of asking
  const EARLY = /\b(earliest|soonest|asap|as soon as|(first|next) (available|free)|any ?time|any doctor|anyone)\b|త్వరగా|తొందరగా|వీలైనంత|మొదటి ఖాళీ|ఎవరైనా|ఎవరైన|ఏ డాక్టర్ ?అయినా|ఏ డాక్టరైనా|ఏ సమయమైనా|ఎప్పుడైనా|ఏ టైమ్? ?అయినా|ముందుగా ఎప్పుడు|ఎప్పుడు ఖాళీ|ఖాళీ ఎప్పుడు|నెక్స్ట్|ఎర్లీ|ఫాస్ట్|అర్జెంట్|\b(urgent(ly)?|early appointment|next (available )?(free )?slot|when can i (see|come|meet|get)|when is the next)\b|ఎవరు ?ఉ?న్నా(?!ర)|ఎవరున్నా(?!ర)|ఇప్పుడే|quickest|fastest|whoever|right now|immediately|వెంటనే|అందరికంటే ముందు|అన్నిటికంటే ముందు/i;
  const FREE = /\b(available|free|slots?|on duty)\b|\bis (there|the doctor)\b|ఖాళీ|ఉన్నార|ఉంటార|ఉండర|లేరా|వస్తార|వచ్చార|రారా|ఉన్న[రడ]|ఉన్నాడ|ఉంట[రడ]|ఉంటాడ|లేడా|సెలవ|లీవ్|(ఓపీ|హాస్పిటల్|\bop) (ఉందా|నడుస్త)|ఉంటుంద|ఓపెన్|తెరిచి|అందుబాటు|అవైలబుల్|డ్యూటీ|దొరుకుతార|చూస్తార|\b(will|does|did) (the |dr\.? ?|doctor )\w+.*\b(come|sit|visit)|\b(coming|on leave|working|open|in today|in tomorrow)\b|\b(is|are) (the |there |dr\b|doctor\b)|\bcan i (see|meet)\b|\bany (\w+ ){0,2}(doctor|specialist|\w+ist|\w+ian)\b|\bdo you have an? \b|\bdoctor there\b|ఉన్నట్ట|ఉంటే చెప్ప|\b(be|around) (there|today|tomorrow)\b|\b(is|will) (dr\.? ?|doctor )\w+ (be |around)/i;
  const AGAIN = /\b(repeat|say (it|that) again|pardon|what did you say|come again)\b|మళ్ళీ చెప్ప|మళ్లీ చెప్ప|మరోసారి|ఏమన్నార|ఏం ?చెప్పార|వినపడలేదు|వినిపించలేదు/i;
  const HELP = /^(help|help me)$|what can (you|i)|how does (this|it) work|సహాయం|హెల్ప్|ఏం ?చేయగల|ఏమి చేయగల|ఏం ?అడగ|^ఎలా (బుక్|అపాయి)|హెల్ప్ కావాలి|how (do|can|to) (i |we )?(book|make)|ఎలా (బుక్|book) చేయ/i;
  const HELLO = /^(hi|hello|hey|namaste|good (morning|afternoon|evening)|గుడ్ (ఉదయం|మార్నింగ్|ఈవినింగ్|సాయంత్రం|మధ్యాహ్నం|ఆఫ్టర్ ?నూన్)|నమస్తే|నమస్కారం|హలో|హాయ్)( (అండి|సార్|మేడమ్|మేడం|there|sir|madam|doctor|డాక్టర్))*$/i, THANKS = /\bthank|\bthat'?s all\b|^(ok(ay)? )?bye|ధన్యవాద|థాంక్|థ్యాంక్|థాంక్యూ|^బై(\s|$)|ఇక చాలు|^చాలు/i;
  const MOVE = /\b(change|move|shift|postpone|reschedule)\b.*\b(booking|appointment)|reschedule|postpone|(బుకి|అపాయి|booking|appointment).*(మార్చ|ఛేంజ్|చేంజ్|change)|రీ ?షెడ్యూల్|పోస్ట్ ?పోన్|(బుకింగ్|అపాయింట్\S*)( సమయం| రోజు| టైమ్?)? ?(ను |ని )?(మార్చ|వాయిదా)|వాయిదా|(బుకి|అపాయి)\S* (ఇంకో|వేరే|మరో) (రోజు|టైమ్|సమయ)|(come|be) (later|earlier|late) (than|for) my|(టైమ్|సమయం|రోజు|తేదీ)\S* మార్చ\S*.*(బుకి|అపాయి)|(డేట్|తేదీ|రోజు|టైమ్|సమయం|పేరు\S*|డాక్టర్ పేరు)\S*( స్పెల్లింగ్)? తప్పు|స్పెల్లింగ్|తప్పుగా పడ|తప్పు (రోజు|డేట్|తేదీ|టైమ్|డాక్టర్|పేరు) (పెట్టా|పడ|బుక్)|పొరపాటున .*(పెట్టా|చెయ్)|బదులు|మరో దానికి మార్చ|(టైమ్|సమయం|డేట్|తేదీ|రోజు|పేరు)\S* (మార్చ|చేంజ్|ఛేంజ్|షిఫ్ట్)|షిఫ్ట్ చే|(బుకి|అపాయి)\S*ని \S*(కి|నికి|రానికి) పెట్టు|రాలేను,? .*(పెట్టండి|ఇవ్వండి)|వస్తా\S*,? మార్చ|పేరు మీద బుక్ చేశా\S* .*మార్చ|\b(wrong (date|doctor|time|name|spelling|booking)|booked wrong|(change|shift|move) .*\b(date|slot|time|booking|appointment|token))\b/i;
  const FIX = [["doc", /(another|other|different|change( the)?) doctor|(వేరే|మరో|ఇంకో) డాక్టర్|డాక్టర్\S* మార్చ/i], ["day", /(another|other|different|change( the)?) (day|date)|(వేరే|మరో|ఇంకో) (రోజు|తేదీ)|(రోజు|తేదీ)\S* మార్చ/i], ["at", /(another|other|different|change( the)?) (time|timing|slot)|(వేరే|మరో|ఇంకో) (సమయం|టైమ్?)|(సమయం|టైమ్?)\S* మార్చ/i], ["name", /(another|other|different|change( the)?) name|(వేరే|మరో) పేరు|పేరు\S* మార్చ/i]];
  const DEPT = { children: /child|pediatric|paediatric|\bbaby\b|పిల్లల|చిన్నపిల్ల|చైల్డ్|చిల్డ్రన్|పీడియా|\bkids?\b/i, women: /gyn|women|maternity|pregnan|స్త్రీ|ఆడవా|ఆడవారి|మహిళ|లేడీ|గైన|ప్రెగ్నె|నెలసరి|\bperiods?\b|గైనిక్|ప్రసూతి|గర్భ/i, bones: /\bbones?\b|ortho|ఎముక|ఆర్థో/i, heart: /\bheart\b|cardio|గుండె|కార్డియ/i,
    eye: /\beyes?\b|ophthal|కంటి|ఐ (స్పెషలిస్ట్|డాక్టర్)|కళ్ళ|కళ్ల(?! ?తిరు)/i, dental: /\bdent|teeth|tooth|పంటి|పళ్ళు|పళ్ళ|పళ్ల|దంత|(?<!సి)డెంట/i, ent: /\bent\b|\bear\b|nose|throat|చెవి|ముక్కు|గొంతు|ఈఎన్టీ/i, skin: /skin|derma|చర్మ|స్కిన్|డెర్మ/i,
    nerves: /neuro|nerve|నరాల|న్యూర|బ్రెయిన్ సర్జ|brain (doctor|surg)/i, kidney: /kidney|nephro|urolog|కిడ్నీ|యూరాల/i, stomach: /gastro|liver (doctor|special)|గ్యాస్ట్రో|లివర్ (డాక్|స్పె)|కడుపు వ్యాధు/i, cancer: /oncolog|cancer|క్యాన్సర్|ఆంకాల/i, mind: /psychiat|సైకియా|మానసిక/i, surgery: /surg|సర్జ|ఆపరేషన్/i, general: /general|physician|జనరల్|ఫిజీషియన్/i };

  // what the trouble points to, used only when no department was named and such a doctor is there
  const HINT = { children: /(బాబు|పాప|పిల్లాడి|పిల్లవాడి|పిల్ల|బిడ్డ|బేబీ|చిన్నోడి|చిన్నోడు|బుడ్డోడి|కొడుకు|కూతురి|అబ్బాయి|అమ్మాయి) ?(కి|కు)|\bbaby\b|my (son|daughter|child|kid)\b/i, bones: /మోకా|బెణికి|భుజం|మెడ నొప్పి|\b(ankle|shoulder|wrist|sprain\w*|neck pain)\b|కీళ్|నడుము|విరిగ|బ్యాక్ పెయిన్|\b(knee|joints?|back ?pain|backache|back pain|fracture|broken)\b/i };

  // ---- the same words said in other ways: English words in Telugu letters, Telugu typed in English letters
  const SAME = [[/టుడే|ఇయ్యాల|ఇయాల/g, "ఈరోజు"], [/టుమా(ర్)?ర[ోొ]/g, "రేపు"], [/సండే/g, "ఆదివారం"], [/మండే(?= |$|కి)/g, "సోమవారం"], [/ట్యూస్ ?డే/g, "మంగళవారం"], [/వెడ్నెస్ ?డే|వెన్స్ ?డే/g, "బుధవారం"], [/థర్స్ ?డే/g, "గురువారం"], [/ఫ్రైడే/g, "శుక్రవారం"], [/[సశ]ాటర్ ?డే/g, "శనివారం"],
    [/మార్నింగ్/g, "ఉదయం"], [/ఈవినింగ్/g, "సాయంత్రం"], [/ఆఫ్టర్ ?నూన్/g, "మధ్యాహ్నం"], [/నైట్/g, "రాత్రి"], [/పీ ?ఎం(?= |$)/g, "pm"], [/ఏ ?ఎం(?= |$)/g, "am"], [/ఓ ?క్లాక్/g, "o'clock"], [/హాస్పటల్/g, "హాస్పిటల్"], [/సీరియల్ (నంబర్|నెంబర్)|నంబర్ రాయండి/g, "టోకెన్ కావాలి"]];
  const NUM = { వన్: 1, టూ: 2, త్రీ: 3, ఫోర్: 4, ఫైవ్: 5, సిక్స్: 6, సెవెన్: 7, ఎయిట్: 8, నైన్: 9, టెన్: 10, లెవెన్: 11, ఎలెవెన్: 11, ట్వెల్వ్: 12, ఫిఫ్టీన్: 15, ట్వంటీ: 20, ట్వెంటీ: 20, థర్టీ: 30, ఫార్టీ: 40, ఫోర్టీ: 40, ఫిఫ్టీ: 50 };
  const ROMAN = Object.entries({ "ee ?roju|iroju|iv+ala|ee ?rojuki": "ఈరోజు", "repu|repati(ki)?": "రేపు", ellundi: "ఎల్లుండి", "aa?di ?vaa?ram": "ఆదివారం", "soma ?vaa?ram": "సోమవారం", "mangala ?vaa?ram": "మంగళవారం", "budh?a ?vaa?ram": "బుధవారం", "guru ?vaa?ram": "గురువారం", "sh?ukra ?vaa?ram": "శుక్రవారం", "sh?ani ?vaa?ram": "శనివారం",
    "udayam|podd?unn?a": "ఉదయం", "saa?yantt?h?ram": "సాయంత్రం", "madh?yaa?h?nn?am": "మధ్యాహ్నం", "raa?tri": "రాత్రి", "gantala(ku|ki)?|gantaku": "గంటలకు", "rendu": "రెండు", "moo?du": "మూడు", "naa?lugu": "నాలుగు", "ai?y?i?dh?u": "ఐదు", "aa?ru": "ఆరు", "y?edu": "ఏడు", "enimidi": "ఎనిమిది", "th?omm?idi": "తొమ్మిది", "padi": "పది", "padakondu": "పదకొండు", "pannendu": "పన్నెండు",
    "ai?y?i?dh?unnara": "ఐదున్నర", "aa?runnara": "ఆరున్నర", "y?edunnara": "ఏడున్నర", "naa?lugunnara": "నాలుగున్నర", "padinnara": "పదిన్నర", "padakondunnara": "పదకొండున్నర",
    "unn?aa?raa?|unn?aa?daa?": "ఉన్నారా", "unn?aa?ru": "ఉన్నారు", "unt[aā]a?raa?|unt?aa?daa?": "ఉంటారా", "untaa?ru": "ఉంటారు", "vasth?aa?raa?": "వస్తారా", "vasth?unn?aa?raa?": "వస్తున్నారా", "vasth?aa?ru": "వస్తారు", "leraa?|ledaa?": "లేరా", "unda+|undh?a": "ఉందా", "undi": "ఉంది", "unt?undaa?": "ఉంటుందా", "unnay[ai]?i?": "ఉన్నాయి", "evaru": "ఎవరు", "y?evaraina": "ఎవరైనా", "kaa?vaa?li": "కావాలి", "kalavaa?li": "కలవాలి", "choo?daa?li|chudali": "చూడాలి", "choo?pinchaa?li|chupinchukovali": "చూపించాలి", "raa?vach+aa?": "రావచ్చా", "raa?vaa?li": "రావాలి",
    "y?enth?aa?": "ఎంత", "th?eesukuntaa?raa?": "తీసుకుంటారా", "th?eesukuntaa?ru": "తీసుకుంటారు", "kattaa?li": "కట్టాలి", "y?epp?udu": "ఎప్పుడు", "enni": "ఎన్ని", "ekkada": "ఎక్కడ", "y?elaa?": "ఎలా", "chepp?andi|cheppu": "చెప్పండి", "pampandi": "పంపండి", "ivv?andi": "ఇవ్వండి", "maa?tlaa?daa?li": "మాట్లాడాలి", "gundelo": "గుండెలో", "sh?waa?sa": "శ్వాస", "vell?aa?li": "వెళ్ళాలి", "chey+akandi": "చేయకండి", "naa": "నా", "naa?ku": "నాకు", "mee": "మీ", "meeru": "మీరు", "pillala": "పిల్లల", "emukala": "ఎముకల", "aa?da ?vaa?ll?a": "ఆడవాళ్ళ", "kanti": "కంటి", "gunde": "గుండె", "pall?u|panti": "పళ్ళ", "charma": "చర్మ", "naraa?la": "నరాల",
    "noppi": "నొప్పి", "noppulu": "నొప్పులు", "j[wv]a?ram": "జ్వరం", "j[wv]araa?niki": "జ్వరానికి", "daggu": "దగ్గు", "vaa?nth?ulu": "వాంతులు", "mokaa?l[iu]": "మోకాలి", "nadumu": "నడుము", "kadupu": "కడుపు", "tala": "తల", "baa?(ga)?ledu": "బాగాలేదు", "baa?bu ?ki": "బాబుకి", "paa?pa ?ki": "పాపకి", "ch?aa?th?i": "ఛాతి", "oo?piri|upiri": "ఊపిరి", "spru?ha": "స్పృహ", "paa?mu": "పాము", "raktam": "రక్తం కార", "raddu": "రద్దు", "vaddh?u": "వద్దు", "chey+o?ddu": "చేయొద్దు", "maa?rch(andi|ali|aali)": "మార్చండి", "vaa?yidaa?": "వాయిదా", "raa?lenu": "రాలేను",
    "th?ondh?araga": "తొందరగా", "t[wv]araga": "త్వరగా", "kh?aa?li": "ఖాళీ", "dabbu(lu)?": "డబ్బు", "chachipov\\w*": "చచ్చిపోవాలని", "bath?akaa?lani": "బతకాలని", "ledu": "లేదు", "mand(u|ulu)": "మందు", "vesuko\\w*": "వేసుకోవాలి", "avunu": "అవును", "sare": "సరే", "haa?|aa": "ఆ", "dhanyavaa?d\\w*": "ధన్యవాదాలు", "namaskaa?ram": "నమస్కారం", "em|emi": "ఏం", "enti": "ఏంటి", "cheyagala\\w*": "చేయగలరు", "chey+aa?li": "చేయాలి", "chey+andi|chesey\\w*": "చేయండి", "ch?estaa?raa?": "చేస్తారా", "ch?estaa?ru": "చేస్తారు", "varsham": "వర్షం", "peru": "పేరు", "ippudu": "ఇప్పుడు", "andi": "అండి", "garu": "గారు", "e": "ఏ", "ki": "కి" }).map(([k, v]) => [new RegExp(`^(?:${k})$`, "i"), v]);
  const PAIR = /\b(ee roju|babu ki|paapa ki|papa ki|aada valla|(?:soma|budha|guru|shukra|shani|adi|aadi|mangala) vaa?ram)\b/gi;
  function norm(t) {
    let x = t.replace(/[\u200b-\u200d]/g, "").replace(/\s+/g, " ");
    for (const [a, b] of SAME) x = x.replace(a, b);
    // Telugu in English letters: only when at least one clearly Telugu word is there, so English and names stay as they are
    const words = x.replace(PAIR, (m) => m.replace(" ", "")).split(" "), te = words.map((w) => /^[a-z]+[?.!,]*$/i.test(w) ? ROMAN.find((r) => r[0].test(w.replace(/[?.!,]+$/, "")))?.[1] : undefined);
    const sure = te.some((v, i) => v && words[i].length > 3) || (te[0] && words.length < 3);
    return words.map((w, i) => (sure && te[i]) || w.replace(/^([\u0c00-\u0c7f]+?)(కి|కు)?$/, (m, a, b) => Object.hasOwn(NUM, a) ? NUM[a] + (b ? " గంట" : "") : m)).join(" ");
  }

  // A patient's name, or someone talking? Telugu or English letters only, four words at most, and no words that belong to a sentence.
  const TALKING = /(^|\s)(నంబర్\S*|నెంబర్\S*|రిసెప్షన్\S*|బుకింగ్\S*|అపాయి\S*|ఇవ్వ\S*|మాట్లాడ\S*|మార్చ\S*|మనిషి\S*|రూమ్\S*|పార్కింగ్\S*|రిపోర్ట్\S*|ఫీజు\S*|లేట్\S*|క్యాన్సిల్\S*|రద్దు\S*|bookings?|appointments?|reception|number|parking|rooms?|reports?|fees?|cancel|లేదు|కాదు|వద్దు|అర్థం|అర్ధం|భాష|కావాలి|కావాల|చెప్ప\S*|చెబు\S*|ఏమి|ఏంటి|ఏం|ఏ|ఎందుకు|ఎలా|ఎవరు|ఎవరి|ఎప్పుడు|ఎక్కడ|ఉంది|ఉందా|ఉన్నా\S*|అవ్వడం|అవడం|అవుతు\S*|కావడం|రావడం|రావట్లేదు|చేయ\S*|చెయ్య\S*|డాక్టర్\S*|హాస్పిటల్\S*|హలో|సమయం|టైమ్|రోజు|రేపు|ఈరోజు|తెలుగు|తెలుగులో|ఇంగ్లీష్|లాంగ్వేజ్|బుక్|బుకింగ్|ఆగండి|నాకు|మీకు|మీరు|నేను)(?=\s|$)|\b(language|understand|understood|not|don'?t|what|why|how|who|when|where|is|are|was|can|could|want|need|please|doctor|hospital|hello|tomorrow|today|time|the|you|your|speak|speaking|english|telugu|book|booking|wait|yes|no)\b/i;
  const LETTERS = /^[\p{Script=Telugu}\p{Script=Latin}][\p{Script=Telugu}\p{Script=Latin}\s.'\u200c\u200d-]*$/u;
  // a booking already made, not the one being made now
  const OLD = /(^|\s)(నా|మా|పాత|ముందు|మొన్న|నిన్న|my|our|old|existing|earlier|previous)(\s+\S+){0,2}\s+(బుకి|అపాయి|టోకెన్|booking|appointment|token)/i, STOP = /^(ఈ |నాకు )?(కొత్త )?(బుకింగ్|అపాయింట్\S*) (వద్దు|అవసరం లేదు|అక్కర)|\b(don'?t|do not) (book|want (to book|this|an? app))/i;
  const okName = (n) => typeof n === "string" && n.length > 1 && n.length <= 60 && LETTERS.test(n) && n.split(/\s+/).length < 5 && !TALKING.test(n);

  // ---- words to numbers, days and times
  const TE = { ఒంటి: 1, ఒకటి: 1, రెండు: 2, రెండి: 2, మూడు: 3, మూడి: 3, నాలుగు: 4, నాలుగి: 4, ఐదు: 5, ఐది: 5, అయిదు: 5, ఆరు: 6, ఆరి: 6, ఏడు: 7, ఏడి: 7, ఎనిమిది: 8, తొమ్మిది: 9, పది: 10, పదకొండు: 11, పదకొండి: 11, పన్నెండు: 12, పన్నెండి: 12, పదిహేను: 15, ఇరవై: 20, ఇరవయ్యి: 20, ముప్పై: 30, ముప్ఫై: 30, నలభై: 40, యాభై: 50, అయిదు: 5 };
  const TEN = new RegExp(`^(${Object.keys(TE).sort((a, b) => b.length - a.length).join("|")})(ంటికి|ంటికే|ంటి|న్నర\\S*|ంపావు\\S*|ంబావు\\S*|కి|కు|గంట\\S*)?$`);
  const EN = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50 };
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
      .replace(/(\d{1,2}) (?:గంట )?ముప్పావు/g, "$1:45").replace(/(\d{1,2}) (?:గంట )?పావు/g, "$1:15").replace(/(^| )([2-5])0 ([1-9])(?= )/g, (_, a, b, c) => `${a}${b}${c}`)
      // the hour and the minutes said apart: "12 10", "12 గంటల 10 నిమిషాలకు", "ten past twelve". not "10 to 12", not a date, not a phone number
      .replace(/ (\d{1,2}) (?:minutes? )?past (\d{1,2})(?= )/g, (m, a, b) => +a < 60 && +b < 13 ? ` ${b}:${a.padStart(2, "0")}` : m)
      .replace(/(\S*) (\d{1,2}) (గంట\S* )?(?:దాటి\S* )?(\d{1,2})( నిమిష\S*| minutes?)?(?= (\S*))/g, (m, before, h, g, n, min, after) => +h > 0 && +h < 24 && +n < 60 && (min || ((n.length === 2 || (n === "5" && +h > 5)) && !/^(గంట.|మధ్య|తేదీ|తారీ|వ$)/.test(after))) && !/^\D*\d+$/.test(before) && !/^\d/.test(after) && !MONTH.some((r) => new RegExp(`^(${r.trim()})`, "i").test(before)) ? `${before} ${h}:${n.padStart(2, "0")}` : m);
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
    const c4 = loose || part ? / (\d{1,2})([0-5]\d)(?= )/.exec(s) : null, a = / (\d{1,2}):(\d\d)/.exec(s) ?? (c4 && +c4[1] > 0 && +c4[1] < 24 ? c4 : null), b = a ? null : / (\d{1,2})(?= ?(?:గంట|o'? ?clock|a\.? ?m\b|p\.? ?m\b))/i.exec(s) ?? /\bat (\d{1,2})(?= )/.exec(s) ?? (loose || part ? / (\d{1,2})(?= )/.exec(s) : null);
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
    return o.replace(/^john/, "jan").replace(/^mary$/, "meri").replace(/(ai?y+ah?|aiah)$/, "aia").replace(/^syed/, "sayad").replace(/ay[iu]/g, "ai").replace(/ch/g, "c").replace(/ph|f/g, "p").replace(/([kgtdbs])h/g, "$1").replace(/ck|q/g, "k").replace(/x/g, "ks").replace(/w/g, "v").replace(/z/g, "j").replace(/ee/g, "i").replace(/oo/g, "u").replace(/y$/, "i").replace(/m(?=[pb])/g, "n").replace(/(avu|ao|au)$/, "av").replace(/(.)\1+/g, "$1");
  }
  function far(a, b) { let p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = q; } return p[b.length]; }
  const PLAIN = /^(late|dr|doctor|hospital|hospitals|clinic|test|the|and|డా|డాక్టర్|హాస్పిటల్|హాస్పటల్|ఆసుపత్రి|క్లినిక్|పరీక్ష|నర్సింగ్|హోమ్)$/i;
  // "Dr. Test Two": a name with a number in it is heard as its word and the number together ("test 2", "టెస్ట్ టూ"), never as the number alone
  const count = (w) => { const v = digits(w).toLowerCase(); return /^\d{1,2}$/.test(v) ? +v : EN[v] ?? NUM[v] ?? TE[v] ?? ({ to: 2, too: 2, టు: 2, రెండవ: 2, రెండో: 2, ఒకటో: 1, మొదటి: 1, for: 4 })[v]; };
  const cut = (n) => n.split(/[\s.,()&?!-]+/).filter(Boolean), TITLE = /^(dr|doctor|hospitals?|clinic|the|and|డా|డాక్టర్|హాస్పిటల్|క్లినిక్)$/i;
  const numbered = (n) => { const a = cut(n).filter((w) => !TITLE.test(w)); return a.length === 2 && count(a[1]) && !/^\d/.test(a[0]) ? [sound(a[0]), count(a[1])] : null; };
  const parts = (n) => cut(n).filter((w) => !PLAIN.test(w)).map(sound).filter((x) => x.length > 2);
  const forms = (w) => [sound(w), sound(w.replace(/(గారి\S*|గారు|ని|కి|ను|తో|లో)$/, ""))];
  const near = (s, p) => s.length > 2 && far(s, p) <= (Math.min(s.length, p.length) < 5 ? 0 : Math.min(s.length, p.length) < 7 ? 1 : 2); // a short name must be heard exactly
  // everyday words that only sound near a name ("రోజు" is not Dr. Raju)
  const DAILY = new Set("names సాయం sayam వంకర మందులు mandulu కట్టాలా కావాలా కావాల గంటల గంటలకి గంటలకు gantala gantalaku మందుల మార్చాలా దంతాల వారంలో వారం vaaram రెడీ ready పని జ్వరానికి కంటి kanti పంటి panti పవర్ power మొత్తం mottam".split(" "));
  // how much of a name was said, and by which words. an exactly heard word beats one that only sounds near
  function heardIn(text, name) {
    const ws = cut(text), nb = numbered(name);
    if (nb) { const i = ws.findIndex((w, k) => far(sound(w), nb[0]) < 2 && count(ws[k + 1] ?? "") === nb[1]); return i < 0 ? [0, []] : [2.02, [ws[i], ws[i + 1]]]; }
    const used = [], ps = parts(name), ok = ws.filter((w) => !PLAIN.test(w) && !DAILY.has(w.toLowerCase())); let n = 0;
    // "Srinivasa Rao" heard as one word, or "Somaraju" heard as two
    const one = ps.length === 2 ? ok.find((w) => w.length > 5 && forms(w).some((v) => near(v, ps.join("")))) : null; if (one) return [2, [one]];
    const k = ps.length === 1 && ps[0].length > 5 ? ok.findIndex((w, i) => ok[i + 1] && near(sound(w + ok[i + 1]), ps[0]) && !near(sound(w), ps[0]) && !near(sound(ok[i + 1]), ps[0])) : -1; if (k >= 0) return [1, [ok[k], ok[k + 1]]];
    for (const p of ps) { const e = ok.filter((w) => forms(w).includes(p)), a = e.length ? e : ok.filter((w) => forms(w).some((v) => near(v, p))); if (a.length) { n += e.length ? 1.01 : 1; used.push(...a); } }
    return [n, used];
  }
  // the items whose name was said; the best match only, or several when they tie
  function named(text, list) {
    const score = list.map((x) => heardIn(text, x.name)[0]), best = Math.max(0, ...score);
    return best ? list.filter((_, i) => score[i] === best) : [];
  }
  // the same sentence without the names in it, so that "Dr. Test" is not a blood test and "Dr. Somaraju" is not Monday
  function without(text, list) { const w = new Set(list.flatMap((x) => heardIn(text, x.name)[1])); return w.size ? text.split(/([\s.,()&?!-]+)/).map((v) => w.has(v) ? "" : v).join("").replace(/\s+/g, " ").trim() : text; }
  const ORD = [/^(first|1|1st|మొదట\S*)$/i, /^(second|2|2nd|రెండ(వ|ో)\S*)$/i, /^(third|3|3rd|మూడ(వ|ో)\S*)$/i, /^(fourth|4|4th|నాలుగ(వ|ో)\S*)$/i, /^(fifth|5|5th|ఐద(వ|ో)\S*)$/i];

  // the same question in nearly the same words: small words do not matter, numbers must be the same, long words may have one letter different
  const SMALL = /^(అండి|సార్|మేడం|మేడమ్|మీ|మీకు|మాకు|నాకు|దగ్గర|ఉందా|ఉంటుందా|ఉన్నాయా|కావాలి|చెప్పండి|హాస్పిటల్లో|హాస్పిటల్|please|sir|madam|the|an?|is|are|there|do|does|you|have|hospital|in|at|your)$/;
  const bag = (t) => { const a = norm(t).toLowerCase().split(/[\s.,?!;:"'()-]+/).filter(Boolean), b = a.filter((v) => !SMALL.test(v)); return b.length ? b : a; };
  const alike = (p, q) => { const a = bag(p), b = bag(q); return a.length > 0 && a.length === b.length && a.every((v) => { const i = b.findIndex((z) => z === v || (!/\d/.test(v + z) && v.length > 6 && z.length > 6 && far(v, z) / Math.max(v.length, z.length) <= .15)); return i >= 0 && b.splice(i, 1); }); };
  const SEEN = /^(dr|doctors?|docs?|slots?|appointments?|bookings?|tokens?|times?|timings?|op|opd|hospital|clinic|anyone|anybody|someone|free|available|open|today|tomorrow|tonight|now|morning|afternoon|evening|night|\w+day|specialists?|physicians?|surgeons?|\w+(ists?|ians?)|lady|female|male|person|staff|one|early|earlier|late|later|next|first|other|another|more|chance|possibility|way|holiday|leave|vacancy|vacant|gap|place|visit|consultations?|check-?ups?|duty|centre|center)$/i;
  const SEENT = /డాక్ట|డా\.|హాస్పిటల్|క్లినిక్|ఆసుపత్రి|ఓపీ|స్లాట్|అపాయి|బుకి|టోకెన్|ఈరోజు|రేపు|ఎల్లుండి|వారం|సమయ|టైమ్|టైం|ఉదయం|సాయంత్రం|మధ్యాహ్నం|రాత్రి|ఎవర|ఇప్పుడు|ఖాళీ|ఏ |ఎప్పుడు|సార్|మేడ|స్పెషలి|సర్జన్|ఎన్ని|గంట|సెలవ/;
  const thing = (t) => { const m = /\b(?:is|are) there (?:an?|any|the|some) ([a-z -]+)|^(?:is|are) (?:the|your) ([a-z -]+?) (?:open|available|free)\b|\bdo you have (?:an?|any) ([a-z -]+)/i.exec(t); if (m) return !(m[1] ?? m[2] ?? m[3]).trim().split(/[\s-]+/).some((v) => SEEN.test(v)); const k = /^([\u0c00-\u0c7f ]+?) (?:ఓపెన్|తెరిచి|అందుబాటు|అవైలబుల్)/.exec(t); return !!k && !SEENT.test(k[1] + " "); };
  // may this question be kept for the hospital? only a plain question about the place: nothing about a person, their health, a name or a number
  const PERSON = /గారు|గారి|గారికి|పేరు|పేషెంట్|నాకు|నాది|(^|\s)(నా|నేను|మా|మాకు|మేము|మేం)(?=\s)|అమ్మ|నాన్న|భార్య|భర్త|కొడుకు|కూతురు|బాబు|పాప|అన్న|అక్క|తమ్ముడు|చెల్లి|తాత|\b(names?|named|mr|mrs|ms|miss|i|i'm|im|my|me|we|our|us|patient|wife|husband|son|daughter|mother|father|mom|dad|brother|sister|uncle|aunt|friend)\b/i;
  const QLIKE = /\?\s*$|ఉందా|ఉన్నా|ఉంటుందా|ఎంత|ఎవరు|ఎప్పుడు|ఎక్కడ|ఎలా|ఏ |ఏం|ఇస్తారా|చేస్తారా|\b(is|are|do|does|can|how|what|who|when|where|which|have)\b/i;
  const keepable = (q, me) => { const t = norm(q); return q.length <= 100 && q.split(/\s+/).length <= 12 && QLIKE.test(t) && !(q.match(/\p{Nd}/gu)?.length > 3) && !/@|https?:/i.test(q) && ![PERSON, MED, SYMPTOM, CARE, SELF, EMERG, MEAN, KINW].some((r) => r.test(t) || r.test(q))
    && ![me.name, ...me.bookings.map((b) => b.name)].some((n) => String(n ?? "").split(/\s+/).some((v) => v.length > 2 && q.toLowerCase().includes(v.toLowerCase()))); };
  async function turn(st0, text, { me, api, l, ai }) {
    const x = (a, b) => l ? b : a, w = (k) => W[k][l], dept = (k) => (W.depts[k] ?? W.depts.other)[l];
    const clock = (t) => `${(+t.slice(0, 2) + 11) % 12 + 1}:${t.slice(3)}`, time = (t) => l ? `${clock(t)} ${t < "12" ? "AM" : "PM"}` : `${w(partOf(t))} ${clock(t)}`;
    const day = (d) => { const g = Math.round((Date.parse(d) - Date.parse(me.today)) / 864e5); return `${g === 0 ? w("today") : g === 1 ? w("tomorrow") : W.week[l][new Date(d).getUTCDay()]} ${+d.slice(8)}/${+d.slice(5, 7)}`; };
    const hs = me.hospitals.filter((h) => h.doctors.length), raw = String(text ?? "").trim().slice(0, 200).replace(/\b(?!(?:what|who|that|it|let|where|when|how|he|she|there|here|name|today|tomorrow|patient)['’])([a-z]+)['’]s\b/gi, "$1"); // "Dr. Ravi's fee"
    let said = norm(raw), s = numbers(said);
    let st = { ...st0, o: [] }, pre = "", asked0 = raw, lack = null;
    const missed = st.miss ?? 0, unknown = st.nod, guess = st.g, asked12 = st.no; delete st.no; delete st.last; delete st.miss; delete st.nod; delete st.g;
    const hosp = () => hs.find((h) => h.id === st.hosp), doc = () => hosp()?.doctors.find((d) => d.id === st.doc);
    const out = (t, o = [], more = {}) => { const say = pre + (more.say ?? t); st.o = o; st.last = [pre + t, say]; const nums = hs.filter((h, n) => h.phone && (pre + t).includes(h.phone) && hs.findIndex((y) => y.phone === h.phone) === n); // a number in the answer is also a button to call
      return { t: pre + t, o: o.map((a) => a[0]), st, call: nums.slice(0, 4).map((h) => [nums.length > 1 ? h.name : "", h.phone.replace(/[^\d+]/g, "")]), ...more, ...(lack && { lack }), say }; };
    // what the page could not answer, for the hospital to answer later: a known subject is kept as our own ready question, never in the person's words
    const note = (key) => { const h = hosp() ?? (hs.length === 1 ? hs[0] : null); if (h && (key || keepable(asked0, me))) lack = key ? { h: h.id, key } : { h: h.id, q: asked0 }; };
    const HOME = () => [[w("newb"), "book"], [x("డాక్టర్లు, ఫీజు", "Doctors and fees"), "ask", "docs"], [x("మొదటి ఖాళీ సమయం", "Earliest free time"), "early"], ...(live().length ? [[w("t_mine"), "ask", "mine"]] : [])];
    const live = () => { const n = new Date(Date.now() + 330 * 6e4).toISOString(), now = n.slice(0, 10) + n.slice(11, 16); return me.bookings.filter((b) => (b.status === "asked" || b.status === "confirmed") && b.day + b.at >= now).reverse(); };
    const line = (b) => `${b.name}: ${b.doctor}, ${b.hospital}. ${day(b.day)}, ${time(b.at)}. ${w(b.status)}.${b.status === "confirmed" && b.token ? ` ${w("token")} ${b.token}.` : ""}`;
    // with more than one hospital, a doctor is always said together with the hospital. st.docs: doctors of the same name, until one is chosen
    const many = hs.length > 1, at = (d) => hs.find((h) => h.doctors.some((y) => y.id === d.id)), full = (d) => many ? `${d.name} (${at(d).name})` : d.name, lab = (d) => many ? `${d.name}, ${at(d).name}` : d.name;
    const few = () => { const a = hs.flatMap((h) => h.doctors).filter((d) => st.docs?.includes(d.id) && (!hosp() || at(d).id === st.hosp)), b = a.filter((d) => d.dept === st.dept); return b.length ? b : a; };
    const choose = (d) => { st.doc = d.id; st.hosp = at(d).id; st.docs = null; };
    const about = (d) => `${full(d)}, ${dept(d.dept)}, ${w("fee")} ₹${d.fee}`;
    const hours = (d) => `${d.days.length === 7 ? x("ప్రతి రోజు", "every day") : d.days.map((n) => W.week[l][n]).join(", ")}, ${time(d.t1_from)} ${x("నుంచి", "to")} ${time(d.t1_to)}${x(" వరకు", "")}${d.t2_from ? `, ${time(d.t2_from)} ${x("నుంచి", "to")} ${time(d.t2_to)}${x(" వరకు", "")}` : ""}`;
    const reception = (h) => h?.phone ? x(`రిసెప్షన్ నంబర్ ${h.phone}.`, `Reception: ${h.phone}.`) : x("రిసెప్షన్ నంబర్ ఇంకా ఇవ్వలేదు.", "The reception number is not given yet.");
    const clear = () => { st = { o: [] }; };

    // ask for the next missing thing
    async function next() {
      if (!hs.length) { clear(); return out(x("ఇంకా హాస్పిటల్ లేదు.", "There is no hospital yet.")); }
      if (many && !doc() && !st.q && few().length) {
        let c = few();
        if (c.length > 1 && st.day) { // the day may leave only one of them
          const all = await Promise.all(c.map(async (d) => ({ d, f: (await api({ do: "slots", doctor: d.id })).days.find((y) => y.day === st.day) }))), yes = all.filter((y) => y.f?.times.length);
          if (yes.length === 1) { pre += all.filter((y) => y !== yes[0] && y.f).map((y) => why(y.d, y.f) + "\n").join(""); c = [yes[0].d]; }
        }
        if (c.length === 1) { choose(c[0]); pre += about(c[0]) + ".\n"; }
        else { st.k = "doc"; return out(x("ఎవరు కావాలి?", "Which one?") + "\n" + c.slice(0, 10).map((d) => about(d) + ".").join("\n"), c.slice(0, 10).map((d) => [lab(d), "doc", d.id]), { say: x("ఎవరు కావాలి? ", "Which one? ") + c.slice(0, 3).map(full).join(", ") + "." }); }
      }
      if (!hosp()) { const f = few().map((d) => at(d).id), c = hs.filter((h) => f.length ? f.includes(h.id) : !st.dept || h.doctors.some((d) => d.dept === st.dept)); if (c.length === 1) st.hosp = c[0].id; else if (!c.length) { pre += x(`${dept(st.dept)} డాక్టర్ ఇక్కడ లేరు.\n`, `There is no doctor here for: ${dept(st.dept)}.\n`); st.dept = null; return next(); } else { st.k = "hosp"; return out(x("ఏ హాస్పిటల్ కావాలి?", "Which hospital?"), c.slice(0, 10).map((h) => [h.name, "hosp", h.id]), { say: x("ఏ హాస్పిటల్? ", "Which hospital? ") + c.slice(0, 3).map((h) => h.name).join(", ") + "." }); } }
      if (st.q) { const q = st.q; st.q = null; asked0 = st.qr ?? raw; delete st.qr; return answer(q); }
      if (!doc()) {
        const all = hosp().doctors; let c = st.dept ? all.filter((d) => d.dept === st.dept) : all;
        if (!c.length && hs.some((h) => h.doctors.some((d) => d.dept === st.dept))) { pre += x(`${hosp().name}లో ${dept(st.dept)} డాక్టర్ లేరు. వేరే చోట ఉన్నారు.\n`, `${hosp().name} has no doctor for: ${dept(st.dept)}. Another place has.\n`); st.hosp = null; const a = await next(); return a; }
        if (!c.length) { pre += x(`${hosp().name}లో ${dept(st.dept)} డాక్టర్ లేరు.\n`, `${hosp().name} has no doctor for: ${dept(st.dept)}.\n`); st.dept = null; c = all; }
        if (c.length === 1) { st.doc = c[0].id; pre += about(c[0]) + ".\n"; } else { st.k = "doc"; return out(x("ఏ డాక్టర్ కావాలి?", "Which doctor?") + "\n" + c.slice(0, 10).map((d) => about(d) + ".").join("\n"), c.slice(0, 10).map((d) => [lab(d), "doc", d.id]), { say: x("ఏ డాక్టర్? ", "Which doctor? ") + c.slice(0, 3).map((d) => d.name).join(", ") + "." }); }
      }
      if (st.at) { if (st.name) return confirm(); return askName(); }
      const { days } = await api({ do: "slots", doctor: st.doc }), open = days.filter((d) => d.times.length);
      if (!open.length) { const d = doc(); st.doc = st.day = st.want = null; st.k = null; return out(x(`${full(d)} దగ్గర ఈ వారం ఖాళీ లేదు. `, `${full(d)} has no free time this week. `) + reception(hosp()), HOME()); }
      let f = days.find((d) => d.day === st.day);
      if (!f?.times.length) { if (st.day) pre += f ? why(doc(), f) + "\n" : x("7 రోజుల లోపు మాత్రమే బుక్ చేయవచ్చు.\n", "You can book only within 7 days.\n"); st.day = null; st.k = "day"; return out(x("ఏ రోజు రావాలి?", "Which day?"), open.map((d) => [day(d.day), "day", d.day])); }
      st.k = "at";
      const pick = (c) => c.map((t) => [time(t), "at", t]), some = (c, n = 6) => c.length <= n ? c : Array.from({ length: n }, (_, i) => c[Math.round(i * (c.length - 1) / (n - 1))]);
      if (st.want) {
        const want = st.want, c = f.times.filter((t) => fits(t, want)); st.want = null;
        if (c.length === 1) { st.at = c[0]; return next(); }
        if (c.length) return out(x(`${day(f.day)}, ఏ సమయం?`, `${day(f.day)}, what time?`), pick(some(c)));
        if (want.h !== null) { const aim = want.side ? aimOf(want) : (want.h % 12 + (want.part ? (want.part === "am" ? 0 : 12) : f.times.some((t) => t >= "12") && !f.times.some((t) => +t.slice(0, 2) === want.h % 12) ? 12 : 0)) * 60 + want.m; const c3 = [...f.times].sort((a, b) => Math.abs(mins(a) - aim) - Math.abs(mins(b) - aim)).slice(0, 3).sort(); const said12 = want.side ? null : hhmm(aim), reason = said12 ? notAt(doc(), f, said12) : x("ఆ సమయం ఖాళీ లేదు.", "That time is not free."), best1 = [...c3].sort((a, b) => Math.abs(mins(a) - aim) - Math.abs(mins(b) - aim))[0];
          // the same time asked for again: one clear offer, not the same sentence
          if (said12 && asked12 === f.day + said12) { const o = pick(c3); st.g = ["at", best1, "at", o]; return out(x(`${time(said12)}కి కుదరదు. ${time(best1)}కి బుక్ చేయాలా?`, `${time(said12)} is not possible. Shall I take ${time(best1)}?`), [[w("yes"), "guess", true], [w("no"), "guess", false], ...o]); }
          if (said12) st.no = f.day + said12;
          return out(x(`${reason} దగ్గరలో ఇవి ఉన్నాయి. ఏది కావాలి?`, `${reason} These are near it. Which one?`), pick(c3), { say: x(`${reason} ${c3.map(time).join(", ")} ఉన్నాయి.`, `${reason} I have ${c3.map(time).join(", ")}.`) }); }
        pre += x(`${w(want.part === "pm" ? "eve" : want.part)} ఖాళీ లేదు.\n`, `Nothing free then.\n`);
      }
      return out(x(`${day(f.day)}, ఏ సమయం? ${time(f.times[0])} నుంచి ${time(f.times.at(-1))} వరకు ఖాళీలు ఉన్నాయి.`, `${day(f.day)}, what time? There are free times from ${time(f.times[0])} to ${time(f.times.at(-1))}.`), pick(some(f.times)), { say: x(`${day(f.day)}, ఏ సమయం?`, `${day(f.day)}, what time?`) });
    }
    const askName = () => { st.k = "name"; return out(x("పేషెంట్ పేరు చెప్పండి.", "What is the patient's name?"), [...new Set([me.name, ...me.bookings.map((b) => b.name)])].filter(okName).slice(0, 4).map((n) => [n, "name", n]).concat([[x("వేరే సమయం", "Another time"), "fix", "at"], [x("బుకింగ్ వద్దు", "Do not book"), "drop"]])); };
    const confirm = () => { st.k = "ok"; const d = doc(); return out(x(`${st.name} పేరుతో, ${d.name}, ${hosp().name}, ${day(st.day)}, ${time(st.at)}. ఫీజు ₹${d.fee}, హాస్పిటల్‌లో చెల్లించండి. మీ పేరు, ఫోన్ నంబర్ హాస్పిటల్‌కు కనిపిస్తాయి. బుక్ చేయాలా?`, `For ${st.name}: ${d.name}, ${hosp().name}, ${day(st.day)}, ${time(st.at)}. Fee ₹${d.fee}, pay at the hospital. The hospital will see the name and your phone number. Shall I book it?`), [[x("అవును, బుక్ చేయండి", "Yes, book it"), "yes"], [x("పేరు మార్చండి", "Change the name"), "fix", "name"], [x("మార్చాలి", "Change"), "no"]], { say: x(`${st.name}, ${d.name}, ${day(st.day)}, ${time(st.at)}, ఫీజు ₹${d.fee}. బుక్ చేయాలా?`, `${st.name}, ${d.name}, ${day(st.day)}, ${time(st.at)}, fee ₹${d.fee}. Shall I book it?`) }); };
    async function book() {
      try {
        if (st.tried) { const m = await api({ do: "me" }); me = m.me ?? me; const b = me.bookings.find((y) => y.doctor_id === st.doc && y.day === st.day && y.at === st.at && y.name === st.name && ["asked", "confirmed"].includes(y.status)); if (b) { clear(); return out(x("ఇది ముందే హాస్పిటల్‌కు చేరింది.\n", "The hospital already has this.\n") + line(b), HOME(), { me: m.me, done: true }); } delete st.tried; }
        const r = await api({ do: "book", doctor: st.doc, day: st.day, at: st.at, name: st.name }); me = r.me ?? me; clear(); return out(x("హాస్పిటల్‌కు పంపాను. వాళ్ళు ఖరారు చేసిన తర్వాత టోకెన్ నంబర్ నా బుకింగ్‌లో కనిపిస్తుంది.", "I have sent it to the hospital. After they confirm, the token number shows in My booking."), HOME(), { me: r.me, done: true, say: x("హాస్పిటల్‌కు పంపాను.", "Sent to the hospital.") }); }
      catch (e) {
        if (e.message === "taken") { const t = st.at; st.at = null; st.want = { h: +t.slice(0, 2), m: +t.slice(3), part: null }; return next(); }
        if (e.message === "many") { clear(); return out(w("e_many"), HOME()); }
        if (e.message === "name") { st.name = null; pre = w("e_name") + "\n"; return askName(); }
        throw e;
      }
    }
    // whoever may be asked about now: the chosen doctor, the chosen department, or everyone
    const who = () => { const all = hs.flatMap((h) => h.doctors.map((d) => ({ h, d }))).filter((c) => !hosp() || c.h.id === st.hosp); const f = few().map((d) => d.id), a = doc() ? all.filter((c) => c.d.id === st.doc) : f.length ? all.filter((c) => f.includes(c.d.id)) : st.dept ? all.filter((c) => c.d.dept === st.dept) : all; return (a.length ? a : all).slice(0, 8); };
    const withDays = () => Promise.all(who().map(async (c) => ({ ...c, days: (await api({ do: "slots", doctor: c.d.id })).days })));
    // the first free time, of any doctor asked about
    async function early() {
      if (!hs.length) return next();
      const list = await withDays(), want = st.want, find = (day, w) => list.flatMap((c) => c.days.filter((f) => !day || f.day === day).flatMap((f) => f.times.filter((t) => !w || fits(t, w)).slice(0, 1).map((t) => ({ ...c, day: f.day, t })))).sort((a, b) => (a.day + a.t).localeCompare(b.day + b.t))[0];
      const b = find(st.day, want) ?? find(st.day) ?? find(); st.want = null; st.k ||= "start";
      if (!b) { clear(); return out(x("ఈ వారం ఖాళీ లేదు. ", "Nothing is free this week. ") + reception(hosp() ?? hs[0]), HOME()); }
      choose(b.d); st.day = b.day; st.at = b.t;
      pre += x(`మొదటి ఖాళీ: ${full(b.d)}, ${day(b.day)}, ${time(b.t)}.\n`, `First free time: ${full(b.d)}, ${day(b.day)}, ${time(b.t)}.\n`);
      return next();
    }
    // why one time cannot be booked, in words
    const hhmm = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
    function notAt(d, f, t) {
      const now = new Date(Date.now() + 330 * 6e4).toISOString().slice(11, 16), part = [[d.t1_from, d.t1_to], [d.t2_from, d.t2_to]].find(([a, b]) => a && t >= a && t < b);
      if (f.day === me.today && mins(t) < mins(now) + 15) return t > now ? x(`${time(t)}కి ఇప్పుడు బుక్ చేయలేం, చాలా దగ్గరలో ఉంది.`, `${time(t)} is too soon to book now.`) : x(`${time(t)} అయిపోయింది.`, `${time(t)} has already passed.`);
      if (!part) return x(`${time(t)}కి డాక్టర్ ఉండరు.`, `The doctor is not there at ${time(t)}.`);
      if (d.mins && ((mins(t) - mins(part[0])) % d.mins || mins(t) + d.mins > mins(part[1]))) return x(`${time(t)}కి అపాయింట్‌మెంట్ సమయం లేదు. ప్రతి ${d.mins} నిమిషాలకు ఒకటి ఉంటుంది.`, `There is no appointment time at ${time(t)}. They are every ${d.mins} minutes.`);
      return x(`${time(t)} ఖాళీ లేదు.`, `${time(t)} is not free.`);
    }
    // why a doctor cannot be booked on a day, in words
    const on = (d) => { const g = Math.round((Date.parse(d) - Date.parse(me.today)) / 864e5); return g === 0 ? w("today") : g === 1 ? w("tomorrow") : `${+d.slice(8)}/${+d.slice(5, 7)}`; };
    function why(d, f) {
      const wd = new Date(f.day).getUTCDay(), now = new Date(Date.now() + 330 * 6e4).toISOString().slice(11, 16), end = d.t2_to ?? d.t1_to;
      if (!d.days.includes(wd)) return x(`లేదు, ${on(f.day)} ${W.full[0][wd]}. ${full(d)} ${W.full[0][wd]} ఉండరు.`, `No. ${on(f.day)} is ${W.full[1][wd]}, and ${full(d)} does not come on ${W.full[1][wd]}s.`);
      if (f.off) return x(`లేదు, ${full(d)} ${on(f.day)} సెలవులో ఉన్నారు.`, `No, ${full(d)} is on leave ${on(f.day).toLowerCase()}.`);
      if (f.day === me.today && now >= end) return x(`లేదు, ${full(d)} ఈరోజు సమయం ${time(end)}కి అయిపోయింది.`, `No, ${full(d)} finished today at ${time(end)}.`);
      return x(`${full(d)} ${on(f.day)} వస్తారు, కానీ బుకింగ్ ఖాళీలు అయిపోయాయి.`, `${full(d)} comes ${on(f.day).toLowerCase()}, but there is no free time left to book.`);
    }
    // a question the rules do not know goes to the AI, with the hospitals' saved facts, if it is switched on for this person
    async function think(miss) {
      if (!ai) return miss();
      const r = await api({ do: "ask", q: raw, l, doctor: st.doc ?? null, day: st.day ?? null }).catch(() => null);
      if (!r?.answer) return miss();
      const c = hs.flatMap((h) => h.doctors).find((d) => d.id === r.doctor);
      if (st.k && st.k !== "start") { pre = r.answer + "\n"; return st.k === "which" ? which() : again(); }
      if (c && r.day) { st.k = "sug"; st.sug = [c.id, r.day]; return out(r.answer, [[x("బుక్ చేయండి", "Book"), "sug"], [w("no"), "drop"]]); }
      if (!c) note(); st.k = null; return out(r.answer, HOME());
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
        return out(x(`${full(b.c.d)} ${day(b.y.day)}, ${time(b.y.times[0])} నుంచి ఉంటారు. బుక్ చేయాలా?`, `${full(b.c.d)} is there ${day(b.y.day).replace("Tom", "tom")}, from ${time(b.y.times[0])}. Shall I book?`), [[w("yes"), "sug"], [w("no"), "drop"]]);
      }
      if (list.length === 1) { pre += x(`అవును, ${full(list[0].d)} ఉంటారు.\n`, `Yes, ${full(list[0].d)} is there.\n`); if (few().length) pre += all.filter((c) => c !== list[0] && c.f).map((c) => why(c.d, c.f) + "\n").join(""); choose(list[0].d); return next(); }
      st.k = "doc"; return out(x(`అవును, ${day(st.day)} డాక్టర్లు ఉంటారు:\n`, `Yes, doctors are there ${day(st.day)}:\n`) + list.map((c) => `${full(c.d)}, ${dept(c.d.dept)}: ${time(c.f.times[0])} ${x("నుంచి", "to")} ${time(c.f.times.at(-1))}${x(" వరకు", "")}.`).join("\n") + "\n" + x("ఎవరిని బుక్ చేయాలి?", "Whom shall I book?"), list.map((c) => [lab(c.d), "doc", c.d.id]), { say: x("అవును, ", "Yes, ") + list.slice(0, 3).map((c) => full(c.d)).join(", ") + x(" ఉంటారు. ఎవరిని బుక్ చేయాలి?", ". Whom shall I book?") });
    }
    const help = () => x("డాక్టర్‌ను బుక్ చేయవచ్చు, రద్దు చేయవచ్చు. డాక్టర్లు, ఫీజు, సమయాలు, ఖాళీలు, చిరునామా అడగవచ్చు. ఇలా చెప్పండి: \"రేపు సాయంత్రం పిల్లల డాక్టర్\".", "You can book or cancel a doctor, and ask about doctors, fees, timings, free times and the address. Say it like: \"children's doctor tomorrow evening\".");
    // answer a question from saved facts, then go back to where the booking was
    async function answer(q) {
      if (q === "nodata") q = "f:" + (detail(said) ?? "");
      let t;
      if (q.startsWith("f:")) { const c = hosp() ? [hosp()] : hs, a = !c.some((h) => h.facts?.[q.slice(2)]) && own(c); if (a) return tell(a); if (hosp() && !hosp().facts?.[q.slice(2)] || hs.length === 1 && !hs[0].facts?.[q.slice(2)]) note(q.slice(2)); }
      let brief; if (q === "mine") { const b = live(); brief = b.length > 1 ? x(`${b.length} బుకింగ్‌లు ఉన్నాయి. `, `You have ${b.length} bookings. `) + b.map((y) => `${y.name}, ${day(y.day)} ${time(y.at)}.`).join(" ") : undefined; t = b.length ? b.map(line).join("\n") : w("none") + "."; }
      else if (q === "pay") t = x(...(hosp() ?? (hs.length === 1 ? hs[0] : null))?.facts?.pay ? ((v) => [`ఫీజు హాస్పిటల్‌లో చెల్లించండి, ఇక్కడ ఏమీ వద్దు. తీసుకునేవి: ${v}.`, `You pay the fee at the hospital, nothing here. They take: ${v}.`])((hosp() ?? hs[0]).facts.pay.replace(/[.\s]+$/, "")) : ["ఫీజు హాస్పిటల్‌లో చెల్లించండి. ఇక్కడ ఏమీ చెల్లించనవసరం లేదు. UPI, కార్డ్ తీసుకుంటారా అనేది రిసెప్షన్‌ను అడగండి.", "You pay the fee at the hospital, nothing here. Please ask the reception if they take UPI or card."]);
      else if (q === "hosps") t = hs.map((h) => h.name + (h.place ? `, ${h.place}` : "") + ".").join("\n");
      else if (q === "help") t = help();
      else {
        const f = doc() ? [] : few();
        if (f.length > 1 && ["fee", "times", "where", "phone"].includes(q)) { t = f.map((y) => `${full(y)}, ${dept(y.dept)}: ${q === "fee" ? `${w("fee")} ₹${y.fee}.` : q === "times" ? hours(y) + "." : (q === "where" && at(y).place ? at(y).place + ". " : "") + reception(at(y))}`).join("\n"); if (st.k && st.k !== "hosp") { pre += t + "\n"; return again(); } st.k = null; return out(t, f.slice(0, 10).map((y) => [lab(y), "doc", y.id])); }
        if (!hosp()) { if (hs.length === 1) st.hosp = hs[0].id; else { st.q = q; st.qr = raw; return next(); } }
        const h = hosp(), d = doc(), of = d ? [d] : st.dept && h.doctors.some((y) => y.dept === st.dept) ? h.doctors.filter((y) => y.dept === st.dept) : h.doctors;
        t = q === "fee" ? of.map((y) => `${full(y)}: ${w("fee")} ₹${y.fee}.`).join("\n") : q === "docs" ? `${h.name}:\n` + h.doctors.map((y) => about(y) + ".").join("\n") : q === "times" ? of.map((y) => `${full(y)}: ${hours(y)}.`).join("\n")
          : q === "where" ? (h.place ? `${h.name}, ${h.place}. ` : x("చిరునామా ఇంకా ఇవ్వలేదు. ", "The address is not given yet. ")) + reception(h) : q === "phone" ? reception(h) : q.startsWith("f:") && h.facts?.[q.slice(2)] ? `${W.facts.map((g) => g[1][q.slice(2)]).find(Boolean)[0][l]}: ${h.facts[q.slice(2)].replace(/[.\s]+$/, "")}. ` + reception(h) : q === "late" ? x("దయచేసి రిసెప్షన్‌కు కాల్ చేసి చెప్పండి. ", "Please call the reception and tell them. ") + reception(h) : ((g) => g ? x(`${g[0]}: ఆ వివరం నా దగ్గర లేదు. `, `${g[1]}: I do not have that. `) : x("ఆ వివరం నా దగ్గర లేదు. ", "I do not have that. "))(q.startsWith("f:") ? W.facts.map((g) => g[1][q.slice(2)]).find(Boolean)?.[0] : null) + reception(h);
      }
      const map = q === "where" && hosp()?.place ? [hosp().name, hosp().place] : null, pin = (r) => map ? { ...r, map } : r;
      if (st.k && !["hosp", "cancel", "cancelok"].includes(st.k)) { pre += t + "\n"; return pin(await again()); }
      if (q.startsWith("f:") && !hosp()?.facts?.[q.slice(2)]) return dead(t);
      st.k = null; return pin(out(t, q === "mine" && live().length ? [[w("cancel"), "cancel"], [w("newb"), "book"]] : HOME(), { say: brief }));
    }
    const again = () => st.k && !(st.doc && st.day && st.at) ? next() : st.k === "name" ? askName() : st.k === "ok" || st.k === "which" ? confirm() : next();
    const which = () => { st.k = "which"; return out(x("ఏది మార్చాలి?", "What should I change?"), [[x("డాక్టర్", "Doctor"), "fix", "doc"], [x("రోజు", "Day"), "fix", "day"], [x("సమయం", "Time"), "fix", "at"], [x("పేరు", "Name"), "fix", "name"], [x("బుకింగ్ వద్దు", "Do not book"), "drop"]]); };
    // an old booking is cancelled in the middle of making a new one: the new one waits, then goes on
    const park = () => { const { back, hosp, doc, dept, docs, day, at, name, k, want } = st, keep = back ?? (k && !k.startsWith("cancel") && (doc || hosp || dept) ? { hosp, doc, dept, docs, day, at, name, want, k } : null); clear(); if (keep) st.back = keep; return cancel(); };
    const resume = (t, me1) => { const b = st.back; st = { ...b, o: [] }; pre += t + "\n" + x("మీ కొత్త బుకింగ్ కొనసాగిద్దాం.", "Let us go on with your new booking.") + "\n"; return Promise.resolve(again()).then((r) => me1 ? { ...r, me: me1 } : r); };
    const drop = () => { if (st.back) return resume(x("సరే, రద్దు చేయలేదు.", "Okay, I did not cancel it.")); clear(); return out(x("సరే, బుక్ చేయలేదు.", "Okay, I did not book anything."), HOME()); };
    const cancel = () => { const b = live(); if (!b.length) { if (st.back) return resume(w("none") + "."); clear(); return out(w("none") + ".", HOME()); } if (b.length === 1) { st.id = b[0].id; st.k = "cancelok"; return out(line(b[0]) + "\n" + w("sure"), [[w("yes"), "yes"], [w("no"), "no"]]); } st.k = "cancel"; return out(x("ఏది రద్దు చేయాలి?", "Which one should I cancel?"), b.map((y) => [`${y.name}, ${day(y.day)}, ${time(y.at)}`, "cid", y.id])); };
    const DO = {
      restart: () => { clear(); return out(x("సరే, మొదటి నుంచి. ఏం కావాలి?", "Okay, from the beginning. What do you need?"), HOME()); },
      guess: (v) => { const [a, id, k, o] = guess ?? []; if (v && a) return DO[a](id); st.k = k; if (!a) return again(); st.miss = missed; const c = k ? [] : every.slice(0, 6).map((d) => [lab(d), "doc", d.id]); return out(x("సరే. సరైనది కింద నొక్కండి.", "Okay. Please tap the right one below."), [...c, ...(o ?? HOME())]); },
      book: () => { st.k ||= "start"; return next(); }, ask: (v) => answer(v), hosp: (v) => { st.hosp = st.place = v; return st.q ? next() : next(); }, doc: (v) => { st.doc = v; st.docs = null; st.hosp = hs.find((h) => h.doctors.some((y) => y.id === v))?.id ?? st.hosp; return next(); }, early, sug: () => { const [a, b] = st.sug; delete st.sug; st.at = st.docs = null; st.k = "start"; DO.hospOf(a); st.doc = a; st.day = b; return next(); }, hospOf: (v) => { st.hosp = hs.find((h) => h.doctors.some((y) => y.id === v))?.id ?? null; },
      day: (v) => { st.day = v; st.at = null; return next(); }, at: (v) => { st.at = v; return next(); }, name: (v) => { st.name = v; return confirm(); }, drop, cancel, cid: (v) => { const b = live().find((y) => y.id === v); if (!b) return cancel(); st.id = v; st.k = "cancelok"; return out(line(b) + "\n" + w("sure"), [[w("yes"), "yes"], [w("no"), "no"]]); },
      fix: (v) => { if (v === "name") return askName(); if (v === "doc") { st.doc = st.dept = st.docs = null; st.day = st.at = null; } if (v === "day") st.day = st.at = null; if (v === "at") st.at = null; return next(); },
      yes: async () => { if (st.k === "cancelok") { const r = await api({ do: "cancel", id: st.id }).catch((e) => { if (e.message === "missing") return {}; throw e; }); me = r.me ?? me; if (st.back) return resume(w("cancelled") + ".", r.me); clear(); return out(w("cancelled") + ".", HOME(), { me: r.me }); } return book(); },
      no: () => { if (st.k === "cancelok") { if (st.back) return drop(); clear(); return out(x("సరే, రద్దు చేయలేదు.", "Okay, I did not cancel it."), HOME()); } return which(); },
    };

    const AGAIN1 = () => [x("మళ్ళీ మొదటి నుంచి", "Start again"), "restart"], QUOTE = `"${raw.replace(/["“”]/g, "").slice(0, 60)}"`;
    // an answer the hospital's own staff wrote for this very question. used only where the page has none, never for health questions
    const own = (list) => { if (MED.test(said) || SYMPTOM.test(said) || CARE.test(said)) return null; return list.map((h) => [h, h.qa?.find(([q]) => alike(q, asked0))?.[1]]).filter((a) => a[1]).map(([h, a]) => (many ? `${h.name}: ` : "") + a).join("\n") || null; };
    function tell(a) { if (st.k && !["hosp", "cancel", "cancelok", "start"].includes(st.k)) { pre += a + "\n"; return again(); } st.k = null; return out(a, HOME(), { own: true }); }
    // the hospital has not given that detail. the second time in a row, the doctors are offered too
    function dead(t) {
      st.k = null; st.nod = true; if (!unknown) return out(t, HOME(), { gap: true });
      const c = (hosp()?.doctors ?? every).slice(0, 6);
      return out(t + "\n" + x("డాక్టర్ పేరు చెప్పండి, లేదా కింద ఒకటి నొక్కండి.", "Say a doctor's name, or tap one of these."), [...c.map((d) => [lab(d), "doc", d.id]), ...HOME()], { gap: true });
    }
    // the closest name to what was heard, if one is clearly closest. only ever offered as a question
    function closest() {
      const list = st.k === "hosp" ? hs : st.k && !["doc", "start"].includes(st.k) ? [] : few().length ? few() : hosp()?.doctors ?? every, ws = cut(raw).filter((v) => !PLAIN.test(v) && !DAILY.has(v.toLowerCase())).map(sound).filter((v) => v.length > 2);
      const near1 = list.map((d) => ({ d, n: Math.min(1, ...(numbered(d.name) ? [numbered(d.name)[0]] : parts(d.name)).flatMap((p) => ws.map((v) => far(v, p) / Math.max(v.length, p.length)))) })).sort((a, b) => a.n - b.n);
      return near1[0] && near1[0].n <= .4 && !(near1[1] && near1[1].n - near1[0].n < .05) ? near1[0].d : null;
    }
    // not understood. every miss in a row gets a different answer, always with something to tap, and the third gives the reception
    async function miss() {
      const n = missed + 1, MISS = { gap: !st.k || st.k === "start" }, k = st.k === "start" ? null : st.k, head = pre; let o = HOME(); if (MISS.gap) note();
      if (k) { pre = ""; await (k === "which" ? which() : k.startsWith("cancel") ? cancel() : again()); o = st.o; if (st.k !== k) st.k = k; pre = head; }
      st.miss = n; delete st.last;
      const SHORT = { hosp: ["హాస్పిటల్ పేరు చెప్పండి", "Say the hospital's name"], doc: ["డాక్టర్ పేరు చెప్పండి", "Say the doctor's name"], day: ["రోజు చెప్పండి", "Say the day"], at: ["సమయం చెప్పండి", "Say the time"], name: ["పేషెంట్ పేరు మాత్రమే చెప్పండి", "Say only the patient's name"], ok: ["అవును లేదా కాదు అని చెప్పండి", "Say yes or no"], cancelok: ["అవును లేదా కాదు అని చెప్పండి", "Say yes or no"], sug: ["అవును లేదా కాదు అని చెప్పండి", "Say yes or no"], which: ["ఏది మార్చాలో చెప్పండి", "Say what to change"], cancel: ["ఏ బుకింగో చెప్పండి", "Say which booking"] }[k] ?? ["డాక్టర్ బుకింగ్, ఫీజు, సమయాల గురించి అడగండి", "Ask about booking a doctor, fees or timings"];
      const first = (o.find((a) => !["drop", "restart"].includes(a[1])) ?? [])[0], EG = { hosp: first, doc: first, day: x("రేపు", "tomorrow"), at: first, name: x("లక్ష్మి", "Lakshmi"), ok: x("అవును", "yes"), cancelok: x("అవును", "yes"), sug: x("అవును", "yes"), which: first, cancel: first }[k] ?? x("రేపు ఉదయం పిల్లల డాక్టర్", "children's doctor tomorrow morning");
      const c = hosp() ?? (hs.length === 1 ? hs[0] : null), docs = k ? [] : (hosp()?.doctors ?? every).slice(0, 6).map((d) => [lab(d), "doc", d.id]);
      if (n === 1) return out(x(`${QUOTE} అని వినిపించింది. ${SHORT[0]}, లేదా కింద నొక్కండి.`, `I heard ${QUOTE}. ${SHORT[1]}, or tap below.`), o, MISS);
      if (n === 2) {
        const d = closest(), v = d && (hs.includes(d) ? "hosp" : "doc");
        if (d) { st.g = [v, d.id, k, st.o]; return out(x(`${v === "hosp" ? d.name : full(d) + " గారా"}?`, `Did you mean ${v === "hosp" ? d.name : full(d)}?`), [[w("yes"), "guess", true], [w("no"), "guess", false]], MISS); }
        return out(x(`నెమ్మదిగా చెప్పండి. ఉదాహరణకు, "${EG}".`, `Please say it slowly. For example, "${EG}".`), [...docs, ...o], MISS);
      }
      const ring = c ? reception(c) : hs.filter((h) => h.phone).slice(0, 4).map((h) => `${h.name}: ${h.phone}.`).join(" "), [a, b] = [[x("క్షమించండి, నాకు అర్థం కాలేదు.", "Sorry, I could not understand."), x("రిసెప్షన్‌కు కాల్ చేయండి, లేదా కింద నొక్కి బుక్ చేయండి.", "Call the reception, or tap below to book.")], [x("ఇంకా అర్థం కాలేదు.", "I still could not understand."), x("కింద ఉన్న బటన్లు వాడండి, లేదా కింద రాయండి.", "Please use the buttons, or type below.")], [x("ఇది నాకు కుదరడం లేదు.", "I am not able to get this."), x("రిసెప్షన్ వాళ్ళు సహాయం చేస్తారు.", "The reception can help you.")]][n % 3];
      return out([a, ring, b].join(" "), [...docs, ...o, AGAIN1()], { gap: !k, say: a + " " + b });
    }
    const moved = () => out(live().length ? x("సమయం మార్చాలంటే, పాత బుకింగ్ రద్దు చేసి మళ్ళీ బుక్ చేయండి.", "To change it, cancel the old booking and book again.") : w("none") + ".", live().length ? [[w("cancel"), "cancel"], [w("newb"), "book"]] : HOME());
    const lost = () => {
      const a = st.k !== "name" && own(hosp() ? [hosp()] : hs); if (a) return tell(a);
      if (KINW.test(said) && st.k !== "name") pre += x("అత్యవసరం అయితే 108 కి కాల్ చేయండి.\n", "If it is an emergency, call 108.\n");
      if (st.k && st.k !== "start") return think(miss);
      if (missed || !/\?\s*$|(రా|చ్చా|దా|నా)[.!]*$|ఎంత|ఎవరు|ఎప్పుడు|ఎక్కడ|ఎలా|ఎందుకు|ఏ |ఏం|చెప్ప|ఇవ్వ|కావాలి|చేస్త|ఉన్నా|ఉంద|ఉంట|\b(is|are|do|does|can|how|what|who|when|where|why|which|tell|give|need|want|have|any)\b/i.test(said) && said.split(/\s+/).length < 4) return think(miss); // not even a question
      return think(() => { const h = hosp() ?? (hs.length === 1 ? hs[0] : null);
      note(); st.miss = missed + 1; return dead(x("ఆ వివరం నా దగ్గర లేదు. ", "I do not have that. ") + (h ? reception(h) + " " : "") + x("డాక్టర్ బుకింగ్, ఫీజు, సమయాల గురించి అడగవచ్చు.", "You can ask about booking a doctor, fees and timings.")); });
    };

    if (!said) { clear(); return out(x("నమస్తే. డాక్టర్‌ను బుక్ చేయాలా, లేదా హాస్పిటల్ గురించి అడగాలా? మాట్లాడండి.", "Namaste. Do you want to book a doctor, or ask about the hospital? Please speak."), HOME(), { say: x("నమస్తే. ఏం కావాలి?", "Namaste. What do you need?") }); }
    if (SELF.test(said)) { clear(); return out(x("మీరు ఒంటరిగా లేరు. ఇప్పుడే 14416 కి కాల్ చేయండి. ఇది టెలి మానస్, ఉచితం, 24 గంటలు. వెంటనే ప్రమాదం ఉంటే 108 కి కాల్ చేయండి.", "You are not alone. Please call 14416 now. It is Tele MANAS, free, 24 hours. If you are in danger right now, call 108."), [], { urgent: "14416" }); }
    const tap = (st0.o ?? []).find((a) => a[0].toLowerCase() === raw.toLowerCase().replace(/[.!]$/, ""));
    if (tap) return DO[tap[1]](tap[2]);
    if (guess && YES.test(said) && !dayIn(s, me.today)[0]) return DO.guess(true);
    if (guess && NO.test(said)) return DO.guess(false);
    // "emergency fee", "is there an emergency ward": a question about the place. 108 is still said first.
    const calm = EMERG.test(said) && PLACE.test(said) && !EMERG.test(said.replace(CALM, " "));
    if (EMERG.test(said) && !calm) { const h = hosp(); clear(); return out(x("ఇది అత్యవసరం కావచ్చు. వెంటనే 108 కి కాల్ చేయండి.", "This may be an emergency. Call 108 now.") + (h?.phone ? " " + reception(h) : ""), [], { urgent: "108" }); }
    if (AGAIN.test(said) && st0.last) { st = st0; return { t: st0.last[0], say: st0.last[1], o: (st0.o ?? []).map((a) => a[0]), st }; }
    const plain = said.replace(/[.!?]+$/, "");
    if (HELLO.test(plain)) return st.k ? again() : (clear(), out(x("నమస్తే. ఏం కావాలి?", "Namaste. What do you need?"), HOME()));
    if (THANKS.test(plain) && !["ok", "cancelok"].includes(st.k)) { clear(); return out(x("సరే, ధన్యవాదాలు.", "You are welcome."), HOME(), { end: true }); }
    // who was named? found before anything else, and then taken out of the sentence
    const isName = /^(my name is|the name is|patient'?s? name is|name is|(నా|పేషెంట్) పేరు) *(?=\S)/i.test(said) && (st.k === "ok" || st.k === "which");
    const every = hs.flatMap((h) => h.doctors); let hit = false, nh = [], nd = [], moves = false;
    const nm = /(?:^|\s)(\S{2,40}) (?:పేరుతో|పేరు మీద|పేరున)|\b(?:in the name of|(?:patient )?name is) ([\p{L} .]{2,40})$/iu.exec(raw.replace(/[.!?]+$/, "")), said1 = (nm?.[1] ?? nm?.[2] ?? "").trim(); if (okName(said1) && !/^(నా|మా)$/.test(said1)) st.name = said1;
    const toDoc = st.k === "name" && /^(dr\b|doctor|డాక్టర్|డా\.)/i.test(raw) && named(raw, every).length > 0;
    if (!isName && !(st.k ?? "").startsWith("cancel") && (st.k !== "name" || toDoc)) {
      // a doctor may be at any hospital: the one just named first, then the one being talked about, then all
      const heard = said1 ? raw.replace(said1, " ") : raw;
      nh = many ? named(raw, hs) : [];
      if (nh.length && /\bdr\b|doctor|డాక్టర్|డా\./i.test(raw) && !/hospital|clinic|హాస్పిటల్|హాస్పటల్|ఆసుపత్రి|క్లినిక్/i.test(raw) && named(heard, every).length) nh = []; // "Dr. Krishna" is not Krishna Hospital
      const was = doc(); if (nh.length === 1) st.place = nh[0].id; if (nh.length === 1 && nh[0].id !== st.hosp) { st.hosp = nh[0].id; st.doc = st.at = null; hit = true; }
      nd = named(heard, many ? nh.length === 1 ? nh[0].doctors : every : hosp()?.doctors ?? every);
      if (many && nh.length === 1 && !nd.length) { // the doctor named is elsewhere, or is the one talked about, asked for at another place
        const left = heard.split(/\s+/).filter((v) => !named(v, nh).length).join(" "); nd = named(left, every);
        if (nd.length) pre += x(`${nd[0].name} ${nh[0].name}లో లేరు. ఇక్కడ ఉంటారు: ${nd.map((y) => at(y).name).join(", ")}.\n`, `${nd[0].name} is not at ${nh[0].name}, but is at ${nd.map((y) => at(y).name).join(", ")}.\n`);
        else if (was) { nd = nh[0].doctors.filter((y) => y.name === was.name && y.id !== was.id); if (nd.length === 1 && !asked(said)) pre += about(nd[0]) + ".\n"; }
      }
      if (many && nd.length > 1) {
        // only a hospital the person chose, or the doctor already talked about, settles it
        const c = nd.filter((y) => DEPT[y.dept]?.test(said)), same = st.place === st.hosp || nd.some((y) => y.id === was?.id), here = same ? (c.length ? c : nd).filter((y) => at(y).id === st.hosp) : []; nd = here.length ? here : c.length ? c : nd;
        if (nd.length > 1) { st.docs = nd.map((y) => y.id); st.doc = st.at = st.dept = null; if (!here.length) st.hosp = null; hit = true; }
      }
      if (nd.length && st.q?.startsWith("f:")) st.q = null; // a doctor was named: that is what the person wants now
      if (nd.length === 1) { if (nd[0].id !== st.doc) { st.doc = nd[0].id; st.at = null; } st.docs = null; st.hosp = at(nd[0]).id; hit = true; }
      moves = !!was && !!doc() && was.id !== st.doc;
      if (nd.length || nh.length) { said = norm(without(raw, [...nd, ...nh])); s = numbers(said); }
    }
    const num = nd.length || EARLY.test(said) ? -1 : said.split(/\s+/).length < 4 ? ORD.findIndex((r) => said.replace(/[.!]/g, "").split(/\s+/).some((y) => r.test(y))) : -1;
    if (num >= 0 && ["hosp", "doc", "cancel", "ok", "cancelok", "which"].includes(st.k) && st0.o?.[num]) return DO[st0.o[num][1]](st0.o[num][2]);
    const fix = st.k && !st.k.startsWith("cancel") && FIX.find((a) => a[1].test(said))?.[0];
    if (fix && (st.doc || fix === "doc") && !/\d/.test(s) && !dayIn(s, me.today)[0]) return DO.fix(fix);
    const asks = (st.k !== "name" || /\?\s*$|ఎంత|ఉందా/.test(raw)) && !["cancel", "cancelok"].includes(st.k);
    const ladyOf = /లేడీ|మహిళా|\b(female|lady)\b/i.test(said) && /డాక్టర్|doctor/i.test(said) && (/డిపార్ట్|విభాగ/.test(said) || Object.keys(DEPT).some((k) => k !== "women" && DEPT[k].test(said)));
    if (asks && MEAN.test(said) && !/ఫీజు|\bfees?\b/i.test(said)) { pre = x("రిపోర్ట్‌లో ఏముందో డాక్టర్ మాత్రమే చెప్పాలి. రిపోర్ట్ తీసుకుని డాక్టర్‌ను కలవండి.\n", "Only the doctor can tell you what a report means. Please bring it and see the doctor.\n"); return st.k ? again() : out("", HOME()); }
    if (calm || (asks && (FACTS.test(said) || ladyOf || (VISIT.test(said) && !/డాక్టర్|doctor|\bdr\b/i.test(said))) && !(WANT.test(said) && !HARD.test(said)))) {
      if (calm || CARE.test(said)) pre = x("అత్యవసరం అయితే వెంటనే 108 కి కాల్ చేయండి.\n", "If it is an emergency, call 108 now.\n");
      if (/(తప్పు|వేరే బ్రాండ్) .*(మందు|వచ్చి)|wrong .*medicine/i.test(said)) pre = x("ఫార్మసీ లేదా డాక్టర్ సరే అనే వరకు ఆ మందు వాడకండి.\n", "Do not use that medicine until the pharmacy or doctor says it is right.\n");
      return answer("nodata");
    }
    if (!(st.k ?? "").startsWith("cancel") && LATE.test(said) && !MOVE.test(said) && (asks || !okName(raw))) return answer("late");
    if (st.k && !st.k.startsWith("cancel") && STOP.test(said)) return drop();
    if (st.k && !st.k.startsWith("cancel") && MOVE.test(said) && OLD.test(said) && !/\d/.test(s) && !dayIn(s, me.today)[0] && !timeIn(s)) { if (st.k === "ok" || st.k === "which" || !live().length) return st.at ? which() : again(); pre += x("పాత బుకింగ్ మార్చాలంటే, దాన్ని రద్దు చేసి మళ్ళీ బుక్ చేయండి.\n", "To change an old booking, cancel it and book again.\n"); return again(); }
    if (!st.k && MOVE.test(said) && UNDO.test(said) && /పెట్టండి|ఇవ్వండి|బదులు|మార్చ|\b(move|shift|reschedule)\b/i.test(said)) return moved();
    if (!st.k && UNDO.test(said)) return cancel();
    if (!st.k && MOVE.test(said)) return moved();
    if (st.k === "sug" && YES.test(said) && !dayIn(s, me.today)[0]) return DO.sug();
    // "book Dr. Ravi tomorrow" is not a yes to another doctor, day or time
    const other = () => { const [d, r] = dayIn(s, me.today), t = timeIn(d ? r : s); return moves || (d && d !== st.day) || (t && !fits(st.at, t)); };
    if (st.k === "ok" || st.k === "cancelok") { if (WAIT.test(said)) return out(x("సరే, ఆగుతాను. సిద్ధమైనప్పుడు చెప్పండి.", "Okay, take your time. Tell me when you are ready."), st0.o); if ((NO.test(said) || (DONT.test(said) && (st.k === "ok" || !YES.test(said)))) && !/\d/.test(s)) return DO.no(); if (YES.test(said) && !(st.k === "ok" && other())) return DO.yes(); }
    if (OFF.test(said) && st.k !== "name" && !/ల్యాండ్ ?మార్క్|ఎలా రావ|\b(landmark|route|(close|next) to|near)\b/i.test(said)) return lost();
    if (CANCEL.test(said) && !MED.test(said)) return st.k && !st.k.startsWith("cancel") && !(live().length && (ASK.mine.test(said) || OLD.test(said))) ? drop() : park();
    if (NO.test(said) && st.k && st.k !== "name") return /^(change|wrong|మార్చ|తప్పు)/i.test(said) && !st.k.startsWith("cancel") ? which() : drop();
    if (MED.test(said)) { pre = x("మందుల గురించి నేను చెప్పలేను. డాక్టర్‌ను అడగండి.\n", "I cannot advise on medicines. Please ask the doctor.\n"); return st.k ? again() : out("", HOME()); }
    let q = HELP.test(plain) ? "help" : asked(said); if (q === "nodata" && WANT.test(said) && !HARD.test(said)) q = undefined;
    if ((isName || (st.k === "name" && !toDoc && !/\d/.test(numbers(raw)))) && !(q && /\?\s*$|ఎంత|ఎక్కడ|ఎప్పుడు|ఫీజు|\b(fees?|where|when|how)\b/i.test(said))) {
      const n = YES.test(said) && okName(me.name) ? me.name : raw.replace(/^(my name is|the name is|patient'?s? name is|name is|i am|it is|(నా|పేషెంట్|అతని|ఆమె|వారి|అమ్మ|నాన్న|బాబు|పాప|మా \S+) పేరు|పేరు)\s*/i, "").replace(/\s*(అండి|పేరుతో|అని)$/, "").replace(/[.,!?]+$/, "").trim();
      if (okName(n)) { st.name = n; return confirm(); }
      if (st.k !== "name" || !TALKING.test(n)) { pre = x("పేరు సరిగ్గా వినిపించలేదు. పేరు మాత్రమే చెప్పండి.\n", "I did not hear the name properly. Please say only the name.\n"); return st.k === "name" ? (pre = "", miss()) : again(); }
    }

    // what is not saved about the hospital: say so, before "how much" or "is it free" is taken as the doctor's
    if (q === "nodata" && !/డాక్టర్|doctor/i.test(said) && !(WANT.test(said) && !HARD.test(said))) return answer(q);

    // fill in whatever was said: hospital, doctor, department, day, time
    const [d, rest] = dayIn(s, me.today), side = sideIn(d ? rest : s), t = timeIn(d ? rest : s, side || ["at", "ok", "name"].includes(st.k));
    if (side && t && t.h !== null) t.side = side[1];
    const has = (k) => (hosp() ? [hosp()] : hs).some((h) => h.doctors.some((y) => y.dept === k)), dpl = Object.keys(DEPT).filter((k) => DEPT[k].test(said)), dp = (dpl[0] === "children" && dpl.find((k) => !has(k) && k !== "general")) || (dpl[0] ?? Object.keys(HINT).find((k) => HINT[k].test(said) && has(k))); if (dp && !(many ? nd.length : nd.length === 1)) {
      if (!few().some((y) => y.dept === dp)) st.docs = null;
      if (many && hosp() && nh.length !== 1 && !has(dp) && every.some((y) => y.dept === dp)) st.hosp = st.doc = st.at = null; // that kind of doctor is at another hospital
      st.dept = dp; if (doc() && doc().dept !== dp) st.doc = st.at = null; hit = true; }
    const sick = SYMPTOM.test(said); if (sick) pre = x("ఆరోగ్య సలహా నేను ఇవ్వలేను. డాక్టర్‌ను కలవండి. చాలా తీవ్రంగా ఉంటే 108 కి కాల్ చేయండి.\n", "I cannot give health advice. Please see a doctor. If it is severe, call 108.\n");
    const isQ = /\?\s*$|(రా|చ్చా|దా|నా)[.!]*$|^(is|has|have|will|can|does|what about|how about)\b/i.test(said);
    // "is there a swimming pool", "is the gym open": a thing, not a doctor
    if (!nd.length && !dp && !q && thing(said)) return lost();
    const free1 = FREE.test(said) || !!(d && isQ && !t && (nd.length === 1 || dp) && !/బుక్|book/i.test(said) && !q);
    if (dp && nd.length !== 1 && !hs.some((h) => h.doctors.some((y) => y.dept === dp))) { st.dept = dp; st.k ||= "start"; return next(); }
    if (many && free1 && dp && !nd.length && hosp() && !hosp().doctors.some((y) => y.dept === dp)) { st.k ||= "start"; if (d) st.day = d; return next(); }
    // "is there anyone ...?" on a named day is a yes/no question, not "the earliest"
    const anyQ = d && free1 && /ఎవరైన|anyone|any ?time|any doctor/i.test(said);
    if (q === "phone" && /మనిషి|person|human/i.test(said)) { pre += hosp() || hs.length === 1 ? x("రిసెప్షన్‌కు కాల్ చేయడానికి ఇక్కడ నొక్కండి.\n", "Tap here to call the reception.\n") : ""; return answer(q); }
    if (EARLY.test(said) && !anyQ) { if (d) st.day = d; else if (!["at", "ok", "name"].includes(st.k)) st.day = null; st.at = null; st.want = t; return early(); }
    if (q === "times" && /కాకుండా|తప్ప|\bexcept\b|other than/i.test(said)) return answer(q);
    if (free1 && (d || !q) && !["ok", "name"].includes(st.k)) { st.day = d ?? st.day ?? me.today; st.at = null; st.want = t; return free(); }
    if (q && !(d && (BOOK.test(said) || free1)) && !(sick && q !== "fee" && q !== "times")) return answer(q);
    if (free1) hit = true;
    if (d) { if (d !== st.day) st.at = null; st.day = d; hit = true; }
    if (t && (t.h !== null || t.part)) { st.at = null; st.want = t; hit = true; }
    if (hit || sick || BOOK.test(said)) { if (moves) pre += about(doc()) + ".\n"; st.k ||= "start"; return next(); }
    return lost();
  }
  (typeof window === "undefined" ? globalThis : window).HB_TALK = { okName,
    // of the phone's guesses at what was said, the first one that means something here
    best(list, me) { const ds = me.hospitals.flatMap((h) => [h, ...h.doctors]), t = (u) => { const v = norm(u), s = numbers(v); return EMERG.test(v) || SELF.test(v) || YES.test(v) || NO.test(v) || BOOK.test(v) || CANCEL.test(v) || EARLY.test(v) || FREE.test(v) || Object.values(ASK).some((r) => r.test(v)) || Object.values(DEPT).some((r) => r.test(v)) || dayIn(s, me.today)[0] || timeIn(s) || named(u, ds).length; }; return list.find(t) ?? list[0]; },
    // nothing was heard: ask again in a few words, then give an example
    hush(k, n, l) { const Q = { hosp: ["ఏ హాస్పిటల్ కావాలి?", "Which hospital?", "", ""], doc: ["ఏ డాక్టర్ కావాలి?", "Which doctor?", "పిల్లల డాక్టర్", "children's doctor"], day: ["ఏ రోజు రావాలి?", "Which day?", "రేపు", "tomorrow"], at: ["ఏ సమయం కావాలి?", "What time?", "ఉదయం 11 గంటలకు", "11 in the morning"], name: ["పేషెంట్ పేరు ఏమిటి?", "What is the patient's name?", "లక్ష్మి", "Lakshmi"], ok: ["బుక్ చేయాలా? అవును లేదా కాదు.", "Shall I book it? Yes or no.", "అవును", "yes"], cancelok: ["రద్దు చేయాలా? అవును లేదా కాదు.", "Shall I cancel it? Yes or no.", "అవును", "yes"] }[k] ?? ["ఏం కావాలి?", "What do you need?", "రేపు ఉదయం పిల్లల డాక్టర్", "children's doctor tomorrow morning"];
      return n === 1 ? (l ? "I did not hear you. " : "వినిపించలేదు. ") + Q[l] : Q[2 + l] ? (l ? `Please say it slowly. For example, "${Q[3]}".` : `నెమ్మదిగా చెప్పండి. ఉదాహరణకు, "${Q[2]}".`) : l ? "Please say it slowly, or tap below." : "నెమ్మదిగా చెప్పండి, లేదా కింద నొక్కండి."; },
    turn, norm, numbers, dayIn, timeIn, sound, named };
})();
