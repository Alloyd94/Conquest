import test from 'node:test';
import assert from 'node:assert/strict';
import {expedition,seeded} from './lifecycle-fixture.mjs';
import {multiplayer} from './multifaction-fixture.mjs';
import {runCampaign,successiveTurn,deployTurn,snapshot} from './successive-turns.mjs';
import {beginFortify,endTurn,validateState} from '../js/engine.js';
const f=()=>expedition({army:40});
const opts={seed:17,executionSeed:1017,maxTurns:12};
function strip(r){return JSON.parse(JSON.stringify(r,(k,v)=>k==='ms'?undefined:v));}
test('independent deployment spends exact income on owned territory, leaves settled attack state',()=>{const {map,state}=f();beginFortify(state);endTurn(map,state,seeded(17));const amount=state.reinforcements,actor=state.turn,b=snapshot(map,state);const r=deployTurn(map,state);assert.equal(r.amount,amount);assert.equal(state.territories[r.target].owner,actor);assert.equal(state.reinforcements,0);assert.equal(state.phase,'attack');assert.equal(snapshot(map,state)[actor].troops-b[actor].troops,amount);});
test('successive turns reach actual engine victory or bounded stop, no phase stalls',()=>{const {map,state}=f();const r=runCampaign(map,state,opts);assert.equal(r.stop,'victory');assert.equal(state.phase,'finished');assert.equal(state.winner,r.winner);assert.equal(r.final[r.winner].territories,map.territories.length);validateState(map,state);});
test('all actual troop changes are explained by deployment and combat',()=>{const {map,state}=f();const r=runCampaign(map,state,opts);for(const x of r.records){const total=a=>a.reduce((n,v)=>n+v.troops,0);assert.equal(total(x.after),total(x.before)+(x.deployment?.amount??0)-x.loss-x.kills);assert.equal(x.after[x.actor].territories-x.before[x.actor].territories,x.captures.length);}});
test('seeded campaign replay reproduces decisions and final state',()=>{const a=f(),b=f();assert.deepEqual(strip(runCampaign(a.map,a.state,opts)),strip(runCampaign(b.map,b.state,opts)));assert.deepEqual(a.state,b.state);});
test('terminal temporal nondecision is explicitly tracked and can legally execute fallback',()=>{const a=f(),r=runCampaign(a.map,a.state,opts);assert.ok(r.records.some(x=>x.originalStatus==='unresolved'&&x.fallback==='own-turn-ranking'));assert.ok(r.records.every(x=>x.originalStatus==='executed'||x.fallback));});
test('same baseline drives all three factions in order on evolving board',()=>{const {ctx}=multiplayer({bonus:4}),s=structuredClone(ctx.before);const r=runCampaign(ctx.map,s,{...opts,maxTurns:6});assert.deepEqual(r.records.map(x=>x.actor),[0,1,2,0,1,2]);assert.equal(r.stop,'turn-limit');assert.deepEqual(r.records[1].before,r.records[0].after);validateState(ctx.map,s);});
test('mobilization intention is recorded on reserve position',()=>{const {map,state}=expedition({army:8});state.territories.home.troops=40;const r=successiveTurn(map,state,{seed:17,rng:seeded(1017)});assert.equal(r.action,'mobilize');assert.ok(r.pendingPreparation.path.length);assert.equal(state.turn,1);});
test('cards-enabled state rejected without mutation',()=>{const {map,state}=expedition({cards:true});const before=structuredClone(state);assert.throws(()=>successiveTurn(map,state,{rng:seeded(17)}),/cardless/);assert.deepEqual(state,before);});
test('explicit turn limit prevents indefinite campaign execution',()=>{const {map,state}=f();assert.throws(()=>runCampaign(map,state,{maxTurns:0}));const r=runCampaign(map,state,{...opts,maxTurns:1});assert.equal(r.records.length,1);assert.equal(r.stop,'turn-limit');});
