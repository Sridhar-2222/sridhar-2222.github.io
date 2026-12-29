"use strict";
{
/* ---------- helpers ---------- */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>'&#'+m.charCodeAt()+';');
const rs=n=>'₹'+Number(n).toLocaleString('en-IN',{maximumFractionDigits:2});
const r2=n=>Number(n).toFixed(2);
const time=t=>new Date(t).toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit'});
const date=t=>new Date(t).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
const label=p=>p==='P'?'New parcel':p[0]==='P'?'Parcel '+p.slice(1):'Table '+p.slice(1);
const uid=()=>crypto.randomUUID?crypto.randomUUID():'10000000-1000-4000-8000-100000000000'.replace(/[018]/g,x=>(x^crypto.getRandomValues(new Uint8Array(1))[0]&15>>x/4).toString(16));
const sum=ls=>ls.reduce((a,l)=>a+Math.round(l.price*100)*l.qty,0)/100;
const sleep=n=>new Promise(r=>setTimeout(r,n));
const PAYS=['Cash','UPI','Card'], CATS0=['Tiffins','Meals','Biryani','Drinks','Sweets'], CATLINE=['Starters','Tiffins','Meals','Mains','Biryani','Drinks','Sweets','Desserts'], MAXP=5;
const okPrice=v=>String(v).trim()!==''&&Number(v)>0&&Number(v)<=99999;

/* ---------- what this phone keeps ---------- */
const KEY='hotel-billing', read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch{return d}};
let L=read(KEY,{}); L.cart||={}; L.box||=[]; L.guest||=uid()+uid();
let D=L.data||null; // last thing read from the online database
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify({...L,data:L.token?D:null}))}catch{}};
let needText='', sheet=null, cat='All', up=null, upBad=false, offline=false, G=null, P0=null, report=null, dayAt=null, installer=null, newFrom=0, viewWas='', busy=0;

/* ---------- pictures the owner added, kept on the phone after the first time ---------- */
const PH=new Map(); let db=null;
const dbReady=new Promise(ok=>{try{const q=indexedDB.open('hotel-billing-photos',1);q.onupgradeneeded=()=>q.result.createObjectStore('p');q.onsuccess=()=>{db=q.result;ok()};q.onerror=()=>ok()}catch{ok()}});
const dbGet=id=>new Promise(ok=>{if(!db)return ok();const q=db.transaction('p').objectStore('p').get(id);q.onsuccess=()=>ok(q.result);q.onerror=()=>ok()});
let photoBusy=false;
async function photos(ids){
  ids=[...new Set(ids.filter(i=>i&&!PH.has(i)))]; if(!ids.length||photoBusy)return; photoBusy=true;
  try{ await dbReady; const miss=[]; for(const i of ids){const v=await dbGet(i);v?PH.set(i,v):miss.push(i)} if(ids.length>miss.length)draw();
    for(let i=0;i<miss.length;i+=20){const part=miss.slice(i,i+20), r=await rpc('resto_photo',{p_ids:part}); for(const id of part){PH.set(id,r[id]||'');if(r[id]&&db)try{db.transaction('p','readwrite').objectStore('p').put(r[id],id)}catch{}} draw()}
  }catch{}finally{photoBusy=false}
}
const pic=i=>{const src=i.photo_data||PH.get(i.photo); if(src)return `<img class="pic" alt="" src="${esc(src)}">`; const p=PICS[i.art]||PICS.plate; return `<svg class="pic" viewBox="0 0 120 104" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="120" height="104" fill="${p[0]}"/>${p[1]}</svg>`};

/* ---------- talking to the online database ---------- */
async function rpc(fn,args){
  const c=new AbortController(), t=setTimeout(()=>c.abort(),12000); let r;
  try{ r=await fetch(CONFIG.url+'/rest/v1/rpc/'+fn,{method:'POST',headers:{apikey:CONFIG.key,'Content-Type':'application/json'},body:JSON.stringify(args),signal:c.signal,cache:'no-store'});
    if(r.status>=500||r.status===429||r.status===408)throw 0; const v=await r.json(); if(!r.ok)return {err:'This did not work. Please try again.'}; return v;
  }catch{ throw {net:true} }finally{ clearTimeout(t) }
}
const online=v=>{if(offline===!v)return;offline=!v;bar()};
function bar(){ const n=L.box.length; const t=offline?'No internet'+(n?`. ${n} waiting to be sent`:''):n>0&&stuck?`Sending ${n}…`:''; $('#net').innerHTML=t?`<div class="off1">${t}</div>`:'' }
let stuck=false;

function out(){ L.token=null; D=null; L.box=[]; L.cart={}; keep(); sheet=null; location.hash=''; draw(); say('Signed out') }
function merge(r){
  if(r.out){out();return false}
  if(r.hotel===undefined){ if(D)D.seen=r.seen; return false }
  if(D&&D.epoch!==r.epoch){ D=null; L.cart={}; L.box=[]; dayAt=report=null; setTimeout(tick); return true } // the sample was cleared
  const old=D||{}, sameDay=old.day===r.day, first=!D;
  const seenB=new Set(r.bills.map(b=>b.no)), last=old.news?.at(-1)?.id||0;
  D={...r,menu:r.menu||old.menu||[],bills:[...(sameDay?(old.bills||[]).filter(b=>!seenB.has(b.no)):[]),...r.bills],news:[...(old.news||[]).filter(n=>n.id<(r.news[0]?.id??Infinity)),...r.news].slice(-300)};
  for(const k in L.cart)for(const id in L.cart[k]){const i=item(id);if(!i||!i.ok)delete L.cart[k][id]}
  if(!first&&r.news.some(n=>n.id>last&&n.by==='Customer'))ring1();
  keep(); photos([D.hotel.photo,...D.menu.map(i=>i.photo)]); return true
}
let syncing=null;
const sync=()=>syncing||=(async()=>{ try{ const T=L.token, r=await rpc('resto_sync',{p_token:T,p_rev:D?.rev||0,p_menu:D?.menu_rev||0,p_news:D?.news?.at(-1)?.id||0,p_bill:Math.max(0,...(D?.bills||[]).map(b=>b.seq||0)),p_day:D?.day||null}); online(true); if(T===L.token&&merge(r))draw() }catch{ online(false) }finally{ syncing=null } })();
const fresh1=async()=>{if(syncing)await syncing;return sync()};
/* a press gets one number; sending it again can never do it twice */
const again=new Map();
async function act(name,arg,fn='resto_do'){
  const key=(fn==='resto_do'?'':fn)+name+JSON.stringify(arg), op=again.get(key)||uid(); again.set(key,op); busy++; $('#app').classList.add('wait'); $('#sheet').classList.add('wait');
  try{ let r; for(let i=0;;i++){ try{ r=await rpc(fn,{p_token:L.token,p_op:op,p_act:name,p_arg:arg}); break }catch(e){ if(i>=1)throw e; await sleep(900) } }
    again.delete(key); online(true); if(r.out){out();return null} if(r.err)say(r.err); await fresh1(); return r
  }catch{ online(false); say('No internet. Please try again.'); return null }
  finally{ if(!--busy){$('#app').classList.remove('wait');$('#sheet').classList.remove('wait')} }
}
/* kitchen orders and Ready wait on the phone when the internet drops, then go by themselves */
let flushing=null;
const queue=(name,arg)=>{L.box.push({op:uid(),name,arg});keep();return flush()};
const flush=()=>flushing||=(async()=>{ let last=null; try{ while(L.box.length&&L.token){ const b=L.box[0]; let r; try{ r=await rpc('resto_do',{p_token:L.token,p_op:b.op,p_act:b.name,p_arg:b.arg}) }catch{ online(false); stuck=true; last={net:true}; break }
    online(true); if(r.out){out();break} L.box.shift(); keep(); last=r;
    if(r.err){ say(r.err); if(b.name==='send'){const c=L.cart[b.arg.place]||={}; for(const l of b.arg.lines)if(item(l.id)?.ok)c[l.id]=(c[l.id]||0)+l.qty; keep()} } }
  if(!L.box.length)stuck=false; if(last&&!last.net)await fresh1(); }finally{ flushing=null; bar() } return last })();

function ring1(){ try{ navigator.vibrate?.([120,60,120]); const a=ring1.a||=new (window.AudioContext||window.webkitAudioContext)(), o=a.createOscillator(), g=a.createGain(); o.frequency.value=880; g.gain.setValueAtTime(.2,a.currentTime); g.gain.exponentialRampToValueAtTime(.001,a.currentTime+.5); o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime+.5) }catch{} }

/* ---------- reading the data ---------- */
const menu=()=>D?.menu||G?.menu||P0?.menu||[];
const item=id=>menu().find(i=>i.id===+id);
const cats=()=>{const m=menu();return [...new Set([...CATLINE.filter(c=>m.some(i=>i.cat===c)),...m.map(i=>i.cat)])]};
const allCats=()=>[...new Set([...cats(),...CATS0])];
const me=()=>D.people.find(p=>p.id===D.me), owner=()=>!!me()?.owner, editor=()=>owner()||!!me()?.full;
const ord=p=>D.orders.find(o=>o.place===p);
const waiting=p=>L.box.filter(b=>b.name==='send'&&b.arg.place===p);
const cartLines=k=>Object.entries(L.cart[k]||{}).map(([id,qty])=>{const i=item(id);return i&&{id:i.id,name:i.name,te:i.te,price:i.price,qty}}).filter(Boolean);
const paid=b=>b.filter(x=>x.state==='paid');
const total=b=>paid(b).reduce((a,x)=>a+Math.round(x.total*100),0)/100;
const kitchen=()=>D.kitchen.filter(k=>!L.box.some(b=>b.name==='ready'&&b.arg.slip===k.id));
const fresh=()=>D.news.filter(n=>n.id>D.seen&&n.person!==D.me).length;
function status(p){
  const o=ord(p); if(waiting(p).length)return ['busy','Waiting']; if(!o)return cartLines(p).length?['busy','Not sent']:['','Free'];
  if(o.asked.length)return ['call','New order']; if(o.paid)return ['call','Check payment']; if(o.ask&&!o.bill)return ['call','Wants bill'];
  if(o.bill)return ['busy','Bill '+o.bill.no]; return ['busy',kitchen().some(k=>k.ord===o.id)?'In kitchen':'Ready'];
}
const base=()=>location.origin+location.pathname;
const upiLink=b=>`upi://pay?pa=${encodeURIComponent(D?D.hotel.upi:G.order.upi)}&pn=${encodeURIComponent((D||G).hotel.name)}&am=${r2(b.total)}&cu=INR&tn=${encodeURIComponent('Bill '+b.no)}`;

const waText=b=>[`*${b.hotel}*`,...(D.hotel.place?[D.hotel.place]:[]),...(b.gst&&b.gstin?['GSTIN '+b.gstin]:[]),...(b.sample?['TRIAL BILL, not a real bill']:[]),`Bill ${b.no}, ${label(b.place)}`,`${date(b.t)}, ${time(b.t)}`,'',...b.lines.map(l=>`${l.qty} x ${l.name}: ₹${r2(l.price*l.qty)}`),'',
  `Items total: ₹${r2(b.sub)}`,...(b.gst?[`CGST 2.5%: ₹${r2(b.half)}`,`SGST 2.5%: ₹${r2(b.half)}`]:[]),...(b.round?[`Round off: ${b.round>0?'+':''}${r2(b.round)}`]:[]),`*Total: ${rs(b.total)}*`,...(b.state==='paid'?['Paid by '+b.pay]:[]),'','Thank you'].join('\n');
// a customer's number is used once to open WhatsApp and is not kept anywhere
const waNumber=v=>{let n=v.replace(/[^\d+]/g,'');const plus=n[0]==='+';n=n.replace(/\D/g,'');if(!plus)n=n.replace(/^0+/,'');if(!plus&&/^[6-9]\d{9}$/.test(n))return '91'+n;if(/^91\d+$/.test(n))return /^91[6-9]\d{9}$/.test(n)?n:'';return plus&&/^[1-9]\d{7,14}$/.test(n)?n:''};
const anyBill=no=>[...D.orders.map(o=>o.bill).filter(Boolean),...D.bills,...(report?.bills||[])].find(b=>b.no===+no);

/* ---------- pieces of a screen ---------- */
const btn=(a,v,t,cls='',x='')=>`<button type="button" data-a="${a}" data-v="${esc(v)}" class="${cls}" ${x}>${t}</button>`;
const names=l=>`${esc(l.name)}${l.te?`<span class="te" lang="te">${esc(l.te)}</span>`:''}`;
const slipHtml=(k,foot='')=>`<section class="slip ${k.cancel?'x':''}"><header><span class="num">${label(k.place)}</span><span>${k.cancel?'<b>Cancel</b> ':'Kitchen slip '}${k.no}<br>${time(k.t)}<br>${k.qr?'by customer':'by '+esc(k.by)}</span></header>${k.lines.map(l=>`<p><b>${l.qty}</b><span>${names(l)}</span></p>`).join('')}${foot}</section>`;
const billHtml=(b,h)=>`<section class="bill"><h2>${esc(b.hotel)}</h2><p class="mid">${h?.place?esc(h.place)+'<br>':''}${h?.phone?esc(h.phone)+'<br>':''}${b.gst&&b.gstin?'GSTIN '+esc(b.gstin)+'<br>':''}${b.sample?'Sample bill':'Bill'} ${b.no}, ${label(b.place)}<br>${date(b.t)}, ${time(b.t)}</p>
<table><thead><tr><th>Item</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead><tbody>${b.lines.map(l=>`<tr><td>${esc(l.name)}</td><td>${l.qty}</td><td>${r2(l.price)}</td><td>${r2(l.price*l.qty)}</td></tr>`).join('')}</tbody>
<tfoot><tr><td colspan="3">Items total</td><td>${r2(b.sub)}</td></tr>${b.gst?`<tr><td colspan="3">CGST 2.5%</td><td>${r2(b.half)}</td></tr><tr><td colspan="3">SGST 2.5%</td><td>${r2(b.half)}</td></tr>`:''}${b.round?`<tr><td colspan="3">Round off</td><td>${b.round>0?'+':''}${r2(b.round)}</td></tr>`:''}<tr class="tot"><td colspan="2">Total</td><td colspan="2">${rs(b.total)}</td></tr></tfoot></table>${b.state!=='open'?`<div class="stamp">${b.state==='cancelled'?'Cancelled':'Paid by '+b.pay}</div>`:''}</section>`;
const chips=()=>`<div class="chips">${['All',...cats()].map(x=>btn('cat',x,esc(x),cat===x?'on':'')).join('')}</div>`;
const shown=()=>{if(cat!=='All'&&!cats().includes(cat))cat='All';return menu().filter(i=>cat==='All'||i.cat===cat)};
const step=(k,i,q)=>`<div class="step">${btn('less',k+'|'+i.id,'−','',`aria-label="One less ${esc(i.name)}"`)}<span>${q}</span>${btn('more',k+'|'+i.id,'+','',`aria-label="One more ${esc(i.name)}"`)}</div>`;
const menuList=()=>cats().map(c=>{const l=menu().filter(i=>i.cat===c&&i.ok);return l.length?`<h2>${esc(c)}</h2>${l.map(i=>`<div class="mrow">${pic(i)}<div class="g">${names(i)}</div><b>${rs(i.price)}</b></div>`).join('')}`:''}).join('')||'<p class="empty">No items yet</p>';
function qr(text,sample){ qrcode.stringToBytes=t=>[...new TextEncoder().encode(t)]; const q=qrcode(0,sample?'H':'M'); q.addData(text); q.make(); const n=q.getModuleCount(); let d='';
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))d+=`M${x} ${y}h1v1h-1z`; return `<svg viewBox="-3 -3 ${n+6} ${n+6}" role="img" aria-label="QR code"><path d="${d}" fill="#000" shape-rendering="crispEdges"/>${sample?`<rect x="${n*.2}" y="${n*.43}" width="${n*.6}" height="${n*.14}" fill="#b8291a"/><text x="${n/2}" y="${n*.543}" text-anchor="middle" font-size="${n*.12}" font-weight="700" fill="#fff" font-family="system-ui,sans-serif">SAMPLE</text>`:''}</svg>` }
function home(v,body){
  const calls=D.orders.filter(o=>status(o.place)[0]==='call').length;
  const n=(id,t,b)=>btn('go',id,t+(b?`<b>${b}</b>`:''),v===id?'on':'',v===id?'aria-current="page"':'');
  return `<header class="top"><div class="row"><h1 class="hn">${esc(D.hotel.name)}</h1>${btn('me','',esc(me()?.name),'pill who')}${editor()?btn('go','hotel','Hotel','pill'):''}</div><nav>${n('tables','Tables',calls)}${n('kitchen','Kitchen',kitchen().length)}${n('menu','Menu')}${n('news','Updates',fresh())}${n('day','Day total')}</nav></header><main>${body}</main>`;
}
const sub=(back,t,right,body,extra='')=>`<header class="top"><div class="row">${btn('go',back,'‹','back','aria-label="Back"')}<h1>${t}</h1>${right}</div></header><main>${body}</main>${extra}`;
const tabs=(p,on)=>`<div class="seg">${btn('go','table-'+p,'Order',on==='table'?'on':'')}${btn('go','add-'+p,'Add items',on==='add'?'on':'')}</div>`;
const ownerOnly=f=>w=>editor()?f(w):V.tables(); // owner, or a person with Full edit
// the hotel's own photo and name, first on the home screen
const banner=(h,x='')=>`<section class="hot">${pic({photo:h.photo,art:'meals'})}${x}</section>`;
/* ---------- staff screens ---------- */
const V={
  tables(){
    const tile=p=>{const [c,t]=status(p),o=ord(p),n=o?sum(o.lines):0;return btn('open',p,`<span class="num" style="color:inherit">${p[0]==='P'?p:p.slice(1)}</span>${n?`<b>${rs(n)}</b>`:''}<span>${t}</span>`,'tab '+c,`aria-label="${label(p)}, ${t}"`)};
    const par=[...new Set([...D.orders.map(o=>o.place),...Object.keys(L.cart).filter(k=>/^P\d/.test(k)&&cartLines(k).length)])].filter(p=>p[0]==='P').sort((a,b)=>a.slice(1)-b.slice(1)), np=cartLines('P').length, wp=waiting('P').length;
    return home('tables',`${editor()?banner(D.hotel,btn('editHotel','','Change photo and name','pill')):D.hotel.photo?banner(D.hotel):''}${menu().length?'':editor()?`<section class="note"><h2>Add your menu first</h2>${btn('upload','','Upload menu','main')}</section>`:'<p class="empty">The owner has not added the menu yet</p>'}${D.hotel.sample?'<p class="tiny" style="margin:0 0 10px">Sample, made-up data</p>':''}<div class="tables">${Array.from({length:D.hotel.tables},(_,i)=>tile('T'+(i+1))).join('')}</div><h2>Parcel</h2><div class="tables">${par.map(tile).join('')}${btn('go','add-P',`<span class="num" style="color:inherit">+</span><span>${wp?wp+' waiting':np?'Not sent':'New parcel'}</span>`,'tab '+(np||wp?'busy':''))}</div>${D.needs?`<div style="height:22px"></div>${btn('go','needs',owner()&&D.needs.length?`What we need (${D.needs.length})`:'Write what you need','plain')}`:''}`);
  },
  needs(){
    if(!D.needs)return V.tables();
    return sub('tables','What we need','',`<form id="needForm"><label>What do you need in this app?<textarea id="fNeed" maxlength="500" style="min-height:110px">${esc(needText)}</textarea></label><button class="main" type="submit">Send to the owner</button></form>${D.needs.length?`<h2>${owner()?'From everyone':'You wrote'}</h2>`:''}<div class="list">${D.needs.map(n=>`<div class="li"><span class="g">${esc(n.text)}<span class="te">${esc(n.by)}, ${date(n.t)}, ${time(n.t)}</span></span>${owner()&&!n.done?btn('needdone',n.id,'Done','pill2'):n.done?'<b>Done</b>':''}</div>`).join('')}</div>`);
  },
  add({p}){
    const ct=L.cart[p]||{}, ls=cartLines(p), n=ls.reduce((a,l)=>a+l.qty,0);
    return sub('tables',label(p),'',(p==='P'?'':tabs(p,'add'))+chips()+`<div class="items">${shown().map(i=>{const q=ct[i.id]||0;return `<div class="it ${q?'on':''} ${i.ok?'':'off'}">${btn('more',p+'|'+i.id,`${pic(i)}<span class="nm">${names(i)}</span><span class="pr">${i.ok?rs(i.price):'<span class="red">Finished</span>'}</span>`,'',(i.ok?'':'disabled ')+`aria-label="Add ${esc(i.name)}"`)}${q?step(p,i,q):''}</div>`}).join('')}</div>`,
      n?`<div class="bar"><div><span>${n} item${n>1?'s':''}<b class="num">${rs(sum(ls))}</b></span>${btn('send',p,'Send to kitchen','main')}</div></div>`:'');
  },
  table({p}){
    const o=ord(p), ls=o?.lines||[], cn=cartLines(p).length, w=waiting(p); let b=tabs(p,'table');
    if(w.length)b+=`<section class="note"><h2>Waiting for internet</h2>${w.flatMap(x=>x.arg.lines).map(l=>`<div><b class="q">${l.qty}</b> ${esc(item(l.id)?.name)}</div>`).join('')}</section>`;
    for(const a of o?.asked||[])b+=`<section class="note"><h2>Customer's order</h2>${a.lines.map(l=>`<div><b class="q">${l.qty}</b> ${esc(l.name)}${item(l.id)?.ok?'':' (finished)'}</div>`).join('')}<div class="two">${btn('accept',a.id,'Send to kitchen','main')}${btn('reject',a.id,'Reject','plain')}</div></section>`;
    if(o?.paid)b+=`<section class="note"><h2>Customer says paid by UPI</h2><div>Check your UPI app for ${rs(o.bill.total)}.</div></section>`;
    else if(o?.ask&&!o.bill)b+=`<section class="note"><h2>Customer wants the bill</h2></section>`;
    b+=ls.length?`<div class="list">${ls.map(l=>`<div class="li"><span class="q">${l.qty}</span><span class="g">${names(l)}</span><b>${rs(l.price*l.qty)}</b>${btn('askcancel',o.id+'|'+l.id+'|'+l.price,'−','minus',`aria-label="Cancel one ${esc(l.name)}"`)}</div>`).join('')}</div><div class="sum"><span>Items total</span><span class="num">${rs(sum(ls))}</span></div>`:o?.asked.length||w.length?'':'<p class="empty">No items yet</p>';
    return sub('tables',label(p),'',b,ls.length?`<div class="bar"><div>${cn?btn('go','add-'+p,'Items not sent yet','plain'):''}${btn('bill',p,o.bill?'Open bill '+o.bill.no:'Make bill','main')}</div></div>`:'');
  },
  bill({p}){
    const o=ord(p); if(!o?.bill)return V.tables();
    return sub('table-'+p,'Bill '+o.bill.no,'',(D.hotel.gstin||D.hotel.sample?`<div class="seg">${btn('gst',o.id+'|1','With GST',o.bill.gst?'on':'')}${btn('gst',o.id+'|','Without GST',o.bill.gst?'':'on')}</div>`:'')+billHtml(o.bill,D.hotel)+`<div class="noprint"><div class="pay">${PAYS.map(x=>btn('pay',p+'|'+x,x)).join('')}</div><div class="two">${btn('wa',o.bill.no,'Send on WhatsApp','plain')}${btn('print','','Print','plain')}</div></div>`);
  },
  paid({p}){ const b=[...D.bills,...(report?.bills||[])].find(b=>b.no===+p); return b?sub('day','Bill '+b.no,'',billHtml(b,D.hotel)+`<div class="noprint">${btn('go','tables','Done','main')}<div class="two">${b.state==='cancelled'?'':btn('wa',b.no,'Send on WhatsApp','plain')}${btn('print','','Print','plain')}</div></div>`):V.day() },
  kitchen(){ return home('kitchen',kitchen().map(k=>slipHtml(k,btn('ready',k.id,k.cancel?'Seen':'Ready','main'))).join('')||'<p class="empty">No slips waiting</p>') },
  menu(){
    const o=editor();
    return home('menu',(o?`<div class="two" style="margin:0 0 12px">${btn('upload','','Upload menu','main')}${btn('edit','','+ Add item','plain')}</div>`+(D.hotel.undo?btn('undo','','Undo the upload','plain')+'<div style="height:12px"></div>':''):'')+chips()+`<div class="list">${shown().map(i=>{const t=`${pic(i)}<span><b>${esc(i.name)}</b><span class="te" lang="te">${esc(i.te)}</span>${rs(i.price)}</span>`,st='style="display:flex;gap:10px;align-items:center;text-align:left"';
      return `<div class="li ${i.ok?'':'off'}" style="padding:6px 10px 6px 6px">${o?btn('edit',i.id,t,'g',st+` aria-label="Edit ${esc(i.name)}"`):`<span class="g" ${st}>${t}</span>`}${btn('ok',i.id,i.ok?'Available':'Finished','sw '+(i.ok?'':'no'),`aria-label="${esc(i.name)}: ${i.ok?'available, mark finished':'finished, mark available'}"`)}</div>`}).join('')}</div>`);
  },
  news(){
    const l=[...D.news].reverse().slice(0,100);
    return home('news',`<div class="day"><div>Received today</div><div class="num" id="newsTotal">${rs(total(D.bills))}</div></div><div class="list">${l.map(n=>`<div class="li ${n.id>newFrom&&n.person!==D.me?'new':''}"><span class="g"><b>${esc(n.kind)}</b><span class="te">${n.place?label(n.place)+', ':''}${n.bill?'bill '+n.bill+', ':''}${time(n.t)}</span><span class="te">${n.by==='Customer'?'Customer, by QR':esc(n.by)}</span></span>${n.amount==null?'':`<b>${rs(n.amount)}</b>`}</div>`).join('')||'<p class="empty">No updates yet</p>'}</div>`);
  },
  day(){
    const d=dayAt||D.day, now=d===D.day, b=now?D.bills:report?.day===d?report.bills:null, by=x=>total((b||[]).filter(y=>y.pay===x)), mx=Math.max(1,...PAYS.map(by));
    return home('day',`<div class="day"><div class="dnav">${editor()?btn('dayto','-1','‹','','aria-label="Day before"'):''}<span>${new Date(d+'T12:00').toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long'})}</span>${editor()?btn('dayto','1','›','',(now?'disabled ':'')+'aria-label="Next day"'):''}</div>${b?`<div class="num" id="dayTotal">${rs(total(b))}</div><div>${paid(b).length} bill${paid(b).length===1?'':'s'} paid</div>`:'<div class="num">…</div>'}</div>
${editor()?btn('go','rep-sum','All reports','main')+'<div style="height:14px"></div>':''}${b?`<div class="split">${PAYS.map(x=>`<section><div><span>${x}</span><span class="num" id="day${x}">${rs(by(x))}</span></div><u><i style="width:${by(x)/mx*100}%"></i></u></section>`).join('')}</div><h2>Bills</h2><div class="list">${[...b].reverse().map(x=>btn('go','paid-'+x.no,`<span class="g"><b>Bill ${x.no}</b><br>${label(x.place)}, ${time(x.t)}</span><span style="text-align:right"><b>${rs(x.total)}</b><br>${x.state==='cancelled'?'Cancelled':x.pay}</span>`,'li')).join('')||'<p class="empty">No bills</p>'}</div>${editor()?`<div style="height:18px"></div>${btn('month','',"Download this month's bills",'plain')}`:''}`:''}`);
  },
  hotel:ownerOnly(()=>{
    const row=(a,v,t,d='')=>btn(a,v,`<span class="g"><span class="big1">${t}</span>${d?`<span class="te">${d}</span>`:''}</span><span class="go" aria-hidden="true">›</span>`,'li');
    return sub('tables','Hotel','',`<div class="list">${row('editHotel','','Photo and name',esc(D.hotel.name))}${row('editUpi','',owner()?'UPI and GST':'GST number',owner()?D.hotel.upi?esc(D.hotel.upi):'UPI ID not added':esc(D.hotel.gstin)||'Not added')}${row('go','people','People',D.people.length+' of '+MAXP)}${row('upload','','Upload menu',menu().length+' items')}${row('editTables','','Tables',D.hotel.tables)}${row('go','qrs','Table QR','')}${row('menuqr','','Menu QR','')}${row('website','','Website',D.hotel.site_on?'Online':'Not online')}${D.hotel.sample&&owner()?row('golive','','Start for real','Clears all sample data'):''}</div>`);
  }),
  people:ownerOnly(()=>sub('hotel','People','',`<div class="list">${D.people.map(x=>{const t=`<span class="g big1">${esc(x.name)}</span><span>${x.owner?'Owner':x.full?'Full edit':'Change'}</span>`;return owner()||x.id===D.me||!(x.owner||x.full)?btn('person',x.id,t,'li'):`<div class="li">${t}</div>`}).join('')}</div><div style="height:12px"></div>${D.people.length<MAXP?btn('person','','+ Add person','main'):`<p class="tiny">${MAXP} people added</p>`}<h2>Link for their phones</h2><div class="link" id="joinLink">${esc(base()+'#j-'+D.hotel.join_code)}</div><div class="two">${btn('share','j','Share link','main')}${btn('askjoin','','New link','plain')}</div>`)),
  qrs:ownerOnly(()=>sub('hotel','Table QR',btn('print','','Print','pill'),`<div class="qrs">${Object.entries(D.seats).map(([n,c])=>`<div class="qr"><span class="hotelname">${esc(D.hotel.name)}</span>${qr(base()+'#t-'+c)}<b>Table ${n}</b><span>Scan to order</span></div>`).join('')}</div>`)),
  check:ownerOnly(()=>{
    if(!up)return V.menu(); const g=[...new Set(up.map(x=>x.cat))];
    return sub('menu','Check the menu','',g.map(c=>`<h2>${esc(c)}</h2>`+up.map((x,i)=>x.cat!==c?'':`<div class="ck"><input id="n${i}" data-r="${i}" data-f="name" maxlength="40" value="${esc(x.name)}" aria-label="Name" class="${upBad&&!x.name.trim()?'bad':''}"><input id="p${i}" data-r="${i}" data-f="price" inputmode="decimal" maxlength="7" value="${esc(x.price)}" placeholder="₹" aria-label="Price of ${esc(x.name)}" class="${upBad&&!okPrice(x.price)?'bad':''}">${btn('drop',i,'×','minus',`aria-label="Leave out ${esc(x.name)}"`)}${x.te?`<span class="te" lang="te">${esc(x.te)}</span>`:''}</div>`).join('')).join(''),
      `<div class="bar"><div>${menu().length?btn('askreplace','','Replace old menu','plain'):''}${btn('upsave','add','Add '+up.length+' items','main')}</div></div>`);
  })
};
/* ---------- reports, stock and dish cost: owner, and people with Full edit ---------- */
const TABS=[['sum','Summary'],['dishes','Dishes'],['groups','Groups'],['days','Days'],['weeks','Weeks'],['months','Months'],['hours','Hours'],['profit','Profit'],['stock','Stock']];
const SPAN=[['today','Today'],['yest','Yesterday'],['week','This week'],['month','This month'],['last','Last month']];
let rep={}, span='week', repBusy=false, repFail=0;
const dayN=(s,n)=>new Date(Date.parse(s)+n*864e5).toISOString().slice(0,10), monday=s=>dayN(s,-((new Date(s).getUTCDay()+6)%7)), month1=(s,n)=>new Date(Date.UTC(+s.slice(0,4),+s.slice(5,7)-1+n,1)).toISOString().slice(0,10);
const spanOf=t=>t==='days'&&(span==='today'||span==='yest')?'week':span;
const range=(t,d=D.day)=>t==='weeks'?[dayN(monday(d),-49),d]:t==='months'?[month1(d,-11),d]:{today:[d,d],yest:[dayN(d,-1),dayN(d,-1)],week:[monday(d),d],month:[month1(d,0),d],last:[month1(d,-1),dayN(month1(d,0),-1)]}[spanOf(t)];
// the time just before, up to the same day, so both sides are fair to compare
const before=(d=D.day)=>({today:[dayN(d,-1),dayN(d,-1),'Yesterday'],yest:[dayN(d,-2),dayN(d,-2),'The day before'],week:[dayN(monday(d),-7),dayN(d,-7),'Last week by this day'],month:[month1(d,-1),[month1(d,-1).slice(0,8)+d.slice(8),dayN(month1(d,0),-1)].sort()[0],'Last month by this day'],last:[month1(d,-2),dayN(month1(d,-1),-1),'The month before']})[span];
function repLoad(t){
  const [a,b]=range(t), want=a+b, key=want+'|'+D.rev; if((rep.key===key&&(t!=='sum'||rep.prev))||repBusy||Date.now()-repFail<8000)return;
  repBusy=true; const T=L.token, get=(f,o)=>rpc('resto_report',{p_token:T,p_from:f,p_to:o}), q=before();
  (async()=>{ try{ const [r,p]=await Promise.all([get(a,b),t==='sum'?get(q[0],q[1]):null]); online(true); if(T!==L.token)return; if(r.out)return out(); if(r.err){repFail=Date.now();return say(r.err)} rep={...r,want,key,prev:p?.days} }catch{ online(false); repFail=Date.now() }finally{ repBusy=false; if(L.token&&D&&view().v==='rep'){const k=draw.quiet;draw.quiet=!!sheet;draw();draw.quiet=k} } })();
}
const add=(l,k)=>l.reduce((a,x)=>a+ +x[k],0), rs0=n=>rs(Math.round(n)), many=(n,w)=>`${n.toLocaleString('en-IN')} ${w}${n===1?'':w.endsWith('sh')?'es':'s'}`;
const qty=(q,u)=>{q=+q;const s=Math.abs(q)<1&&q&&(u==='kg'||u==='litre');return s?`${+(q*1000).toFixed(1)} ${u==='kg'?'g':'ml'}`:`${(+q.toFixed(2)).toLocaleString('en-IN')} ${u}${Math.abs(q)!==1&&u!=='kg'?'s':''}`}, small=u=>u==='kg'?'g':u==='litre'?'ml':u;
const hour=h=>{const f=x=>x%12||12,m=x=>x%24<12?'AM':'PM';return m(h)===m(h+1)?`${f(h)} to ${f(h+1)} ${m(h)}`:`${f(h)} ${m(h)} to ${f(h+1)} ${m(h+1)}`};
const short=(s,o={day:'numeric',month:'short'})=>new Date(s+'T12:00').toLocaleDateString('en-IN',o);
const row=(name,right,sub,part,x='')=>`<section ${x}><div><span>${name}</span><span class="num">${right}</span></div><u><i style="width:${Math.max(0,Math.min(100,part*100||0))}%"></i></u>${sub?`<span class="te">${sub}</span>`:''}</section>`;
const lowOf=()=>rep.stock.filter(s=>+s.have<0||+s.low>0&&+s.have<=+s.low);
const gain=()=>add(rep.dishes,'camt')-add(rep.dishes,'cost');
// each report gives: big figure, line under it, page, and rows for the file
const REP={
  sum(){ const t=add(rep.days,'total'),n=add(rep.days,'bills'),o=add(rep.prev||[],'total'),q=before(),c=o?Math.round((t-o)/o*100):0, best=rep.dishes[0], top=[...rep.hours].sort((a,b)=>b.total-a.total)[0], low=lowOf().length, k=add(rep.dishes,'camt'), mx=Math.max(1,...['cash','upi','card'].map(x=>add(rep.days,x)));
    const li=(to,a,b)=>btn('go','rep-'+to,`<span class="g"><span class="te">${a}</span><b>${b}</b></span><span class="go" aria-hidden="true">›</span>`,'li');
    return {big:rs0(t),line:`${many(n,'bill')}${n?`, ${rs0(t/n)} each`:''}<br>${q[2]} ${rs0(o)}${o&&span!=='today'?c?`, now ${Math.abs(c)}% ${c>0?'more':'less'}`:', same now':''}`,
      page:n||low?`<div class="split">${[['Cash','cash'],['UPI','upi'],['Card','card']].map(([a,b])=>row(a,rs0(add(rep.days,b)),'',add(rep.days,b)/mx)).join('')}</div><div style="height:16px"></div><div class="list">${best?li('dishes','Best dish',`${esc(best.name)}, ${best.qty+' sold'}`):''}${top?li('hours','Busiest hour',`${hour(top.h)}, ${rs0(top.total)}`):''}${best?li('profit','Profit',k?rs0(gain()):'Add dish costs to see it'):''}${li('stock','Stock',low?`${low} running low`:rep.stock.length?'Nothing running low':'Add your stock')}</div>`:'',
      file:[['Sales','Bills','Cash','UPI','Card','Profit where cost is added'],[t,n,add(rep.days,'cash'),add(rep.days,'upi'),add(rep.days,'card'),gain().toFixed(2)]]} },
  dishes(){ const l=rep.dishes,mx=+l[0]?.amt||1,all=add(l,'amt'),sold=new Set(l.map(x=>x.name.toLowerCase())),no=rep.plates.filter(x=>!sold.has(x.name.toLowerCase()));
    return {big:add(l,'qty').toLocaleString('en-IN')+' sold',line:`${rs0(all)} without GST`,page:l.length?`<div class="split">${l.map(x=>row(esc(x.name),rs0(x.amt),`${x.qty} sold, ${Math.round(x.amt/all*100)}% of sales`,x.amt/mx)).join('')}</div>${no.length?`<h2>Not sold</h2><p style="margin:0">${no.map(x=>esc(x.name)).join(', ')}</p>`:''}`:'',file:[['Dish','Group','Plates','Sales without GST'],...l.map(x=>[x.name,x.cat,x.qty,x.amt])]} },
  groups(){ const m={};for(const x of rep.dishes){const g=m[x.cat]||={cat:x.cat,qty:0,amt:0,best:x};g.qty+=+x.qty;g.amt+=+x.amt} const l=Object.values(m).sort((a,b)=>b.amt-a.amt),all=add(l,'amt');
    return {big:rs0(all),line:`${many(l.length,'group')}, without GST`,page:l.length?`<div class="split">${l.map(x=>row(esc(x.cat),rs0(x.amt),`${x.qty} sold, ${Math.round(x.amt/all*100)}% of sales. Best: ${esc(x.best.name)}`,x.amt/l[0].amt)).join('')}</div>`:'',file:[['Group','Plates','Sales without GST','Best dish'],...l.map(x=>[x.cat,x.qty,x.amt.toFixed(2),x.best.name])]} },
  time(l,w){ const t=add(l,'total'),n=add(l,'bills'),mx=Math.max(1,...l.map(x=>x.total)),used=l.filter(x=>x.bills).length;
    return {big:rs0(t),line:`${many(n,'bill')}${used?`, about ${rs0(t/used)} a ${w}`:''}`,page:n?`<div class="split">${l.map(x=>row(x.name,rs0(x.total),x.bills?`${many(x.bills,'bill')}, ${rs0(x.total/x.bills)} each`:'No bills',x.total/mx)).join('')}</div>`:'',file:[[w[0].toUpperCase()+w.slice(1),'Bills','Sales','Cash','UPI','Card'],...l.map(x=>[x.name,x.bills,x.total,x.cash,x.upi,x.card])]} },
  days(){ const [a,b]=range('days'),l=[];for(let d=b;d>=a;d=dayN(d,-1))l.push(d);return REP.time(l.map(d=>part([d,d],short(d,{weekday:'short',day:'numeric',month:'short'}))),'day') },
  weeks(){ const l=[];for(let d=monday(D.day),i=0;i<8;i++,d=dayN(d,-7))l.push(part([d,dayN(d,6)],i||d!==D.day?`${short(d)} to ${short(i?dayN(d,6):D.day)}`:short(d)));return REP.time(l,'week') },
  months(){ return REP.time(Array.from({length:12},(_,i)=>{const d=month1(D.day,-i);return part([d,dayN(month1(d,1),-1)],short(d,{month:'long',year:'numeric'}))}),'month') },
  hours(){ const l=rep.hours,mx=Math.max(1,...l.map(x=>x.total)),top=[...l].sort((a,b)=>b.total-a.total)[0];
    return {big:top?hour(top.h):'No bills',line:top?'Busiest hour':'',page:l.length?`<div class="split">${l.map(x=>row(hour(x.h),rs0(x.total),many(x.bills,'bill'),x.total/mx)).join('')}</div>`:'',file:[['Hour','Bills','Sales'],...l.map(x=>[hour(x.h),x.bills,x.total])]} },
  profit(){ const by=Object.fromEntries(rep.dishes.map(x=>[x.name.toLowerCase(),x])),k=add(rep.dishes,'camt'),un=add(rep.dishes,'amt')-k,price=id=>rep.stock.find(s=>s.id===id);
    const l=rep.plates.map(x=>({...x,s:by[x.name.toLowerCase()]})).map(x=>({...x,p:x.s?x.s.camt-x.s.cost:0})).sort((a,b)=>b.p-a.p||(+b.s?.amt||0)-(+a.s?.amt||0));
    return {big:rs0(gain()),line:`Sales ${rs0(k)}, cost ${rs0(add(rep.dishes,'cost'))}${un>=1?`<br>${rs0(un)} more was sold with no cost added`:''}`,
      page:l.length?`<div class="list">${l.map(x=>{const miss=x.cost==null&&x.rows.map(r=>price(r.stock)).find(s=>s&&!+s.cost),g=x.price-x.cost;return btn('plate',x.name,`<span class="g"><b>${esc(x.name)}</b><span class="te">${x.cost==null?`Sells ${rs(x.price)}${miss?`. Add the price of ${esc(miss.name)}`:''}`:`Sells ${rs(x.price)}, costs ${rs(x.cost)}`}</span>${x.cost==null?'':`<span class="te ${g<0?'red':''}"><b>${g<0?'Loss':'Gain'} ${rs(Math.abs(g).toFixed(2))} a plate, ${Math.round(g/x.price*100)}%</b></span>`}</span>${x.cost==null?`<span class="pill2">${miss?'Open':'Add cost'}</span>`:`<span class="num" style="font-size:22px">${x.s?rs0(x.p):''}</span>`}`,'li')}).join('')}</div>`:'<p class="empty">No items yet</p>',
      file:[['Dish','Price','Cost of a plate','Gain on a plate','Plates sold','Sales without GST','Cost','Profit'],...l.map(x=>[x.name,x.price,x.cost??'',x.cost==null?'':(x.price-x.cost).toFixed(2),x.s?.qty||0,x.s?.camt||0,x.s?.cost||0,x.p.toFixed(2)])]} },
  stock(){ const l=rep.stock,low=lowOf(),v=l.reduce((a,s)=>a+Math.max(0,s.have)*s.cost,0);
    return {big:rs0(v),line:`${many(l.length,'thing')} in stock${low.length?`, ${low.length} running low`:''}`,
      page:`${btn('stadd','','+ Add to the list','main')}<div style="height:12px"></div><div class="list">${[...low,...l.filter(s=>!low.includes(s))].map(s=>btn('stock',s.id,`<span class="g"><b>${esc(s.name)}</b><span class="te">Came in ${qty(s.in,s.unit)}, used ${qty(s.used,s.unit)}${+s.diff?`<br>${qty(Math.abs(s.diff),s.unit)} ${s.diff<0?'missing':'extra'} when counted`:''}</span></span><span style="text-align:right"><b class="${low.includes(s)?'red':''}">${qty(s.have,s.unit)}</b><span class="te">${low.includes(s)?'Low':'left'}</span></span>`,'li')).join('')}</div>`,
      file:[['Stock','Unit','Came in','Used','Difference when counted','Left','Price','Value left','Paid'],...l.map(s=>[s.name,s.unit,s.in,s.used,s.diff,s.have,s.cost,(Math.max(0,s.have)*s.cost).toFixed(2),s.paid])]} }
};
function part([a,b],name){const l=rep.days.filter(x=>x.d>=a&&x.d<=b);return {name,bills:add(l,'bills'),total:add(l,'total'),cash:add(l,'cash'),upi:add(l,'upi'),card:add(l,'card')}}
V.rep=ownerOnly(({p})=>{ const t=TABS.some(x=>x[0]===p)?p:'sum', [a,b]=range(t), sp=spanOf(t); repLoad(t); const have=rep.want===a+b&&(t!=='sum'||rep.prev), r=have?REP[t]():null;
  const when=t==='weeks'?'Last 8 weeks':t==='months'?'Last 12 months':a===b?short(a,{weekday:'long',day:'numeric',month:'long'}):`${short(a)} to ${short(b)}`;
  return sub('day','Reports','',`<div class="chips">${TABS.map(([i,n])=>btn('go','rep-'+i,n,t===i?'on':'')).join('')}</div><div class="day" style="margin-top:0"><div>${when}</div><div class="num" id="repBig" style="font-size:${r&&r.big.length>9?40:54}px">${r?r.big:'…'}</div><div>${r?r.line:''}</div></div>${t==='weeks'||t==='months'?'':`<div class="chips">${SPAN.filter(x=>t!=='days'||!['today','yest'].includes(x[0])).map(([i,n])=>btn('span',i,n,sp===i?'on':'')).join('')}</div>`}${r?r.page||'<p class="empty">No bills in this time</p>':''}${r?.page?`<div style="height:18px"></div>${btn('repfile',t,'Download this report','plain')}`:''}`) });
const num=v=>{v=String(v??'').replace(/[,\s₹]/g,'');return v===''?0:/^\d*\.?\d+$|^\d+\.$/.test(v)?+v:NaN};
const field=(id,label,v='',x='inputmode="decimal" maxlength="9"')=>`<label>${label}<input id="${id}" ${x} value="${esc(v)}" autocomplete="off"></label>`;
const STX={
  stadd:({f,err})=>`<h2>${f.id?'Change':'Add to the list'}</h2><form id="staddForm">${field('sName','Name',f.name,'maxlength="30"')}${f.id?'':`<label>Counted in<select id="sUnit">${['kg','litre','piece','packet'].map(u=>`<option ${u===f.unit?'selected':''}>${u}</option>`).join('')}</select></label>${field('sQty','How much is there now',f.qty)}`}${field('sCost',`Price of 1 ${f.id?f.unit:'kg, litre, piece or packet'} ₹`,f.cost)}${field('sLow','Tell me when it goes below',f.low)}${err?`<p class="err" role="alert">${err}</p>`:''}<button class="main" type="submit">Save</button></form>${f.id?btn('stdel',f.id,'Remove from the list','plain red'):''}${btn('close','','Close','plain')}`,
  stock:({id,k,qty:v='',paid='',err})=>{const s=rep.stock?.find(s=>s.id===id);if(!s)return `<h2>Not in the list</h2>${btn('close','','OK','main')}`;const T={in:'Came in',out:'Used or wasted',count:'Count'};return `<h2>${esc(s.name)}</h2><p style="margin:0 0 12px">${qty(s.have,s.unit)} left${+s.cost?`, ${rs(+(+s.cost).toFixed(2))} a ${s.unit}`:''}</p><div class="seg">${Object.entries(T).map(([i,n])=>btn('stk',i,n,k===i?'on':'')).join('')}</div><form id="stockForm">${field('sQty',(k==='in'?'How much came in':k==='out'?'How much was used or wasted':'How much is there now')+', '+s.unit,v)}${k==='in'?field('sPaid','Paid for it ₹',paid):''}${err?`<p class="err" role="alert">${err}</p>`:''}<button class="main" type="submit">Save</button></form>${btn('stedit',id,'Change name, price or limit','plain')}${btn('close','','Close','plain')}`},
  plate:({dish,price,rows,other,err})=>{const st=rep.stock||[];return `<h2>${esc(dish)}</h2><p style="margin:0">Sells ${rs(price)}</p><form id="plateForm">${rows.length?'<label>What goes in one plate</label>':''}${rows.map((r,i)=>{const s=st.find(s=>s.id===+r.stock)||st[0];return `<div class="pl"><select id="pS${i}" aria-label="Stock">${st.map(s=>`<option value="${s.id}" ${s.id===+r.stock?'selected':''}>${esc(s.name)}</option>`).join('')}</select><input id="pQ${i}" inputmode="decimal" maxlength="8" value="${esc(r.q)}" aria-label="How much, ${small(s?.unit)}" autocomplete="off"><span>${small(s?.unit)}</span>${btn('plout',i,'×','minus','aria-label="Take out"')}</div>`}).join('')}${st.length&&rows.length<30?`<div style="height:10px"></div>${btn('pladd','','+ Add from stock','plain')}`:''}${field('pOther',rows.length?'Other cost, like gas and packing ₹':'Cost of one plate ₹',other)}${err?`<p class="err" role="alert">${err}</p>`:''}<button class="main" type="submit">Save</button></form>${btn('close','','Close','plain')}`}
};
const plateRead=()=>{if(sheet?.n!=='plate')return;sheet.rows.forEach((r,i)=>{if($('#pS'+i)){r.stock=+$('#pS'+i).value;r.q=$('#pQ'+i).value}});if($('#pOther'))sheet.other=$('#pOther').value};
const stockRead=()=>{if(sheet?.n==='stock'&&$('#sQty')){sheet.qty=$('#sQty').value;sheet.paid=$('#sPaid')?.value??sheet.paid} if(sheet?.n==='stadd'&&$('#sName'))Object.assign(sheet.f,{name:$('#sName').value,cost:$('#sCost').value,low:$('#sLow').value,...($('#sUnit')?{unit:$('#sUnit').value,qty:$('#sQty').value}:{})})};
const STA={
  span(v){span=v;repFail=0}, repfile(t){saveFile(`${t==='sum'?'summary':t}-${rep.want.slice(0,10)}-to-${rep.want.slice(10)}.csv`,REP[t]().file)},
  stadd(){sheet={n:'stadd',f:{name:'',unit:'kg',qty:'',cost:'',low:''}}}, stedit(id){const s=rep.stock.find(s=>s.id===+id);if(s)sheet={n:'stadd',f:{id:s.id,name:s.name,unit:s.unit,cost:+s.cost?+(+s.cost).toFixed(2):'',was:+s.cost,low:+s.low||''}}},
  stock(id){sheet={n:'stock',id:+id,k:'in'}}, stk(k){stockRead();sheet.k=k;sheet.err=''}, async stdel(id){if((await act('del',{id:+id},'resto_stock'))?.ok){sheet=null;say('Removed')}},
  plate(d){const x=rep.plates.find(x=>x.name===d);if(!x)return;sheet={n:'plate',dish:d,price:x.price,other:+x.other||'',rows:x.rows.map(r=>{const u=rep.stock.find(s=>s.id===r.stock)?.unit;return {stock:r.stock,q:+(r.qty*(u==='kg'||u==='litre'?1000:1)).toFixed(2)}})}},
  pladd(){plateRead();const used=sheet.rows.map(r=>+r.stock),s=rep.stock.find(s=>!used.includes(s.id))||rep.stock[0];sheet.rows.push({stock:s.id,q:''})}, plout(i){plateRead();sheet.rows.splice(+i,1)}
};
const STF={
  async staddForm(){stockRead();const f=sheet.f,q=num(f.qty),c=num(f.cost),l=num(f.low);sheet.err=!f.name.trim()?'Type the name':[q,c,l].some(isNaN)?'Type numbers only':'';if(sheet.err)return;
    const r=await act('add',{...(f.id?{id:f.id}:{unit:f.unit,qty:q}),name:f.name,cost:f.id&&+f.was.toFixed(2)===c?f.was:c,low:l},'resto_stock');if(r?.ok){sheet=null;say('Saved')}},
  async stockForm(){stockRead();const q=num(sheet.qty),m=num(sheet.paid);sheet.err=isNaN(q)||isNaN(m)||sheet.qty.trim()===''||!q&&sheet.k!=='count'?'Type how much':'';if(sheet.err)return;const r=await act(sheet.k,{id:sheet.id,qty:q,...(sheet.k==='in'?{paid:m}:{})},'resto_stock');if(r?.ok){sheet=null;say('Saved')}},
  async plateForm(){plateRead();const o=num(sheet.other),rows=sheet.rows.map(r=>{const u=rep.stock.find(s=>s.id===+r.stock)?.unit;return {stock:+r.stock,qty:num(r.q)/(u==='kg'||u==='litre'?1000:1)}});sheet.err=isNaN(o)||rows.some(r=>!(r.qty>0))?'Type how much of each':'';if(sheet.err)return;const r=await act('recipe',{dish:sheet.dish,other:o,rows},'resto_stock');if(r?.ok){sheet=null;say('Saved')}}
};

const siteHtml=(h,top)=>{const tel=h.phone.replace(/[^\d+]/g,'');return `<div class="site">${top}<section class="hero">${pic({photo:h.photo,art:'meals'})}<h1>${esc(h.name)}</h1>${h.place?`<p>${esc(h.place)}</p>`:''}${btn('jump','siteMenu','See the menu','main')}</section>${h.hours?`<div class="band">Open ${esc(h.hours)}</div>`:''}<main id="siteMenu">${menuList()}</main><footer class="foot"><h2>${esc(h.name)}</h2>${h.place?`<div>${esc(h.place)}</div>`:''}${h.hours?`<div>Open ${esc(h.hours)}</div>`:''}${tel?`<a href="tel:${esc(tel)}">Call ${esc(h.phone)}</a>`:''}</footer></div>`};

/* ---------- screens without a staff sign-in ---------- */
const hero=(t,photo)=>`<div class="welcome">${pic({photo,art:'meals'})}<h1>${t}</h1></div>`;
const U={
  welcome:()=>hero('Hotel billing')+`<main><form id="codeForm"><label>Staff code<input id="fCode" autocapitalize="none" autocomplete="off" maxlength="200"></label><p class="err" id="codeErr" role="alert"></p><button class="main" type="submit">Open my hotel</button></form><div style="height:12px"></div>${btn('go','start','Set up a new hotel','plain')}</main>`,
  start:()=>hero('New hotel')+`<main><form id="startForm"><label>Setup code<input id="sCode" autocapitalize="none" autocomplete="off" maxlength="60"></label><label>Hotel name<input id="sHotel" maxlength="40" value="Sample Hotel" autocomplete="off"></label><label>Your name<input id="sOwner" maxlength="20" autocomplete="off"></label><label>Choose a PIN, 6 numbers<input id="sPin" class="pin" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password"></label><p class="err" id="startErr" role="alert"></p><button class="main" type="submit">Start</button></form></main>`,
  join(){ const j=U.j; if(!j)return hero('Hotel billing')+'<main><p class="empty">Opening…</p></main>'; if(j.none)return hero('Hotel billing')+`<main><p class="empty">This link does not work. Ask the owner for a new one.</p></main>`;
    return hero(esc(j.hotel),j.photo)+`<main>${j.who?`<form id="pinForm"><h2>${esc(j.who.name)}</h2><label>PIN<input id="fPin" class="pin" type="password" inputmode="numeric" maxlength="6" autocomplete="off"></label><p class="err" id="pinErr" role="alert"></p><button class="main" type="submit">Sign in</button></form><div style="height:10px"></div>${btn('notme','','Not me','plain')}`:`<h2>Who are you?</h2><div class="list">${j.people.map(x=>btn('iam',x.id,`<span class="g big1">${esc(x.name)}</span>`,'li')).join('')}</div>`}</main>` }
};
function guestHtml(){
  if(!G)return `<main><p class="empty">${offline?'No internet. Trying again…':'Opening the menu…'}</p></main>`;
  if(G.none)return hero('Sorry')+'<main><p class="empty">This QR does not work. Please ask the staff.</p></main>';
  const k='c', ct=L.cart[k]||{}, ls=cartLines(k), n=ls.reduce((a,l)=>a+l.qty,0), o=G.order; let b='';
  if(G.last&&!o&&!G.asked.length)b+=`<section class="note"><h2>Thank you</h2><div>Bill ${G.last.no} is paid, ${rs(G.last.total)}.</div></section>`;
  if(G.rejected&&!G.asked.length&&!n)b+='<section class="note"><h2>Order not taken, please ask the staff</h2></section>';
  if(G.asked.length)b+=`<section class="note"><h2>Order sent, waiting for staff</h2>${G.asked.flatMap(a=>a.lines).map(l=>`<div><b class="q">${l.qty}</b> ${esc(l.name)}</div>`).join('')}</section>`;
  const ask=G.wants?'<p class="tiny" style="margin:0 0 14px">Staff will bring the bill</p>':G.busy?btn('gask','','Ask for the bill','plain'):'';
  if(o?.bill)b+=billHtml(o.bill)+(o.paid?'<section class="note"><h2>Waiting for staff to check</h2></section>':G.hotel.sample?`<section class="note"><h2>Sample, no money moves</h2></section>${btn('gpaid','','I have paid','plain')}`:o.upi?`<a class="main" href="${esc(upiLink(o.bill))}">Pay ${rs(o.bill.total)} by UPI</a><div style="height:10px"></div>${btn('gpaid','','I have paid','plain')}`:'<section class="note"><h2>Please pay the staff</h2></section>')+'<h2>Order more</h2>';
  else if(o?.lines.length)b+=`<h2 style="margin-top:0">Your order</h2><div class="list">${o.lines.map(l=>`<div class="li"><span class="q">${l.qty}</span><span class="g">${names(l)}</span><b>${rs(l.price*l.qty)}</b></div>`).join('')}</div><div class="sum"><span>${o.cooking?'Being cooked':'Ready'}</span><span class="num">${rs(sum(o.lines))}</span></div>${ask}<h2>Order more</h2>`;
  else if(G.busy&&!G.asked.length)b+=ask;
  b+=chips()+shown().map(i=>{const q=ct[i.id]||0;return `<div class="ci ${i.ok?'':'off'}">${pic(i)}<div class="g">${names(i)}${rs(i.price)}</div>${!i.ok?'<b class="red">Finished</b>':q?step(k,i,q):btn('more',k+'|'+i.id,'Add','add',`aria-label="Add ${esc(i.name)}"`)}</div>`}).join('');
  return `<div class="cust"><header class="top"><div class="row"><h1 class="hn">${esc(G.hotel.name)}</h1><b class="num" style="font-size:22px">${label(G.place)}</b></div></header><main>${G.hotel.photo?banner(G.hotel):''}${b}</main>${n?`<div class="bar"><div><span>${n} item${n>1?'s':''}<b class="num">${rs(sum(ls))}</b></span>${btn('gorder','','Place order','main')}</div></div>`:''}</div>`;
}
const publicHtml=site=>!P0?`<main><p class="empty">${offline?'No internet. Trying again…':'Opening…'}</p></main>`:P0.none?hero('Sorry')+'<main><p class="empty">This page is not open now.</p></main>':site?siteHtml(P0.hotel,''):`<div class="cust"><header class="top"><div class="row"><h1 class="hn">${esc(P0.hotel.name)}</h1><b class="num" style="font-size:22px">Menu</b></div></header><main>${menuList()}</main></div>`;

/* ---------- sheets ---------- */
const X={
  slip:({k})=>`<h2>${k.cancel?'Kitchen told':'Sent to kitchen'}</h2>${slipHtml(k)}${sheet.left?`<p class="err">Finished, left out: ${esc(sheet.left)}</p>`:''}${btn('close','','OK','main')}${btn('print','','Print','plain')}`,
  pay:({p,x})=>{const b=ord(p)?.bill;if(!b)return `<h2>Already closed</h2>${btn('close','','OK','main')}`;return `<h2>${x}</h2>${x==='UPI'?b.sample?`<div class="qr">${qr('SAMPLE ONLY, NOT A PAYMENT. Bill '+b.no+', Rs '+r2(b.total),true)}<b>Sample. Do not pay.</b></div>`:D.hotel.upi?`<div class="qr">${qr(upiLink(b))}<span>${esc(D.hotel.upi)}</span></div>`:`<p>${owner()?'Add your UPI ID in Hotel to show a QR here.':'The owner has not added a UPI ID yet.'}</p>`:''}<p class="num big" style="margin:10px 0 0">${rs(b.total)}</p>${btn('paid',`${p}|${x}|${b.total}`,'Money received','main')}${btn('close','','Back','plain')}`},
  wa:({no,v='',err})=>`<h2>Send bill ${no} on WhatsApp</h2><form id="waForm"><label>Customer's number<input id="fWa" type="tel" inputmode="tel" maxlength="20" value="${esc(v)}" autocomplete="off"></label>${err?`<p class="err" role="alert">${err}</p>`:''}<button class="main" type="submit">Open WhatsApp</button></form>${btn('close','','Close','plain')}`,
  cancel:({o,id,price})=>{const l=D.orders.find(q=>q.id===o)?.lines.find(l=>l.id===id&&+l.price===price);return `<h2>Cancel 1 ${esc(l?.name)}?</h2><div class="two">${btn('cancel',o+'|'+id+'|'+price,'Yes, cancel','main')}${btn('close','','No','plain')}</div>`},
  me:()=>`<h2>${esc(me()?.name)}</h2>${installer?btn('install','','Put on home screen','main'):''}${btn('signout','','Sign out','plain')}${btn('close','','Close','plain')}`,
  menuqr:()=>`<h2>Menu QR</h2><div class="qr">${qr(base()+'#m-'+D.hotel.menu_code)}<span>Menu only, no ordering</span></div>${btn('share','m','Share link','main')}${btn('close','','Close','plain')}`,
  website:()=>`<h2>Website</h2>${D.hotel.site_on?`<div class="link">${esc(base()+'#w-'+D.hotel.menu_code)}</div><div class="two">${btn('share','w','Share link','main')}${btn('site','','Take offline','plain')}</div>`:`<p>Anyone with the link will see your hotel name, place, phone, photo and menu.</p>${btn('site','1','Put it online','main')}`}${btn('preview','','See it','plain')}${btn('close','','Close','plain')}`,
  preview:()=>`<div style="margin:-18px -16px 0">${siteHtml(D.hotel,'')}</div><div style="height:120px"></div>${btn('close','','Close','main')}`,
  hotel:({f,err})=>`<h2>Photo and name</h2><form id="hotelForm"><label class="photo">${pic({...f,art:'meals'})}<span>${f.photo||f.photo_data?'Change photo':'Add photo'}</span><input class="vh" id="fPhoto" type="file" accept="image/*"></label><label>Hotel name<input id="fName" maxlength="40" value="${esc(f.name)}" autocomplete="off"></label><label>Place<input id="fPlace" maxlength="80" value="${esc(f.place)}" autocomplete="off"></label><label>Phone<input id="fPhone" type="tel" maxlength="20" value="${esc(f.phone)}" autocomplete="off"></label><label>Open<input id="fHours" maxlength="40" placeholder="7 AM to 10 PM" value="${esc(f.hours)}" autocomplete="off"></label>${err?`<p class="err" role="alert">${err}</p>`:''}<button class="main" type="submit">Save</button></form>${btn('close','','Close','plain')}`,
  upi:({f})=>`<h2>${owner()?'UPI and GST':'GST number'}</h2><form id="upiForm">${owner()?`<label>UPI ID<input id="fUpi" maxlength="130" autocapitalize="none" placeholder="name@bank" value="${esc(f.upi)}" autocomplete="off"></label>`:''}<label>GST number, if you have one<input id="fGst" maxlength="15" autocapitalize="characters" value="${esc(f.gstin)}" autocomplete="off"></label><button class="main" type="submit">Save</button></form>${btn('close','','Close','plain')}`,
  tables:({v})=>`<h2>How many tables?</h2><form id="tablesForm"><input id="fTables" inputmode="numeric" maxlength="2" value="${esc(v)}" aria-label="How many tables"><button class="main" type="submit">Save</button></form>${btn('close','','Close','plain')}`,
  person:({f})=>{const n=f.owner||f.full?6:4,give=f.full&&!f.was;return `<h2>${f.id?'Change person':'Add person'}</h2><form id="personForm"><label>Name<input id="fPerson" maxlength="20" value="${esc(f.name)}" autocomplete="off"></label>${owner()&&!f.owner?`<label class="tick"><input id="fFull" type="checkbox" ${f.full?'checked':''}><span>Full edit<span class="te">Can change menu, prices, hotel and people</span></span></label>`:''}<label>${give&&f.id?'New PIN':f.id?'New PIN, only to change it':'PIN'}, ${n} numbers<input id="fPin" class="pin" inputmode="numeric" maxlength="${n}" value="${esc(f.pin||'')}" autocomplete="off"></label><button class="main" type="submit">Save</button></form>${f.id&&f.id!==D.me?btn('unperson',f.id,'Remove person','plain red'):''}${btn('close','','Close','plain')}`},
  golive:({f})=>`<h2>Start for real</h2><p>All sample orders, bills, menu items and people will be removed. Bill numbers start again from 1. This can't be undone.</p><form id="liveForm"><label>Hotel name<input id="fName" maxlength="40" value="${esc(f.name)}" autocomplete="off"></label><label>Place<input id="fPlace" maxlength="80" value="${esc(f.place)}" autocomplete="off"></label><label>Phone<input id="fPhone" type="tel" maxlength="20" value="${esc(f.phone)}" autocomplete="off"></label><label>Open<input id="fHours" maxlength="40" placeholder="7 AM to 10 PM" value="${esc(f.hours)}" autocomplete="off"></label><button class="main" type="submit">Clear sample and start</button></form>${btn('close','','Close','plain')}`,
  join:()=>`<h2>Make a new link?</h2><p>The old link stops working. Phones already signed in stay signed in.</p><div class="two">${btn('joincode','','Yes, new link','main')}${btn('close','','No','plain')}</div>`,
  up:({t='',err})=>`<h2>Upload menu</h2><label class="up">Choose a list file<input class="vh" id="fMenu" type="file" accept=".txt,.csv,text/plain,text/csv"></label><form id="listForm"><label>Or type or paste the list<textarea id="fList" placeholder="Idli 40&#10;Dosa 70">${esc(t)}</textarea></label>${err?`<p class="err" role="alert">${esc(err)}</p>`:''}<button class="main" type="submit">Use this list</button></form>${btn('close','','Close','plain')}`,
  replace:()=>`<h2>Remove the old ${menu().length} items?</h2><div class="two">${btn('upsave','replace','Yes, replace','main')}${btn('close','','No','plain')}</div>`,
  signout:()=>`<h2>${L.box.length} order${L.box.length>1?'s':''} not sent yet. Sign out?</h2><div class="two">${btn('signout','yes','Yes, sign out','main')}${btn('close','','No','plain')}</div>`,
  edit:({f,err})=>`<h2>${f.id?'Edit item':'Add item'}</h2><form id="itemForm"><label class="photo">${pic(f)}<span>${f.photo||f.photo_data?'Change photo':'Add photo'}</span><input class="vh" id="fPhoto" type="file" accept="image/*"></label><label>Name<input id="fName" maxlength="40" value="${esc(f.name)}" autocomplete="off"></label><label>Telugu name<input id="fTe" maxlength="40" value="${esc(f.te)}" lang="te" autocomplete="off"></label><label>Price ₹<input id="fPrice" inputmode="decimal" maxlength="7" value="${esc(f.price)}" autocomplete="off"></label><label>Group<select id="fCat">${allCats().map(x=>`<option ${x===f.cat?'selected':''}>${esc(x)}</option>`).join('')}</select></label>${err?`<p class="err" role="alert">${err}</p>`:''}<button class="main" type="submit">Save</button></form><div class="two">${f.id?btn('del',f.id,'Remove item','plain red'):''}${btn('close','','Close','plain')}</div>`
};
const saveFile=(name,rows)=>{const q=v=>{v=String(v??'');if(/^[=+\-@]/.test(v)&&isNaN(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'}, u=URL.createObjectURL(new Blob(['\ufeff'+rows.map(x=>x.map(q).join(',')).join('\r\n')],{type:'text/csv'})), l=document.createElement('a'); l.href=u; l.download=name; l.click(); setTimeout(()=>URL.revokeObjectURL(u),5000)};
/* ---------- what each button does ---------- */
let toastT; const say=t=>{$('#toast').textContent=t;clearTimeout(toastT);toastT=setTimeout(()=>$('#toast').textContent='',3500)};
const view=()=>{const h=location.hash.slice(1)||'tables',i=h.indexOf('-');return i<0?{v:h}:{v:h.slice(0,i),p:h.slice(i+1)}};
const go=h=>{sheet=null;if(location.hash==='#'+h)draw();else location.hash=h;scrollTo(0,0)};
const bump=(v,d)=>{const [k,id]=v.split('|'),m=L.cart[k]||={};if(d>0&&!item(id)?.ok)return;const q=Math.min(99,(m[id]||0)+d);if(q>0)m[id]=q;else delete m[id];keep()};
const linkOf=k=>base()+'#'+k+'-'+(k==='j'?D.hotel.join_code:D.hotel.menu_code);
const guestDo=async(name,arg={})=>{ const key='g'+name+JSON.stringify(arg), op=again.get(key)||uid(); again.set(key,op); $('#app').classList.add('wait');
  try{ const r=await rpc('resto_guest_do',{p_code:view().p,p_guest:L.guest,p_op:op,p_act:name,p_arg:arg}); again.delete(key); online(true); if(r.err)say(r.err); await guestSync(); return r }catch{ online(false); say('No internet. Please try again.') }finally{ $('#app').classList.remove('wait') } };
const A={
  go:v=>go(v), close(){sheet=null}, cat(v){cat=v}, more:v=>bump(v,1), less:v=>bump(v,-1),
  open(p){cat='All';go(ord(p)||waiting(p).length?'table-'+p:'add-'+p)},
  async send(p){ const ls=cartLines(p); if(!ls.length)return; delete L.cart[p]; const r=await queue('send',{place:p,ord:ord(p)?.id??null,lines:ls.map(l=>({id:l.id,qty:l.qty}))});
    if(r?.net){go(p==='P'?'tables':'table-'+p);say('It will go to the kitchen when the internet is back')}else if(r?.slip){go('table-'+r.place);sheet={n:'slip',k:r.slip}}else if(r?.closed)go('tables') },
  async accept(id){const r=await act('accept',{slip:+id});if(r?.slip)sheet={n:'slip',k:r.slip,left:r.left};else if(r?.already)say(r.state==='sent'?'Already sent to the kitchen':'Already rejected');else if(r?.ok){say('Those items are finished');go('tables')}},
  async reject(id){if((await act('reject',{slip:+id}))?.ok&&!ord(view().p))go('tables')},
  askcancel(v){const [o,id,price]=v.split('|');sheet={n:'cancel',o:+o,id:+id,price:+price}},
  async cancel(v){const [o,id,price]=v.split('|'),r=await act('cancel',{ord:+o,item:+id,price:+price});sheet=null;if(r?.closed)go('tables');if(r?.slip)sheet={n:'slip',k:r.slip}},
  async bill(p){const o=ord(p);if(!o)return go('tables');if(o.bill)return go('bill-'+p);if((await act('bill',{ord:o.id}))?.ok)go('bill-'+p)},
  gst(v){const [o,on]=v.split('|');return act('gst',{ord:+o,on:!!on})},
  pay(v){const [p,x]=v.split('|'),o=ord(p);if(o.asked.length){go('table-'+p);return say("Finish the customer's new order first")}if(cartLines(p).length){go('add-'+p);return say('Some items are not sent yet')}if(waiting(p).length){return say('Some items are waiting for internet')}sheet={n:'pay',p,x}},
  async paid(v){const [p,x,t]=v.split('|'),o=ord(p);if(!o)return go('tables');const r=await act('pay',{ord:o.id,pay:x,total:+t});if(r?.already)say(`Already paid, ${r.by} took ${r.pay}`);if(r?.ok)go('paid-'+r.no)},
  ready(id){queue('ready',{slip:+id})}, ok:id=>act('itemok',{id:+id,ok:!item(id).ok}),
  edit(id){const i=item(id);sheet={n:'edit',f:i?{...i}:{id:null,name:'',te:'',price:'',cat:cat!=='All'?cat:allCats()[0],art:'plate',photo:null}}},
  async del(id){if((await act('itemdel',{id:+id}))?.ok){sheet=null;say('Item removed')}},
  needdone:id=>act('needdone',{id:+id}), upload(){sheet={n:'up'}}, drop(i){up.splice(+i,1);if(!up.length){up=null;go('menu')}}, askreplace(){if(upReady())sheet={n:'replace'}},
  async upsave(how){if(!upReady())return;const n=up.length,r=await act('menu',{how,rows:up.map(x=>({name:x.name.trim(),te:x.te,price:Math.round(x.price*100)/100,cat:x.cat,art:art(x.name)}))});if(r?.ok){up=null;cat='All';go('menu');say(n+' items saved')}},
  undo:()=>act('undo',{}), me(){sheet={n:'me'}},
  async signout(v){if(L.box.length&&v!=='yes'){sheet={n:'signout'};return}const t=L.token;out();rpc('resto_signout',{p_token:t}).catch(()=>{})},
  async install(){const i=installer;installer=null;sheet=null;await i.prompt()},
  editHotel(){sheet={n:'hotel',f:{...D.hotel}}}, golive(){sheet={n:'golive',f:{name:'',place:'',phone:'',hours:''}}}, editUpi(){sheet={n:'upi',f:D.hotel}}, editTables(){sheet={n:'tables',v:D.hotel.tables}}, menuqr(){sheet={n:'menuqr'}}, website(){sheet={n:'website'}}, preview(){sheet={n:'preview'}},
  site:on=>act('site',{on:!!on}), person(id){const p=D.people.find(p=>p.id===+id)||{name:''};sheet={n:'person',f:{...p,was:!!p.full,pin:''}}},
  async unperson(id){if((await act('unperson',{id:+id}))?.ok)sheet=null}, askjoin(){sheet={n:'join'}}, async joincode(){if((await act('joincode',{}))?.ok)sheet=null},
  async share(k){const url=linkOf(k);try{if(navigator.share)return await navigator.share({title:D.hotel.name,url});await navigator.clipboard.writeText(url);say('Link copied')}catch(e){if(e?.name!=='AbortError')say('Press and hold the link to copy it')}},
  wa(no){sheet={n:'wa',no:+no}}, print:()=>window.print(), jump:id=>$('#'+id).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'}),
  async dayto(n){const d=new Date((dayAt||D.day)+'T12:00Z');d.setUTCDate(d.getUTCDate()+ +n);const x=d.toISOString().slice(0,10);if(x>D.day)return;dayAt=x===D.day?null:x;if(!dayAt)return;draw();const r=await ask('resto_day',{p_token:L.token,p_from:x,p_to:x});if(r?.bills)report={day:x,bills:r.bills}},
  async month(){const d=dayAt||D.day,a=d.slice(0,8)+'01',e=new Date(Date.UTC(+d.slice(0,4),+d.slice(5,7),0)).toISOString().slice(0,10),r=await ask('resto_day',{p_token:L.token,p_from:a,p_to:e<D.day?e:D.day});if(!r?.bills)return;
    saveFile('bills-'+d.slice(0,7)+'.csv',[['Bill','Sample','Date','Time','Table','Status','Items total','CGST','SGST','Round off','Total','Paid by','Taken by','GST number'],...r.bills.map(b=>[b.no,b.sample?'Sample':'',date(b.t),time(b.t),label(b.place),b.state,b.sub,b.half,b.half,b.round,b.total,b.pay,b.by,b.gstin])])},
  iam(id){U.j.who=U.j.people.find(p=>p.id===+id)}, notme(){U.j.who=null},
  async gorder(){const ls=cartLines('c');if(!ls.length)return;const r=await guestDo('order',{lines:ls.map(l=>({id:l.id,qty:l.qty}))});if(r?.ok){L.cart.c={};keep();draw();scrollTo(0,0)}}, gask:()=>guestDo('askbill'), gpaid:()=>guestDo('paid')
};
Object.assign(X,STX); Object.assign(A,STA);
const ask=async(fn,a)=>{try{const r=await rpc(fn,a);online(true);if(r.out){out();return null}if(r.err)say(r.err);return r}catch{online(false);say('No internet. Please try again.');return null}};
const upReady=()=>{const bad=up.filter(x=>!x.name.trim()||!okPrice(x.price)).length;upBad=!!bad;if(!bad)return true;say(bad+(bad>1?' items need a price or name':' item needs a price or name'));setTimeout(()=>$('.bad')?.scrollIntoView({block:'center'}),0);return false};
const clean=a=>a.slice(0,300).map(x=>{let g=String(x.group||'Other').slice(0,24);if(g===g.toUpperCase())g=g[0]+g.slice(1).toLowerCase();const p=Number(x.price);return {name:x.name.slice(0,40),te:x.te.slice(0,40),price:p>0&&p<=99999?p:'',cat:allCats().find(c=>c.toLowerCase()===g.toLowerCase())||g}}).filter(x=>x.name);
function readList(t){ // "Idli 40", "Idli - Rs. 40/-", "Idli,40"; a line with no price is a heading
  let g='Other'; const out=[];
  for(let l of t.split(/\r?\n/)){ l=l.replace(/(\d),(?=\d{3}\b)/g,'$1').replace(/^[\s•*"-]+|[\s"]+$/g,'').replace(/^\d{1,3}[.)]\s+/,''); if(!l)continue;
    const m=l.match(/^(.*?)(?:[\s.:=,|–-]+(?:rs\.?|₹)|\s*₹)?[\s.:=,|–"-]*(\d{1,5}(?:\.\d{1,2})?)\s*(?:\/-?|rs\.?|-)?$/i);
    if(!m||!m[1].trim()){if(!m)g=l.replace(/[:,\s]+$/,'');continue}
    const te=(m[1].match(/[\u0C00-\u0C7F][\u0C00-\u0C7F\u200C\s]*/g)||[]).join(' ').trim(), en=m[1].replace(/[\u0C00-\u0C7F\u200C]+/g,' ').replace(/\s+/g,' ').replace(/[\s,(|–-]+$/,'').trim();
    out.push({name:en||te,te:en?te:'',price:m[2],group:g}); }
  return clean(out);
}
async function shrink(file,max){
  const u=URL.createObjectURL(file), im=new Image();
  try{ await new Promise((ok,no)=>{im.onload=ok;im.onerror=no;im.src=u});
    const k=Math.min(1,max/Math.max(im.width,im.height)), cv=document.createElement('canvas'); cv.width=Math.round(im.width*k); cv.height=Math.round(im.height*k);
    cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height); return cv }finally{ URL.revokeObjectURL(u) }
}

/* ---------- draw and listen ---------- */
let appWas='', sheetWas='', sheetN;
const mode=()=>{const {v,p}=view();return v==='t'&&p?'guest':v==='m'&&p?'menu':v==='w'&&p?'site':v==='j'&&p?'join':L.token?'staff':'none'};
function page(){
  const m=mode(), w=view(); if(m==='guest')return guestHtml(); if(m==='menu'||m==='site')return publicHtml(m==='site'); if(m==='join')return U.join(); if(m==='none')return w.v==='start'?U.start():U.welcome();
  if(!D)return `<main><p class="empty">${offline?'No internet. Trying again…':'Opening…'}</p></main>`;
  if(['add','table','bill'].includes(w.v)&&!/^([TP]\d+|P)$/.test(w.p||''))w.v='tables';
  const vk=w.v+D.me, last=D.news.at(-1)?.id||0; if(w.v==='news'){if(viewWas!==vk)newFrom=D.seen;if(D.seen<last){D.seen=last;rpc('resto_do',{p_token:L.token,p_op:uid(),p_act:'seen',p_arg:{id:last}}).catch(()=>{})}} viewWas=vk; if(w.v!=='day'&&w.v!=='paid')dayAt=null;
  return (Object.hasOwn(V,w.v)?V[w.v]:V.tables)(w);
}
function draw(){
  const a=document.activeElement, act1=a?.dataset, key=a?.closest('#app')&&act1?.a&&`[data-a="${act1.a}"][data-v="${CSS.escape(act1.v)}"]`, sx=[...document.querySelectorAll('#app .chips')].map(c=>c.scrollLeft), h=page();
  // while someone is typing on a page, news from other phones must not wipe the box
  if(h!==appWas&&!(a?.closest('#app')&&/INPUT|TEXTAREA/.test(a.tagName)&&draw.quiet)){ $('#app').innerHTML=appWas=h; document.querySelectorAll('#app .chips').forEach((c,i)=>{c.scrollLeft=sx[i]||0;const o=view().v==='rep'&&c.querySelector('.on');if(o&&(o.offsetLeft<c.scrollLeft||o.offsetLeft+o.offsetWidth>c.scrollLeft+c.clientWidth))c.scrollLeft=o.offsetLeft-60}); if(key)document.querySelector(key)?.focus({preventScroll:true}) }
  if(!draw.quiet){ const s=sheet?`<div class="sheet" role="dialog" aria-modal="true"><div tabindex="-1">${X[sheet.n](sheet)}</div></div>`:''; if(s!==sheetWas){$('#sheet').innerHTML=sheetWas=s; if(sheet&&sheetN!==sheet.n)$('.sheet>div').focus()} sheetN=sheet?.n; }
  $('#app').inert=!!sheet; document.body.style.overflow=sheet?'hidden':''; bar();
}
const readForm=e=>{ if($('#fNeed'))needText=$('#fNeed').value; if($('#personForm')&&sheet?.f){Object.assign(sheet.f,{name:$('#fPerson').value,pin:$('#fPin').value,...($('#fFull')?{full:$('#fFull').checked}:{})});if(e?.target?.id==='fFull'){draw.quiet=false;draw();$('#fFull').focus()}return} const d=e?.target?.dataset; if(d?.r&&up?.[d.r]){up[d.r][d.f]=e.target.value;return} if(!sheet)return; const v=i=>$(i)?.value;
  if($('#fList'))sheet.t=v('#fList'); if($('#hotelForm')||$('#liveForm'))Object.assign(sheet.f,{name:v('#fName'),place:v('#fPlace'),phone:v('#fPhone'),hours:v('#fHours')}); if($('#itemForm'))Object.assign(sheet.f,{name:v('#fName'),te:v('#fTe'),price:v('#fPrice'),cat:v('#fCat')}) };
addEventListener('click',async e=>{
  const b=e.target.closest('[data-a]');
  if(!b){if(e.target.classList?.contains('sheet')&&['slip','pay','cancel','me','menuqr'].includes(sheet?.n)){sheet=null;draw()}return}
  if(busy)return; draw.quiet=false; await A[b.dataset.a](b.dataset.v); draw.quiet=false; draw();
});
addEventListener('keydown',e=>{if(e.key==='Escape'&&sheet){sheet=null;draw()}});
addEventListener('input',readForm);
const F={
  async codeForm(){const v=$('#fCode').value.trim(),c=(v.match(/#j-([a-z0-9]+)/)||v.match(/^([a-z0-9]{10,20})$/)||[])[1];if(!c)return $('#codeErr').textContent='Paste the staff link or code from the owner';go('j-'+c)},
  async startForm(){const r=await ask('resto_start',{p_code:$('#sCode').value,p_hotel:$('#sHotel').value,p_owner:$('#sOwner').value,p_pin:$('#sPin').value});if(r?.err)$('#startErr').textContent=r.err;if(r?.token)await signed(r.token)},
  async pinForm(){const r=await ask('resto_signin',{p_join:view().p,p_person:U.j.who.id,p_pin:$('#fPin').value});if(r?.err)$('#pinErr').textContent=r.err;if(r?.token)await signed(r.token)},
  waForm(){sheet.v=$('#fWa').value;const n=waNumber(sheet.v),b=anyBill(sheet.no);if(!n){sheet.err='Type a 10 number mobile';return}if(!b){sheet=null;return}
    window.open(`https://wa.me/${n}?text=${encodeURIComponent(waText(b))}`,'_blank','noopener');sheet=null},
  async needForm(){const r=await act('need',{text:$('#fNeed').value});if(r?.ok){needText='';$('#fNeed')?.blur();say('Sent to the owner')}},
  async hotelForm(){const f=sheet.f;if(!f.name.trim()){sheet.err='Type the hotel name';return}const r=await act('hotel',{name:f.name,place:f.place,phone:f.phone,hours:f.hours,photo:f.photo,...(f.photo_data?{photo_data:f.photo_data}:{})});if(r?.ok){sheet=null;say('Saved')}},
  async liveForm(){const f=sheet.f,r=await act('golive',{name:f.name,place:f.place,phone:f.phone,hours:f.hours});if(r?.ok){await sync();go('hotel');say('The app is ready for real use')}},
  async upiForm(){const r=await act('upi',{...($('#fUpi')?{upi:$('#fUpi').value}:{}),gstin:$('#fGst').value});if(r?.ok){sheet=null;say('Saved')}},
  async tablesForm(){const r=await act('tables',{n:parseInt($('#fTables').value)||0});if(r?.ok)sheet=null},
  async personForm(){const r=await act('person',{...(sheet.f.id?{id:sheet.f.id}:{}),name:$('#fPerson').value,pin:$('#fPin').value,...($('#fFull')?{full:$('#fFull').checked}:{})});if(r?.ok){sheet=null;say('Saved')}},
  async listForm(){const rows=readList(sheet.t||'');if(!rows.length)sheet.err='Type each item with its price, like Idli 40';else{up=rows;upBad=false;go('check')}},
  async itemForm(){const f=sheet.f;sheet.err=!f.name.trim()?'Type the name':!okPrice(f.price)?'Type the price in rupees':'';if(sheet.err)return;
    const r=await act('item',{...(f.id?{id:f.id}:{}),name:f.name,te:f.te,price:Math.round(f.price*100)/100,cat:f.cat,art:!f.art||f.art==='plate'?art(f.name):f.art,photo:f.photo,...(f.photo_data?{photo_data:f.photo_data}:{})});if(r?.ok){if(cat!=='All')cat=f.cat;sheet=null;say('Saved')}}
};
Object.assign(F,STF);
addEventListener('submit',async e=>{ e.preventDefault(); if(busy)return; readForm(); const typed=['fPerson','fPin','fUpi','fGst','fTables'].map(i=>[i,$('#'+i)?.value]); draw.quiet=false; await F[e.target.id](); draw.quiet=false; if(['codeForm','startForm','pinForm'].includes(e.target.id)&&mode()!=='staff'&&document.contains(e.target))return; draw(); for(const [i,v] of typed)if(v!==undefined&&$('#'+i)&&$('#'+i).value!==v)$('#'+i).value=v });
addEventListener('change',async e=>{
  if(/^pS\d+$/.test(e.target.id)){plateRead();draw.quiet=false;draw();return}
  const f=e.target.files?.[0]; if(!f)return; readForm(); const s=sheet;
  if(e.target.id==='fMenu'){const rows=readList(await f.text());if(rows.length){up=rows;upBad=false;go('check')}else{s.err='No items with prices found in this file';draw.quiet=false;draw()}return}
  if(e.target.id!=='fPhoto')return;
  try{ const c=await shrink(f,s.n==='hotel'?800:260); let d=c.toDataURL('image/webp',.75); if(!d.startsWith('data:image/webp'))d=c.toDataURL('image/jpeg',.75); s.f.photo_data=d; s.err='' }catch{ s.err='This photo did not open. Try another one.' }
  readForm(); draw.quiet=false; draw(); // also when an update is being fetched at this moment
});
async function signed(t){ L.token=t; L.cart={}; L.box=[]; D=null; keep(); U.j=null; location.hash='tables'; await sync(); draw() }
/* ---------- keep up to date: every 3 seconds, only while the app is on the screen ---------- */
async function guestSync(){ const code=view().p; try{ const r=await rpc('resto_guest',{p_code:code,p_guest:L.guest,p_menu:G?.menu_rev||0}); online(true); if(view().p!==code)return; r.menu||=G?.menu; if(L.seat!==code){L.seat=code;L.cart.c={};keep()} G=r; if(G.menu)for(const id in L.cart.c||{})if(!item(id)?.ok)delete L.cart.c[id]; draw(); if(G.menu)photos([G.hotel.photo,...G.menu.map(i=>i.photo)]) }catch{ online(false); draw() } }
let n=0;
async function tick(){ const m=mode(); n++; if(document.visibilityState==='hidden')return; draw.quiet=true;
  try{ if(m==='staff'){ if(L.box.length)await flush(); if(!busy)await sync() } else if(m==='guest'&&(n%2===1||G?.asked?.length))await guestSync();
    else if((m==='menu'||m==='site')&&!P0){ try{const r=await rpc('resto_public',{p_code:view().p,p_site:m==='site'});online(true);P0=r||{none:true};draw();if(r)photos([r.hotel.photo,...r.menu.map(i=>i.photo)])}catch{online(false);draw()} }
    else if(m==='join'&&!U.j){ const r=await rpc('resto_names',{p_join:view().p}).catch(()=>{online(false)}); if(r!==undefined){online(true);U.j=r||{none:true};draw();if(r?.photo)photos([r.photo])} } }
  finally{ draw.quiet=false } }
(async function loop(){ for(;;){ await tick(); await sleep(3000) } })();
addEventListener('online',()=>tick()); document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')tick()});
addEventListener('hashchange',()=>{ if(sheet&&sheet.n!=='slip')sheet=null; const m=mode(); if(m==='guest'&&G&&L.seat!==view().p)G=null; if(m!==hashMode){hashMode=m;P0=null;U.j=null;tick()} draw() }); let hashMode=mode();
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installer=e});
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
draw();
}
