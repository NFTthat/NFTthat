import {fmt,rect,line,txt,tag,reveal,arrow,fit,escape} from './svg.mjs';
const W=414;
const make=(id,alt,url,h,draw)=>({id,alt,url,w:W,h,draw});
const heading=(name,t)=>tag(22,33,name,t,15)+arrow(391,22,t);
const days=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const num=n=>n==null?'—':fmt(n);
const sub=(x,y,s,t)=>txt(x,y,s,t.muted,15,600);
const colors=['#3776AB','#E34C26','#8146B2','#576EAA','#B68123','#24756D','#858B97'];
export function contribution(s,url){
 const tiles=[['Commits',s.types?.commits],['Pull requests',s.types?.prs],['Code reviews',s.types?.reviews],['Issues',s.types?.issues],['Stars earned',s.stars],['Followers',s.followers]];
 return make('activity',fmt(s.total)+' all-time profile contributions; '+fmt(s.last365)+' in 365 days; '+tiles.map(([k,n])=>k+': '+num(n)).join('; '),url,485,t=>{
 const peak=Math.max(1,...s.monthly.map(m=>m.value));
 return heading('GITHUB / CONTRIBUTIONS',t)+reveal(txt(21,111,fmt(s.total),t.fg,72,800),.02)+txt(25,139,'All-time profile contributions',t.fg,20,700)+sub(25,162,fmt(s.last365)+' in the last 365 days',t)+
 s.monthly.map((m,i)=>{const x=24+i*30.6, h=m.value/peak*57;return rect(x,241-h,21,h,i===11?t.accent:t.graph[2],3,'class="bar" style="animation-delay:'+i*.04+'s"')+txt(x+10.5,260,m.label.slice(0,1),t.muted,13,600,'text-anchor="middle"');}).join('')+
 tiles.map(([k,n],i)=>{const x=23+i%2*187,y=279+Math.floor(i/2)*58;return rect(x,y,180,51,t.soft,6)+sub(x+11,y+17,k,t)+reveal(txt(x+11,y+43,num(n),t.fg,25,750),.05*i);}).join('')+
 sub(24,472,s.types?'Types: GitHub API-visible activity':'Breakdown pending first live refresh',t);
 });
}
export function activity(s,url){
 const pct=s.active/365*100, peak=Math.max(1,...s.weekday),peakDay=s.peakDay;
 return make('streak',s.current+'-day streak, '+s.active+' active days out of 365, longest '+s.longest+' all-time, '+s.streak365.longest+' in 365 days; busiest '+days[peakDay]+'; '+s.weekday.map((n,i)=>days[i]+' '+n).join(', '),url,485,t=>{
 const C=2*Math.PI*40;
 return heading('STREAK / ACTIVITY',t)+reveal(txt(22,121,fmt(s.current),t.fg,82,800),.03)+txt(24,151,'Current consecutive days',t.fg,19,650)+
 '<circle cx="335" cy="106" r="40" fill="none" stroke="'+t.soft+'" stroke-width="9"/><circle class="reveal" cx="335" cy="106" r="40" fill="none" stroke="'+t.accent+'" stroke-width="9" stroke-dasharray="'+C*pct/100+' '+C+'" transform="rotate(-90 335 106)"/>'+txt(335,112,pct.toFixed(0)+'%',t.fg,21,750,'text-anchor="middle"')+txt(335,165,'DAYS ACTIVE',t.muted,11,700,'text-anchor="middle"')+
 rect(22,185,370,54,t.soft,7)+txt(34,207,s.active+'/365 active days',t.fg,17,750)+sub(34,228,'Best '+s.longest+' all-time · '+s.streak365.longest+' last year',t)+
 s.weeks.map((d,i)=>{const x=25+Math.floor(i/7)*6.92,y=258+i%7*7;return '<circle cx="'+x.toFixed(2)+'" cy="'+y+'" r="2.4" fill="'+(d.count>0?t.accent:t.line)+'" opacity="'+(d.count>0?1:.5)+'"><title>'+d.date+': '+(d.count??'unavailable')+'</title></circle>';}).join('')+
 tag(23,325,'WEEKDAY RHYTHM',t,14)+txt(390,325,'Peak: '+days[peakDay],t.muted,14,700,'text-anchor="end"')+
 s.weekday.map((v,i)=>{const x=25+i*53,h=v/peak*85;return rect(x,435-h,36,h,i===peakDay?t.accent:t.graph[2],4,'class="bar" style="animation-delay:'+i*.04+'s"')+txt(x+18,Math.min(426,427-h),fmt(v),t.fg,14,700,'text-anchor="middle"')+txt(x+18,455,days[i],t.muted,14,700,'text-anchor="middle"');}).join('');
 });
}
export function language(s,url){
 let ls=s.languages, top=ls[0]; return make('languages','Source language bytes: '+ls.map(l=>l.name+' '+l.pct.toFixed(1)+'%').join('; ')+(s.languageRepoCount!=null?' across '+s.languageRepoCount+' repositories':''),url,394,t=>{
 if(!top)return heading('SOURCE LANGUAGES',t)+sub(25,90,'No public language data',t);
 let x=23; const bar=ls.map((l,i)=>{let w=368*l.pct/100;const out=rect(x,145,w,18,colors[i%colors.length],2,'class="fill"');x+=w;return out;}).join('');
 return heading('SOURCE LANGUAGES',t)+reveal(txt(21,93,fit(top.name,280,42),t.fg,42,800)+txt(391,93,top.pct.toFixed(1)+'%',t.accent,35,800,'text-anchor="end"'),.02)+sub(24,124,'Most-used language by source bytes',t)+bar+
 ls.map((l,i)=>{const y=192+i*24;return rect(24,y-12,12,12,colors[i%colors.length],3)+txt(45,y,fit(l.name,230,17),t.fg,17,650)+txt(391,y,l.pct.toFixed(1)+'%',t.fg,17,700,'text-anchor="end"');}).join('')+
 line(23,362,391,362,t.line)+sub(24,381,s.languageRepoCount==null?'Public repo byte data · coverage pending':s.languageRepoCount+' owned public repos · non-forks',t);
 });
}
export function upstream(s,url){
 const rate=s.extAll?Math.round(s.external/s.extAll*100):0,h=Math.max(394,54+Math.max(1,s.latest.length)*88);
 return make('upstream',s.external+' external merges; '+s.extAll+' opened; '+rate+'% merge rate; '+s.topRepos.map(([r,n])=>r+' '+n.merged+'/'+n.opened).join('; '),url,h,t=>{
 return heading('OPEN SOURCE / UPSTREAM',t)+reveal(txt(21,105,fmt(s.external),t.fg,72,800),.02)+txt(24,135,'Merged outside my repositories',t.fg,19,700)+sub(24,161,fmt(s.extAll)+' opened · '+rate+'% merged'+(s.mergeCoverage?' · '+s.topRepos.filter(([,n])=>n.merged>0).length+' merged repos':''),t)+
 rect(23,176,368,11,t.soft,5)+rect(23,176,368*rate/100,11,t.accent,5,'class="fill"')+tag(24,216,'REPOSITORY BREAKDOWN',t,13)+
 (s.topRepos.length?s.topRepos.slice(0,5).map(([r,n],i)=>{let y=247+i*29;return txt(24,y,fit(r,281,16),t.fg,16,650)+txt(391,y,n.merged+'/'+Math.max(n.opened,n.merged),t.accent,16,700,'text-anchor="end"');}).join(''):sub(24,252,'Repository detail pending live refresh',t))+
 sub(24,h-15,s.mergeCoverage?'Merged / opened · complete public search':'Breakdown may be incomplete',t);
 });
}
export function current(c,s,url){
 const rows=[...c.now,['Independent builds','TournaPay · Portal One · Ervyn (prototypes)'],['Availability',c.availability]];
 if(s.latest?.length){const p=s.latest[0];rows.push(['Latest upstream merge · '+p.at.slice(0,10),p.repo+' #'+(p.number??p.url.split('/').pop())+' — '+p.title]);}
 if(s.latestPush)rows.push(['Latest owned-repo commit · '+s.latestPush.at.slice(0,10),s.latestPush.repo+(s.latestPush.message.trim().length>2?' · '+s.latestPush.message:'')]);
 const wrap=(v)=>{let a=fit(v,350,18);if(a===v)return [a];const cut=a.replace(/…$/,'').lastIndexOf(' ');if(cut<10)return [a];return [v.slice(0,cut),fit(v.slice(cut+1),350,18)];};
 const resolved=rows.map(([k,v])=>({k,v,lines:wrap(v)}));let y=65;const positions=resolved.map(row=>{const at=y;y+=row.lines.length===2?85:63;return {...row,y:at};});const h=y+11;
 return make('now',rows.map(r=>r.join(': ')).join('; '),url,h,t=>heading('CURRENTLY / IN PROGRESS',t)+positions.map(({k,lines,y},i)=>{
 const two=lines.length===2;return reveal(rect(23,y-13,3,two?66:44,i>=positions.length-2?t.accent:t.line,2)+tag(34,y,fit(k.toUpperCase(),350,13),t,13)+lines.map((l,j)=>txt(34,y+25+j*22,l,t.fg,18,700)).join('')+(i<positions.length-1?line(23,y+(two?62:40),391,y+(two?62:40),t.line):''),.06*i);
 }).join(''));
}
