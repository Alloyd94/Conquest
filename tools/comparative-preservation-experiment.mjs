// Research-only B: replace compulsory reserves with comparative retention.
import {readFileSync,writeFileSync} from 'node:fs';
const path=new URL('../js/movement-planner.js',import.meta.url);
let s=readFileSync(path,'utf8');
function replace(a,b){if(!s.includes(a))throw Error('Baseline mismatch: '+a);s=s.replace(a,b);}
replace('function defensiveFloor(c,i,f){','function legacyFloor(c,i,f){');
replace('function opportunityValue(c,p,i,troops){',`// The engine requires one stationed troop. Other retention is a priced choice.
function defensiveFloor(){return 1;}
function opportunityValue(c,p,i,troops){`);
replace('return p.weights.security*importance*clamp(troops/target);',`// Smooth relative coverage. Losing an economically important defense is
 // expensive, but retaining an army against an overwhelming threat is not free.
 const hostile=Math.max(1,f.maxThreat-1);
 const coverage=(troops-1)/(troops-1+hostile);
 const assets=(f.directIncome+f.bufferedIncome)/p.scale;
 const value=importance+assets;
 return p.weights.security*value*2*coverage;`);
replace('const set=new Set([0,limit,Math.floor(limit/2),Math.max(0,c.reserve(b)-c.t[b].troops)]);',`const set=new Set([0,limit,Math.floor(limit/2),Math.max(0,c.reserve(b)-c.t[b].troops)]);
 // Retain legacy safe allocation as an explicit alternative; sample more
 // distributions around the relative-coverage curve.
 const oldFloor=legacyFloor(c,a,p.defense.get(a));
 set.add(Math.max(0,c.t[a].troops-oldFloor));
 for(const q of [.25,.75])set.add(Math.floor(limit*q));
 for(const i of [a,b]){
  const f=p.defense.get(i);if(!f)continue;
  for(const ratio of [.5,1,2]){
   const desired=1+Math.ceil(Math.max(1,f.maxThreat-1)*ratio);
   set.add(Math.max(0,i===a?c.t[a].troops-desired:desired-c.t[b].troops));
  }
 }`);
writeFileSync(path,s);
