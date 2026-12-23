/* To print (owner, 23 Dec 2026, 10:46 AM: "if the print or final bill held up, give a provision for next bill"; 10:47 AM: he goes to the next patient only when the bill is done, so an unfinished bill is not kept aside).
   The bill was saved before Print. If its paper did not come it stays here until it came out, a PDF was made, or he clears the list */
{
  const { h, t, day, screen, toast } = App, $ = id => document.getElementById(id), clock = at => day(Acc.local(at)) + ', ' + new Date(at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  const due = () => (App.print.can() ? Print.waiting().filter(r => App.opener[r.kind] && App.opener[r.kind][1](r, true) !== false) : []);
  /* one small button above the empty bill, only when something waits */
  App.toPrint = back => { const p = due(); return p.length > 0 && h('div', { class: 'waitbar' }, h('button', { type: 'button', class: 'wpill', id: 'toprint', onclick: () => papers(back) }, App.emo('toprint'), h('span', {}, t('To print') + ' · ' + p.length))); };
  /* a tap asks first whether it came out, if that is not known; one that did not come is printed. So nothing prints twice by itself */
  function papers(back) {
    App.hold(); const l = due(); if (!l.length) { back(); return; }
    screen([h('div', { class: 'count' }, h('span', {}, t('To print') + ' · ' + l.length)), l.map(r => h('button', { class: 'item', 'data-id': r.id, onclick: () => { const o = App.opener[r.kind]; App.go(o[0]); o[1](r); const p = $('print'); if (p) p.click(); } }, h('span', {}, h('b', { 'data-raw': '' }, [r.no, r.who].filter(Boolean).join(' · ')), h('small', {}, clock(r.at)), h('small', {}, h('span', { class: 'chip' + (r.state === 'no' ? ' expired' : '') }, t(r.state === 'no' ? 'Did not print' : 'Not answered'))))))], [['Back', back, 'back'], ['Clear this list', () => { const ids = l.map(r => r.id); Print.leave(ids, true); back(); toast('Cleared', () => { Print.leave(ids, false); papers(back); }); }, 'clearprint']]);
  }
  App.words({ 'Next bill': 'తర్వాతి బిల్లు', 'To print': 'ప్రింట్ చేయాల్సినవి', 'Clear this list': 'ఈ జాబితా తీసేయండి', Cleared: 'తీసేశాను', 'Kept in To print': 'ప్రింట్ చేయాల్సిన వాటిలో ఉంచాను' });
}
