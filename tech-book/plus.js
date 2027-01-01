/* Chemist Tech Book, the one + button: photo, document, voice. What is kept stays on this phone: listed, opened, played, deleted, and in the copy of the data.
   A list that can be read (Excel, CSV, PDF with real text) goes to the reader in work.js; a photo or a voice is only kept. */
window.Plus=C=>{
/* + opens a plain screen of its own, the three buttons at its bottom; what is added shows above them. The page below (a half made bill) is set aside as it is and comes back with the arrow. */
const{S,$,d,esc,open,tell,show,day,NOSAVE,KIND,fileIn,fileOut,fileGet,take,upload}=C;
const EN=()=>{try{return localStorage.getItem('ctb-lang')==='1'}catch{return false}},w=(t,e)=>EN()?e:t;
/* turn: he went back before a file was kept; it is kept all the same, and no page jumps up */
let U=null,turn=0;const isP=()=>d.classList.contains('ps'),under=()=>!!U&&isP(),AGAIN={'నా ఫార్మసీ':'shop','AIOCD, లోకల్ అసోసియేషన్':'uni'};
const put=()=>{if(!d.open)return U=null;if(isP())return;C.trade.stop&&C.trade.stop();U={cls:d.className,up:d.dataset.up||'',ls:d.querySelector('[data-ls]')?.dataset.ls,h:$('#in h2').textContent,top:d.scrollTop,n:[...$('#in').childNodes]}};
const pg=(h,b)=>{put();open(h,b,'ps');d.classList.remove('w1');d.dataset.up=kind;$('#in').insertAdjacentHTML('beforeend',`<div class="pz" id="pz"></div>`);bar()};
const bar=()=>{$('#pz').innerHTML=`<div class="p3">${[['ph','📷',w('ఫోటో','Photo')],['dc','📄',w('డాక్యుమెంట్','Document')],['vo','🎤',w('వాయిస్','Voice')]].map(([k,i,n])=>`<button data-p="${k}"><span>${i}</span>${n}</button>`).join('')}</div><p id="px" role="status"></p>`};
const back=()=>{turn++;stop(false);if(!under())return false;const u=U;U=null;if(u.ls)docs(u.ls);else if(AGAIN[u.h])C.hook.run(AGAIN[u.h]);else{$('#in').replaceChildren(...u.n);d.className=u.cls;d.dataset.up=u.up}d.scrollTop=u.top;return true};
const pick=(accept,many,cb,cam)=>{const i=document.createElement('input');i.type='file';i.accept=accept;i.multiple=many;if(cam)i.capture='environment';i.hidden=true;i.id='pf';$('#pf')?.remove();d.append(i);i.onchange=()=>{const L=[...i.files];if(L.length)cb(L)};i.click()};
let kind='',rec=null;
const T=()=>w('ఎంటర్ చేయండి','Enter'),sheet=k=>{kind=k||'';stop(false);pg(T(),'<input type="file" id="fi" hidden><div id="fo"></div><p class="no" id="fm" role="status"></p>')};
const pad=n=>String(n).padStart(2,'0'),stamp=()=>{const t=new Date();return`${pad(t.getDate())}-${pad(t.getMonth()+1)}-${t.getFullYear()} ${pad(t.getHours())}.${pad(t.getMinutes())}`};
/* a phone photo of 4 MB becomes about 400 KB, still easy to read */
const small=async f=>{if(!/^image\//.test(f.type)||f.size<7e5)return f;try{const b=await createImageBitmap(f,{imageOrientation:'from-image'}),k=Math.min(1,2200/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.round(b.width*k);c.height=Math.round(b.height*k);c.getContext('2d').drawImage(b,0,0,c.width,c.height);const o=await new Promise(r=>c.toBlob(r,'image/jpeg',.82));return o&&o.size<f.size?o:f}catch{return f}};
const keepAll=async(L,k,name)=>{const t=Date.now(),R=[];for(const[i,f]of L.entries()){const b=await small(f);if(b.size>25e6)return'big';R.push([{id:t+i,name:name||f.name||stamp(),kind:k||'paper',d:day(0),n:0,f:1,z:b.size,y:b.type||f.type||''},b])}return await fileIn(R)?R.map(x=>x[0].id):null};
const photos=async(L,k)=>{pg(T(),'<p class="no" id="fm" role="status">…</p>');const my=turn,r=await keepAll(L,k,'');if(my!==turn)return;if(r==='big')return tell('#fm',BIG());if(!r)return tell('#fm',NOSAVE);after(r,k)};
const BIG=()=>w('ఫైల్ చాలా పెద్దది. 25 MB లోపు ఉండాలి.','The file is too big. It must be under 25 MB.');

/* ---- voice ---- */
const stop=save=>{const r=rec;if(!r)return;rec=null;clearInterval(r.t);r.save=save;try{r.m.state!=='inactive'?r.m.stop():r.s.getTracks().forEach(x=>x.stop())}catch{r.s.getTracks().forEach(x=>x.stop())}};
const voice=async()=>{const k=kind,my=turn;if(!navigator.mediaDevices||!window.MediaRecorder)return tell('#px',w('ఈ ఫోన్‌లో రికార్డ్ కాదు.','This phone cannot record.'));let s;try{s=await navigator.mediaDevices.getUserMedia({audio:true})}catch(e){return tell('#px',e&&e.name==='NotFoundError'?w('మైక్ లేదు.','No microphone.'):w('మైక్ అనుమతి ఇవ్వండి.','Please allow the microphone.'))}
 if(my!==turn||!$('#px')||rec)return s.getTracks().forEach(x=>x.stop());const ty=['audio/webm;codecs=opus','audio/mp4','audio/webm'].find(t=>MediaRecorder.isTypeSupported(t)),m=new MediaRecorder(s,{...(ty?{mimeType:ty}:{}),audioBitsPerSecond:32000}),P=[],r=rec={m,s,at:Date.now()};
 m.ondataavailable=e=>e.data.size&&P.push(e.data);m.onstop=async()=>{s.getTracks().forEach(x=>x.stop());clearInterval(r.t);if(!r.save||!P.length)return;const b=new Blob(P,{type:(m.mimeType||'audio/webm').split(';')[0]}),q=await keepAll([b],k,w('వాయిస్ ','Voice ')+stamp());if(my!==turn)return;if(!Array.isArray(q)){pg(T(),'<p class="no" id="fm" role="alert"></p>');return tell('#fm',q==='big'?BIG():NOSAVE)}after(q,k)};
 m.start(1000);const sec=()=>{const n=Math.floor((Date.now()-r.at)/1000);tell('#pt',`${Math.floor(n/60)}:${pad(n%60)}`);if(n>=600)stop(true)};
 $('#pz').innerHTML=`<div class="pr"><i></i><b id="pt">0:00</b></div><div class="p2"><button data-p="no">${w('వద్దు','Cancel')}</button><button data-p="ok" class="y">${w('దాచండి','Save')}</button></div>`;r.t=setInterval(sec,500)};

/* ---- after keeping ---- */
const size=n=>n>=1e6?(n/1e6).toFixed(1)+' MB':Math.max(1,Math.round(n/1e3))+' KB';
const ic=x=>x.blob||x.f?/^audio/.test(ty(x))?'🎤':/^image/.test(ty(x))?'📷':'📄':'📊',ty=x=>x.y||(x.blob&&x.blob.type)||'';
const row=x=>`<li class="kf"><button class="lk" data-k="wopen" data-v="${x.id}" ${x.blob||x.f?'':'disabled'}>${ic(x)} ${esc(x.name)}<small>${show(x.d)}${x.n?' · '+x.n+' వరుసలు':''}${x.z?' · '+size(x.z):''}</small></button><button class="sm" data-k="wdel" data-v="${x.id}" aria-label="${w('తీసేయండి','Delete')}: ${esc(x.name)}">✕</button></li>`;
const KS=['buy','sale','exp','pay','paper'];
const after=(ids,k)=>{if(k)return docs(k,ids.length,!(U&&U.ls===k));const L=S.docs.filter(x=>ids.includes(x.id));pg('దాచాం',`<ul>${L.map(row).join('')}</ul><div id="dv"></div><h3>ఇది ఏ పేపర్?</h3><div class="c6">${KS.map(q=>`<button data-k="wsort" data-v="${q}" data-i="${ids.join()}" aria-pressed="${q==='paper'}">${KIND[q]}</button>`).join('')}</div><p class="no" id="fm" role="status"></p>`);if(L.length===1&&!/^application/.test(ty(L[0])))look(L[0].id)};
const docs=(k,n=0,ps)=>{const L=S.docs.filter(x=>x.kind===k);(ps?pg:open)(KIND[k],(L.length?`<ul>${L.map(row).join('')}</ul><div id="dv"></div>`:'<p class="no">ఇంకా ఏమీ లేవు.</p>')+`<p class="no" id="fm" data-ls="${k}" role="status">${n?'దాచాం.':''}</p>`);d.dataset.up=k;docs.at=k};
let url='';const look=async id=>{const x=S.docs.find(y=>y.id===id);if(!x)return;const b=await fileGet(x),e=$('#dv');if(!e)return;if(!b)return e.innerHTML='<p class="no">ఈ ఫైల్ తెరవలేకపోయాం.</p>';if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(b);const t=b.type||ty(x);
 if(/^image/.test(t)){const i=new Image();i.src=url;i.alt=x.name;i.style.width='100%';i.style.borderRadius='12px';e.replaceChildren(i);i.onerror=()=>file(b,x)}
 else if(/^audio/.test(t)){const a=document.createElement('audio');a.controls=true;a.src=url;a.style.width='100%';e.replaceChildren(a)}
 else if(/pdf/.test(t)||/\.pdf$/i.test(x.name)){e.innerHTML='<p class="no">తెరుస్తున్నాం…</p>';try{const V=await PdfRead.pages(new Uint8Array(await b.arrayBuffer()),Math.min(800,e.clientWidth*2||700));e.replaceChildren(...V)}catch{file(b,x)}}
 else file(b,x);e.scrollIntoView({block:'nearest'})};
const file=(b,x)=>{$('#dv').innerHTML=`<button class="go" data-k="wget" data-v="${x.id}">ఫోన్‌లో తెరవడానికి సేవ్ చేయండి</button>`};

d.addEventListener('click',e=>{const p=e.target.closest('[data-p]')?.dataset.p,k=kind;if(p==='ph')pick('image/*,android/allowCamera',!window.ChemistPhone,L=>photos(L,k),!!window.ChemistPhone);
 else if(p==='dc')pick('',false,L=>{if(k==='assoc')return photos(L,k);upload({dataset:{v:k}});take(L[0])});else if(p==='vo')voice();else if(p==='no'){stop(false);bar()}else if(p==='ok')stop(true)});
d.addEventListener('cancel',e=>{if(under()){e.preventDefault();back()}});d.addEventListener('close',()=>{turn++;stop(false);U=null;d.dataset.up='';if(url){URL.revokeObjectURL(url);url=''}});
C.hook.photos=(f,k)=>photos([f],k);C.hook.sheet=sheet;C.hook.docs=docs;
return{under,back,act:{x:()=>{back()||d.close()},plus:()=>upload({dataset:{v:d.open?d.dataset.up||'':''}}),wopen:e=>look(+e.dataset.v),wget:async e=>{const x=S.docs.find(y=>y.id===+e.dataset.v),b=await fileGet(x);if(b)C.trade.give(x.name,b,'#fm')},wsort:async e=>{const I=e.dataset.i.split(',').map(Number),o=S.docs;S.docs=o.map(x=>I.includes(x.id)?{...x,kind:e.dataset.v}:x);try{await C.save('docs');document.querySelectorAll('[data-k=wsort]').forEach(b=>b.setAttribute('aria-pressed',b===e));tell('#fm',KIND[e.dataset.v]+' లో ఉంది.')}catch{S.docs=o;tell('#fm',NOSAVE)}},
 wdel:async e=>{if(e.dataset.y!=='1'){e.dataset.y='1';e.textContent='తీసేయాలా?';setTimeout(()=>{if(e.isConnected){e.dataset.y='';e.textContent='✕'}},4000);return}if(await fileOut(+e.dataset.v)){e.closest('li').remove();$('#dv')?.replaceChildren();tell('#fm','తీసేశాం.')}else tell('#fm',NOSAVE)}}}};
