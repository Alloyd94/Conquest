import test from 'node:test';import assert from 'node:assert/strict';
import {rollDistribution,combatForecast,legacyMilitary,proportionalProbe} from '../tools/math-foundation.mjs';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`);
test('exact dice distributions conserve probability and comparison count',()=>{
 for(let a=1;a<=3;a++)for(let d=1;d<=2;d++){const v=rollDistribution(a,d);near(v.reduce((s,x)=>s+x.p,0),1);for(const x of v)assert.equal(x.attackerLoss+x.defenderLoss,Math.min(a,d));}
 near(rollDistribution(1,1).find(x=>x.defenderLoss===1).p,15/36);
 near(rollDistribution(3,2).find(x=>x.defenderLoss===2).p,2890/7776);
});
test('forecast includes failed campaigns and conserves expected attackers',()=>{
 near(combatForecast(1,1).win,15/36);near(combatForecast(0,5).win,0);near(combatForecast(5,0).win,1);
 for(const [a,d] of [[2,3],[5,5],[20,5],[40,35],[100,25]]){const v=combatForecast(a,d);near(v.attackerLoss+v.winSurvivors,a);assert.ok(v.defenderLoss<=d+1e-9);}
});
test('combat probability increases with attackers and decreases with defenders',()=>{
 for(let a=1;a<20;a++)for(let d=1;d<15;d++){const p=combatForecast(a,d).win;assert.ok(combatForecast(a+1,d).win>=p-1e-12);assert.ok(combatForecast(a,d+1).win<=p+1e-12);}
});
test('legacy scaling defect is reproducible, proportional probe is invariant and monotone',()=>{
 assert.ok(legacyMilitary(400,100,80)<legacyMilitary(20,5,4));
 near(legacyMilitary(400,100,80),legacyMilitary(2000,100,80));
 for(const k of [2,5,10,100])near(proportionalProbe(20*k,5*k,4*k),proportionalProbe(20,5,4));
 assert.ok(proportionalProbe(2000,100,80)>proportionalProbe(400,100,80));
 assert.ok(proportionalProbe(20,5,0)>proportionalProbe(20,5,4));
});
