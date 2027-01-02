// Bharose Bindaas Zone: the six choices, posts with photos, the finished picture before posting, and a poster to share with one tap.
// Nothing is posted or shared by itself. app.js gives this file its helpers once, with startZone().
import { API } from "./config.js";
import * as K from "./kit.js";
import { DOOR, big } from "./doors.js";
import { lists, give, setFace } from "./club.js";
// The name of this part. Change it only here.
const ZONE = ["భరోసే బిందాస్ జోన్", "Bharose Bindaas Zone"];
const W = {
  home: ["హోమ్", "Home"],
  see: ["👀 చూడండి", "👀 Watch"],
  up: ["＋↑ అప్‌లోడ్", "＋↑ Upload"],
  three: ["మూడు విభాగాలు", "All three"],
  t_cat: ["నా కేటలాగ్", "My catalog"],
  t_urg: ["అర్జెంట్ పోస్ట్", "Urgent post"],
  plusp: ["ఫోటో పెట్టండి", "Add a photo"],
  d_train: ["ట్రైనింగ్", "Training"],
  d_circ: ["సర్కిల్స్", "Circles"],
  d_face: ["ప్రొఫైల్ ఫోటో", "Profile photo"],
  all: ["అన్నీ", "All"],
  g_biz: ["వ్యాపారం", "Business"],
  g_biz2: ["నాకు షాప్ లేదా వ్యాపారం ఉంది", "I have a shop or business"],
  g_serv: ["సర్వీస్", "Service"],
  g_serv2: ["ప్లంబింగ్, కరెంట్, రిపేర్ చేస్తాను", "I do plumbing, electrical, repairs"],
  g_boss: ["ఉద్యోగం ఇస్తాను", "I give job"],
  g_boss2: ["నెల జీతంపై స్టాఫ్ కావాలి", "I need staff, monthly salary"],
  g_seek: ["ఉద్యోగం కావాలి", "I want job"],
  g_seek2: ["నెల జీతం ఉద్యోగం", "A job with monthly salary"],
  g_want: ["పని కావాలి", "I want work"],
  g_want2: ["రోజు పని, చిన్న పని చేస్తాను", "Daily work or short work"],
  g_have: ["పని ఉంది", "I have work"],
  g_have2: ["ఇంటి పని, రిపేర్, కూలీ పని", "House work, repair, daily labour"],
  nowH: ["అర్జెంట్, ఇప్పుడే", "Urgent, right now"],
  nowP: ["ఈ రోజు, రేపటి పనులు: ", "Needed today or tomorrow: "],
  feedU: ["⚡ అర్జెంట్, ఇప్పుడే", "⚡ Urgent, right now"],
  feedR: ["కేటలాగ్, సర్వీస్, రెజ్యూమ్", "Catalogs, services, resumes"],
  r_biz_u: ["అర్జెంట్‌గా కావాలి లేదా ఇస్తాను", "Urgent: I need or I can give"],
  r_biz_u2: ["సరుకు, సామాను, ఆర్డర్", "Stock, goods or an order"],
  r_serv_u: ["అర్జెంట్ సర్వీస్", "Urgent service"],
  r_serv_u2: ["నేను ఇప్పుడు ఖాళీగా ఉన్నాను", "I am free now"],
  r_boss_u: ["వెంటనే స్టాఫ్ కావాలి", "I need staff now"],
  r_boss_u2: ["ఎవరు, ఎంత జీతం, ఎక్కడ", "Who, how much pay and where"],
  r_seek_u: ["వెంటనే చేరగలను", "I can join now"],
  r_want_u: ["ఈ రోజే పనికి వస్తాను", "I can work today"],
  r_want_u2: ["ఏ పని, ఎంత, ఏ ఊరు", "Which work, how much and where"],
  r_want_s: ["పని ఉన్నవారిని చూడండి", "See people who have work"],
  r_have_u: ["ఇప్పుడే మనిషి కావాలి", "I need someone now"],
  r_have_u2: ["ఏ పని, ఎంత ఇస్తారు, ఎక్కడ", "Which work, how much pay and where"],
  r_have_s: ["పని చేసేవారిని చూడండి", "See people who can work"],
  r_seek_u2: ["పని ఇచ్చేవారికి వెంటనే కనిపిస్తుంది", "People who give jobs see you at once"],
  r_biz_s: ["వ్యాపార పోస్టులు చూడండి", "See business posts"],
  r_serv_s: ["పని ఉన్నవారిని చూడండి", "See people who have work"],
  r_boss_s: ["ఉద్యోగం కావాల్సిన వారిని చూడండి", "See people who want a job"],
  r_seek_s: ["ఉద్యోగాలు చూడండి", "See jobs"],
  r_s2: ["అర్జెంట్‌వి ముందు ఉంటాయి", "Urgent ones come first"],
  k_service: ["🔧 సర్వీస్", "🔧 Service"],
  w_service: ["🔧 ఈ సర్వీస్ కావాలి", "🔧 I need this service"],
  u_service: ["నా సర్వీస్", "My service"],
  u_service2: ["మీరు చేసే పని, ఛార్జీ చూపండి", "Show the work you do and your charge"],
  sjob: ["ఏ సర్వీస్ చేస్తారు?", "What service do you do?"],
  charge: ["ఛార్జీ", "Charge"],
  needs: ["కావాలి", "Needed"],
  gives: ["రెడీగా ఉంది", "Ready"],
  grp: ["ఇది దేని గురించి?", "What is this about?"],
  side: ["కావాలా, ఇస్తారా?", "Do you need or give?"],
  sd_need: ["నాకు కావాలి", "I need"],
  sd_give: ["నేను ఇస్తాను", "I can give"],
  n_what: ["ఏమి కావాలి?", "What do you need?"],
  n_give: ["ఏమి ఇస్తారు?", "What can you give?"],
  n_have: ["ఏ పని ఉంది?", "What work do you have?"],
  n_seek: ["మీరు ఏ పని చేస్తారు?", "What work can you do?"],
  p_give: ["మీకు ఎంత కావాలి?", "How much do you want?"],
  w_give: ["🤝 నేను ఇస్తాను", "🤝 I can give this"],
  k_catalog: ["🛍️ కేటలాగ్", "🛍️ Catalog"],
  k_resume: ["📄 రెజ్యూమ్", "📄 Resume"],
  k_urgent: ["⚡ అర్జెంట్", "⚡ Urgent"],
  find: ["పేరు, వస్తువు, ఊరు వెతకండి", "Search name, item or place"],
  none: ["ఇక్కడ ఇంకా ఏమీ లేదు.", "Nothing here yet."],
  w_catalog: ["🛒 నాకు కావాలి", "🛒 I want this"],
  w_resume: ["🤝 వీరికి పని ఇస్తాను", "🤝 I want to hire"],
  w_urgent: ["🙋 నేను వస్తాను", "🙋 I can come"],
  sent: ["✓ అడిగాం. వారు ఒప్పుకుంటే ఇక్కడ WhatsApp, కాల్ బటన్లు వస్తాయి.", "✓ Asked. If they agree, WhatsApp and Call buttons come here."],
  yours: ["✓ ఇది మీ పోస్ట్", "✓ This is your post"],
  like: ["ఇష్టం", "Like"],
  save: ["సేవ్", "Save"],
  saved: ["సేవ్ అయింది", "Saved"],
  report: ["తప్పుగా ఉందా?", "Report"],
  reported: ["మీకు ఇక కనిపించదు. ఓనర్ చూస్తారు.", "You will not see it again. The owner will check it."],
  upH: ["ఏమి పెడతారు?", "What will you post?"],
  upP: ["ఒకటి నొక్కండి", "Tap one"],
  u_catalog: ["నా షాప్ కేటలాగ్", "My shop catalog"],
  u_catalog2: ["వస్తువుల ఫోటోలు, ధరలు", "Photos and prices of your items"],
  u_resume: ["నా రెజ్యూమ్", "My resume"],
  u_resume2: ["పని కావాలి? మీ గురించి చూపండి", "Need work? Show who you are"],
  u_urgent: ["అర్జెంట్ పోస్ట్", "Urgent post"],
  u_urgent2: ["ఉద్యోగం, పని, సర్వీస్, వ్యాపారం", "Job, work, service or business"],
  mine: ["నా పోస్టులు", "My posts"],
  nomine: ["మీరు ఇంకా ఏమీ పెట్టలేదు.", "You have not posted anything yet."],
  del: ["తీసేయండి", "Remove"],
  sure: ["నిజంగా తీసేయాలా? మళ్లీ నొక్కండి", "Really remove? Tap again"],
  shop: ["షాప్ లేదా వ్యాపారం పేరు", "Shop or business name"],
  about: ["ఏమి అమ్ముతారు? (ఒక లైన్)", "What do you sell? (one line)"],
  place: ["ఊరు", "Village or town"],
  photos: ["📷 ఫోటోలు పెట్టండి", "📷 Add photos"],
  photos2: ["1 నుండి 5 వరకు", "1 to 5 photos"],
  photo1: ["📷 మీ ఫోటో", "📷 Your photo"],
  photo12: ["ఇష్టమైతేనే", "Only if you like"],
  item: ["వస్తువు పేరు", "Item name"],
  rs: ["ధర ₹", "Price ₹"],
  out: ["ఫోటో తీసేయండి", "Remove photo"],
  name: ["మీ పేరు", "Your name"],
  job: ["ఏ పని కావాలి?", "What work do you want?"],
  exp: ["అనుభవం", "Experience"],
  edu: ["చదువు", "Education"],
  skills: ["మీకు వచ్చిన పనులు", "What you can do"],
  who: ["మీ రెజ్యూమ్ ఎవరు చూడాలి?", "Who may see your resume?"],
  w1: ["పని ఇచ్చేవారు మాత్రమే", "Only people who hire"],
  w2: ["అందరూ", "Everyone"],
  onlyhire: ["🔒 పని ఇచ్చేవారికే కనిపిస్తుంది", "🔒 Only people who hire can see this"],
  need: ["ఎవరు కావాలి?", "Who do you need?"],
  boss: ["మీ పేరు లేదా షాప్ పేరు", "Your name or shop name"],
  pay: ["ఎంత ఇస్తారు?", "How much will you pay?"],
  when: ["ఎప్పుడు?", "When?"],
  d0: ["ఇప్పుడే", "Right now"],
  d1: ["ఈ రోజు", "Today"],
  d2: ["రేపు", "Tomorrow"],
  more: ["పని వివరాలు, సమయం", "Work details and time"],
  posted: ["పోస్ట్ అయింది. ఇక్కడ పైన ఉంది.", "Posted. It is at the top here."],
  ends: ["⚡ అర్జెంట్ పోస్ట్ 2 రోజుల తర్వాత దానంతట అదే పోతుంది.", "⚡ An urgent post goes away by itself after 2 days."],
  e_need: ["ఈ వివరం రాయండి: ", "Please fill in: "],
  e_img: ["ఆ ఫోటో తెరవలేకపోయాం. వేరే ఫోటో పెట్టండి.", "That photo did not open. Try another one."],
  e_full: ["ఇప్పుడు ఫోటోలకు చోటు లేదు. కొన్ని రోజుల తర్వాత ప్రయత్నించండి.", "There is no space for photos now. Please try after some days."],
  asks: ["వీరు అడిగారు", "This person asked"],
  share: ["నా నంబర్ ఇవ్వండి", "Share my number"],
  no: ["వద్దు", "No"],
  shared: ["✓ నంబర్ ఇచ్చారు. వారు WhatsApp లేదా కాల్ చేయవచ్చు.", "✓ Number shared. They can WhatsApp or call you."],
  proof: ["నా పని: ముందు, తర్వాత", "My work: before and after"],
  k_proof: ["🛠️ చేసిన పని", "🛠️ Work done"],
  w_proof: ["🔧 ఈ సర్వీస్ కావాలి", "🔧 I need this service"],
  u_proof: ["నా పని: ముందు, తర్వాత", "My work: before, after"],
  u_proof2: ["చేసిన పనికి 2 ఫోటోలు", "2 photos of work you did"],
  pdone: ["ఏ పని చేశారు?", "What work did you do?"],
  bef: ["ముందు", "Before"],
  aft: ["తర్వాత", "After"],
  photosP: ["📷 2 ఫోటోలు పెట్టండి", "📷 Add 2 photos"],
  photosP2: ["ముందు ఫోటో, తర్వాత ఫోటో", "First before, then after"],
  e_two: ["ముందు, తర్వాత: 2 ఫోటోలు పెట్టండి.", "Add 2 photos: before and after."],
  ig: ["మీ Instagram పేరు (ఉంటే)", "Your Instagram name (if any)"],
  e_ig: ["Instagram పేరు మాత్రమే రాయండి. ఉదాహరణ: lakshmi_sarees", "Write only the Instagram name. Example: lakshmi_sarees"],
  igs: ["Instagram పేజీ (నమూనా)", "Instagram page (sample)"],
  left: ["⏳ ఇంకా గంటలు: ", "⏳ Hours left: "],
  send: ["📤 పంపండి", "📤 Share"],
  shH: ["WhatsApp, Instagramలో పెట్టండి", "Put it on WhatsApp and Instagram"],
  shP: ["మీ పోస్ట్ నుండి ఈ పోస్టర్ తయారైంది. ఫోన్ నంబర్ ఇందులో లేదు.", "This poster is made from the post. It has no phone number."],
  shWa: ["🟢 WhatsAppలో పంపండి", "🟢 Send on WhatsApp"],
  shIg: ["📸 Instagramలో పెట్టండి", "📸 Put on Instagram"],
  shSave: ["⬇️ పోస్టర్ సేవ్ చేయండి", "⬇️ Save the poster"],
  shHint: ["పోస్టర్‌ను నొక్కి పట్టుకుని సేవ్ చేయండి. తర్వాత Instagram తెరిచి స్టోరీలో లేదా పోస్ట్‌లో పెట్టండి.", "Press and hold the poster to save it. Then open Instagram and add it to your story or post."],
  shOpen: ["Instagram తెరవండి", "Open Instagram"],
  look: ["ముందు చూడండి", "See it first"],
  ckH: ["ఇలా కనిపిస్తుంది", "It will look like this"],
  ckP: ["ఇంకా పోస్ట్ కాలేదు. సరిగ్గా ఉందో చూడండి.", "Not posted yet. Check that everything is right."],
  ckYes: ["✓ బాగుంది, పోస్ట్ చేయండి", "✓ Good, post it"],
  ckNo: ["✏️ మార్చండి", "✏️ Change"],
  shSafe: ["మీరు నొక్కే వరకు ఏదీ వెళ్లదు.", "Nothing goes out until you tap."],
  seeall: ["అన్ని పోస్టులు చూడండి", "See all posts"],
  prev: ["ముందు ఫోటో", "Previous photo"],
  next: ["తర్వాత ఫోటో", "Next photo"],
  savedH: ["సేవ్ చేసినవి", "Saved"],
  savedN: ["సేవ్ నొక్కినవి ఇక్కడ ఉంటాయి.", "Posts you save will be here."],
  e_photos: ["కనీసం ఒక ఫోటో పెట్టండి.", "Add at least one photo."],
  e_nonum: ["ఫోన్ నంబర్లు, లింకులు రాయకండి. వారు ఒప్పుకున్నాక నంబర్ యాప్ చూపిస్తుంది.", "Do not write phone numbers or links. The app shows the number after both agree."],
  e_medicine: ["మందుల అమ్మకం ఇక్కడ పెట్టకూడదు.", "Selling medicines is not allowed here."],
  quizH: ["🏆 ఈ రోజు పని ఛాలెంజ్", "🏆 Today's work challenge"],
  quizP: ["రోజుకు ఒక చిన్న ప్రశ్న. సరైన జవాబుకు ఒక స్టార్.", "One small question a day. A right answer gives one star."],
  right: ["✓ సరైనది! మీకు ఒక స్టార్ ⭐", "✓ Right! You get one star ⭐"],
  wrong: ["కాదు. సరైన జవాబు ఆకుపచ్చలో ఉంది.", "Not this one. The right answer is in green."],
  proofH: ["🛠️ మీ పని చూపండి", "🛠️ Show your work"],
  proofP: ["ముందు, తర్వాత ఫోటోలు పెట్టండి. మాటల కంటే పని ఎక్కువ నమ్మకం ఇస్తుంది.", "Put a before and an after photo. Work builds more trust than words."],
  proofB: ["ఫోటోలు పెట్టండి", "Add photos"],
  stars: ["స్టార్స్", "stars"],
  e_net: ["ఇంటర్నెట్ సరిగ్గా లేదు. మళ్లీ ప్రయత్నించండి.", "It did not work. Check your internet and try again."],
  e_fill: ["వివరాలు సరిగ్గా నింపండి.", "Please check the details."],
  e_manyposts: ["ఒకరికి 10 పోస్టులు వరకే. ఒక పాత పోస్ట్ తీసేయండి, లేదా రేపు పెట్టండి.", "10 posts at most for one person. Remove an old one, or post tomorrow."],
  e_muted: ["ఓనర్ మీ పోస్టులను ఆపారు.", "The owner has stopped your posts."],
  e_many: ["ఈ రోజుకు చాలు. రేపు మళ్లీ అడగండి.", "Enough for today. Ask again tomorrow."],
  e_gone: ["ఈ పోస్ట్ ఇప్పుడు లేదు.", "This post is not here any more."],
  e_missing: ["ఈ పోస్ట్ ఇప్పుడు లేదు.", "This post is not here any more."],
  e_name: ["ముందు మీ పేరు రాయండి.", "Write your name first."],
  e_size: ["ఫోటోలు చాలా పెద్దవి. తక్కువ ఫోటోలు పెట్టండి.", "The photos are too big. Use fewer photos."],
  d3: ["ఇంకా ఉంది", "Still open"],
  again: ["మళ్లీ ప్రయత్నించండి", "Try again"],
  callb: ["కాల్", "Call"],
  agreed: ["✓ వారు ఒప్పుకున్నారు", "✓ They agreed"],
  declined: ["ఈసారి కుదరదన్నారు.", "They said no this time."],
  saidno: ["మీరు వద్దన్నారు.", "You said no."],
  hid: ["ఈ పోస్ట్ ఇప్పుడు ఎవరికీ కనిపించదు. ఓనర్ చూస్తున్నారు.", "Nobody can see this post now. The owner is checking it."],
  sendingT: ["పోస్ట్ అవుతోంది…", "Posting…"],
  old_bneed: ["వ్యాపార సర్వీస్ కావాలి", "I need a business service"],
  old_boffer: ["వ్యాపార సర్వీస్ ఇస్తాను", "I give a business service"],
  old_serv: ["ఇంటి పని, రోజు పని లిస్ట్", "House and daily work list"],
  old_woffer: ["పనుల లిస్ట్", "Full work list"],
  old_staff: ["ఉద్యోగం పోస్ట్ చేయండి", "Post a monthly job"],
  old_seek: ["అన్ని ఉద్యోగాలు", "Full job list"],
  old_wneed: ["పని మనుషుల లిస్ట్", "List of workers"],
  ohide: ["దాచండి", "Hide"],
  oshow: ["మళ్లీ చూపండి", "Show again"],
  omute: ["ఈ వ్యక్తిని ఆపండి", "Stop this person"],
  ounmute: ["మళ్లీ అనుమతించండి", "Allow again"],
};
const QUIZ = {
  jobs: [[["ఇంటర్వ్యూకి ఎంత ముందు చేరాలి?", "How early should you reach an interview?"], [["సరిగ్గా సమయానికి", "Exactly on time"], ["10 నిమిషాల ముందు", "10 minutes early"], ["10 నిమిషాల తర్వాత", "10 minutes late"]], 1],
    [["తెలియని ప్రశ్న అడిగితే ఏమి చెప్పాలి?", "They ask something you do not know. What do you say?"], [["ఏదో ఒకటి చెప్పాలి", "Say anything"], ["తెలియదు, నేర్చుకుంటాను అని చెప్పాలి", "I do not know, I will learn"], ["మాట్లాడకూడదు", "Say nothing"]], 1]],
  work: [[["కరెంట్ రిపేర్ ముందు మొదటి పని ఏది?", "What comes first before an electrical repair?"], [["మెయిన్ స్విచ్ ఆఫ్ చేయాలి", "Turn off the main switch"], ["వైర్ కట్ చేయాలి", "Cut the wire"], ["బల్బ్ మార్చాలి", "Change the bulb"]], 0],
    [["పని మొదలుపెట్టే ముందు ఏమి మాట్లాడుకోవాలి?", "What should you agree before you start work?"], [["ఏమీ వద్దు", "Nothing"], ["పని అయ్యాక చూద్దాం", "Decide after the work"], ["ఏ పని, ఎంత డబ్బు, ఎప్పుడు", "Which work, how much and when"]], 2]],
  biz: [[["షాప్‌కి వచ్చిన కస్టమర్‌తో ముందు ఏమి చేయాలి?", "A customer enters the shop. What comes first?"], [["ఫోన్ చూడాలి", "Look at the phone"], ["పలకరించి ఏమి కావాలో అడగాలి", "Greet and ask what they need"], ["ధర చెప్పాలి", "Tell a price"]], 1],
    [["కేటలాగ్ ఫోటో ఎక్కడ బాగా వస్తుంది?", "Where does a catalog photo come out best?"], [["పగటి వెలుతురులో", "In daylight"], ["చీకటి గదిలో", "In a dark room"], ["వస్తువుల గుంపులో", "In a crowd of items"]], 0]],
};
// Six equal choices: a job is regular, work is for a day or a short time. Every post belongs to one of them.
const GRP = { boss: ["work", "🤝"], seek: ["jobs", "🙋"], serv: ["service", "🔧"], biz: ["business", "🏪"], want: ["want", "💪"], have: ["have", "🏠"] }, ORDER = ["biz", "serv", "boss", "seek", "want", "have"];
const LOOK = { boss: "seek", seek: "boss", want: "have", have: "want,serv", serv: "have", biz: "biz" }, KIND = { catalog: ["biz", "🛍️"], service: ["serv", "🔧"], proof: ["serv", "🛠️"], resume: ["seek", "📄"], urgent: ["boss", "⚡"] };
// The lists the app already had stay open from the same six choices.
const OLD = { biz: ["bneed", "boffer"], serv: ["woffer"], boss: ["staff"], seek: ["seek"], want: ["woffer"], have: ["wneed"] };
const $ = (i) => document.getElementById(i);
const LINK = "https://sridhar-2222.github.io/bharose-jobs/";
let hold = false, dest = "", busy = false, seenOld = false;
let C, zone = null, bad = false, only = "all", words = "", tip = "", fresh = "", from = "zone", role = "", kind = "", shared = "", hint = false, ready = null, sending = false, pics = [], sure = "", naming = "", err = "", drawn = "", owned = [];
const t = (k) => W[k][C.st.l], esc = (s) => C.esc(s ?? ""), col = (p) => GRP[p.grp][0], me = () => C.me();
const flip = (k, v) => { const a = C.st[k] || []; C.st[k] = a.includes(v) ? a.filter((x) => x !== v) : [...a, v]; C.keep(); };
const has = (k, v) => (C.st[k] || []).includes(v);
const wantOf = (p) => p.kind !== "urgent" ? "w_" + p.kind : p.give ? { seek: "w_resume", want: "w_resume", serv: "w_service", biz: "w_catalog" }[p.grp] : p.grp === "biz" ? "w_give" : "w_urgent";
const src = (x) => x.data ? "data:image/jpeg;base64," + x.data : API + "?photo=" + encodeURIComponent(x.id);
const isMine = (p) => !!zone?.mine?.some((x) => x.id === p.id);
const groups = () => big() ? DOOR[big()].g : ORDER, here = (p) => groups().includes(p.grp);
const all = () => (zone?.posts || []).filter((p) => here(p) && !has("zhide", p.id) && !zone.reports?.includes(p.id));
const find = (id) => zone?.posts.find((p) => p.id === id) || zone?.mine?.find((p) => p.id === id);
// "Tomorrow" becomes "today" when the day changes, in India time.
const dayNo = (d) => Math.floor((new Date(d).getTime() + 198e5) / 864e5);
function dayOf(p) {
  if (!p.created_at) return "d" + p.day;
  const left = dayNo(p.created_at) + (p.day === 2 ? 1 : 0) - dayNo(Date.now());
  return left > 0 ? "d2" : left < 0 ? "d3" : p.day === 0 && Date.now() - new Date(p.created_at) < 6 * 36e5 ? "d0" : "d1";
}
const soon = (p) => ({ d0: 0, d1: 1, d2: 2, d3: 3 })[dayOf(p)];

export async function loadZone() {
  try { zone = C.key() ? (await C.call("", { do: "zone", token: C.key() })).zone : (await C.call("?zone=1")).zone; bad = false; }
  catch (e) { if (e.code === "enter") return C.lost(); bad = !zone; }
  C.draw();
}
// One tap by a person who is logged in. The answer holds the fresh list.
async function act(body, photos) {
  err = "";
  try { const r = await C.call("", { ...body, token: C.key() }, photos && C.key(), "x-member"); zone = r.zone; if (r.name && me()) me().name = r.name; return r; }
  catch (e) { if (e.code === "enter") { C.lost(); return null; } err = e.code || "net"; if (e.code === "gone" || e.code === "missing") loadZone(); return null; }
}
const errText = () => err ? t(W["e_" + err] ? "e_" + err : "e_net") : "";

// Photos that are not the main picture: a small row, each one opens full screen.
const strip3 = (l) => l.length ? `<div class="more3">${l.map((x) => `<button type="button" class="mimg" data-zoom><img src="${src(x)}" alt="📷" loading="lazy"></button>`).join("")}</div>` : "";
function media(p) {
  if (p.kind === "urgent") return `<div class="poster"><em>⚡ ${t(dayOf(p))} · ${t(p.give ? "gives" : "needs")}</em><h2>${esc(p.head)}</h2><p class="big">${esc(p.pay)}</p><p>📍 ${esc(p.place)}</p>${p.note ? `<p>${esc(p.note)}</p>` : ""}<p class="left">${t("left")}${p.until ? Math.max(1, Math.ceil((new Date(p.until) - Date.now()) / 36e5)) : 48}</p></div>${strip3(p.photos)}`;
  if (p.kind === "resume" || p.kind === "service") return `<div class="cvs"><div class="top">${p.photos[0] ? `<img class="ph" src="${src(p.photos[0])}" alt="">` : `<span class="ph" aria-hidden="true">${esc([...p.by_name][0])}</span>`}<div><h2>${esc(p.by_name)}</h2><p>${esc(p.head)}</p></div></div><ul>${[["exp", p.exp], ["edu", p.edu], ["charge", p.pay], ["skills", p.note]].filter((x) => x[1]).map(([k, v]) => `<li><b>${t(k)}</b>${esc(v)}</li>`).join("")}</ul></div>${strip3(p.photos.slice(1))}`;
  if (p.kind === "proof") return `<div class="ba">${p.photos.map((x, i) => `<figure><img src="${src(x)}" alt="${t(i ? "aft" : "bef")}" loading="lazy"><figcaption>${t(i ? "aft" : "bef")}</figcaption></figure>`).join("")}</div><p class="say2"><b class="bajob">${esc(p.head)}</b></p>`;
  const n = p.photos.length;
  return `<div class="reel"><div class="slides" tabindex="0" aria-label="${esc(p.by_name)}">${p.photos.map((x, i) => `<div class="slide"><img src="${src(x)}" alt="${esc(x.name || p.by_name)}" loading="lazy">${n > 1 ? `<span class="num">${i + 1} / ${n}</span>` : ""}${x.name || x.price ? `<div class="price"><span>${esc(x.name)}</span>${x.price ? `<b>₹${esc(x.price)}</b>` : ""}</div>` : ""}</div>`).join("")}</div>${n > 1 ? `<button class="pv" data-z="slide" data-n="-1" aria-label="${t("prev")}" hidden>‹</button><button class="nx" data-z="slide" data-n="1" aria-label="${t("next")}">›</button>` : ""}</div>`;
}
const reach = (ph) => `<div class="row foot2"><a class="a wide" href="https://wa.me/${esc(ph)}" target="_blank" rel="noopener noreferrer">🟢 WhatsApp</a><a class="a wide call" href="tel:+${esc(ph)}">📞 ${t("callb")}</a></div><p class="small">+${esc(ph)}</p>`;
const canShare = (p) => !p.lock || isMine(p);
// how: "" in the feed, "own" in My posts, "check" before it is posted
function shot(p, how = "") {
  const liked = zone?.likes?.includes(p.id), kept = has("zsave", p.id), a = zone?.asks?.find((x) => x.post_id === p.id), my = isMine(p);
  const more = `${p.kind === "catalog" && p.note ? `<p class="say2">${esc(p.note)}</p>` : ""}${p.ig ? `<p class="say2"><a class="igs" href="https://www.instagram.com/${esc(p.ig)}/" target="_blank" rel="noopener noreferrer">📸 @${esc(p.ig)}</a></p>` : ""}${p.lock ? `<p class="say2 mut">${t("onlyhire")}</p>` : ""}`;
  const top = `<article class="shot" data-a="${col(p)}" data-id="${esc(p.id ?? "")}"><div class="by"><span class="av" aria-hidden="true">${esc([...p.by_name][0])}</span><div><b>${esc(p.by_name)}</b><small>📍 ${esc(p.place)}</small></div><span class="kind">${p.kind === "urgent" ? GRP[p.grp][1] + " " + t("g_" + p.grp) : t("k_" + p.kind)}</span></div>${media(p)}`;
  if (how === "check") return top + more + `<div class="end"></div></article>`;
  if (how === "own") return top + more + (p.hidden ? `<p class="say2 err">${t("hid")}</p>` : "")
    + p.people.map((q) => `<div class="ask2"><p class="mut">${t("asks")}</p><p><b>${esc(q.name || "👤")}</b></p>${q.status === "new" ? `<div class="two"><button class="go" data-z="share" data-id="${q.id}" data-yes="1">${t("share")}</button><button data-z="share" data-id="${q.id}">${t("no")}</button></div>` : q.status === "shared" ? reach(q.phone) : `<p class="mut">${t("saidno")}</p>`}</div>`).join("")
    + `<div class="end"><button class="solid" data-z="send" data-id="${p.id}">${t("send")}: WhatsApp, Instagram</button></div><div class="end"><button data-z="del" data-id="${p.id}">${t(sure === p.id ? "sure" : "del")}</button></div></article>`;
  return top + `<div class="acts"><button data-z="like" data-id="${p.id}" aria-pressed="${!!liked}" aria-label="${t("like")}">${liked ? "❤️" : "🤍"} ${p.likes || ""}</button><button data-z="save" data-id="${p.id}" aria-pressed="${kept}">🔖 ${t(kept ? "saved" : "save")}</button>${canShare(p) ? `<button data-z="send" data-id="${p.id}">${t("send")}</button>` : ""}${my ? "" : `<button data-z="report" data-id="${p.id}">${t("report")}</button>`}</div>${more}<div class="end">${my ? `<p class="done">${t("yours")}</p>`
    : a ? (a.status === "shared" ? `<p class="done">${t("agreed")}</p>${reach(a.phone)}` : `<p class="done">${t(a.status === "new" ? "sent" : "declined")}</p>`)
    : naming === p.id ? `<label>${t("name")}<input id="z-name" maxlength="60" autocomplete="name"></label><p class="err" role="alert">${errText()}</p><button class="solid foot2" data-z="want" data-id="${p.id}">${t(wantOf(p))}</button>`
    : `<button class="solid" data-z="want" data-id="${p.id}">${t(wantOf(p))}</button>`}</div></article>`;
}
const waiting = () => bad ? `<div class="card"><p>${t("e_net")}</p><button class="solid foot" data-z="again">${t("again")}</button></div>` : `<p class="spin">…</p>`;
// Main screen: one urgent post, one with photos, and so on.
const firstFew = () => { const l = all(), u = l.filter((p) => p.kind === "urgent").sort((a, b) => soon(a) - soon(b)), o = l.filter((p) => p.kind !== "urgent"), r = []; while (r.length < 6 && (u.length || o.length)) { if (u.length) r.push(u.shift()); if (o.length) r.push(o.shift()); } return r; };
// Below the three doors: one urgent post from each in turn.
const doorPosts = () => { const u = all().filter((p) => p.kind === "urgent").sort((a, b) => soon(a) - soon(b)), q = Object.values(DOOR).map((d) => u.filter((p) => d.g.includes(p.grp))), o = []; for (let i = 0; i < 2; i++) for (const l of q) if (l[i]) o.push(l[i]); return o; };
function feed() {
  if (!zone) return waiting();
  const w = words.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const r = all().filter((p) => (only === "all" || only.split(",").includes(p.grp)) && w.every((x) => [p.by_name, p.place, p.head, p.note, p.pay, W["g_" + p.grp], W["k_" + p.kind], ...p.photos.map((i) => i.name)].flat().join(" ").toLowerCase().includes(x)));
  const top = (p) => p.id === fresh ? -9 : soon(p), u = r.filter((p) => p.kind === "urgent").sort((a, b) => top(a) - top(b)), o = r.filter((p) => p.kind !== "urgent");
  const part = (h, l) => l.length ? `<h2 class="sec">${t(h)}</h2>` + l.map((p) => shot(p)).join("") : "";
  const both = [part("feedU", u), part("feedR", o)]; if (o.some((p) => p.id === fresh)) both.reverse(); // urgent first, but a person sees what they have just posted
  return both.join("") || `<div class="card"><p>${t("none")}</p><button class="solid foot" data-z="go" data-to2="zup">${t("up")}</button></div>`;
}

// ---- forms
const inp = (k, max) => `<label><span>${t(k)}</span><input id="z-${k}" maxlength="${max}" autocomplete="off"></label>`;
const pills = (k, list) => `<fieldset><legend>${t(k)}</legend><div class="pills">${list.map(([v, w], i) => `<label><input type="radio" name="z-${k}" id="z-${k}-${v}" value="${v}" ${i ? "" : "checked"}><span>${t(w)}</span></label>`).join("")}</div></fieldset>`;
const tile = () => `<label class="plus" title="${t("plusp")}"><input type="file" id="zfile" accept="image/*" multiple aria-label="${t("plusp")}">${K.PLUS}</label>`, spot = `<div id="zpics"></div>`;
const ROOM = { catalog: 5, proof: 2, service: 3, resume: 3, urgent: 3, zup: 5 };
const FORMS = {
  catalog: () => spot + inp("shop", 50) + inp("about", 120) + inp("place", 40) + inp("ig", 60),
  proof: () => spot + inp("name", 40) + inp("pdone", 60) + inp("place", 40) + inp("ig", 60),
  service: () => spot + inp("name", 40) + inp("sjob", 50) + inp("place", 40) + `<div class="pair">${inp("exp", 30)}${inp("charge", 40)}</div>` + inp("more", 120) + inp("ig", 60),
  resume: () => spot + inp("name", 40) + inp("job", 50) + inp("place", 40) + `<div class="pair">${inp("exp", 30)}${inp("edu", 50)}</div>` + inp("skills", 150) + pills("who", [["hire", "w1"], ["all", "w2"]]),
  urgent: () => spot + pills("grp", groups().map((g) => [g, "g_" + g])).replace("<fieldset>", groups().length > 1 ? "<fieldset>" : "<fieldset hidden>") + `<div id="sides">${pills("side", [["need", "sd_need"], ["give", "sd_give"]])}</div>` + inp("need", 40) + inp("pay", 40) + pills("when", [["0", "d0"], ["1", "d1"], ["2", "d2"]]) + inp("boss", 50) + inp("place", 40) + inp("more", 120) + `<p class="small hint">${t("ends")}</p>`,
};
const MUST = { catalog: ["shop", "place"], proof: ["name", "pdone", "place"], service: ["name", "sjob", "place"], resume: ["name", "job", "place"], urgent: ["need", "pay", "boss", "place"] };
const values = () => Object.fromEntries([...$("zform").querySelectorAll("[id^=z-]")].filter((e) => e.type !== "radio" || e.checked).map((e) => e.type === "radio" ? [e.name.slice(2), e.value] : [e.id.slice(2), e.value.trim()]));
const giving = (v) => ["serv", "seek", "want"].includes(v.grp) || (v.grp === "biz" && v.side === "give");
const ask = (k) => { if (kind !== "urgent") return t(k); const v = values(), g = giving(v); return k === "need" ? t(["seek", "want", "serv"].includes(v.grp) ? "n_seek" : v.grp === "boss" ? "need" : v.grp === "have" ? "n_have" : g ? "n_give" : "n_what") : k === "pay" && g ? t("p_give") : t(k); };
function fit() { if (kind !== "urgent" || !$("zform")) return; const g = values().grp; $("sides").hidden = g !== "biz"; for (const k of ["need", "pay"]) $("z-" + k).parentNode.firstChild.textContent = ask(k); document.body.dataset.a = GRP[g][0]; }
// A half-filled urgent post stays behind its own door.
const dk = (k = kind) => k === "urgent" ? "urgent_" + big() : k;
const draft = () => { (C.st.zdraft ||= {})[dk()] = values(); C.keep(); };
function fill() {
  const last = zone?.mine?.[0], d = me()?.details, old = kind === "resume" && zone?.mine?.find((p) => p.kind === "resume"), v = { name: me()?.name, boss: me()?.name, place: last?.place || d?.place, job: "", edu: d?.edu, ...(old ? { name: old.by_name, job: old.head, place: old.place, exp: old.exp, edu: old.edu, skills: old.note, who: old.lock ? "hire" : "all" } : {}), ...(C.st.zdraft?.[dk()] || {}) };
  for (const [k, x] of Object.entries(v)) { const e = $("z-" + k); if (e) e.value = x || ""; else if ($(`z-${k}-${x}`)) $(`z-${k}-${x}`).checked = true; }
  if (old && !pics.length && !seenOld) { seenOld = true; (async () => { for (const x of old.photos) { try { const data = await K.b64(await (await fetch(src(x))).blob()); if (C.view() === "znew" && kind === "resume" && pics.length < 3) pics.push({ data, name: "", price: "" }); } catch { /* they can add it again */ } } drawPics(); })(); }
  drawPics(); fit();
}
function drawPics() {
  if (!$("zpics")) return; const at = C.view() === "zup" ? "zup" : kind, rows = at === "catalog";
  $("zpics").className = rows ? "" : "tiles";
  $("zpics").innerHTML = pics.map((p, i) => { const x = `<button type="button" data-z="unpic" data-n="${i}" aria-label="${t("out")}">✕</button>`, im = `<button type="button" class="mimg" data-zoom><img src="${src(p)}" alt="📷 ${i + 1}"></button>`; return rows ? `<div class="item">${im}<div><input data-pic="${i}" data-n="name" maxlength="40" placeholder="${t("item")}" aria-label="${t("item")} ${i + 1}" value="${esc(p.name)}"><input data-pic="${i}" data-n="price" maxlength="9" inputmode="numeric" placeholder="${t("rs")}" aria-label="${t("rs")} ${i + 1}" value="${esc(p.price)}"></div>${x}</div>` : `<div class="tile">${im}${at === "proof" ? `<b>${t(i ? "aft" : "bef")}</b>` : ""}${x}</div>`; }).join("") + (pics.length < ROOM[at] ? tile() : "");
}
function look() {
  const v = values(), no = (m, el) => { $("zerr").textContent = m; el?.focus(); $("zerr").scrollIntoView({ block: "center" }); };
  for (const f of MUST[kind]) if (v[f].length < (f === "pay" ? 1 : 2)) return no(t("e_need") + ask(f), $("z-" + f));
  if (kind === "catalog" && !pics.length) return no(t("e_photos")); if (kind === "proof" && pics.length < 2) return no(t("e_two"));
  const ig = (v.ig || "").replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, "").replace(/[?#].*$/, "").replace(/^@|\/+$/g, ""); if (ig && !/^[a-z0-9._]{1,30}$/i.test(ig)) return no(t("e_ig"), $("z-ig"));
  delete v.ig; const txt = [...Object.values(v), ...pics.map((p) => p.name)].join(" | ");
  if (/(\d[\s-]?){8,}/.test(txt) || /https?:|www\.|\.com\b|wa\.me|t\.me/i.test(txt)) return no(t("e_nonum"));
  const grp = kind === "urgent" ? v.grp : KIND[kind][0];
  pics.splice(ROOM[kind]); ready = { kind, grp, give: kind === "urgent" && giving(v), by_name: v.shop || v.name || v.boss, place: v.place, head: v.pdone || v.sjob || v.job || v.need || "", pay: v.charge || v.pay || "", note: v.about || v.more || v.skills || "", exp: v.exp || "", edu: v.edu || "", day: +(v.when || 0), ig, lock: v.who === "hire", photos: pics.map((p) => ({ data: p.data, name: p.name.trim(), price: p.price.replace(/^[₹\s]+/, "").trim() })) };
  err = ""; C.go("zcheck");
}
async function confirmPost() {
  if (sending || !ready) return; sending = true; C.draw();
  const r = await act({ do: "zpost", post: ready }, true); sending = false;
  if (!r) return C.draw();
  if (C.st.zdraft) delete C.st.zdraft[dk(ready.kind)]; C.keep(); only = ready.grp; fresh = r.id; tip = "posted"; words = ""; ready = null; pics = []; C.go("zone");
}

// ---- a poster in story size, drawn on the phone. It never carries a phone number.
const title = (p) => p.kind === "urgent" ? `⚡ ${t(dayOf(p))} · ${t(p.give ? "gives" : "needs")}: ${p.head}, ${p.pay}, ${p.place}` : [p.by_name, p.head || p.note, p.place].filter(Boolean).join(", ");
async function poster(p) {
  const c = document.createElement("canvas"); c.width = 1080; c.height = 1920; const x = c.getContext("2d"), cs = getComputedStyle($("zposter").parentNode), on = cs.getPropertyValue("--on").trim(), cols = cs.getPropertyValue("--g").match(/#[0-9a-f]{6}/gi);
  const g = x.createLinearGradient(0, 0, 1080, 1920); g.addColorStop(0, cols[0]); g.addColorStop(1, cols[1]); x.fillStyle = g; x.fillRect(0, 0, 1080, 1920);
  const F = '"Noto Sans","Noto Sans Telugu",sans-serif'; try { await document.fonts.ready; } catch { /* draw anyway */ }
  let y = 150; const write = (s, size, w = 800, max = 3) => { if (!s) return; x.font = `${w} ${size}px ${F}`; x.fillStyle = on; let l = "", n = 0; for (const q of [...String(s).split(/\s+/), null]) { if (q !== null && x.measureText(l + " " + q).width < 920) { l = (l + " " + q).trim(); continue; } if (l && n++ < max) x.fillText(l, 80, y += size * 1.3); l = q; } y += size * .25; };
  write("భరోసే ఉపాధి · Bharose Upadhi", 46); write(p.kind === "urgent" ? `⚡ ${t(dayOf(p))} · ${t(p.give ? "gives" : "needs")}` : t("k_" + p.kind), 54); y += 40;
  const pic = async (f, X, Y, W2, H) => { try { const i = await createImageBitmap(await (await fetch(src(f))).blob()), k = Math.min(W2 / i.width, H / i.height); x.save(); x.beginPath(); x.roundRect(X, Y, W2, H, 40); x.clip(); x.drawImage(i, X + (W2 - i.width * k) / 2, Y + (H - i.height * k) / 2, i.width * k, i.height * k); x.restore(); } catch { /* no picture */ } };
  const f = p.photos;
  if (p.kind === "proof") { await pic(f[0], 80, y, 445, 680); await pic(f[1], 555, y, 445, 680); x.font = `800 44px ${F}`; x.fillStyle = on; x.fillText(t("bef"), 80, y + 745); x.fillText(t("aft"), 555, y + 745); y += 770; }
  else if (p.kind === "catalog") { await pic(f[0], 80, y, 920, 840); y += 870; write([f[0].name, f[0].price && "₹" + f[0].price].filter(Boolean).join("  "), 60); }
  else if (f[0]) { await pic(f[0], 80, y, 920, 500); y += 530; } else y += 420;
  const u = p.kind === "urgent"; write(u ? p.head : p.by_name, u ? 124 : 84, 800, f[0] ? 2 : 3); if (u) write(p.pay, 84); else { write(p.head, 62, 700); write(p.pay, 54, 700, 1); } write("📍 " + p.place, 54, 700, 1); write(p.note, 46, 600, 2); if (u) write(p.by_name, 50, 700, 1);
  x.fillStyle = "#fff"; x.fillRect(0, 1760, 1080, 160); x.fillStyle = "#14213a"; x.font = `800 44px ${F}`; x.fillText(LINK.slice(8, -1), 80, 1855);
  const out = c.toDataURL("image/jpeg", .86); if (C.view() !== "zshare" || shared !== p.id || !$("zposter")) return; $("zposter").src = out; $("savep").href = out;
}
async function insta() {
  if (!$("zposter").src) return;
  try { const f = new File([await (await fetch($("zposter").src)).blob()], "bharose-upadhi.jpg", { type: "image/jpeg" }); if (!navigator.canShare?.({ files: [f] })) throw 0; await navigator.share({ files: [f] }); } catch (e) { if (e?.name !== "AbortError") { hint = true; $("zhint").hidden = false; } }
}

// ---- screens
const kinds = (list) => `<div class="kinds">${list.join("")}</div>`;
const bar = (z, e, a, b, cls = "", col2 = "") => `<button ${z} class="${cls}" ${col2 && `data-a="${col2}"`}><i aria-hidden="true">${e}</i><span><b>${a}</b>${b ? `<small class="hint">${b}</small>` : ""}</span></button>`;
const sixth = (z, a, e, w) => `<button ${z} data-a="${a}"><i aria-hidden="true">${e}</i>${t(w)}</button>`;
const homeHtml = () => !big()
  ? `<div class="three">${Object.entries(DOOR).map(([k, d]) => `<button data-big="${k}" data-a="${d.a}"><i aria-hidden="true">${d.i}</i><span><b>${d.n[C.st.l]}</b><small class="hint">${d.h[C.st.l]}</small></span><i class="ar" aria-hidden="true">→</i></button>`).join("")}</div>${C.view() !== "home" ? "" : !zone ? waiting() : doorPosts().length ? `<h2 class="sec">${t("feedU")}</h2><div class="hfeed">${doorPosts().map((p) => shot(p)).join("")}</div>` : ""}`
  : `<div class="six n${big() === "work" ? 3 : 2}">${big() === "biz" ? sixth('data-z="new" data-k="catalog"', "business", "🛍️", "t_cat") + sixth('data-z="urgent" data-g="biz"', "work", "⚡", "t_urg") + sixth('data-door="bneed"', "jobs", "🧾", "old_bneed") + sixth('data-door="boffer"', "jobs", "💼", "old_boffer") : groups().map((g) => sixth(`data-z="role" data-g="${g}"`, GRP[g][0], GRP[g][1], "g_" + g)).join("")}</div><div class="zbox"><button data-z="look" data-g="all">⚡ ${ZONE[C.st.l]}</button><button data-z="go" data-to2="zup">${t("up")}</button></div>${C.view() !== "home" ? "" : `<div class="hfeed">${!zone ? waiting() : firstFew().map((p) => shot(p)).join("") || `<div class="card"><p>${t("none")}</p></div>`}</div>${all().length ? `<button class="solid foot full" data-z="look" data-g="all">${t("seeall")}</button>` : ""}`}`;
let homeWas = "";
export function zoneHome(box) { // drawn again only when something changed, so that sliding is not disturbed
  const h = homeHtml(); if (h === homeWas && box.firstChild) return; homeWas = h;
  const was = [...box.querySelectorAll(".shot")].map((e) => [e.dataset.id, e.querySelector(".slides")?.scrollLeft]); box.innerHTML = h;
  for (const [id, l] of was) { const x = l && box.querySelector(`.shot[data-id="${id}"] .slides`); if (x) x.scrollLeft = l; }
}
const SCREEN = {
  zone: () => `<h1>${ZONE[C.st.l]}</h1><div id="two">${[["zone", "see"], ["zup", "up"]].map(([v, w]) => `<button data-z="go" data-to2="${v}" aria-pressed="${v === "zone"}">${t(w)}</button>`).join("")}</div>${tip ? `<p class="ok" role="status">${t(tip)}</p>` : ""}${err && !naming ? `<p class="err" role="alert">${errText()}</p>` : ""}<div class="rings" ${groups().length > 1 ? "" : "hidden"}>${["all", ...groups()].map((k) => `<button data-z="only" data-g="${k}" ${k === "all" ? "" : `data-a="${GRP[k][0]}" style="--r:var(--g)"`} aria-pressed="${only.split(",").includes(k)}"><i aria-hidden="true">${k === "all" ? "⚡" : GRP[k][1]}</i>${t(k === "all" ? k : "g_" + k)}</button>`).join("")}</div><div class="find"><input id="zq" type="search" placeholder="${t("find")}" aria-label="${t("find")}" value="${esc(words)}"></div><div id="feed">${feed()}</div>`,
  zup: () => `<h1>${ZONE[C.st.l]}</h1><div id="two">${[["zone", "see"], ["zup", "up"]].map(([v, w]) => `<button data-z="go" data-to2="${v}" aria-pressed="${v === "zup"}">${t(w)}</button>`).join("")}</div><div id="zpics"></div><h2 class="sec">${t("upH")}</h2><p class="mut hint">${t("upP")}</p><div class="dests">${dest ? lists(dest) : ["urgent", "catalog", "service", "proof", "resume"].filter((k) => !big() || DOOR[big()].k.includes(k)).map((k) => `<button data-z="new" data-k="${k}" data-a="${k === "urgent" ? "work" : GRP[KIND[k][0]][0]}"><i aria-hidden="true">${KIND[k][1]}</i><span><b>${t("u_" + k)}</b><small class="hint">${k === "urgent" ? groups().map((g) => t("g_" + g)).join(", ") : t("u_" + k + "2")}</small></span></button>`).join("") + [["train", "📢"], ["circles", "👥"], ["face", "👤"]].map(([k, i]) => `<button data-z="dest" data-g="${k}" data-a="jobs"><i aria-hidden="true">${i}</i><span><b>${t("d_" + { train: "train", circles: "circ", face: "face" }[k])}</b></span></button>`).join("")}</div>`,
  zrole: () => `<h1>${GRP[role][1]} ${t("g_" + role)}</h1><p class="mut hint">${t("g_" + role + "2")}</p>` + kinds([bar(`data-z="urgent" data-g="${role}"`, "⚡", t(`r_${role}_u`), t(`r_${role}_u2`)), ...Object.keys(KIND).filter((k) => k !== "urgent" && KIND[k][0] === role).map((k) => bar(`data-z="new" data-k="${k}"`, KIND[k][1], t("u_" + k), t("u_" + k + "2"))), bar(`data-z="look" data-g="${LOOK[role]}"`, "👀", t(`r_${role}_s`), t("r_s2"), "pale"), ...OLD[role].map((d) => bar(`data-door="${d}"`, "📋", t("old_" + (d === "woffer" && role === "serv" ? "serv" : d)), "", "pale"))]),
  znew: () => `<h1>${t("u_" + kind)}</h1><p class="mut hint">${kind === "urgent" ? groups().map((g) => t("g_" + g)).join(", ") : t("u_" + kind + "2")}</p><form id="zform" novalidate>${FORMS[kind]()}<p class="err" id="zerr" role="alert"></p><button class="solid">${t("look")}</button></form>`,
  zcheck: () => ready ? `<h1>${t("ckH")}</h1><p class="mut hint">${t("ckP")}</p>${shot(ready, "check")}<p class="err" role="alert">${errText()}</p><button class="solid foot2 full" data-z="yes" ${sending ? "disabled" : ""}>${t(sending ? "sendingT" : "ckYes")}</button><button class="wide foot2 full" data-z="change" ${sending ? "disabled" : ""}>${t("ckNo")}</button>` : "",
  zmine: () => `<h1>${t("mine")}</h1>${err ? `<p class="err" role="alert">${errText()}</p>` : ""}` + (!zone ? waiting() : zone.mine?.filter(here).map((p) => shot(p, "own")).join("") || `<p class="mut">${t("nomine")}</p><button class="solid foot full" data-z="go" data-to2="zup">${t("up")}</button>`),
  zsaved: () => `<h1>${t("savedH")}</h1>` + (!zone ? waiting() : all().filter((p) => has("zsave", p.id)).map((p) => shot(p)).join("") || `<p class="mut">${t("savedN")}</p>`),
  zshare: () => { const p = find(shared); return !p ? (zone ? `<p>${t("e_gone")}</p>` : waiting()) : `<div data-a="${col(p)}"><h1>${t("shH")}</h1><p class="mut hint">${t("shP")} <b>${t("shSafe")}</b></p><img id="zposter" alt="${esc(title(p))}"><a class="a" href="https://wa.me/?text=${encodeURIComponent(title(p) + "\n" + LINK)}" target="_blank" rel="noopener noreferrer">${t("shWa")}</a><button class="solid foot2 ig" data-z="insta">${t("shIg")}</button><div id="zhint" ${hint ? "" : "hidden"}><p class="ok" role="status">${t("shHint")}</p><a class="igs" href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer">📸 ${t("shOpen")}</a></div><a class="wide savep" id="savep" download="bharose-upadhi.jpg">${t("shSave")}</a></div>`; },
};
export const isZone = (v) => Object.hasOwn(SCREEN, v);
export const zonePlain = (v) => ["zrole", "znew", "zcheck", "zshare"].includes(v);
export const zoneColor = (v) => v === "zrole" ? GRP[role][0] : v === "znew" ? GRP[kind === "urgent" && $("zform") ? values().grp : KIND[kind][0]][0] : v === "zcheck" && ready ? col(ready) : v === "zshare" && find(shared) ? col(find(shared)) : "";
export function zoneRoute(h) { // gives the view for an address, or ""
  const [v, x] = h.split(/-(.*)/), was = C.view();
  if (v === "zup") { if (was === "zup") return v; if (was === "znew") hold = pics.length > 0; if (!hold) pics = []; dest = ""; return v; }
  if (v === "zone" || v === "zsaved") return v;
  if (v === "zmine") return C.key() ? v : "zone";
  if (v === "zrole" && GRP[x]) { role = x; return v; }
  if (v === "znew" && Object.hasOwn(KIND, x)) { if (!C.key()) return "zup"; if (was !== "zcheck" || kind !== x) { if (was === "zup" && hold) hold = false; else pics = []; pics.splice(ROOM[x]); ready = null; seenOld = false; } if (!["znew", "zcheck"].includes(was)) from = isZone(was) ? location2(was) : "zup"; kind = x; return v; }
  if (v === "zcheck") return ready ? v : "zup";
  if (v === "zshare" && x) { if (was !== "zshare") from = isZone(was) ? location2(was) : "zone"; shared = x; hint = false; return v; }
  return "";
}
const location2 = (v) => v === "zrole" ? "zrole-" + role : v;
export const zoneBack = (v) => v === "zrole" ? "home" : v === "znew" || v === "zshare" ? from : v === "zcheck" ? "znew-" + ready.kind : "";
export function zoneEnter(v) {
  drawn = ""; err = ""; sure = ""; naming = ""; if (!["zup", "znew", "zcheck"].includes(v)) { hold = false; pics = []; } if (v !== "zone") { tip = ""; fresh = ""; }
  if (["zone", "zmine", "zsaved", "home"].includes(v) || (v === "zshare" && !zone)) loadZone();
}
export function zoneDraw(v) {
  if (!isZone(v)) { drawn = ""; $("v-zone").innerHTML = ""; return; }
  // Draw again only when something changed, so that typing, sliding and posters are not disturbed.
  const form = v === "znew", now = JSON.stringify([v, C.st.l, form || v === "zshare" ? [kind, shared, v === "zshare" && !!find(shared)] : [zone, bad, only, tip, err, sure, naming, role, sending, big(), dest, C.st.zsave, C.st.zhide, !!ready, me()?.id]]);
  if (now === drawn) return; drawn = now;
  if (form && $("zform")) draft();
  const box = $("v-zone"), rx = box.querySelector(".rings")?.scrollLeft || 0, was = [...box.querySelectorAll(".shot")].map((e) => [e.dataset.id, e.querySelector(".slides")?.scrollLeft]);
  box.innerHTML = SCREEN[v]();
  for (const [id, l] of was) { const s = l && box.querySelector(`.shot[data-id="${id}"] .slides`); if (s) s.scrollLeft = l; }
  const rings = box.querySelector(".rings"), on = rings?.querySelector("[aria-pressed=true]"); if (rings) rings.scrollLeft = rx || Math.max(0, on.offsetLeft - 60);
  if (form) fill(); if (v === "zup") drawPics(); if (v === "zshare" && find(shared)) poster(find(shared));
}
const still = () => { const m = $("main"), y = m.scrollTop; C.draw(); m.scrollTop = y; };

// ---- today's work challenge (in Circles)
const quizDay = () => Math.floor((Date.now() + 198e5) / 864e5), dr = () => big() || "jobs", quiz = () => QUIZ[dr()][quizDay() % QUIZ[dr()].length], quizKey = () => quizDay() + (dr() === "jobs" ? "" : "_" + dr());
export const stars = () => Object.values(C.st.zquiz || {}).filter((x) => x === 1).length;
export function challenge() {
  const q = quiz(), a = C.st.zquiz?.[quizKey()], got = a !== undefined, l = C.st.l;
  return `<article class="card chan"><h2>${t("quizH")}</h2><p class="mut hint">${t("quizP")}</p><p class="q"><b>${q[0][l]}</b></p>${q[1].map((o, i) => `<button class="opt ${got && i === q[2] ? "yes" : ""}" data-z="quiz" data-n="${i}" ${got ? "disabled" : ""}><span>${o[l]}</span>${got && i === q[2] ? "<b>✓</b>" : ""}</button>`).join("")}${got ? `<p class="foot2" role="status"><b>${t(a ? "right" : "wrong")}</b></p>` : ""}<p class="mut foot2">⭐ ${stars()} ${t("stars")}</p></article>${dr() !== "work" ? "" : `<article class="card chan"><h2>${t("proofH")}</h2><p class="mut hint">${t("proofP")}</p><button class="plus foot2" data-z="new" data-k="proof" aria-label="${t("proofB")}">${K.PLUS}</button></article>`}`;
}
// ---- the owner's list
export const zoneOwnerData = (a) => { owned = a.zone || []; };
export const zoneOwner = () => owned.length ? `<h2 class="foot">${ZONE[C.st.l]}</h2>` + owned.map((p) => `<div class="card"><h2>${esc(p.by_name)}</h2><p class="mut">${esc([t(p.kind === "urgent" ? "g_" + p.grp : "k_" + p.kind), p.head, p.pay, p.note, p.place].filter(Boolean).join(", "))}</p><p class="mut">+${esc(p.phone)}${p.reports ? `, ⚑ ${p.reports}` : ""}</p>${p.photos.length ? `<div class="thumbs">${p.photos.map((x) => `<img src="${src(x)}" alt="" loading="lazy">`).join("")}</div>` : ""}<div class="row foot2"><button class="wide" data-z="ohide" data-id="${p.id}" ${p.hidden ? 'data-back="1"' : ""}>${t(p.hidden ? "oshow" : "ohide")}</button><button class="wide" data-mute="${p.member_id}" ${p.muted ? "" : 'data-on="1"'}>${t(p.muted ? "ounmute" : "omute")}</button></div></div>`).join("") : "";

document.addEventListener("change", async (e) => {
  if (e.target.id === "zfile" || e.target.id === "plusq") {
    const quick = e.target.id === "plusq", was = C.view(), k = kind, list = [...e.target.files], got = []; e.target.value = ""; if ($("zerr")) $("zerr").textContent = "";
    for (const f of list.slice(0, quick ? 5 : ROOM[was === "zup" ? "zup" : kind] - pics.length)) { try { got.push({ data: await K.small(f), name: "", price: "" }); } catch { if ($("zerr")) $("zerr").textContent = t("e_img"); else K.toast(t("e_img")); } }
    if (!got.length || C.view() !== was || (was === "znew" && kind !== k)) return;
    if (quick) { pics = got; hold = true; dest = ""; if (was === "zup") C.draw(), drawPics(); else C.go("zup"); } else { pics.push(...got); if (was === "zup") hold = true; drawPics(); }
  } else if (e.target.type === "radio" && e.target.closest("#zform")) { draft(); fit(); }
});
document.addEventListener("input", (e) => {
  if (e.target.id === "zq") { words = e.target.value; $("feed").innerHTML = feed(); }
  else if (e.target.dataset.pic) pics[+e.target.dataset.pic][e.target.dataset.n] = e.target.value;
  else if (e.target.closest("#zform") && e.target.type !== "file") draft();
});
document.addEventListener("submit", (e) => { if (e.target.id === "zform") { e.preventDefault(); look(); } });
document.addEventListener("click", async (e) => {
  if (e.target.closest("[data-tab=zone]")) { only = "all"; words = ""; return; } // the tab always shows everything
  const im = e.target.closest(".slide img,.ba img,.cvs img.ph,#zposter"); if (im) return K.show(im.src, im.alt);
  const b = e.target.closest("[data-z]"); if (!b) return; const d = b.dataset, z = d.z, login = ["new", "urgent", "like", "want", "report", "dest"].includes(z);
  if (login && !C.key()) return C.needLogin();
  if (z === "role") C.go("zrole-" + d.g);
  else if (z === "go") { if (d.to2 === "zone") only = "all"; C.go(d.to2); }
  else if (z === "look") { only = d.g; words = ""; C.go("zone"); }
  else if (z === "only") { only = d.g; tip = fresh = ""; still(); }
  else if (z === "new") C.go("znew-" + d.k);
  else if (z === "urgent") { (C.st.zdraft ||= {})[dk("urgent")] = { ...C.st.zdraft[dk("urgent")], grp: d.g }; C.keep(); C.go("znew-urgent"); }
  else if (z === "dest") {
    if (d.g !== "face") { dest = d.g; still(); drawPics(); }
    else if (!pics.length) $("zfile").click();
    else if (!busy) { busy = true; if (await setFace(pics[0].data)) { pics = []; hold = false; C.go("profile"); } busy = false; }
  }
  else if (z === "into") { give(pics.map((p) => p.data)); pics = []; hold = false; C.go(d.g); }
  else if (z === "slide") { const s = b.parentNode.querySelector(".slides"); s.scrollTo({ left: (Math.round(s.scrollLeft / s.clientWidth) + +d.n) * s.clientWidth, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); }
  else if (z === "unpic") { pics.splice(+d.n, 1); drawPics(); }
  else if (z === "save") { flip("zsave", d.id); still(); }
  else if (z === "send") C.go("zshare-" + d.id);
  else if (z === "insta") insta();
  else if (z === "yes") confirmPost();
  else if (z === "change") C.go("znew-" + ready.kind);
  else if (z === "again") loadZone();
  else if (z === "like") { b.disabled = true; await act({ do: "zlike", id: d.id }); still(); }
  else if (z === "report") { b.disabled = true; if (await act({ do: "zreport", id: d.id })) { flip("zhide", d.id); tip = "reported"; } still(); }
  else if (z === "want") {
    const name = $("z-name")?.value.trim() || ""; if (me() && !me().name && (naming !== d.id || name.length < 2)) { err = naming === d.id ? "name" : ""; naming = d.id; still(); $("z-name")?.focus(); return; }
    b.disabled = true; if (await act({ do: "zask", id: d.id, name })) naming = ""; else if (err === "name") naming = d.id; still(); if (b.isConnected) b.disabled = false;
  }
  else if (z === "share") { b.disabled = true; await act({ do: "zshare", id: d.id, yes: !!d.yes }); still(); }
  else if (z === "del") { if (sure !== d.id) { sure = d.id; still(); } else { b.disabled = true; sure = ""; await act({ do: "zend", id: d.id }); still(); } }
  else if (z === "quiz") { (C.st.zquiz ||= {})[quizKey()] = +d.n === quiz()[2] ? 1 : 0; C.keep(); still(); }
  else if (z === "ohide") { b.disabled = true; try { await C.call("", { do: "zhide", id: d.id, back: !!d.back, token: C.token() }); await C.loadMine(); } catch { b.disabled = false; $("oerr").textContent = t("e_net"); } }
});
document.addEventListener("scroll", (e) => { const s = e.target; if (!s.classList?.contains("slides")) return; const i = Math.round(s.scrollLeft / s.clientWidth), r = s.parentNode; if (r.querySelector(".pv")) { r.querySelector(".pv").hidden = !i; r.querySelector(".nx").hidden = i >= s.children.length - 1; } }, true);
document.addEventListener("keydown", (e) => { if (e.target.classList?.contains("slides") && /^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); e.target.parentNode.querySelector(e.key === "ArrowLeft" ? ".pv" : ".nx")?.click(); } });
document.addEventListener("click", (e) => { if (e.target.closest("label.plus,.facel,#chatf") && !C.key()) { e.preventDefault(); e.stopPropagation(); C.needLogin(); } }, true);
export const ownResume = () => zone?.mine?.find((p) => p.kind === "resume")?.id, zoneWord = (k) => t(k);
export const startZone = (ctx) => { C = ctx; };
