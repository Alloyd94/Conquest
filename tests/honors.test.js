import test from 'node:test';import assert from 'node:assert/strict';import {campaignHonors,territorialRecovery,currentHonors} from '../js/honors.js';
const report={winner:0,factions:[{id:0,conquests:12},{id:1,conquests:5},{id:2,conquests:0}],chronicles:{snapshots:[{kind:'initial',round:0,factions:[{id:0,territories:6,troops:20},{id:1,territories:6,troops:20},{id:2,territories:3,troops:20}]}],factions:[]},events:[]};
const battle=(player,defender)=>({type:'battle',player,defender,round:1,from:'a',to:'b',captured:true,attackerLoss:1,defenderLoss:1});
test('Usurper excludes winner and Phoenix requires genuine collapse',()=>{const r=structuredClone(report);r.events=[...Array.from({length:3},()=>battle(0,1)),...Array.from({length:4},()=>battle(1,0))];const h=campaignHonors(r);assert.equal(h.earned.find(a=>a.key==='usurper').faction,1);assert.equal(h.metrics[1].recovery,3);assert.equal(h.metrics[1].recoveryFrom,3);assert.equal(h.metrics[0].recovery,0);assert.ok(h.display.every(f=>f.awards.length>=1&&f.awards.length<=2));assert.equal(h.display[1].awards.length,2);});
test('no honors for unfinished campaigns and no fictional qualifying awards',()=>{assert.equal(campaignHonors({...report,winner:null}).display.length,0);const h=campaignHonors(report);assert.ok(!h.earned.some(a=>a.key==='phoenix'||a.key==='usurper'));assert.equal(h.display.length,3);assert.deepEqual(JSON.parse(JSON.stringify(h)),h);});
test('tied honors preserved in export',()=>{const r=structuredClone(report);r.events=[battle(1,0),battle(2,0)];assert.equal(campaignHonors(r).earned.filter(a=>a.key==='usurper').length,2);});

test('Phoenix credits recovered ground, not ordinary expansion',()=>{
 assert.equal(territorialRecovery([6,7,8,63]).recovery,0);
 assert.deepEqual(territorialRecovery([9,8,7,6,7,8,9,63]),{recovery:3,recoveryFrom:6,recoveryTo:9,recoveryPeak:9});
 assert.deepEqual(territorialRecovery([24,20,12,5,8,28]),{recovery:19,recoveryFrom:5,recoveryTo:24,recoveryPeak:24});
 assert.equal(territorialRecovery([20,4,0]).recovery,0);
 assert.equal(territorialRecovery([20,16,20,63]).recovery,0);
 assert.equal(territorialRecovery([8,4,5,6,7,8,16,7,16,63]).recovery,9);
});
test('legacy archived awards are recomputed without rewriting report',()=>{
 const r=structuredClone(report);
 r.honors={version:1,display:[{faction:0,awards:[{key:'phoenix'}]}]};
 const before=JSON.stringify(r);
 assert.ok(!currentHonors(r).earned.some(a=>a.key==='phoenix'));
 assert.equal(currentHonors(r).version,2);
 assert.equal(JSON.stringify(r),before);
});
