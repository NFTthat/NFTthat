import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {generate} from '../src/generate.mjs';
import {derive,validate,streaks,dateOf} from '../src/stats.mjs';
import {fit,escape,safeLink} from '../src/svg.mjs';
const cfg=JSON.parse(fs.readFileSync(new URL('../data/profile.json',import.meta.url),'utf8'));
const template=fs.readFileSync(new URL('../templates/README.md',import.meta.url),'utf8');
export function fixture(){
 const collectedAt='2026-12-28',days=[];
 for(let t=Date.parse('2026-01-01');t<=Date.parse(collectedAt);t+=86400000){
   const date=dateOf(t);const i=days.length;
   days.push({date,contributionCount:i%5===0?2:i%13===0?1:0});
 }
 const total=days.reduce((a,b)=>a+b.contributionCount,0);
 return {collectedAt,user:{login:'NFTthat',created_at:'2026-01-01T00:00:00Z'},repos:[{name:'example<&',html_url:'https://github.com/NFTthat/example',fork:false,stargazers_count:3,pushed_at:'2026-12-26',language:'TypeScript',description:'Fixture only'}],years:[{year:2026,total,days}],all:5,merged:3,external:2,extAll:3,latest:[{title:'Fix < & > in a test',repo:'example/repo',url:'https://github.com/example/repo/pull/1',at:'2026-12-26T00:00:00Z'}],byLang:{TypeScript:100,HTML:50}};
}
test('streak skips empty today, but not gaps in dates',()=>{
 const d=(date,contributionCount)=>({date,contributionCount});
 assert.deepEqual(streaks([d('2026-01-01',1),d('2026-01-02',1),d('2026-01-04',2),d('2026-01-05',0)],'2026-01-05'),{current:1,longest:2});
});
test('real calendar results and public statistics derive consistently',()=>{
 const raw=fixture(),s=derive(validate(raw));
 assert.equal(s.total,raw.years[0].total);
 assert.equal(s.last365,s.total);assert.equal(s.stars,3);assert.equal(s.weeks.length,365);
 assert.equal(s.languages[0].name,'TypeScript');assert.ok(s.languages[0].pct>66);
});
test('bad snapshots do not replace the previous profile',()=>{
 const raw=fixture();
 assert.throws(()=>validate({...raw,external:8}));
 assert.throws(()=>validate({...raw,years:[{...raw.years[0],total:999}]}));
 assert.throws(()=>validate({...raw,years:[{...raw.years[0],days:[]}]}));
 assert.throws(()=>validate({...raw,byLang:{x:-2}}));
});
test('safe links and escaped titles',()=>{
 assert.equal(escape('<&>'), '&lt;&amp;&gt;');assert.throws(()=>safeLink('javascript:alert(1)'));
 assert.ok(fit('A long text description',80,22).endsWith('…'));
});
test('every configured project, theme and linked image generates; fixtures remain in memory',()=>{
 const files=generate(cfg,fixture(),template),readme=files.get('README.md');
 assert.ok(files.size>45);
 for(const p of cfg.work){assert.ok(files.has('profile/dist/work-'+p.id+'-dark.svg'));assert.ok(files.has('profile/dist/work-'+p.id+'-light.svg'));}
 assert.match(readme,/prefers-color-scheme: dark/);
 assert.match(files.get('profile/dist/merges-dark.svg'), /Fix &lt; &amp; &gt;/);
 for(const [rel,content] of files){if(rel.endsWith('.svg')){assert.match(content,/prefers-reduced-motion/);assert.doesNotMatch(content,/NaN|undefined|<script/);}}
 for(const [,f] of readme.matchAll(/(?:srcset|src)="(profile\/dist\/[^"]+)"/g)){assert.ok(files.has(f),f);}
});

test('contribution types, weekday distribution and public merge breakdown stay accurate',()=>{
 const raw=fixture();raw.years[0].types={commits:12,prs:5,reviews:2,issues:1};
 raw.byRepo={'example/repo':{merged:2,opened:3}};raw.byDay={'2026-12-26':2};raw.mergeCoverage=true;raw.languageRepoCount=1;
 const s=derive(validate(raw));assert.equal(s.types.commits,12);assert.equal(s.weekday.reduce((a,b)=>a+b,0),s.last365);assert.equal(s.recentMerges,2);assert.equal(s.topRepos[0][1].merged,2);
 const cfg=JSON.parse(fs.readFileSync(new URL('../data/profile.json',import.meta.url)));const tpl=fs.readFileSync(new URL('../templates/README.md',import.meta.url),'utf8');
 const files=generate(cfg,raw,tpl);assert.match(files.get('profile/dist/activity-light.svg'),/Commits/);assert.match(files.get('profile/dist/upstream-dark.svg'),/example\/repo/);assert.match(files.get('profile/dist/calendar-light.svg'),/2 external PR merges/);assert.match(files.get('README.md'),/width="414"/);
});

test('snake, verified career and learning cards publish with accessible labels and current paths',()=>{
 const files=generate(cfg,fixture(),template),readme=files.get('README.md');
 for(const theme of ['dark','light']){
  const snake=files.get('profile/dist/snake-'+theme+'.svg');
  assert.match(snake,/@keyframes snakeRun/);
  assert.match(snake,/\.snake-food/);
  assert.match(snake,/\.snake-segment/);
  assert.match(snake,/prefers-reduced-motion:reduce/);
  assert.equal((snake.match(/<title>\d{4}-\d{2}-\d{2}:/g)||[]).length,365);
  for(const name of ['experience','education','certifications'])assert.ok(files.has('profile/dist/'+name+'-'+theme+'.svg'));
  assert.match(files.get('profile/dist/education-'+theme+'.svg'),/Coursework; no degree claimed/);
  assert.match(files.get('profile/dist/certifications-'+theme+'.svg'),/CS50x/);
  assert.match(files.get('profile/dist/certifications-'+theme+'.svg'),/IN PROGRESS/);
 }
 assert.match(readme,/komarev\.com\/ghpvc\/\?username=NFTthat/);
 assert.match(readme,/not unique visitors/);
 assert.match(readme,/snake-light-[a-f0-9]{12}\.svg/);
 assert.match(readme,/Community Lead &amp; Marketing Strategist/);
 assert.match(readme,/no completed credentials verified for display/);
});
