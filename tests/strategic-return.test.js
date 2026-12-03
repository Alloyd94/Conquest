import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {adjacency} from '../js/combat.js';
import {ownershipReturn,routeReturn,cardOpportunity} from '../tools/strategic-return.mjs';
const map=JSON.parse(readFileSync(new URL('../maps/world-classic.json',import.meta.url)));
const state={players:[{id:0,hand:['circle','triangle']},{id:1,hand:[]}],cards:true,captured:false,territories:Object.fromEntries(map.territories.map(t=>[t.id,{owner:t.id==='siam'?0:1,troops:t.id==='siam'?21:5}]))};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`);
test('card option is incremental, once per turn, and respects hand limit',()=>{
 near(cardOpportunity(['circle','triangle']),20/3);
 near(cardOpportunity([]),0);
 near(cardOpportunity(['circle','triangle'],{captured:true}),0);
 near(cardOpportunity(['circle','triangle'],{enabled:false}),0);
 near(cardOpportunity(['circle','triangle','circle','triangle','square']),0);
});
test('ownership returns use real income rules, are read-only, and do not double count a broken region',()=>{
 const before=JSON.stringify(state);
 const one=ownershipReturn(map,state,0,['indonesia']);
 const two=ownershipReturn(map,state,0,['indonesia','western-australia']);
 assert.equal(one.territories,1);assert.equal(two.territories,2);
 assert.equal(one.deniedIncome[0].delta,2);assert.equal(two.deniedIncome[0].delta,2);
 assert.equal(JSON.stringify(state),before);
 assert.throws(()=>ownershipReturn(map,state,0,['alaska']));
});
test('incomplete routes retain value; all prefix probabilities sum to one',()=>{
 const r=routeReturn(map,state,0,'siam',['indonesia','western-australia','eastern-australia']);
 near(r.none+r.outcomes.reduce((n,x)=>n+x.probability,0),1);
 assert.ok(r.outcomes[0].probability>0);assert.ok(r.outcomes[1].probability>0);
 assert.ok(r.expectedCaptures>2);assert.ok(r.outcomes[0].value.deniedIncome[0].delta>0);
 near(r.expectedImmediateCardOption,(1-r.none)*20/3);
});
test('victory is terminal and not credited with a future card',()=>{
 const s={...state,territories:Object.fromEntries(map.territories.map(t=>[t.id,{owner:t.id==='indonesia'?1:0,troops:t.id==='siam'?21:1}]))};
 const r=routeReturn(map,s,0,'siam',['indonesia']);
 assert.ok(r.victoryProbability>.99);near(r.expectedImmediateCardOption,0);
});
