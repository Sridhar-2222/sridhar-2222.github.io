/* Back, 1 Jan 2027: the phone's own back button goes one step back inside the app: the + screen over a page, then the open page, then the section, then the first page. One step of the browser's history for each level, made by his own tap. */
window.Back=({d,at,home,under,back})=>{
if(window.claude)return()=>{};const deep=()=>(at()!=='home'?1:0)+(d.open?1:0)+(under()?1:0),now=()=>history.state&&history.state.ctb||0;let wait=false;
const sync=()=>{if(wait)return;const w=deep(),c=now();if(w>c)for(let i=c+1;i<=w;i++)history.pushState({ctb:i},'');else if(w<c){wait=true;history.go(w-c)}};
addEventListener('popstate',()=>{if(wait){wait=false;return sync()}const c=now();while(deep()>c){if(under())back();else if(d.open)d.close();else home()}});
new MutationObserver(sync).observe(d,{attributes:true,attributeFilter:['open','class']});sync();return sync};
