import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {strategicAssessment} from '../tools/strategic-assessment.mjs';
import {regionalInvestments,investmentReturns} from '../tools/regional-investment.mjs';
import {comparePersonalities,interpretEvidence} from '../tools/personality-interpretation.mjs';
const world=JSON.parse(readFileSync(new URL('../maps/world-classic.json',import.meta.url)));
function board(map,own,stacks={}){
 return {round:9,territories:Object.fromEntries(map.territories.map(t=>[t.id,{owner:own.includes(t.id)?0:1,troops:stacks[t.id]??1}]))};
}
const south=()=>board(world,['central-america','venezuela','peru'],{'central-america':12,'western-us':15,peru:8,brazil:4,argentina:3});
const prospects=(map,s)=>regionalInvestments(map,s,0,strategicAssessment(map,s,0));
const brazil=(map,s)=>prospects(map,s).find(r=>r.from==='peru'&&r.to==='brazil');
test('South American regional investment recognizes both missing territories and recurring income',()=>{
 const s=south(),r=brazil(world,s);
 assert.equal(r.bonus,2);assert.equal(r.missing.length,2);assert.equal(r.completePocket,true);
 assert.equal(r.captureCost,9);assert.ok(r.potential>0);assert.ok(r.defenseProxy>0);
 const result=comparePersonalities(world,s,0);
 const local=result.evidence.candidates.find(c=>c.id==='capture:peru>brazil');
 const op=result.evidence.candidates.find(c=>c.kind==='region'&&c.from==='peru'&&c.to==='brazil');
 assert.equal(local.evidence.economicGain,0);
 assert.ok(op.evidence.economicGain>0);
 assert.equal(op.prospect.bonus,2);
 assert.equal(op.feasibility.conditionalOnRegionalCompletion,true);
});
test('expensive regional development has lower potential and higher preparation cost',()=>{
 const s=south(),cheap=brazil(world,s);s.territories.argentina.troops=40;
 const expensive=brazil(world,s);
 assert.ok(expensive.potential<cheap.potential);
 assert.ok(expensive.additional>cheap.additional);
 assert.ok(expensive.returnRatio<cheap.returnRatio);
});
test('disconnected missing pockets cannot be treated as one-army regional operation',()=>{
 const map={schemaVersion:1,territories:[{id:'a',region:'R'},{id:'b',region:'R'},{id:'x',region:'R'},{id:'y',region:'S'}],regions:[{id:'R',bonus:3},{id:'S',bonus:1}],edges:[['a','x'],['a','b'],['a','y']]};
 const s=board(map,['a'],{a:15});
 // The hostile R territories b and x are separated by the friendly source.
 const r=prospects(map,s).filter(r=>r.region==='R');
 assert.equal(r.length,2);assert.ok(r.every(r=>!r.completePocket&&r.potential===0));
 assert.ok(!comparePersonalities(map,s,0).evidence.candidates.some(c=>c.kind==='region'&&c.region==='R'));
});
test('independent source pressure reduces investment capacity',()=>{
 const s=south(),before=brazil(world,s);
 s.territories.argentina.troops=3;
 // Argentina is itself an independent adjacency for the Brazil entry.
 // Use the Venezuela entry to check an independent non-target stack on a real map.
 const map={schemaVersion:1,territories:[{id:'a',region:'H'},{id:'b',region:'R'},{id:'c',region:'R'},{id:'d',region:'H'}],regions:[{id:'H',bonus:1},{id:'R',bonus:3}],edges:[['a','b'],['b','c'],['a','d']]};
 const t=board(map,['a'],{a:12,b:2,c:2,d:1});
 const get=()=>prospects(map,t).find(r=>r.to==='b');
 const low=get();t.territories.d.troops=20;const high=get();
 assert.ok(high.surplus<low.surplus);assert.ok(high.additional>low.additional);
 assert.ok(high.potential<low.potential);assert.ok(before.potential>0);
});
test('regional alternatives are deterministic, shared and separately attributed',()=>{
 const s=south(),before=JSON.stringify(s),r=comparePersonalities(world,s,0);
 assert.deepEqual(r,comparePersonalities(world,s,0));assert.equal(JSON.stringify(s),before);
 const op=r.evidence.candidates.find(c=>c.kind==='region'&&c.from==='peru'&&c.to==='brazil');
 const evalFor=p=>r.interpretations.find(x=>x.personality===p).evaluations.find(x=>x.id===op.id);
 assert.deepEqual(evalFor('Economist').evidence,evalFor('Balanced').evidence);
 assert.ok(evalFor('Economist').terms.economy>evalFor('Balanced').terms.economy);
 assert.ok(Number.isFinite(evalFor('Economist').score));
});

test('conditional horizon arithmetic includes preparation delay, acquisition and upkeep once',()=>{
 const r=investmentReturns({bonus:2,income:3,captureCost:5,defenseProxy:2,additional:4,missingCount:2});
 assert.equal(r.delay,2);assert.equal(r.establishmentCost,7);
 assert.deepEqual(r.horizons.map(h=>h.paidRounds),[1,4,8]);
 assert.deepEqual(r.horizons.map(h=>h.grossIncome),[2,8,16]);
 assert.deepEqual(r.horizons.map(h=>h.delayedIncome),[4,4,4]);
 for(const h of r.horizons)assert.equal(h.net,h.grossIncome-r.establishmentCost-h.upkeep);
 assert.ok(r.horizons[2].net>r.horizons[0].net);
});
test('return horizon distinguishes cheap development from prohibitive acquisition',()=>{
 const cheap=investmentReturns({bonus:2,income:3,captureCost:4,defenseProxy:2,additional:0});
 const expensive=investmentReturns({bonus:2,income:3,captureCost:40,defenseProxy:2,additional:30});
 assert.ok(cheap.benefit>expensive.benefit);assert.ok(expensive.cost>cheap.cost);
 assert.equal(expensive.benefit,0);
 assert.ok(expensive.horizons.every(h=>h.net<0));
});
test('regional source threat does not count another planned capture twice',()=>{
 const r=brazil(world,south());
 assert.equal(r.independent,0);
 assert.equal(r.surplus,7);
});
test('Economist recognizes a modest affordable two-capture economic operation',()=>{
 const map={schemaVersion:1,territories:[{id:'a',region:'H'},{id:'b',region:'R'},{id:'c',region:'R'},{id:'d',region:'S'}],regions:[{id:'H',bonus:0},{id:'R',bonus:2},{id:'S',bonus:0}],edges:[['a','b'],['b','c'],['a','d']]};
 const s=board(map,['a'],{a:9,b:1,c:1,d:1});
 const best=()=>comparePersonalities(map,s,0).interpretations.find(i=>i.personality==='Economist').evaluations[0];
 assert.equal(best().kind,'region');
 s.territories.c.troops=40;
 assert.notEqual(best().kind,'region');
});
test('productive waiting differs from stagnant waiting without inventing new income',()=>{
 const s=south(),stagnant=comparePersonalities(world,s,0);
 const own=world.territories.filter(t=>t.region==='F').map(t=>t.id).concat('siam');
 const t=board(world,own,{siam:40,india:10});
 t.checkpoints=Array.from({length:8},(_,i)=>({kind:'round',round:i+1,factions:[{id:0,territories:5,troops:44,baseIncome:3,regionalIncome:2},{id:1,territories:37,troops:70,baseIncome:12,regionalIncome:4}]}));
 const productive=comparePersonalities(world,t,0);
 const hold=r=>r.interpretations.find(i=>i.personality==='Architect').evaluations.find(e=>e.id==='hold');
 assert.ok(hold(productive).terms.security>hold(stagnant).terms.security);
 assert.equal(hold(productive).terms.economy,0);
 assert.ok(hold(productive).terms.context<=0);
});
test('holding preservation and foregone opportunity are independent contributions',()=>{
 const context={income:5,pressure:.7,economicExposure:0,fragmentation:0,regionalIncome:0,historyKnown:true,sampleRounds:8,regionalRounds:0};
 const base={economicGain:0,progress:0,denial:0,access:0,cohesion:0,security:0,exposure:0,cost:0,defendability:1,rivalLead:0};
 const hold={id:'hold',kind:'hold',evidence:base};
 const score=(c,candidates)=>interpretEvidence({context:c,candidates},'Architect').evaluations.find(e=>e.id==='hold');
 const stagnant=score(context,[hold]);
 const productive={...context,regionalIncome:2,regionalRounds:8};
 const preserved=score(productive,[hold]);
 assert.ok(preserved.score>stagnant.score);
 assert.equal(preserved.terms.economy,0);
 const prospect={id:'region',kind:'region',evidence:base,prospect:{completePocket:true,bonus:2,returns:{delay:0,upkeepPerRound:.2,horizons:[{rounds:6,net:5}]}}};
 const forgone=score(productive,[hold,prospect]);
 assert.equal(forgone.terms.security,preserved.terms.security);
 assert.ok(forgone.terms.context<0);
 assert.ok(forgone.score<preserved.score);
});
