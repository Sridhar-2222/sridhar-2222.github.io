/* The only thing the chemist app knows of the three loops: one small button at the bottom of the front page. Without this line in index.html the app is as it was before. */
App.door = () => { const b = document.createElement('button'); b.type = 'button'; b.className = 'corner'; b.id = 'loops'; b.textContent = '🔄 ' + App.t('Three loops'); b.onclick = () => { location.href = 'loops.html'; }; return b; };
App.words({ 'Three loops': 'మూడు లూప్‌లు' }); App.words({ 'Three loops': 'तीन लूप' }, 'hi'); App.words({ 'Three loops': 'تین لوپ' }, 'ur');
