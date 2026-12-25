/* His own shop: start it empty, save a backup, bring one back (rules in keep.js; owner, 22 Dec 2026, 9:20 PM). The sample shop stays as it was, for trying things. */
{
  const { h, t, day, screen, reply, home, ask, toast } = App, $ = id => document.getElementById(id), text = v => /[^\s\d]{2}/.test(v || '');
  const flash = w => { try { sessionStorage.setItem('chemist.hello', w); } catch (e) { } }, again = w => { if (w) flash(w); location.reload(); };
  const fail = () => toast('Could not save. Try again.');
  /* ---- the first time: only the shop's name. GST is never asked here (owner, 22 Dec 2026, 11:04 PM: "Don't make GST mandatory now"); who wants it adds it in Shop details ---- */
  function begin() {
    const make = async v => { const s = { name: v.name.trim(), addr: '', state: '36', kind: 'none', gstin: '', dl: '', phone: '', pre: 'B', terms: '' }; try { await Keep.begin(s); again('Your shop is ready. It is empty now.'); } catch (e) { fail(); } };
    ask(t('Start my shop'), [{ k: 'name', q: 'What is the shop name?', hint: 'Shop name', ok: text }], {}, make, home);
  }
  const go = async m => { try { await Keep.to(m); again(); } catch (e) { fail(); } };
  /* ---- backup ---- */
  async function save() { const f = await Keep.full(), r = await App.print.give(f.blob, f.name); if (window.Phone && !r) return; if (!App.print.can()) return; Keep.made(); reply(['Backup saved in Downloads', f.name, f.pics > 0 && t('Photos in it') + ': ' + f.pics, f.left > 0 && t('Photos that had no place, they stay on this phone') + ': ' + f.left, 'It has your customers\' names and phones. Keep it only with you.'].filter(Boolean), opts()); }
  const file = h('input', { type: 'file', hidden: true, id: 'bkfile' }); document.body.append(file);
  file.addEventListener('change', async () => { const f = file.files[0]; file.value = ''; if (!f) return; let r; try { r = Keep.read(await f.text()); } catch (e) { r = { ok: false, why: 'This is not a backup file' }; } r.ok ? sure(r) : reply(r.why, opts()); });
  const line = (w, n) => h('div', { class: 'item' }, h('span', {}, h('b', {}, t(w))), h('span', { class: 'n' }, String(n)));
  async function sure(r) {
    const some = await Keep.has(), d = new Date(r.at);
    screen([h('p', { class: 'q', id: 'q' }, t('Bring back this backup?')), h('div', { class: 'count' }, h('span', { 'data-raw': '' }, [r.shop, day(Acc.local(r.at)) + ', ' + d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })].filter(Boolean).join(' · '))), line('Medicines in stock', r.items), line('Bills', r.bills), line('Purchase bills', r.buys), r.old > 0 && line('Old records', r.old), some && h('div', { class: 'say warn' }, t('It takes the place of the shop now on this phone. Undo is there for one time.'))], [['Cancel', home, 'cancel']], ['Bring it back', async () => { try { await Keep.bring(r); again('Your backup is back'); } catch (e) { fail(); } }, 'bringit']);
  }
  function empty() { screen([h('p', { class: 'q', id: 'q' }, t('Empty the whole shop?')), h('div', { class: 'say warn' }, t('All stock and all bills go. Undo is there for one time.'))], [['Cancel', home, 'cancel'], ['Save backup', save, 'bksave']], ['Yes, empty it', async () => { try { await Keep.wipe(); again('Your shop is empty now'); } catch (e) { fail(); } }, 'emptyit']); }
  let old = null; if (Keep.own) Keep.before().then(b => { old = b; });
  const undo = async () => { try { await Keep.back(); again('Undone'); } catch (e) { fail(); } };
  const alone = () => !Share.on; /* a shop on many phones is not replaced from one of them */
  const opts = () => (Keep.own ? [...App.shared(), ['Save backup', save, 'bksave'], alone() && ['Bring back a backup', () => file.click(), 'bkopen'], ['Shop details', () => { App.go('gst'); $('gshop').click(); }, 'myshop'], ['See the sample', () => go('sample'), 'tosample'], alone() && old && ['Undo last bring back', undo, 'bkundo'], alone() && ['Empty the shop', empty, 'empty']].filter(Boolean)
    : [there ? ['Open my shop', () => go('own'), 'toown'] : ['Start my shop', begin, 'begin'], ...App.shared(there), ['Bring back a backup', () => file.click(), 'bkopen']]);
  let there = false; const look = Keep.own ? null : Keep.has().then(v => { there = v; });
  /* which version this phone has: the day and time (India) when it was made */
  const made = () => { const m = /^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)$/.exec(window.BUILD || ''); return m && [t('App version') + ': ', h('span', { 'data-raw': '' }, m[3] + '/' + m[2] + '/' + m[1] + ', ' + (+m[4] % 12 || 12) + ':' + m[5] + (+m[4] < 12 ? ' AM' : ' PM'))]; };
  /* one switch for all that moves by itself: the boxes of the first page and the sign of a search */
  const lively = () => [t('Lively screen') + ': ' + t(Sign.on ? 'On' : 'Off'), () => { Sign.set(!Sign.on); App.home(); }, 'lively'];
  App.part({ key: 'mine', title: 'My shop', color: 'mint', ask: 'Type medicine', options: () => [...opts(), window.Sign && lively()].filter(Boolean), note: made }, {
    'Photos in it': 'ఇందులో ఫోటోలు', 'Photos that had no place, they stay on this phone': 'చోటు లేని ఫోటోలు, అవి ఈ ఫోన్‌లోనే ఉంటాయి', 'Lively screen': 'కదిలే స్క్రీన్', On: 'ఆన్', Off: 'ఆఫ్', 'We are searching…': 'వెతుకుతున్నాం…', 'App version': 'యాప్ వెర్షన్',
    Bills: 'బిల్లులు', 'Send PDF': 'PDF పంపండి', 'My shop': 'నా షాపు', 'Start my shop': 'నా షాపు మొదలుపెట్టండి', 'Open my shop': 'నా షాపు తెరవండి', 'See the sample': 'నమూనా చూడండి', 'Save backup': 'బ్యాకప్ సేవ్ చేయండి', 'Bring back a backup': 'బ్యాకప్ తిరిగి తెండి', 'Empty the shop': 'షాపు ఖాళీ చేయండి', 'Undo last bring back': 'ముందు ఉన్నది తిరిగి తెండి',
    'Your shop is ready. It is empty now.': 'మీ షాపు సిద్ధం. ఇప్పుడు ఖాళీగా ఉంది.', 'Backup saved in Downloads': 'బ్యాకప్ Downloads లో సేవ్ అయింది', 'It has your customers\' names and phones. Keep it only with you.': 'ఇందులో మీ కస్టమర్ల పేర్లు, ఫోన్లు ఉన్నాయి. మీ దగ్గరే ఉంచుకోండి.', 'This is not a backup file': 'ఇది బ్యాకప్ ఫైల్ కాదు', 'This backup file is damaged': 'ఈ బ్యాకప్ ఫైల్ పాడైంది', 'This backup is from a newer app. Update the app first.': 'ఈ బ్యాకప్ కొత్త యాప్‌ది. ముందు యాప్ అప్‌డేట్ చేయండి.',
    'Bring back this backup?': 'ఈ బ్యాకప్ తిరిగి తేవాలా?', 'Bring it back': 'తిరిగి తెండి', 'Medicines in stock': 'స్టాక్‌లోని మందులు', 'Purchase bills': 'కొనుగోలు బిల్లులు', 'It takes the place of the shop now on this phone. Undo is there for one time.': 'ఇప్పుడు ఈ ఫోన్‌లో ఉన్న షాపు స్థానంలో ఇది వస్తుంది. ఒకసారి వెనక్కి తీసుకోవచ్చు.', 'Your backup is back': 'మీ బ్యాకప్ తిరిగి వచ్చింది',
    'Some old bills could not be read': 'కొన్ని పాత బిల్లులు చదవలేకపోయాం',
    'Empty the whole shop?': 'షాపు మొత్తం ఖాళీ చేయాలా?', 'All stock and all bills go. Undo is there for one time.': 'స్టాక్, బిల్లులు అన్నీ పోతాయి. ఒకసారి వెనక్కి తీసుకోవచ్చు.', 'Yes, empty it': 'అవును, ఖాళీ చేయండి', 'Your shop is empty now': 'మీ షాపు ఇప్పుడు ఖాళీగా ఉంది', 'Not saved. The phone memory may be full.': 'సేవ్ కాలేదు. ఫోన్ మెమరీ నిండి ఉండవచ్చు.', 'Nothing was sent. Print it, or give the PDF.': 'ఏదీ పంపలేదు. ప్రింట్ తీయండి, లేదా PDF ఇవ్వండి.'
  });
  /* the front page: one button for his shop, and the reminder */
  App.mine = () => h('button', { type: 'button', class: 'corner', id: 'h-mine', onclick: () => { if (Keep.own) App.go('mine'); else look.then(() => App.go('mine')); } }, h('span', { class: 'e', 'aria-hidden': 'true' }, '🏪'), h('span', {}, t('My shop')));
  /* the shop's name (or Sample) on top opens the same page */
  { const b = document.getElementById('badge'), open = () => { const m = document.getElementById('h-mine'); m ? m.click() : App.go('mine'); }; if (b) { b.setAttribute('role', 'button'); b.tabIndex = 0; b.addEventListener('click', open); b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } }); } }
  App.due = () => Keep.due() && h('button', { type: 'button', class: 'opt', id: 'news-backup', onclick: () => { App.go('mine'); save(); } }, h('span', { class: 'e', 'aria-hidden': 'true' }, '💾'), h('span', {}, t('Save backup')));
  App.hello = () => { let w = ''; try { w = sessionStorage.getItem('chemist.hello'); sessionStorage.removeItem('chemist.hello'); } catch (e) { } if (w) toast(w); };
}
