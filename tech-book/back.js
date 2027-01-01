/* Back, 1 Jan 2027: the phone's own back button goes one step back inside the app: the + choices, then the open page, then the section, then the first page. One step of the browser's history for each level, made by his own tap. */
window.Back=({d,at,home})=>{
if(window.claude)return()=>{};const plus=document.querySelector('#plus'),deep=()=>(at()!=='home'?1:0)+(d.open?1:0)+(plus.open?1:0),now=()=>history.state&&history.state.ctb||0;let wait=false;
const sync=()=>{if(wait)return;const w=deep(),c=now();if(w>c)for(let i=c+1;i<=w;i++)history.pushState({ctb:i},'');else if(w<c){wait=true;history.go(w-c)}};
addEventListener('popstate',()=>{if(wait){wait=false;return sync()}const c=now();while(deep()>c){if(plus.open)plus.close();else if(d.open)d.close();else home()}});
const see=new MutationObserver(sync);for(const x of[d,plus])see.observe(x,{attributes:true,attributeFilter:['open']});sync();return sync};
