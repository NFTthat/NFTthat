import {careerCards,snakeCard} from './extras.mjs';
import {contribution,activity as streakCard,language,upstream,current} from './detail.mjs';
import {fmt,rect,line,txt,tag,reveal,arrow,fit,escape} from './svg.mjs';
const FULL=840,HALF=414;
const make=(id,alt,url,w,h,draw)=>({id,alt,url,w,h,draw});
const heading=(label,w,t)=>tag(26,35,fit(label,w-80,16),t,16)+arrow(w-26,24,t);
const label=(x,y,n,t)=>txt(x,y,n,t.fg,25,700);
const metric=(id,title,value,detail,second,url)=>make(id,title+': '+value+' — '+detail+'; '+second,url,HALF,214,t=>
  heading(title,HALF,t)+reveal(txt(24,125,fmt(value),t.fg,74,800),.04)+txt(27,156,fit(detail,358,22),t.fg,22,650)+line(26,173,388,173,t.line)+txt(27,197,fit(second,360,17),t.muted,17,500));
function hero(c){
 return make('identity',c.name+' — '+c.headline+' in '+c.location+'; '+c.availability,c.site,FULL,318,t=>{
  let design='';
  for(let i=0;i<5;i++){
   const sz=54+i*27, at=714-sz/2;
   design+=`<rect x="${at}" y="${153-sz/2}" width="${sz}" height="${sz}" rx="5" transform="rotate(${i*8} 714 153)" fill="none" stroke="${t.line}" stroke-width="1.5"/>`;
  }
  design+=`<path class="track" d="M624 153H804M714 63V243" fill="none" stroke="${t.accent}" stroke-width="2"/><circle class="pulse" cx="714" cy="153" r="13" fill="${t.accent}"/>`;
  return tag(34,40,'nansel.online',t,18)+tag(806,40,c.location,t,16).replace('<text ','<text text-anchor="end" ')+
  design+reveal(txt(30,124,c.name.split(' ')[0],t.fg,71,850)+txt(30,193,c.name.split(' ').slice(1).join(' ')+'.',t.fg,71,850),.02)+
  txt(35,229,c.headline,t.fg,30,750)+txt(35,257,c.intro[0],t.muted,20,500)+
  line(34,276,804,276,t.line)+`<circle class="pulse" cx="40" cy="298" r="5" fill="${t.accent}"/>`+txt(55,304,c.availability,t.fg,17,700)+txt(803,304,'VIEW PORTFOLIO ↗',t.accent,16,700,'text-anchor="end"');
 });
}
function now(c){
 const items=[...c.now,['Independent builds','TournaPay · Portal One · Ervyn (prototypes)']];
 return make('now',items.map(r=>r.join(': ')).join('; '),c.site,FULL,230,t=>heading('Currently',FULL,t)+
  items.map(([name,value],i)=>{const y=77+i*43;return reveal(tag(26,y,name,t,16)+txt(224,y,fit(value,585,22),t.fg,22,650)+ (i<items.length-1?line(26,y+16,814,y+16,t.line):''),.05*i)}).join(''));
}
function project(p){
 return make('work-'+p.id,p.name+' — '+p.role+'; '+p.lines.join(' ')+' ('+p.status+')',p.url,HALF,199,t=>
  tag(24,31,p.status,t,16)+arrow(389,20,t)+reveal(txt(24,82,fit(p.name,366,33),t.fg,33,800),.02)+txt(25,112,fit(p.role,360,21),t.accent,21,700)+
  p.lines.map((l,i)=>txt(25,146+i*24,fit(l,364,19),t.muted,19,500)).join(''));
}
function history(s,url){
 const list=s.history, peak=Math.max(1,...list.map(y=>y.total));
 return make('history','Contribution totals by year: '+list.map(y=>y.year+' '+y.total).join('; '),url,HALF,394,t=>
  heading('Contribution history',HALF,t)+txt(25,88,fmt(s.total),t.fg,43,800)+txt(25,111,'all-time profile contributions',t.muted,17)+
  list.map((y,i)=>{const k=147+i*29;return tag(25,k,String(y.year),t,16)+rect(100,k-12,236,14,t.soft,4)+rect(100,k-12,236*y.total/peak,14,t.accent,4,'class="fill" style="animation-delay:'+i*.06+'s"')+txt(386,k,fmt(y.total),t.fg,18,700,'text-anchor="end"')}).join('')+line(25,301,389,301,t.line)+tag(25,329,'MOST ACTIVE YEAR',t,14)+txt(25,367,String(list.reduce((a,b)=>a.total>=b.total?a:b).year),t.fg,31,750)+txt(389,365,fmt(peak)+' contributions',t.accent,18,700,'text-anchor="end"'));
}
function languages(s,url){
 const ls=s.languages, peak=Math.max(1,...ls.map(l=>l.pct));
 return make('languages','Public source language shares: '+ls.map(l=>l.name+' '+l.pct.toFixed(1)+'%').join('; '),url,HALF,302,t=>{
  if(!ls.length)return heading('Source languages',HALF,t)+txt(25,96,'No public language data',t.muted,21);
  return heading('Source languages',HALF,t)+ls.map((l,i)=>{const y=68+i*29;return txt(25,y,fit(l.name,141,16),t.fg,16,650)+rect(171,y-11,150,12,t.soft,3)+rect(171,y-11,150*l.pct/peak,12,t.accent,3,'class="fill"')+txt(388,y,l.pct.toFixed(1)+'%',t.fg,16,700,'text-anchor="end"')}).join('')+txt(25,281,'By bytes · 16 recently pushed owned repos',t.muted,15);
 });
}
function calendar(s,url){
 const start=Date.parse(s.weeks[0].date),base=start-new Date(start).getUTCDay()*86400000;
 const active=s.weeks.filter(d=>d.count>0).map(d=>d.count).sort((a,b)=>a-b);
 const max=Math.max(1,...active), sizes=[0,.25,.5,.75,1];
 const point=(d)=>{const time=Date.parse(d.date);return [60+Math.floor((time-base)/604800000)*14,103+new Date(time).getUTCDay()*14]};
 return make('calendar',fmt(s.last365)+' profile contributions in trailing 365 days; '+s.active+' active days; '+s.recentMerges+' external PR merges',url,FULL,285,t=>{
  let previous='',labels='',cells='';
  for(const d of s.weeks){const [x,y]=point(d),m=d.date.slice(0,7);if(m!==previous){if(x<789)labels+=tag(x,86,new Date(d.date+'T00:00:00Z').toLocaleString('en',{month:'short',timeZone:'UTC'}),t,12);previous=m;}
   if(d.count===null){continue}
   const lv=d.count===0?0:Math.min(4,Math.max(1,Math.ceil(d.count/max*4)));
   cells+=`<rect x="${x}" y="${y}" width="11" height="11" rx="2" fill="${t.graph[lv]}"><title>${escape(d.date)}: ${d.count} contributions</title></rect>`;if(s.byDay[d.date])cells+=`<circle class="pulse" cx="${x+5.5}" cy="${y+5.5}" r="3.3" fill="${t.fg}" stroke="${t.bg}" stroke-width="1"><title>${s.byDay[d.date]} external PR merges</title></circle>`;
  }
  return heading('Activity map · trailing 365 days',FULL,t)+txt(26,63,fmt(s.last365)+' contributions',t.fg,26,800)+txt(807,63,s.active+' active days',t.fg,20,700,'text-anchor="end"')+
  ['Mon','Wed','Fri'].map((v,i)=>tag(25,126+i*28,v,t,12)).join('')+labels+cells+
  rect(57,100,14,103,t.accent,2,'class="sweep" opacity="0"')+
  line(26,211,814,211,t.line)+tag(26,240,'Less',t,14)+sizes.map((_,i)=>rect(78+19*i,228,13,13,t.graph[i],2)).join('')+tag(185,240,'More',t,14)+txt(807,240,s.mergeCoverage?('● '+s.recentMerges+' external merges · marked above'):'Merge-date coverage incomplete',t.muted,16,500,'text-anchor="end"')+txt(26,270,'Profile-visible contributions · click to explore',t.muted,15);
 });
}
function monthly(s,url){
 const peak=Math.max(1,...s.monthly.map(m=>m.value));
 return make('monthly','Monthly contributions: '+s.monthly.map(m=>m.key+' '+m.value).join('; '),url,FULL,260,t=>heading('Monthly activity · last 12 calendar months',FULL,t)+
  line(30,195,811,195,t.line)+s.monthly.map((m,i)=>{
   const x=35+i*65, bh=116*m.value/peak;
   return rect(x,195-bh,39,bh,t.accent,4,'class="bar" style="animation-delay:'+i*.035+'s"')+txt(x+19.5,Math.min(185,187-bh),fmt(m.value),t.fg,17,650,'text-anchor="middle"')+txt(x+19.5,220,m.label,t.muted,15,600,'text-anchor="middle"');
  }).join('')+txt(26,246,'Current month may be incomplete',t.muted,15));
}
function pulls(s,url){
 return make('pulls',s.all+' public PRs opened; '+s.merged+' merged; '+s.external+' merged in other accounts',url,FULL,204,t=>heading('Pull requests · all-time public',FULL,t)+
 [[s.all,'Opened'],[s.merged,'Merged'],[s.external,'External merges']].map(([n,name],i)=>{
  const x=27+i*266;
  return reveal(txt(x,126,fmt(n),t.fg,65,800)+txt(x,160,fit(name,245,21),t.muted,21,600),i*.08)+(i<2?line(x+248,66,x+248,173,t.line):'');
 }).join(''));
}
function merges(s,c,url){
 const title='Latest external merges';
 return make('merges',title+': '+s.latest.map(p=>p.title+' ('+p.repo+' #'+(p.number??p.url.split('/').pop())+' · '+p.at.slice(0,10)+')').join('; '),url,HALF,Math.max(394,54+Math.max(1,s.latest.length)*88),t=>
 heading(title,HALF,t)+(s.latest.length?s.latest.map((p,i)=>{
 const y=76+i*88, title=fit(p.title,345,19);let a=title,b='';
 if(title!==p.title){const left=title.replace(/…$/,'');const cut=left.lastIndexOf(' ');if(cut>10){a=left.slice(0,cut);b=fit(p.title.slice(cut+1),345,18);}}
 return reveal((i<s.latest.length-1?line(32,y+10,32,y+72,t.line,'stroke-dasharray="3 4"'):'')+`<circle class="${i===0?'pulse':''}" cx="32" cy="${y-6}" r="7" fill="${t.accent}"/>`+txt(47,y,a,t.fg,19,700)+(b?txt(47,y+22,b,t.fg,18,650):'')+txt(47,y+45,fit(p.repo+' #'+(p.number??p.url.split('/').pop()),343,15),t.accent,15,650)+txt(47,y+65,p.at.slice(0,10),t.muted,14),i*.06);
 }).join(''):txt(27,82,'No recent external merges',t.muted,20)));
}
function repo(r,i){
 const date=(r.pushed_at??'').slice(0,10);
 return make('repo-'+i,r.name+' — '+(r.description||'Public repository')+'; last pushed '+date,r.html_url,HALF,160,t=>
  tag(24,31,r.language||'Public repository',t,15)+arrow(390,20,t)+reveal(txt(24,82,fit(r.name,363,29),t.fg,29,800),.03)+txt(24,111,fit(r.description||'Source code',363,18),t.muted,18)+txt(24,140,'Pushed '+date+'  ·  ★ '+fmt(r.stargazers_count),t.accent,16,700));
}
function toolkit(c){
 return make('toolkit',c.stack.map(x=>x.join(': ')).join('; '),c.site+'#technical-case-study',FULL,179,t=>heading('Toolkit',FULL,t)+c.stack.map(([k,v],i)=>reveal(tag(26,74+i*40,k,t,16)+txt(220,74+i*40,fit(v,590,22),t.fg,22,650),i*.07)).join(''));
}
function writing(c){
 return make('writing',c.writing.title+' — '+c.writing.description,c.writing.url,FULL,135,t=>heading('Writing',FULL,t)+reveal(txt(26,82,c.writing.title,t.fg,36,800)+txt(28,111,fit(c.writing.description,778,22),t.muted,22),.04));
}
function connect(c){
 return c.contacts.map(([name,detail,url],i)=>make('contact-'+i,name+' — '+detail,url,HALF,104,t=>reveal(txt(24,43,name,t.fg,28,750)+txt(24,76,fit(detail,360,19),t.muted,19)+arrow(390,22,t),.04)));
}
export function buildCards(c,s){
 const github='https://github.com/'+c.username;
 const repos=github+'?tab=repositories';
 const from=s.weeks[0].date,to=s.today;
 const activity=github+'?tab=overview&from='+from+'&to='+to;
 const pr=(q='')=>'https://github.com/search?q='+encodeURIComponent('author:'+c.username+' is:pr is:public '+q)+'&type=pullrequests';
 return [hero(c),current(c,s,c.site),...careerCards(c),snakeCard(s,activity),...c.work.map(project),
  contribution(s,activity),streakCard(s,activity),
  calendar(s,activity),monthly(s,activity),history(s,github+'?tab=overview'),language(s,repos),upstream(s,pr('is:merged -user:'+c.username)),
  pulls(s,pr()),merges(s,c,pr('is:merged -user:'+c.username)),
  ...s.shipped.map(repo),toolkit(c),writing(c),...connect(c),
  metric('stars','Stars · public repos',s.stars,'stars received',s.repoCount+' owned public repositories',repos+'&sort=stargazers')];
}
