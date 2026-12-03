import {readdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const dir=process.argv[2]??'study-downloads';
function walk(p){return readdirSync(p,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(join(p,e.name)):e.name.endsWith('.json')?[join(p,e.name)]:[]);}
const rows=walk(dir).flatMap(p=>JSON.parse(readFileSync(p,'utf8')));
assert.equal(rows.length,1100);const keys=new Set(rows.map(x=>[x.version,x.map,x.n,x.seed].join('/')));assert.equal(keys.size,1100);
const groups={};for(const x of rows){for(const k of [x.version,x.version+'/'+x.map,x.version+'/'+x.map+'/'+x.n]){(groups[k]??=[]).push(x);}}
const q=(a,p)=>a.sort((a,b)=>a-b)[Math.ceil(a.length*p)-1];
const summary=Object.fromEntries(Object.entries(groups).map(([k,a])=>[k,{n:a.length,finished:a.filter(x=>x.finished).length,medianRound:q(a.map(x=>x.round),.5),p90Round:q(a.map(x=>x.round),.9),p90PeakStack:q(a.map(x=>x.peakStack),.9),maxPeakStack:Math.max(...a.map(x=>x.peakStack)),p90Quiet:q(a.map(x=>x.maxQuiet),.9),maxQuiet:Math.max(...a.map(x=>x.maxQuiet)),idle:a.reduce((n,x)=>n+x.readyIdleTurns,0),ready:a.reduce((n,x)=>n+x.readyTurns,0),captures:a.reduce((n,x)=>n+x.captures,0),rolls:a.reduce((n,x)=>n+x.rolls,0),wins:Object.fromEntries([...new Set(a.filter(x=>x.finished).map(x=>x.winner))].map(w=>[w,a.filter(x=>x.finished&&x.winner===w).length]))}]));
const failures=rows.filter(x=>!x.finished);
const matched={};for(const x of rows){const k=[x.map,x.n,x.seed].join('/');(matched[k]??={})[x.version]=x;}
for(const x of Object.values(matched)){const base=x.alpha26;assert(base);for(const v of ['alpha18','alpha25','relative','relative-open']){assert(x[v]);for(const k of ['opening','mirror','order','first','startingTroops'])assert.deepEqual(x[v][k],base[k],v+' '+k);}}
const transitions={};for(const [a,b] of [['alpha26','relative'],['alpha26','relative-open'],['relative','relative-open'],['alpha18','relative'],['alpha18','relative-open']]){const counts={bothFinish:0,bothFail:0,recovered:0,regressed:0};for(const x of Object.values(matched)){assert(x[a]&&x[b]);counts[x[a].finished?(x[b].finished?'bothFinish':'regressed'):(x[b].finished?'recovered':'bothFail')]++;}transitions[a+'->'+b]=counts;}
writeFileSync('judgment-summary.json',JSON.stringify({summary,transitions,failures},null,2));
console.log('JUDGMENT_SUMMARY '+JSON.stringify({summary,transitions}));
console.log('FAILURE_CASES '+JSON.stringify(failures.map(x=>[x.version,x.map,x.n,x.seed,x.peakStack,x.maxQuiet])));
