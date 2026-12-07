// Research-only B3, applied after A1+B2 sufficiency.
import {readFileSync,writeFileSync} from 'node:fs';
const path=new URL('../js/movement-planner.js',import.meta.url);
let s=readFileSync(path,'utf8');
function replace(a,b){if(!s.includes(a))throw Error('Baseline mismatch: '+a);s=s.replace(a,b);}
replace('const initiative=0;',`// Compare holding with a discounted counteroffensive option rather than
 // adding a second permanent reward. Both branches are monotone in troops.
 const hostileReady=Math.max(1,counterFloor-1);
 const projected=clamp((troops-1+preparation)/hostileReady);
 const counter=coverage*projected;
 const initiative=Math.max(0,1.15*counter-coverage);`);
writeFileSync(path,s);
