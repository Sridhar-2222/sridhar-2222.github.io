/* the first page of the loops: one box for each loop that is on, a switch for each, and the way back to the chemist app */
{
  const { h, t, screen, home } = App, U = Loops.ui, NAME = { shops: 'Chemist and chemist', doctor: 'Chemist and doctor', patient: 'Patient, chemist, doctor' };
  const swap = () => screen([U.q('Loops on or off'), Loops.LIST.map(k => U.row(t(NAME[k]), U.chip(Loops.on(k) ? 'On' : 'Off', Loops.on(k) ? 'done' : 'expired'), () => { Loops.set(k, !Loops.on(k)); swap(); }, 'on-' + k)), U.note('Made-up people only. Nothing is sent to anybody.')], [], ['Done', () => { location.href = location.pathname; }, 'swapped']);
  App.loops = { swap, toapp: () => { location.href = 'index.html'; } };
  App.front = () => h('div', { class: 'front' }, h('div', { class: 'lead' }, h('h1', {}, t('Three loops')), h('small', {}, t('Made-up people only. Nothing is sent to anybody.'))),
    h('div', { class: 'boxes loops' }, Loops.LIST.filter(Loops.on).map(k => h('button', { type: 'button', class: 'opt', id: 'h-l-' + k, onclick: () => App.inside('l-' + k) }, App.emo('l-' + k), h('span', {}, t(NAME[k]))))), !Loops.LIST.some(Loops.on) && U.say('All loops are off'),
    h('div', { class: 'corners' }, [['toapp', 'Chemist app', App.loops.toapp], ['switches', 'Loops on or off', swap]].map(([k, w, f]) => h('button', { type: 'button', class: 'corner', id: k, onclick: f }, App.emo(k), ' ', t(w)))));
  App.groups([{ key: 'g-loops', emo: '🔄', title: 'Three loops', main: 'l-shops', list: ['l-shops', 'l-doctor', 'l-patient'], hid: true }]);
}
