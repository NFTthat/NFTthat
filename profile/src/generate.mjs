import fs from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {collect} from './collect.mjs';
import {validate,derive} from './stats.mjs';
import {buildCards} from './cards.mjs';
import {svg} from './svg.mjs';
import {renderReadme} from './readme.mjs';
const root=fileURLToPath(new URL('../..',import.meta.url));
const profile=path.join(root,'profile');
export function generate(cfg,raw,template){
  const stats=derive(validate(raw));
  const cards=buildCards(cfg,stats);
  if(new Set(cards.map(c=>c.id)).size!==cards.length)throw Error('Duplicate card IDs');
  const files=new Map();
  for(const card of cards){
    for(const mode of ['light','dark']){
      const xml=svg(card,mode);
      if(!xml.endsWith('</svg>\n')||/(?:=")(?:NaN|undefined|Infinity)(?=")|<script\b|javascript:/g.test(xml))throw Error('Invalid SVG '+card.id);
      files.set('profile/dist/'+card.id+'-'+mode+'.svg',xml);
    }
  }
  // Keep the readable stable filenames for direct use; README uses content-addressed
  // copies so CDN/browser caching cannot hide new statistics or design changes.
  const readme=renderReadme(template,cfg,stats,cards).replace(/(srcset|src)="(profile\/dist\/[^"]+\.svg)"/g,(_,attr,file)=>{
    const xml=files.get(file);if(!xml)throw Error('Missing README image '+file);
    const hash=createHash('sha256').update(xml).digest('hex').slice(0,12);
    const versioned=file.replace(/\.svg$/,'-'+hash+'.svg');
    files.set(versioned,xml);
    return attr+'="'+versioned+'"';
  });
  if(readme.includes('{{'))throw Error('Unresolved template');
  for(const [,file] of readme.matchAll(/(?:srcset|src)="(profile\/dist\/[^"]+)"/g))if(!files.has(file))throw Error('Missing README image '+file);
  files.set('README.md',readme);
  return files;
}
async function run(){
 const cfg=JSON.parse(fs.readFileSync(path.join(profile,'data/profile.json'),'utf8'));
 const snapshot=path.join(profile,'data/stats.json');
 const previous=fs.existsSync(snapshot)?JSON.parse(fs.readFileSync(snapshot,'utf8')):null;
 const offline=process.argv.includes('--offline');
 if(offline&&!previous)throw Error('No live snapshot yet; run the workflow first.');
 const raw=offline?previous:validate(await collect(cfg.username),previous);
 const files=generate(cfg,raw,fs.readFileSync(path.join(profile,'templates/README.md'),'utf8'));
 // Nothing reaches git until every card and README is successfully rendered.
 const dist=path.join(profile,'dist');fs.mkdirSync(dist,{recursive:true});
 for(const [rel,content] of files)fs.writeFileSync(path.join(root,rel),content);
 for(const name of fs.readdirSync(dist))if(name.endsWith('.svg')&&!files.has('profile/dist/'+name))fs.rmSync(path.join(dist,name));
 if(!offline)fs.writeFileSync(snapshot,JSON.stringify(raw,null,2)+'\n');
 console.log('Rendered '+(files.size-1)+' standalone SVGs from '+raw.collectedAt+'.');
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))run().catch(e=>{console.error(e.message);process.exitCode=1});
