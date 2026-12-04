import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,validateState,PERSONALITIES} from '../js/engine.js';
import {aiStep} from '../js/ai.js';
import {adjacency} from '../js/combat.js';
import {PROFILES} from '../js/personalities.js';
import {chooseAdvance,chooseFortification} from '../js/movement-planner.js';
import {currentInvestments,positionedInvestments,inheritPurpose} from '../js/operational-intent.js';
const map={id:'movement-fixture',schemaVersion:1,territories:[{id:'home',region:'H'},{id:'gate',region:'G'},{id:'captured',region:'R'},{id:'target',region:'R'},{id:'side',region:'S'}],regions:[{id:'H',bonus:2},{id:'G',bonus:0},{id:'R',bonus:2},{id:'S',bonus:0}],edges:[['home','gate'],['gate','captured'],['captured','target'],['gate','side']]};
function fixture(personality='Economist',stacks={}){
 const s=createGame(map,{factions:[{type:'ai',personality},{type:'ai',personality:'Balanced'},{type:'ai',personality:'Balanced'}],startingTroops:35,cards:false});
 for(const x of map.territories)s.territories[x.id]={owner:['home','gate','captured'].includes(x.id)?0:x.id==='side'?2:1,troops:stacks[x.id]??({home:1,gate:15,captured:3,target:2,side:1}[x.id])};
 Object.assign(s,{phase:'attack',round:9,turnStarted:true,reinforcements:0,pendingAdvance:{from:'gate',to:'captured'},aiTurn:{player:0,round:9,rolls:1,cardChecked:true,investments:[{id:'region:R:gate>captured',kind:'region',source:'gate',region:'R',target:'captured',spent:5}]}});
 return s;
}
function ctx(s,reserve=()=>1){
 const adj=adjacency(map),t=s.territories,p=0,land=Object.keys(t).filter(i=>t[i].owner===p),byId=Object.fromEntries(map.territories.map(x=>[x.id,x]));
 return {p,t,adj,land,byId,w:PROFILES[s.players[0].personality],reserve,enemies:i=>adj[i].filter(j=>t[j].owner!==p)};
}
test('purpose inheritance preserves original expenditure without duplicate records',()=>{
 const s=fixture();assert.deepEqual(inheritPurpose(s,'gate','captured'),['region:R:gate>captured']);
 inheritPurpose(s,'gate','captured');
 assert.equal(currentInvestments(s).length,1);assert.equal(positionedInvestments(s).length,2);
 assert.equal(positionedInvestments(s).reduce((n,r)=>n+r.spent,0),5);
 assert.equal(positionedInvestments(s).find(r=>r.inherited).source,'captured');
 assert.deepEqual(positionedInvestments(JSON.parse(JSON.stringify(s))),positionedInvestments(s));
});
test('completed local capture purpose is not inherited',()=>{
 const s=fixture();s.aiTurn.investments=[{id:'capture:gate>captured',kind:'capture',source:'gate',target:'captured',spent:5}];
 assert.deepEqual(inheritPurpose(s,'gate','captured'),[]);
});
test('advance is deterministic, read-only, bounded and protects an economic gateway',()=>{
 const s=fixture('Architect',{side:14}),c=ctx(s),before=JSON.stringify(s),m=chooseAdvance(map,s,c);
 assert.deepEqual(m,chooseAdvance(map,s,c));assert.equal(JSON.stringify(s),before);
 assert.ok(m.n>=0&&m.n<=2);
});
test('live advance conserves troops and inherits regional purpose for every personality',()=>{
 for(const personality of PERSONALITIES){
  const s=fixture(personality),total=()=>Object.values(s.territories).reduce((n,t)=>n+t.troops,0),before=total();
  assert.ok(aiStep(map,s,()=>.5));validateState(map,s);
  assert.equal(s.pendingAdvance,null);assert.equal(total(),before);
  assert.ok(s.events.at(-1).movement.inherited.includes('region:R:gate>captured'));
 }
});
test('fortification transfers available interior troops to a useful frontier',()=>{
 const s=fixture('Economist',{home:20,gate:1,captured:1,target:8,side:1});s.phase='fortify';s.pendingAdvance=null;
 const c=ctx(s),before=JSON.stringify(s),m=chooseFortification(map,s,c);
 assert.ok(m);assert.equal(m.a,'home');assert.ok(m.n>0&&m.n<20);assert.ok(m.score>0);assert.equal(JSON.stringify(s),before);
});
test('fortification can decline when no surplus is available',()=>{
 const s=fixture('Architect',{home:1,gate:1,captured:1});s.phase='fortify';s.pendingAdvance=null;
 assert.equal(chooseFortification(map,s,ctx(s)),null);
});
