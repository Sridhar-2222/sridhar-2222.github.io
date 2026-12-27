"use strict";
/* ---------- pictures: small top-view drawings used until the owner adds a photo ---------- */
const c=(x,y,r,f,s='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${s}/>`;
const plate=c(60,52,45,'#c9d2d6')+c(60,52,40,'#eef2f3');
const bowl=(f,rim='#b8c3c8')=>c(60,52,44,rim)+c(60,52,37,f);
const bits=(cols,n,r)=>Array.from({length:n},(_,i)=>{const a=i*2.4,d=33*Math.sqrt((i+.5)/n);return c((60+d*Math.cos(a)).toFixed(1),(52+d*Math.sin(a)).toFixed(1),r,cols[i%cols.length])}).join('');
const grain=(cols,n)=>Array.from({length:n},(_,i)=>{const a=i*2.4,d=34*Math.sqrt((i+.5)/n),x=60+d*Math.cos(a),y=52+d*Math.sin(a);return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="4.6" ry="1.5" fill="${cols[i%cols.length]}" transform="rotate(${i*47%180} ${x.toFixed(1)} ${y.toFixed(1)})"/>`}).join('');
const cup=(x,y,f)=>c(x,y,14,'#aab6bb')+c(x,y,11,f);
const glass=(f,top)=>`<path d="M36 18h48l-6 70a4 4 0 0 1-4 4H46a4 4 0 0 1-4-4z" fill="#ffffff70"/><path d="M38 32h44l-4.500 54a3 3 0 0 1-3 3h-29a3 3 0 0 1-3-3z" fill="${f}"/><ellipse cx="60" cy="32" rx="22" ry="5" fill="${top}"/><path d="M45 40l3 42" stroke="#ffffff70" stroke-width="3" stroke-linecap="round"/>`;
const ring=(x,y)=>c(x,y,18,'#8f4a14')+c(x-1,y-2,16,'#b9691f')+c(x,y,5.500,'#5e2d0a');
const PICS={
 idli:['#2f7d4f',plate+[[45,40],[74,38],[52,68]].map(p=>c(...p,16,'#dcdccf')+c(p[0]-1,p[1]-2,14,'#fffef8')).join('')+cup(84,66,'#d9682a')],
 dosa:['#c8451f',plate+`<g transform="rotate(-24 60 52)"><rect x="12" y="38" width="96" height="26" rx="13" fill="#b86a16"/><rect x="12" y="36" width="96" height="21" rx="10.500" fill="#e9a83a"/><path d="M22 46h74M30 51h52" stroke="#b86a16" stroke-width="2" stroke-linecap="round"/></g>`+cup(38,80,'#f3f6e4')+cup(84,80,'#d9682a')],
 vada:['#f0b429',plate+ring(44,42)+ring(76,44)+ring(56,72)+cup(86,74,'#e8f0d2')],
 puri:['#1f6f63',plate+c(44,44,20,'#c98a1e')+c(43,42,18,'#f2bd4a')+c(72,40,20,'#c98a1e')+c(71,38,18,'#f6c75c')+cup(62,74,'#e6b52c')+c(59,72,3,'#c98a1e')+c(66,76,3,'#fff0b0')],
 meals:['#8c2f1b','<path d="M6 52C22 14 98 14 114 52 98 90 22 90 6 52z" fill="#2f8a45"/><path d="M8 52h104" stroke="#8fcf7a" stroke-width="2"/>'+c(60,54,18,'#fffdf2')+c(56,50,8,'#fff')+cup(30,42,'#d9682a')+cup(90,42,'#e6b52c')+cup(32,68,'#7fae3a')+cup(88,68,'#fffbe6')],
 curd:['#3b6ea5',bowl('#fffdf6')+grain(['#ece8d8','#fff'],40)+c(48,44,2.500,'#2b2b22')+c(70,50,2.500,'#2b2b22')+c(58,66,2.500,'#b8291a')+c(74,66,2.500,'#3f8a3a')+c(46,60,2.500,'#3f8a3a')],
 chapati:['#5b3a8c',plate+c(56,50,29,'#c79a5a')+c(55,48,28,'#efd3a0')+c(46,42,4,'#c79a5a')+c(64,38,3,'#c79a5a')+c(60,58,5,'#c79a5a')+c(44,58,3,'#c79a5a')+cup(88,74,'#c8451f')],
 vegbir:['#f0b429',bowl('#eabf55')+grain(['#fff3cf','#f6d06f','#fbe3a0'],70)+bits(['#4c9a3f','#e2762b','#fff6df'],9,3.600)],
 chibir:['#7a1f14',bowl('#dc9a35')+grain(['#fff0c4','#f0b84d','#f8d789'],70)+`<path d="M40 38c10-9 26-4 26 6s-14 14-24 8-8-9-2-14z" fill="#8f3d12"/><path d="M42 40c8-6 18-3 19 3" stroke="#c9682a" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M62 62c8-6 20-2 20 6s-12 10-19 6-6-8-1-12z" fill="#a34a17"/>`+c(46,68,9,'#fff')+c(46,68,4.500,'#f3b52a')+c(76,40,3,'#3f8a3a')+c(56,30,3,'#3f8a3a')],
 egg:['#1f6f63',bowl('#c8571f')+`<ellipse cx="48" cy="46" rx="14" ry="11" fill="#fff"/>`+c(48,46,5.500,'#f3b52a')+`<ellipse cx="72" cy="62" rx="14" ry="11" fill="#fff"/>`+c(72,62,5.500,'#f3b52a')+c(72,40,2.500,'#3f8a3a')+c(46,66,2.500,'#3f8a3a')],
 tea:['#e2762b',glass('#b5682b','#d79a5b')],
 coffee:['#0c5a35',c(60,52,42,'#aab6bb')+c(60,52,36,'#dfe6e8')+c(60,52,26,'#96a4aa')+c(60,52,22,'#7a4522')+c(60,52,15,'#c99463')+c(56,48,6,'#ecd2b0')],
 milk:['#4c9a3f',glass('#fbfbf0','#fff')+c(54,31,2,'#3f8a3a')+c(66,33,2,'#3f8a3a')],
 jamun:['#d9869a',bowl('#e9a24a')+[[46,44],[72,46],[58,68]].map(p=>c(...p,13,'#5c2410')+c(p[0]-3,p[1]-4,4,'#a65a34')).join('')],
 plate:['#6b7f3a',plate+c(60,52,28,'#dbe2e4')]
};
const ART=[[/idl/,'idli'],[/dos|uttap/,'dosa'],[/vada|bonda|garel/,'vada'],[/poori|puri/,'puri'],[/curd/,'curd'],[/chapa|roti|naan|parot|paratha|pulka/,'chapati'],[/(chick|mutt|prawn|fish|egg|non).*bir/,'chibir'],[/bir|pulao|rice/,'vegbir'],[/meal|thali|bhoj/,'meals'],[/egg/,'egg'],[/coffee/,'coffee'],[/milk|lassi/,'milk'],[/\btea\b|chai/,'tea'],[/jamun|sweet|halwa|rasgul/,'jamun']];
const art=n=>(ART.find(a=>a[0].test(n.toLowerCase()))||[0,'plate'])[1];
