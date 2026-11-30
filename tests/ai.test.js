import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGame,validateState} from '../js/engine.js';
import {aiStep,simulate,PROFILES} from '../js/ai.js';
const load=id=>JSON.parse(readFileSync(new URL('../maps/'+id+'.json',import.meta.url)));
function seeded(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
for(const [id,n] of [['six-realms',3],['crown-isles',5],['crown-isles',12]])test('AI campaign progresses: '+id+' / '+n,()=>{
 const map=load(id),types=Object.keys(PROFILES),s=createGame(map,{factions:Array.from({length:n},(_,i)=>({type:'ai',personality:types[i%types.length]})),startingTroops:36,first:n-1});
 const result=simulate(map,s,{maxRounds:35,maxActions:50000,rng:seeded(123+n)});
 assert.ok(result.actions>0);assert.ok(s.round>=2||result.finished);assert.notEqual(result.stop,'action-limit');validateState(map,s);
 assert.ok(s.events.some(e=>e.type==='battle'));assert.ok(s.players.every(p=>p.hand.length<=5));
 assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
});
test('AI stops on a human turn',()=>{const map=load('six-realms'),s=createGame(map,{factions:[{type:'human'},{type:'ai',personality:'Economist'}],startingTroops:36});assert.equal(aiStep(map,s),false);});
