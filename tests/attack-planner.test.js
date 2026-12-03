import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,validateState,PERSONALITIES} from '../js/engine.js';
import {aiStep} from '../js/ai.js';
import {adjacency} from '../js/combat.js';
import {PROFILES} from '../js/personalities.js';
import {strategicExposure} from '../js/strategic-exposure.js';
import {projectedCapture,defenseConsequence,chooseStrategicAttack} from '../js/attack-planner.js';
const map={id:'defensive-purpose-fixture',schemaVersion:1,territories:[{id:'home',region:'H'},{id:'gate',region:'G'},{id:'target',region:'R'},{id:'far',region:'R'},{id:'side',region:'S'}],regions:[{id:'H',bonus:2},{id:'G',bonus:0},{id:'R',bonus:2},{id:'S',bonus:0}],edges:[['home','gate'],['gate','target'],['target','far'],['gate','side']]};
function fixture(personality='Architect',stacks={}){
 const s=createGame(map,{factions:[{type:'ai',personality},{type:'ai',personality:'Balanced'},{type:'ai',personality:'Balanced'}],startingTroops:35,cards:false});
 for(const x of map.territories)s.territories[x.id]={owner:x.id==='home'||x.id==='gate'?0:x.id==='side'?2:1,troops:stacks[x.id]??({home:1,gate:30,target:10,far:1,side:1}[x.id])};
 Object.assign(s,{phase:'attack',round:9,turnStarted:true,reinforcements:0,aiTurn:{player:0,round:9,rolls:0,cardChecked:true,investments:[{id:'defend:gate',kind:'defend',source:'gate',spent:5,protectedRegions:['H'],threats:['target','side']}]}});
 return s;
}
function ctx(s){
 const adj=adjacency(map),t=s.territories,p=0,byId=Object.fromEntries(map.territories.map(x=>[x.id,x])),byRegion=Object.fromEntries(map.regions.map(r=>[r.id,{...r,ids:map.territories.filter(x=>x.region===r.id).map(x=>x.id)}]));
 return {p,t,adj,byId,byRegion,w:PROFILES[s.players[0].personality],architect:s.players[0].personality==='Architect'};
}
function evaluate(s){
 const c=ctx(s),projection=projectedCapture(map,s,c,'gate','target');
 return defenseConsequence(strategicExposure(map,s,0),strategicExposure(map,projection.next,0),s.aiTurn.investments,'gate','target');
}
test('capture projection is read-only and conserves surviving troops',()=>{
 const s=fixture(),before=JSON.stringify(s),p=projectedCapture(map,s,ctx(s),'gate','target');
 assert.equal(JSON.stringify(s),before);assert.equal(p.sourceTroops+p.targetTroops+p.loss,30);
 assert.ok(p.sourceTroops>=1&&p.targetTroops>=3);
});
test('defensive army can remove a threat and improve security',()=>{
 const s=fixture();const d=evaluate(s);
 assert.equal(d.dangerous,false);assert.equal(d.offensiveDefense,true);assert.ok(d.relief>0);
 const plan=chooseStrategicAttack(map,s,ctx(s),[{i:'gate',j:'target',v:2}]);
 assert.equal(plan?.decision.mode,'offensive-defense');
});
test('projected danger remains evidence but cannot veto a high-value attack',()=>{
 const s=fixture('Architect',{far:50});
 assert.equal(evaluate(s).dangerous,true);
 const plan=chooseStrategicAttack(map,s,ctx(s),[{i:'gate',j:'target',v:20}]);
 assert.ok(plan);assert.equal(plan.decision.defense.dangerous,true);
 assert.equal(chooseStrategicAttack(map,s,ctx(s),[{i:'gate',j:'target',v:-20}]),null);
});
test('independent threat can make abandoning the source unsafe',()=>{
 const s=fixture('Architect',{side:20});
 assert.equal(evaluate(s).dangerous,true);
});
test('recorded funded purpose affects ranking without bypassing eligibility',()=>{
 const s=fixture('Economist');
 s.aiTurn.investments=[{id:'region:R:gate>target',kind:'region',source:'gate',target:'target',region:'R',spent:5}];
 const p=chooseStrategicAttack(map,s,ctx(s),[{i:'gate',j:'target',v:2}]);
 assert.ok(p);assert.ok(p.decision.intent.includes('region:R:gate>target'));assert.ok(p.decision.purpose>0);
 assert.equal(chooseStrategicAttack(map,s,ctx(s),[]),null);
});
test('live attack decisions produce legal rolls and serializable diagnostic evidence',()=>{
 for(const personality of PERSONALITIES){
  const s=fixture(personality);const before=s.events.length;
  assert.ok(aiStep(map,s,()=>.5));validateState(map,s);
  const battle=s.events.slice(before).find(e=>e.type==='battle');
  if(battle){assert.ok(battle.intent);assert.equal(battle.rolls,1);assert.deepEqual(JSON.parse(JSON.stringify(s)),s);}
  else assert.equal(s.phase,'fortify');
 }
});

test('overwhelming surplus can attack despite projected independent exposure',()=>{
 const s=fixture('Architect',{gate:2000,target:100,side:400});
 const before=JSON.stringify(s);
 assert.equal(evaluate(s).dangerous,true);
 const plan=chooseStrategicAttack(map,s,ctx(s),[{i:'gate',j:'target',v:20}]);
 assert.ok(plan);assert.equal(JSON.stringify(s),before);
});

test('Balanced can spend a small fraction of a large stack without abandoning a reserve',()=>{
 const s=fixture('Balanced',{gate:2000,target:100,side:400,far:80});
 const before=s.events.length;
 assert.ok(aiStep(map,s,()=>.5));
 validateState(map,s);
 const battle=s.events.slice(before).find(e=>e.type==='battle');
 assert.equal(battle?.from,'gate');
 assert.equal(battle?.to,'target');
 assert.ok(battle.intent.sourceTroops>=240);
});

test('large absolute army size does not bypass normal attack readiness at parity',()=>{
 const s=fixture('Balanced',{gate:2000,target:2000,side:2000,far:1});
 assert.ok(aiStep(map,s,()=>.5));
 validateState(map,s);
 assert.equal(s.phase,'fortify');
 assert.ok(!s.events.some(e=>e.type==='battle'));
});
