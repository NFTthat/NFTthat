// Existing NFTthat public-data collector, extracted from the workflow.
export async function collect(U, token=process.env.GITHUB_TOKEN, now=new Date()) {
const year=now.getUTCFullYear(), date=d=>d.toISOString().slice(0,10);
const range=(y)=>({from:y+'-01-01T00:00:00Z',to:y===year?now.toISOString():y+'-12-31T23:59:59Z'});
const sum=a=>a.reduce((x,y)=>x+y,0);
const query='query($u:String!,$from:DateTime!,$to:DateTime!){user(login:$u){contributionsCollection(from:$from,to:$to){totalCommitContributions totalIssueContributions totalPullRequestContributions totalPullRequestReviewContributions restrictedContributionsCount contributionCalendar{totalContributions weeks{contributionDays{date weekday contributionCount}}}}}}';
async function req(path,body){
  const r=await fetch('https://api.github.com'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(20000)});
  if(!r.ok)throw Error('GitHub API HTTP '+r.status+' on '+path.split('?')[0]);
  const j=await r.json();if(j.errors?.length||j.incomplete_results)throw Error('GitHub returned partial data');return j;
}
async function search(q,sort='updated',n=1,page=1){return req('/search/issues?q='+encodeURIComponent(q)+'&sort='+sort+'&order=desc&per_page='+n+'&page='+page);}
async function scan(q){
 const items=[]; let total=0;
 for(let page=1;page<=10;page++){
  const r=await search(q,'updated',100,page);total=r.total_count;items.push(...r.items);
  if(r.items.length<100||items.length>=total)break;
 }
 return {total,items:[...new Map(items.map(i=>[i.id,i])).values()],complete:items.length>=total};
}
async function publicCalendar(y){
  const to=y===year?date(now):y+'-12-31';
  const r=await fetch('https://github.com/users/'+U+'/contributions?from='+y+'-01-01&to='+to,{headers:{Accept:'text/html'},signal:AbortSignal.timeout(20000)});
  if(!r.ok)throw Error('Public contribution calendar HTTP '+r.status);
  const body=await r.text();
  const days=[...body.matchAll(/<td\b[^>]*\bdata-date="(\d{4}-\d{2}-\d{2})"[^>]*\bid="([^"]+)"[^>]*>[\s\S]*?<tool-tip\b[^>]*\bfor="\2"[^>]*>\s*(No|[\d,]+)\s+contributions?\s+on\b/gi)].map(m=>({date:m[1],weekday:new Date(m[1]+'T00:00:00Z').getUTCDay(),contributionCount:m[3].toLowerCase()==='no'?0:Number(m[3].replaceAll(',',''))})).filter(d=>d.date.startsWith(y+'-')&&d.date<=to);
  if(days.length<Math.max(1,Math.floor((Date.parse(to)-Date.parse(y+'-01-01'))/86400000)-8))throw Error('Public calendar returned incomplete markup');
  return {year:y,total:sum(days.map(d=>d.contributionCount)),days,source:'profile'};
}

  if(!token)throw Error('Set GITHUB_TOKEN; never publish personal credentials.');
  const user=await req('/users/'+U);
  const repos=[];
  for(let page=1;;page++){
    const a=await req('/users/'+U+'/repos?type=owner&sort=pushed&per_page=100&page='+page);
    repos.push(...a.filter(x=>!x.private)); if(a.length<100)break;
  }
  const years=[];
  for(let y=new Date(user.created_at).getUTCFullYear();y<=year;y++){
    const c=(await req('/graphql',{query,variables:{u:U,...range(y)}})).data.user.contributionsCollection;
    const types={commits:c.totalCommitContributions,prs:c.totalPullRequestContributions,reviews:c.totalPullRequestReviewContributions,issues:c.totalIssueContributions};
    if(c.restrictedContributionsCount){years.push({...await publicCalendar(y),types});continue;}
    const days=c.contributionCalendar.weeks.flatMap(x=>x.contributionDays).filter(d=>d.date.startsWith(y+'-')&&d.date<=date(now));
    years.push({year:y,total:sum(days.map(d=>d.contributionCount)),days,types});
  }
  const f='author:'+U+' is:pr is:public';
  const [all,merged,external,extAll]=await Promise.all([search(f),search(f+' is:merged'),scan(f+' is:merged -user:'+U),scan(f+' -user:'+U)]);
  const byLang={},languageRepos=repos.filter(r=>!r.fork&&r.name.toLowerCase()!==U.toLowerCase()&&!r.archived);
  for(const r of languageRepos){
    for(const [k,v] of Object.entries(await req('/repos/'+r.full_name+'/languages')))byLang[k]=(byLang[k]??0)+v;
  }
  const repoOf=it=>it.repository_url.split('/repos/')[1];
  const byRepo={},byDay={};
  for(const it of extAll.items){const r=repoOf(it);(byRepo[r]??={opened:0,merged:0}).opened++;}
  const mergeItems=external.items.filter(it=>it.pull_request?.merged_at);
  for(const it of mergeItems){const r=repoOf(it);(byRepo[r]??={opened:0,merged:0}).merged++;const d=it.pull_request.merged_at.slice(0,10);byDay[d]=(byDay[d]??0)+1;}
  const latest=mergeItems.map(it=>({title:it.title,url:it.html_url,number:it.number,repo:repoOf(it),at:it.pull_request.merged_at})).sort((a,b)=>b.at.localeCompare(a.at)).slice(0,5);
  let latestPush=null;
  for(const r of languageRepos.slice(0,6)){
   if(!r.size)continue;
   try{const commits=await req('/repos/'+r.full_name+'/commits?author='+encodeURIComponent(U)+'&per_page=1');
    const c=commits[0];if(c){const at=c.commit.committer.date; if(!latestPush||at>latestPush.at)latestPush={repo:r.full_name,at,message:c.commit.message.split('\n')[0],url:c.html_url};}
   }catch(e){if(!String(e.message).includes('HTTP 409'))throw e;}
  }
  return {collectedAt:date(now),refreshedAt:now.toISOString(),user:{login:U,followers:user.followers,created_at:user.created_at},repos:repos.map(r=>({name:r.name,full_name:r.full_name,description:r.description??"",html_url:r.html_url,stargazers_count:r.stargazers_count,pushed_at:r.pushed_at,fork:r.fork,language:r.language??""})),years,all:all.total_count,merged:merged.total_count,external:external.total,extAll:extAll.total,latest,byLang,languageRepoCount:languageRepos.length,byRepo,byDay,mergeCoverage:external.complete&&extAll.complete&&mergeItems.length===external.total,latestPush};
}
