const dayMS=86400000;
export const dateOf=d=>new Date(d).toISOString().slice(0,10);
export const sum=a=>a.reduce((x,y)=>x+y,0);
const validCount=n=>Number.isSafeInteger(n)&&n>=0;
const dayValid=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&dateOf(d)===d;
export function validate(data,previous=null){
  function require(ok,why){if(!ok)throw new Error('Public snapshot rejected: '+why);}
  require(data&&dayValid(data.collectedAt)&&Array.isArray(data.years)&&data.years.length,'missing calendar or date');
  require(Array.isArray(data.repos)&&data.repos.length&&data.user?.login,'missing public repositories');
  require([data.all,data.merged,data.external,data.extAll].every(validCount)&&data.external<=data.extAll&&data.extAll<=data.all&&data.external<=data.merged&&data.merged<=data.all,'invalid PR totals');
  const seen=new Set();
  for(const entry of data.years){
    require(Number.isInteger(entry.year)&&Array.isArray(entry.days)&&entry.days.length&&validCount(entry.total),'invalid year');
    for(const d of entry.days){
      require(dayValid(d.date)&&Number(d.date.slice(0,4))===entry.year&&d.date<=data.collectedAt&&validCount(d.contributionCount)&&!seen.has(d.date),'invalid or duplicate day');
      seen.add(d.date);
    }
    require(sum(entry.days.map(d=>d.contributionCount))===entry.total,'year total mismatch');
  }
  const total=sum(data.years.map(y=>y.total));
  require(total>0,'unexpected zero contribution history');
  if(previous?.years?.length)require(total>=sum(previous.years.map(y=>y.total))*.5,'unexpected activity drop');
  const start=Math.max(Date.parse(data.user.created_at?.slice(0,10)||data.collectedAt),Date.parse(data.collectedAt)-364*dayMS);
  let missing=0; for(let t=start;t<=Date.parse(data.collectedAt);t+=dayMS)if(!seen.has(dateOf(t)))missing++;
  require(missing<=8,'incomplete recent calendar');
  require(data.repos.every(r=>validCount(r.stargazers_count)&&typeof r.name==='string'&&/^https:\/\/github\.com\//.test(r.html_url)),'bad repository record');
  require(data.years.every(y=>!y.types||['commits','prs','reviews','issues'].every(k=>validCount(y.types[k]))),'invalid contribution breakdown');
  require(!data.byRepo||Object.values(data.byRepo).every(n=>validCount(n.opened)&&validCount(n.merged)),'invalid repository merge breakdown');
  require(!data.byDay||Object.entries(data.byDay).every(([d,n])=>dayValid(d)&&validCount(n)),'invalid merge dates');
  require(data.byLang&&Object.values(data.byLang).every(validCount),'bad language data');
  require(Array.isArray(data.latest)&&data.latest.every(p=>/^https:\/\/github\.com\//.test(p.url)&&typeof p.title==='string'&&typeof p.repo==='string'&&dayValid(p.at.slice(0,10))),'invalid external merge');
  return data;
}
export function streaks(days,today){
  let longest=0,run=0,last=null;
  for(const d of days){
    if(last!==null&&Date.parse(d.date)-Date.parse(last)!==dayMS)run=0;
    run=d.contributionCount?run+1:0; longest=Math.max(longest,run); last=d.date;
  }
  const byDay=new Map(days.map(d=>[d.date,d.contributionCount]));
  let end=Date.parse(today);
  if(!byDay.get(today))end-=dayMS;
  let current=0; while(byDay.get(dateOf(end))>0){current++;end-=dayMS}
  return {current,longest};
}
export function derive(raw){
  const today=raw.collectedAt, end=Date.parse(today);
  const days=raw.years.flatMap(y=>y.days).sort((a,b)=>a.date.localeCompare(b.date));
  const recent=days.filter(d=>Date.parse(d.date)>=end-364*dayMS&&d.date<=today);
  const recentMap=new Map(recent.map(d=>[d.date,d.contributionCount]));
  const weeks=Array.from({length:365},(_,i)=>{const date=dateOf(end-(364-i)*dayMS);return {date,count:recentMap.get(date)??null};});
  const monthly=Array.from({length:12},(_,i)=>{
    const d=new Date(end);const month=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()-11+i,1));
    const key=dateOf(month).slice(0,7);
    return {key,label:month.toLocaleString('en',{month:'short',timeZone:'UTC'}),value:sum(days.filter(x=>x.date.startsWith(key)).map(x=>x.contributionCount))};
  });
  const own=raw.repos.filter(r=>!r.fork), shipped=own.filter(r=>r.name.toLowerCase()!==raw.user.login.toLowerCase()).sort((a,b)=>String(b.pushed_at).localeCompare(String(a.pushed_at))).slice(0,6);
  const bytes=sum(Object.values(raw.byLang));
  const languages=Object.entries(raw.byLang).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([name,n])=>({name,pct:bytes?n/bytes*100:0}));
  const rest=Math.max(0,100-sum(languages.map(l=>l.pct)));
  if(rest>.05&&languages.length)languages.push({name:'Other',pct:rest});
  const weekday=Array(7).fill(0);for(const d of recent)weekday[new Date(d.date+'T00:00:00Z').getUTCDay()]+=d.contributionCount;
  const types=raw.years.every(y=>y.types)?Object.fromEntries(['commits','prs','reviews','issues'].map(k=>[k,sum(raw.years.map(y=>y.types[k]))])):null;
  const topRepos=Object.entries(raw.byRepo??{}).filter(([,n])=>n.opened>0||n.merged>0).sort((a,b)=>b[1].merged-a[1].merged);
  const recentMerges=sum(Object.entries(raw.byDay??{}).filter(([d])=>d>=weeks[0].date&&d<=today).map(([,n])=>n));
  const streak365=streaks(recent,today),peakDay=weekday.indexOf(Math.max(...weekday));
  return {types,weekday,peakDay,streak365,topRepos,recentMerges,byDay:raw.byDay??{},mergeCoverage:raw.mergeCoverage??false,latestPush:raw.latestPush??null,followers:raw.user.followers??null,languageRepoCount:raw.languageRepoCount??null,refreshedAt:raw.refreshedAt??today,today,year:Number(today.slice(0,4)),total:sum(raw.years.map(y=>y.total)),last365:sum(recent.map(d=>d.contributionCount)),active:recent.filter(d=>d.contributionCount>0).length,observed:recent.length,yearTotal:raw.years.find(y=>String(y.year)===today.slice(0,4))?.total??0,...streaks(days,today),weeks,monthly,history:raw.years.map(y=>({year:y.year,total:y.total})).slice(-5),stars:sum(own.map(r=>r.stargazers_count)),repoCount:own.length,shipped,languages,all:raw.all,merged:raw.merged,external:raw.external,extAll:raw.extAll,latest:raw.latest,topStars:[...own].filter(r=>r.stargazers_count>0).sort((a,b)=>b.stargazers_count-a.stargazers_count).slice(0,5)};
}
