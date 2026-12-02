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
 assert.equal(currentHonors(r).version,4);
 assert.equal(JSON.stringify(r),before);
});

const has=(r,key,id)=>campaignHonors(r).earned.some(a=>a.key===key&&a.faction===id);
const fight=(p,d,al,dl,captured=false)=>({...battle(p,d),attackerLoss:al,defenderLoss:dl,captured});
test('Unbreakable requires meaningful volume and ratio, including zero losses and ties',()=>{
 const r=structuredClone(report);r.events=[fight(0,1,113,116)];assert.equal(has(r,'unbreakable',1),false);
 r.events=[fight(0,1,29,0)];assert.equal(has(r,'unbreakable',1),false);
 r.events=[fight(0,1,39,30),fight(0,2,39,30)];assert.ok(has(r,'unbreakable',1)&&has(r,'unbreakable',2));
 r.events=[fight(0,1,30,0)];assert.ok(has(r,'unbreakable',1));
});
test('early elimination distinctions are competitive and initial claims are not conquests',()=>{
 const r=structuredClone(report);r.factions[1].conquests=0;r.events=[{type:'elimination',player:0,defender:1,round:2},{type:'elimination',player:0,defender:2,round:3}];
 assert.ok(has(r,'forgotten',1)&&!has(r,'forgotten',2)&&has(r,'never-was',1)&&!has(r,'never-was',2));
 r.events.unshift(battle(1,0));assert.equal(has(r,'never-was',1),false);
});
test('failed offensives exclude successful attacks on same target within turn',()=>{
 const r=structuredClone(report);r.events=[fight(1,0,25,1),fight(1,0,0,1,true),{type:'turn-end',player:1,round:1}];assert.equal(has(r,'wasted',1),false);
 r.events=[fight(1,0,25,1),{type:'turn-end',player:1,round:1}];assert.ok(has(r,'wasted',1)&&has(r,'butchered',1));
});
test('inactivity counts completed turns and unsuccessful attacks reset streak',()=>{
 const r=structuredClone(report);r.events=Array.from({length:6},(_,i)=>({type:'turn-end',player:1,round:i+1}));assert.ok(has(r,'silent',1));
 r.events.splice(3,0,fight(1,0,1,0));assert.equal(has(r,'silent',1),false);
});
test('card set distinction requires an unused eligible reinforcement phase',()=>{
 const r=structuredClone(report);const death={type:'elimination',player:0,defender:1,round:2,redeemableAtElimination:true};
 const cards=Array.from({length:3},()=>({type:'card-earned',player:1,card:'circle'}));
 r.events=[...cards,death];assert.equal(has(r,'last-to-know',1),false);
 r.events=[...cards,{type:'income',player:1,round:2},death];assert.ok(has(r,'last-to-know',1));
 r.events=[{type:'income',player:1,round:2,redeemableValue:4},death];assert.ok(has(r,'last-to-know',1));
 r.events=[{type:'income',player:1,round:2,redeemableValue:4},{type:'exchange',player:1,value:4},...cards,death];assert.equal(has(r,'last-to-know',1),false);
});
test('competitive failures select strongest candidate and preserve exact ties',()=>{
 const r=structuredClone(report);
 r.events=[fight(1,0,25,1),{type:'turn-end',player:1,round:1},fight(2,0,30,1),{type:'turn-end',player:2,round:1}];
 assert.equal(has(r,'wasted',1),false);assert.ok(has(r,'wasted',2));
 r.events[0].attackerLoss=30;assert.ok(has(r,'wasted',1)&&has(r,'wasted',2));
});
