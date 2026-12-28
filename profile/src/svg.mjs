// Original silver / graphite visual system based on nansel.online's palette.
export const colors={
  light:{bg:'#E2E5EB',fg:'#17191D',muted:'#444D5C',line:'#AEB5C2',soft:'#F3F4F7',accent:'#2449B5',graph:['#CDD2DA','#A7B9E6','#7794D7','#4267C5','#2449B5']},
  dark:{bg:'#191C21',fg:'#F3F4F7',muted:'#BBC3D1',line:'#454C59',soft:'#292E37',accent:'#9EB9FF',graph:['#333A45','#384D82','#506EAE','#7697E0','#B4CBFF']}
};
export const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
export const fmt=n=>Intl.NumberFormat('en').format(n);
export const safeLink=s=>{if(typeof s!=='string'||!/^https:\/\/[^\s]+$|^mailto:[^\s]+$/.test(s))throw Error('Unsafe link');return escape(s)};
const num=n=>Math.round(Number(n)*100)/100;
export const rect=(x,y,w,h,fill,rx=0,extra='')=>`<rect x="${num(x)}" y="${num(y)}" width="${num(Math.max(0,w))}" height="${num(Math.max(0,h))}" rx="${rx}" fill="${fill}" ${extra}/>`;
export const line=(x,y,X,Y,stroke,extra='')=>`<line x1="${x}" y1="${y}" x2="${X}" y2="${Y}" stroke="${stroke}" ${extra}/>`;
const textWidth=(s,size)=>[...s].reduce((n,c)=>n+(/[MW@%]/.test(c)?.91:/[iIl1 .,:;!'|]/.test(c)?.34:/[A-Z0-9]/.test(c)?.68:.58)*size,0);
export function fit(s,max,size){let a=String(s??'');if(textWidth(a,size)<=max)return a;while(a.length&&textWidth(a+'…',size)>max)a=[...a].slice(0,-1).join('');return a.trimEnd()+'…';}
export const txt=(x,y,s,color,size=20,weight=500,extra='')=>`<text x="${num(x)}" y="${num(y)}" fill="${color}" font-size="${size}" font-weight="${weight}" ${extra}>${escape(s)}</text>`;
export const tag=(x,y,s,t,size=15)=>txt(x,y,s,t.muted,size,650,'font-family="monospace" letter-spacing=".3"');
export const reveal=(markup,delay=0)=>`<g class="reveal" style="animation-delay:${delay}s">${markup}</g>`;
export const arrow=(x,y,t)=>`<path d="M${x-12} ${y+12}L${x} ${y}M${x-12} ${y}H${x}V${y+12}" fill="none" stroke="${t.fg}" stroke-width="2.2" stroke-linecap="round"/>`;
const motion=`<style>.reveal{animation:appear .6s ease-out both}.bar{transform-box:fill-box;transform-origin:0 100%;animation:rise .75s ease-out both}.fill{transform-box:fill-box;transform-origin:0 50%;animation:spread .8s ease-out both}.pulse{animation:pulse 3.4s ease-in-out infinite}.track{stroke-dasharray:3 10;animation:travel 5s linear infinite}.sweep{animation:sweep 6s ease-in-out infinite}@keyframes appear{from{opacity:0;transform:translateY(7px)}to{opacity:1;transform:translateY(0)}}@keyframes rise{from{transform:scaleY(0)}to{transform:scaleY(1)}}@keyframes spread{from{transform:scaleX(0)}to{transform:scaleX(1)}}@keyframes pulse{50%{opacity:.42}}@keyframes travel{to{stroke-dashoffset:-52}}@keyframes sweep{0%,10%{transform:translateX(0);opacity:0}25%,72%{opacity:.2}90%,100%{transform:translateX(680px);opacity:0}}@media(prefers-reduced-motion:reduce){.reveal,.bar,.fill,.pulse,.track,.sweep{animation:none!important}.sweep{opacity:0}}</style>`;
export function svg(card,mode){const t=colors[mode],{w,h,alt,draw}=card;return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="title"><title id="title">${escape(alt)}</title>${motion}<defs><clipPath id="frame"><rect width="${w}" height="${h}" rx="14"/></clipPath></defs>${rect(0,0,w,h,t.bg,14)}<g clip-path="url(#frame)" font-family="Arial, Helvetica, sans-serif">${draw(t)}</g></svg>\n`;}
