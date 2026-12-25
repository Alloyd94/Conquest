import test from 'node:test';
import assert from 'node:assert/strict';
import {expedition,seeded} from '../research/lifecycle-fixture.mjs';
import {committedTurn} from '../research/committed-turns.mjs';
import {aiStep} from '../js/ai.js';
import {startTurn,validateState} from '../js/engine.js';
import {validateLoadedState} from '../js/save-validation.js';
import {awarenessRequest,planAwareness,awarenessPlanKind} from '../js/awareness-iv.js';
import {createSession,matchReport,reportText} from '../js/storage.js';
function run(map,s,rng){const actor=s.turn;let n=0;while(s.winner===null&&s.turn===actor&&n++<2000){let before=s.events.length;assert.ok(aiStep(map,s,rng));validateState(map,s);validateLoadedState(map,s);assert.ok(s.events.slice(before).filter(e=>e.type==='battle').every(e=>e.rolls===1));}assert.ok(n<2000);return s;}
const board=s=>({territories:s.territories,winner:s.winner,turn:s.turn,phase:s.phase,round:s.round,reinforcements:s.reinforcements});
test('cardless stepwise adapter reproduces frozen Stage 2G.4 initial attack',()=>{
 const {map,state}=expedition({army:40});const baseline=structuredClone(state);committedTurn(map,baseline,{rng:seeded(1017),seed:148});
 state.aiMode='awareness-iv';run(map,state,seeded(1017));assert.deepEqual(board(state),board(baseline));
});
test('forecast is nonmutating, deterministic, card-blind and ignores historical logs',()=>{
 const {map,state}=expedition({army:40,cards:true});state.aiMode='awareness-iv';state.players[0].hand=['circle','triangle'];const before=structuredClone(state);const req=awarenessRequest(state,'rank');assert.equal(req.state.cards,false);assert.deepEqual(req.state.events,[]);assert.deepEqual(req.state.players[0].hand,[]);
 assert.deepEqual(planAwareness(map,req),planAwareness(map,req));assert.deepEqual(state,before);
});
test('cards remain live, deployment and individual actions survive save/reload',()=>{
 const {map,state}=expedition({army:40,cards:true});state.aiMode='awareness-iv';state.phase='reinforce';state.turnStarted=false;state.players[0].hand=['circle','triangle','square'];startTurn(map,state);
 const rng=seeded(1017);assert.ok(aiStep(map,state,rng));assert.equal(state.exchanged,true);assert.equal(state.players[0].hand.length,0);assert.equal(awarenessPlanKind(state),'deploy');
 let s=JSON.parse(JSON.stringify(state));run(map,s,rng);assert.ok(s.events.some(e=>e.type==='deploy'&&e.awarenessIV));assert.ok(s.events.some(e=>e.type==='turn-end'&&e.awarenessIV)||s.winner!==null);assert.equal(s.cards,true);
 assert.match(reportText(matchReport(map,createSession(s,'test'))),/AI strategy: awareness-iv/);
});
test('human turns and old saves are not changed by the bridge',()=>{
 const {map,state}=expedition();state.aiMode='awareness-iv';state.players[0].type='human';const before=structuredClone(state);assert.equal(aiStep(map,state),false);assert.deepEqual(state,before);
 delete state.aiMode;state.players[0].type='ai';aiStep(map,state,seeded(12));assert.equal(state.awarenessIV,undefined);
});
test('active operation resumes from serialized state, with same actual roll stream',()=>{
 const {map,state}=expedition({army:40});state.aiMode='awareness-iv';const rng=seeded(1017);aiStep(map,state,rng);const resumed=JSON.parse(JSON.stringify(state));run(map,state,seeded(551));run(map,resumed,seeded(551));assert.deepEqual(board(state),board(resumed));assert.deepEqual(state.awarenessIV,resumed.awarenessIV);
});
