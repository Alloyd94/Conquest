// Scratch-checkout-only policy experiment. Never import into shipped code.
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const variant=process.argv[2];
assert.ok(['control','relative','relative-open','relative-open-direct'].includes(variant));
if(variant==='control')process.exit(0);
const path='js/ai.js';
let s=readFileSync(path,'utf8');
const replace=(a,b)=>{assert.equal(s.split(a).length,2,'Unique anchor '+a);s=s.replace(a,b);};
replace('const cost=c.architect?0:d*.2+Math.max(0,r-1)*.35;', 'const independent=Math.max(0,...c.enemies(i).filter(k=>k!==j).map(k=>c.t[k].troops));\n const cost=c.architect?0:!ready?d*.2+Math.max(0,r-1)*.35:4*d/(Math.max(0,a)+d)+4*independent/(Math.max(0,a)+d+independent);');
replace('targetValue(c,j)+Math.min(4,a/d)*1.6-cost','targetValue(c,j)+(c.architect||!ready?Math.min(4,a/d)*1.6:6.4*Math.max(0,a)/(Math.max(0,a)+d))-cost');
if(variant.includes('open')){
 replace("if(ready&&c.posture==='recover'&&c.held[c.byId[i].region]===c.p&&a-Math.ceil(d*.9)<r&&c.held[c.byId[j].region]!==c.leader)continue;","if(ready&&a<1)continue;");
 replace('if(ready&&((a<normal&&!urgent)||a-Math.max(1,d*.8)<Math.min(2,r-1)))continue;','// Experimental: legal attacks only; strategic costs remain.');
 replace('architectAttack(c,i,j,ready):0','architectAttack(c,i,j,false):0');
 // Preserve Disruptor route incentives while removing its readiness filter only for attacks.
 const dpath='js/disruptor.js';let d=readFileSync(dpath,'utf8');
 const anchor='if(ready&&a<normal&&!urgent)continue;';
 assert.equal(d.split(anchor).length,2);d=d.replace(anchor,'if(ready&&a<1)continue;');writeFileSync(dpath,d);
}
if(variant==='relative-open-direct'){
 replace('const plan=chooseStrategicAttack(map,s,c,c.disruptor?disruptorCandidates(c,0,true):candidates(c,true));','const candidate=(c.disruptor?disruptorCandidates(c,0,true):candidates(c,true))[0];\n const plan=candidate&&candidate.v>0?{...candidate,decision:{mode:"experimental-direct",rank:candidate.v}}:null;');
}
writeFileSync(path,s);
