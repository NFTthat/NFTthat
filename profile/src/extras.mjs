import {fmt,rect,line,txt,tag,reveal,arrow,fit,escape} from './svg.mjs';
const DAY=86400000,W=414;
const make=(id,alt,url,w,h,draw)=>({id,alt,url,w,h,draw});
const heading=(name,t,w=W)=>tag(22,33,name,t,15)+arrow(w-23,22,t);
const wrap=(value,max,size,limit=2)=>{
 let remaining=String(value??''),out=[];
 while(remaining&&out.length<limit){
  const piece=fit(remaining,max,size);
  if(piece===remaining||out.length===limit-1){out.push(piece);break;}
  let cut=piece.slice(0,-1).lastIndexOf(' ');
  if(cut<1)cut=Math.max(1,piece.length-1);
  out.push(remaining.slice(0,cut));remaining=remaining.slice(cut).trim();
 }
 return out;
};
const lines=(s,x,y,t,size,weight,max,limit=2)=>wrap(s,max,size,limit).map((l,i)=>txt(x,y+i*(size+4),l,t.fg,size,weight)).join('');
export function careerCards(c){
 const experience=c.career??[],education=c.education??[],learning=c.learning??[],certs=c.certifications??[];
 const url=c.careerSource??c.cv;
 const experienceCard=make('experience',experience.map(r=>[r.organization,r.role,r.period,r.detail].join(' · ')).join('; ')||'Experience: see résumé',url,W,64+experience.length*132+35,t=>
  heading('EXPERIENCE / CAREER',t)+experience.map((r,i)=>{
   const y=70+i*132;
   return reveal(rect(23,y-13,4,117,i<2?t.accent:t.line,2)+tag(35,y,fit(r.period.toUpperCase(),350,13),t,13)+
    lines(r.organization,35,y+24,t,21,800,350,1)+
    lines(r.role,35,y+48,t,17,650,350,2)+
    wrap(r.detail,350,15,2).map((l,k)=>txt(35,y+91+k*17,l,t.muted,15,500)).join(''),i*.08);
  }).join('')+txt(25,64+experience.length*132+18,'Source: published résumé · select to explore',t.muted,14,500));
 const edH=Math.max(342,120+education.length*108,115+(learning.length+certs.length)*85);
 const eduCard=make('education',education.map(r=>[r.institution,r.field,r.period].join(' · ')).join('; ')+'; coursework only, not degrees claimed',url,W,edH,t=>
  heading('EDUCATION / COURSEWORK',t)+education.map((r,i)=>{
   const y=77+i*108;
   return reveal(rect(23,y-26,368,97,t.soft,7)+txt(35,y,fit(r.period,342,14),t.accent,14,700)+
    lines(r.institution,35,y+25,t,19,750,342,2)+txt(35,y+66,fit(r.field,342,16),t.muted,16,600),i*.1);
  }).join('')+line(23,edH-51,391,edH-51,t.line)+txt(24,edH-24,'Coursework; no degree claimed.',t.muted,15,600));
 const credentialAlt=[...certs.map(r=>r.name+' — '+r.issuer+' · earned '+r.date),...learning.map(r=>r.name+' — '+r.issuer+' · '+r.status)].join('; ')+(certs.length?'':'; no completed credentials verified for display');
 const credentialCard=make('certifications',credentialAlt,certs[0]?.url??learning[0]?.url??url,W,edH,t=>
  heading('CREDENTIALS / LEARNING',t)+
  (certs.length?txt(25,94,fmt(certs.length)+' verified credentials',t.fg,29,800):
   reveal(txt(24,87,'Learning in public.',t.fg,29,800)+txt(25,111,'Current coursework · certificate not claimed.',t.muted,15,600),.02))+
  [...certs.map(r=>({...r,status:'Earned · '+r.date})),...learning].map((r,i)=>{const y=144+i*85;return reveal(rect(23,y-14,368,73,t.soft,7)+tag(34,y+5,r.status.toUpperCase(),t,13)+
   txt(34,y+28,fit(r.name,343,23),t.fg,23,800)+txt(34,y+47,fit(r.issuer,343,15),t.muted,15,600),i*.1);}).join('')+
  line(23,edH-51,391,edH-51,t.line)+txt(24,edH-24,'Completed and in-progress status kept separate.',t.muted,13,600));
 return [experienceCard,eduCard,credentialCard];
}
export function snakeCard(s,url){
 const start=Date.parse(s.weeks[0].date),base=start-new Date(start).getUTCDay()*DAY;
 const end=Date.parse(s.weeks.at(-1).date),cols=Math.floor((end-base)/(7*DAY))+1;
 const cells=new Map(s.weeks.map(d=>[d.date,d.count]));
 const pitch=14.1,x0=58,y0=101;
 const route=[];
 // Traverse each column in alternating directions, like a snake across the calendar.
 for(let c=0;c<cols;c++)for(let n=0;n<7;n++){
  const r=c%2===0?n:6-n,date=new Date(base+(c*7+r)*DAY).toISOString().slice(0,10);
  if(!cells.has(date))continue;
  route.push({date,count:cells.get(date),x:x0+c*pitch,y:y0+r*pitch});
 }
 const steps=route.length,peak=Math.max(1,...route.map(d=>d.count??0));
 const phase=i=>Number((i/Math.max(1,steps-1)*94).toFixed(4));
 const at=(d)=>'translate('+d.x.toFixed(2)+'px,'+d.y.toFixed(2)+'px)';
 return make('snake',`Contribution snake: animated journey across ${steps} days of ${s.last365} profile-visible contributions; ${s.active} active days. Static calendar with reduced motion.`,url,840,250,t=>{
  const headColor=t.accent,tailColor=t.graph[3];
  const timing=route.map((d,i)=>phase(i)+'%{transform:'+at(d)+'}').join('')+'100%{transform:'+at(route.at(-1))+';opacity:0}';
  let css='@keyframes snakeRun{'+timing+'}.snake-segment{animation:snakeRun 46s linear infinite both;transform-box:view-box;transform-origin:0 0;}';
  let cellsMarkup='';
  for(let i=0;i<route.length;i++){
   const d=route[i],level=d.count>0?Math.min(4,Math.max(1,Math.ceil(d.count/peak*4))):0;
   const hit=phase(i),before=Math.max(0,hit-.012);
   const className=d.count>0?'snake-food food'+i:'';
   if(d.count>0){const first=hit===0?'0%{opacity:.17}':'0%,'+before+'%{opacity:1}'+hit+'%{opacity:.17}';
    css+='@keyframes eat'+i+'{'+first+'96%{opacity:.17}100%{opacity:1}}.food'+i+'{animation:eat'+i+' 46s linear infinite;}';}
   const x=d.x-5,y=d.y-5;
   cellsMarkup+=`<rect class="${className}" x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="10" height="10" rx="2" fill="${t.graph[level]}"><title>${escape(d.date)}: ${d.count??'unavailable'} contributions</title></rect>`;
  }
  css+='@media(prefers-reduced-motion:reduce){.snake-food{animation:none!important;opacity:1!important}.snake-segment{display:none!important;animation:none!important}}';
  const marks=route.filter(d=>d.date.endsWith('-01')&&d.x<780).map(d=>tag(d.x-3,85,new Date(d.date+'T00:00:00Z').toLocaleString('en',{month:'short',timeZone:'UTC'}),t,12)).join('');
  const body=Array.from({length:6},(_,i)=>{const delay=(5-i)*.127,r=2.6+i*.34;return `<g class="snake-segment" style="animation-delay:${delay.toFixed(3)}s"><circle r="${r.toFixed(2)}" fill="${i===5?headColor:tailColor}" stroke="${t.bg}" stroke-width="1"/>${i===5?`<circle cx="1.5" cy="-1.4" r="1" fill="${t.bg}"/><circle cx="1.5" cy="1.4" r="1" fill="${t.bg}"/>`:''}</g>`;}).join('');
  return '<style>'+css+'</style>'+heading('CONTRIBUTION SNAKE / 365 DAYS',t,840)+
   reveal(txt(23,65,fmt(s.last365)+' contributions',t.fg,27,800),.02)+txt(814,64,s.active+' active days',t.muted,19,650,'text-anchor="end"')+
   ['Mon','Wed','Fri'].map((l,i)=>tag(21,y0+pitch*(1+i*2)+4,l,t,11)).join('')+marks+cellsMarkup+
   '<g>'+body+'</g>'+line(24,211,815,211,t.line)+rect(24,225,12,12,headColor,4)+txt(43,237,'Snake collects active days · loops automatically',t.muted,15,600)+
   txt(814,237,'Updated with your GitHub calendar',t.muted,15,600,'text-anchor="end"');
 });
}
