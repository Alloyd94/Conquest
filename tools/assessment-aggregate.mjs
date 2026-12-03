import {readdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const dir=process.argv[2],groups={},personas={},all={games:0,finished:0,equivalent:0,rounds:0,totals:{}};
const files=readdirSync(dir).filter(f=>f.endsWith('.json'));
function add(dest,source){for(const [k,v] of Object.entries(source))dest[k]=k==='maxAssessmentMs'?Math.max(dest[k]??0,v):(dest[k]??0)+v;}
function merge(dest,r){for(const k of ['games','finished','equivalent','rounds'])dest[k]+=r[k];add(dest.totals,r.totals);}
const keys=new Set(),seeds=new Set();
for(const file of files){
 const r=JSON.parse(readFileSync(join(dir,file),'utf8')),key=r.kind+'/'+r.opening,job=key+'/'+r.offset;
 assert(!keys.has(job));keys.add(job);assert.equal(r.matches.length,r.games);
 for(const m of r.matches){assert(!seeds.has(m.seed));seeds.add(m.seed);}
 groups[key]??={games:0,finished:0,equivalent:0,rounds:0,totals:{}};
 merge(groups[key],r);merge(all,r);
 for(const [p,v] of Object.entries(r.personas)){personas[p]??={};add(personas[p],v);}
}
console.log('ASSESSMENT_AGGREGATE '+JSON.stringify({files:files.length,all,groups,personas}));
assert.equal(files.length,20);assert.equal(all.games,100);assert.equal(all.equivalent,100);
for(const g of Object.values(groups))assert.equal(g.games,25);
