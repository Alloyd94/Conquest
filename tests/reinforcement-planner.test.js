import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGame,validateState,PERSONALITIES} from '../js/engine.js';
import {aiStep} from '../js/ai.js';
import {validateLoadedState} from '../js/save-validation.js';
import {adjacency} from '../js/combat.js';
import {reinforcementPlan} from '../js/reinforcement-planner.js';
import {currentInvestments,fundedObjectives,overlapFor,recordInvestment} from '../js/operational-intent.js';
import {PROFILES} from '../js/personalities.js';
const world=JSON.parse(readFileSync(new URL('../maps/world-classic.json',import.meta.url)));
function fixture(map,own,stacks,personality='Economist',budget=3){
 const s=createGame(map,{factions:[{type:'ai',personality},{type:'ai',personality:'Balanced'}],startingTroops:Math.max(35,Math.ceil(map.territories.length/2)),cards:false});
 for(const t of map.territories)s.territories[t.id]={owner:own.includes(t.id)?0:1,troops:stacks[t.id]??1};
 Object.assign(s,{phase:'reinforce',round:9,turnStarted:true,reinforcements:budget});
 return s;
}
function context(map,s,reserve=()=>1){
 const p=s.turn,t=s.territories,adj=adjacency(map),land=Object.keys(t).filter(i=>t[i].owner===p),byId=Object.fromEntries(map.territories.map(x=>[x.id,x]));
 return {p,t,land,byId,held:Object.fromEntries(map.regions.map(r=>[r.id,map.territories.filter(x=>x.region===r.id).every(x=>t[x.id].owner===p)?p:1])),reserve,enemies:i=>adj[i].filter(j=>t[j].owner!==p),w:PROFILES[s.players[p].personality]};
}
const mini={id:'investment-fixture',schemaVersion:1,territories:[{id:'a',region:'H'},{id:'b',region:'R'},{id:'c',region:'R'},{id:'d',region:'S'}],regions:[{id:'H',bonus:0},{id:'R',bonus:2},{id:'S',bonus:0}],edges:[['a','b'],['b','c'],['a','d']]};
test('comparison is deterministic and read-only, with an affordable incremental regional investment',()=>{
 const s=fixture(mini,['a'],{a:3,b:1,c:1,d:1},'Economist',3),c=context(mini,s);
 const before=JSON.stringify(s),plan=reinforcementPlan(mini,s,c);
 assert.equal(plan.i,'a');assert.ok(plan.n>=1&&plan.n<=3);
 assert.deepEqual(plan,reinforcementPlan(mini,s,c));assert.equal(JSON.stringify(s),before);
 assert.equal(plan.kind,'region');
});
test('already funded regional operation does not demand additional marginal investment',()=>{
 const s=fixture(mini,['a'],{a:30,b:1,c:1,d:1},'Economist',3);
 const plan=reinforcementPlan(mini,s,context(mini,s));
 assert.equal(plan.kind,'preserve');assert.equal(plan.n,3);
});
test('productive fortress directs reinforcement to its defended gateway',()=>{
 const own=world.territories.filter(t=>t.region==='F').map(t=>t.id).concat('siam');
 const s=fixture(world,own,{siam:22,india:33},'Architect',5);
 const plan=reinforcementPlan(world,s,context(world,s,i=>i==='siam'?30:1));
 assert.equal(plan.i,'siam');assert.equal(plan.kind,'defend');assert.equal(plan.n,5);
});
test('live reinforcement uses the planner and conserves budget for every personality',()=>{
 for(const personality of PERSONALITIES){
  const s=fixture(world,['central-america','venezuela','peru'],{'central-america':12,'western-us':15,peru:8,brazil:4,argentina:3},personality,7);
  const total=()=>Object.values(s.territories).reduce((a,b)=>a+b.troops,0);
  const before=total();let steps=0;
  while(s.phase==='reinforce'){assert.ok(aiStep(world,s,()=>.5));validateState(world,s);assert.ok(++steps<=9);}
  assert.equal(s.phase,'attack');assert.equal(s.reinforcements,0);assert.equal(total(),before+7);
  const events=s.events.filter(e=>e.type==='deploy');
  assert.equal(events.reduce((n,e)=>n+e.value,0),7);
  assert.ok(events.every(e=>e.investment&&Number.isFinite(e.investment.priority)&&s.territories[e.territory].owner===0));
  const loaded=JSON.parse(JSON.stringify(s));assert.deepEqual(loaded,s);validateLoadedState(world,loaded);
 }
});
test('setup and human turns cannot enter reinforcement planner',()=>{
 const s=fixture(mini,['a'],{a:3},'Economist',3);
 s.phase='deployment';assert.equal(reinforcementPlan(mini,s,context(mini,s)),null);
 s.phase='reinforce';s.players[0].type='human';assert.equal(aiStep(mini,s,()=>.5),false);
});

test('funded regional prospects suppress duplicate economic investment without banning independent local attacks',()=>{
 const full={id:'region:R:a>b',from:'a',to:'b',score:2,prospect:{region:'R',completePocket:true,missing:['b','c']}};
 const duplicate={...full,from:'d',to:'c'};
 const funded=fundedObjectives([full,duplicate],e=>e.from==='a'?0:5);
 assert.deepEqual(overlapFor(duplicate,funded,.1),{duplicateRegion:true,coveredTarget:true});
 assert.deepEqual(overlapFor({from:'d',to:'c'},funded,.1),{duplicateRegion:false,coveredTarget:true});
 assert.deepEqual(overlapFor({from:'d',to:'x'},funded,.1),{duplicateRegion:false,coveredTarget:false});
 assert.equal(overlapFor(duplicate,funded,3).duplicateRegion,false);
});
test('ledger preserves purpose and totals across deployment actions and save roundtrip',()=>{
 const s=fixture(world,['central-america','venezuela','peru'],{'central-america':12,'western-us':15,peru:8,brazil:4,argentina:3},'Economist',11);
 let steps=0;
 while(s.phase==='reinforce'){assert.ok(aiStep(world,s,()=>.5));assert.ok(++steps<=13);}
 const records=currentInvestments(s);
 assert.ok(records.length>0);assert.equal(records.reduce((n,r)=>n+r.spent,0),11);
 assert.deepEqual(currentInvestments(JSON.parse(JSON.stringify(s))),records);
 assert.ok(records.filter(r=>r.kind==='region').every(r=>r.region&&r.target));
 assert.ok(records.filter(r=>r.kind==='defend'||r.kind==='preserve').every(r=>Array.isArray(r.protectedRegions)&&Array.isArray(r.threats)));
 assert.equal(currentInvestments({...s,round:s.round+1}).length,0);
 assert.equal(currentInvestments({...s,turn:1}).length,0);
});
test('larger budget does not purchase a fully funded South America objective twice',()=>{
 for(const personality of PERSONALITIES){
  const s=fixture(world,['central-america','venezuela','peru'],{'central-america':12,'western-us':15,peru:8,brazil:4,argentina:3},personality,11);
  let steps=0;
  while(s.phase==='reinforce'){assert.ok(aiStep(world,s,()=>.5));assert.ok(++steps<=13);}
  const regional=currentInvestments(s).filter(r=>r.kind==='region'&&r.region==='B');
  assert.ok(new Set(regional.map(r=>r.source)).size<=1,personality);
  assert.equal(currentInvestments(s).reduce((n,r)=>n+r.spent,0),11);
 }
});
test('defensive purpose is an asset record, not a permanent prohibition on attacking',()=>{
 const s=fixture(world,world.territories.filter(t=>t.region==='F').map(t=>t.id).concat('siam'),{siam:22,india:33},'Architect',5);
 s.aiTurn={player:0,round:s.round};
 recordInvestment(s,{id:'defend:siam',kind:'defend',i:'siam',n:5,need:8,priority:1,protectedRegions:['F'],threats:['india']});
 const [r]=currentInvestments(s);assert.deepEqual(r.protectedRegions,['F']);assert.deepEqual(r.threats,['india']);
 assert.equal(r.estimatedRemaining,3);assert.equal(r.spent,5);assert.ok(!('attackForbidden' in r));
});
