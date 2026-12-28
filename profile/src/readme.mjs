import {escape,safeLink} from './svg.mjs';
function pic(c,width){
 const name=escape(c.id),path='profile/dist/'+name;
 const content=`<picture><source media="(prefers-color-scheme: dark)" srcset="${path}-dark.svg"><img src="${path}-light.svg" width="${c.w}" alt="${escape(c.alt)}"></picture>`;
 return c.url?`<a href="${safeLink(c.url)}">${content}</a>`:content;
}
const md=s=>String(s??'').replace(/[\[\]<>\\\r\n]/g,' ');
export function renderReadme(template,cfg,s,cards){
 const by=new Map(cards.map(c=>[c.id,c]));
 const one=id=>{if(!by.has(id))throw Error('Missing card '+id);return pic(by.get(id),100)};
 const row=ids=>ids.map(id=>pic(by.get(id),48)).join(' ');
 const group=ids=>Array.from({length:Math.ceil(ids.length/2)},(_,i)=>row(ids.slice(i*2,i*2+2))).join('\n\n');
 const list=(items,render,fallback)=>items.length?items.map(render).join('\n'):fallback;
 const values={
  identity:one('identity'),
  views:`<a href="https://github.com/${escape(cfg.username)}"><img src="https://komarev.com/ghpvc/?username=${encodeURIComponent(cfg.username)}&amp;label=PROFILE%20VIEWS%20%28TRACKED%29&amp;color=2449b5&amp;style=flat-square" alt="Profile views tracked by Komarev" /></a>`,
  snake:one('snake'),experience:one('experience'),education:row(['education','certifications']),now:one('now'),projects:group(cfg.work.map(p=>'work-'+p.id)),
  overview:row(['activity','streak']),calendar:one('calendar'),monthly:one('monthly'),breakdown:row(['history','languages']),upstream:row(['upstream','merges']),
  pulls:one('pulls'),merges:one('merges'),stars:one('stars'),
  mergeList:list(s.latest,p=>'- ['+md(p.title)+']('+p.url+') · '+md(p.repo)+' · '+p.at.slice(0,10),'No recent external merges reported.'),
  starList:list(s.topStars,r=>'- ['+md(r.name)+']('+r.html_url+') · '+r.stargazers_count+' stars','No stars reported for owned public repositories.'),
  repos:s.shipped.length?group(s.shipped.map((_,i)=>'repo-'+i)):'[Browse public repositories](https://github.com/'+cfg.username+'?tab=repositories)',
  toolkit:one('toolkit'),writing:one('writing'),articles:cfg.writing.articles.map(([title,url])=>'['+md(title)+']('+url+')').join(' · '),
  contacts:group(cfg.contacts.map((_,i)=>'contact-'+i)),
  site:cfg.site,cv:cfg.cv,email:cfg.email,linkedin:cfg.linkedin,updated:s.refreshedAt.replace('T',' ').slice(0,16)
 };
 return template.replace(/\{\{(\w+)\}\}/g,(_,key)=>{if(!Object.hasOwn(values,key))throw Error('Unknown template slot '+key);return values[key]});
}
