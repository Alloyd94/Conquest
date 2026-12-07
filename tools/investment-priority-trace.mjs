// Research-only instrumentation applied after C1. Does not alter choices.
import {readFileSync,writeFileSync} from 'node:fs';
const path=new URL('../js/reinforcement-planner.js',import.meta.url);
let s=readFileSync(path,'utf8');
function replace(a,b){if(!s.includes(a))throw Error('Baseline mismatch: '+a);s=s.replace(a,b);}
replace('const options=[];','const options=[],trace=[];');
replace('if(overlap.duplicateRegion)continue;','if(overlap.duplicateRegion){trace.push({id:e.id,reason:"duplicate-region"});continue;}');
replace("if(e.kind==='capture'&&!overlap.coveredTarget&&e.score>hold){","trace.push({id:e.id,reason:e.kind!=='capture'?'not-local':overlap.coveredTarget?'covered':e.score<=hold?'below-hold':'eligible',merit:e.score-hold,source:c.t[e.from].troops});\n   if(e.kind==='capture'&&!overlap.coveredTarget&&e.score>hold){");
replace('if(a.gain<=0)continue;','trace.push({id:e.id,reason:a.gain<=0?"zero-gain":"positive-expansion",n:a.n,priority:a.gain*scale/a.n});\n     if(a.gain<=0)continue;');
replace('if(merit<=0)continue;','if(merit<=0){trace.push({id:e.id,reason:"preparation-below-hold",need,merit:post-hold});continue;}');
replace('const best=options[0];','const best=options[0];\n if(globalThis.__investmentTrace)globalThis.__investmentTrace({budget,hold,scale,trace,options:options.map(({id,kind,n,need,priority,i,j})=>({id,kind,n,need,priority,i,j})),winner:best?.id??null});');
writeFileSync(path,s);
