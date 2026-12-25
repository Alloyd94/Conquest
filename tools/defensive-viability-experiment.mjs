// Research B2: after B, compare sufficiency and counteroffensive option separately.
import {readFileSync,writeFileSync} from 'node:fs';
const mode=process.argv[2]??'sufficiency';
if(!['sufficiency','initiative'].includes(mode))throw Error('Unknown B2 mode');
const path=new URL('../js/movement-planner.js',import.meta.url);
let s=readFileSync(path,'utf8');
function replace(a,b){if(!s.includes(a))throw Error('Baseline mismatch: '+a);s=s.replace(a,b);}
replace('const coverage=(troops-1)/(troops-1+hostile);',`const ratio=(troops-1)/hostile;
 // Credit parity strongly; rapidly discount excess beyond credible coverage.
 const coverage=ratio<=1?.75*ratio:.75+.25*(ratio-1)/(ratio+1);
 // One-turn preparation option: no assumption that the opponent waits or
 // that all income is available. Discount prospective value by present coverage.
 const counterFloor=Math.max(3,Math.ceil(f.maxThreat*c.w.attack)+1)+1;
 const gap=Math.max(0,counterFloor-troops);
 const preparation=Math.min(p.scale,Math.ceil(p.scale/2));
 const option=gap>0?Math.max(0,1-gap/Math.max(1,preparation+1)):0;
 const initiative=${mode==='initiative'?'0.25*coverage*option':'0'};`);
replace('return p.weights.security*value*2*coverage;','return p.weights.security*value*(coverage+initiative);');
replace('for(const ratio of [.5,1,2]){','for(const ratio of [.5,1,2]){');
replace('const f=p.defense.get(i);if(!f)continue;','const f=p.defense.get(i);if(!f)continue;\n  const counterFloor=Math.max(3,Math.ceil(f.maxThreat*c.w.attack)+1)+1;\n  const desired=Math.max(1,counterFloor-Math.ceil(p.scale/2));\n  set.add(Math.max(0,i===a?c.t[a].troops-desired:desired-c.t[b].troops));');
writeFileSync(path,s);
