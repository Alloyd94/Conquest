import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,claim,deployInitial,startTurn,deploy,beginAttack,beginFortify,returnToAttack,endTurn,validateState} from '../js/engine.js';
import {attack,advanceTroops,fortify,connected} from '../js/combat.js';
const map={schemaVersion:1,id:'test',regions:[{id:'a',bonus:2},{id:'b',bonus:2}],territories:['a','b','c','d'].map((id,i)=>({id,region:i<2?'a':'b'})),edges:[['a','b'],['b','c'],['c','d']]};
function game(n=2){const s=createGame(map,{factions:Array.from({length:n},()=>({type:'human'})),startingTroops:4});for(const t of map.territories)claim(s,t.id);while(s.phase==='deployment')deployInitial(s,Object.keys(s.territories).find(k=>s.territories[k].owner===s.turn));return s;}
function ready(s){startTurn(map,s);deploy(s,Object.keys(s.territories).find(k=>s.territories[k].owner===s.turn),s.reinforcements);beginAttack(s);}
function draws(...values){let i=0;return()=>values[i++%values.length];}
test('income once, no premature attack, ties defend',()=>{const s=game();startTurn(map,s);assert.throws(()=>startTurn(map,s));assert.throws(()=>beginAttack(s));deploy(s,'a',s.reinforcements);beginAttack(s);const before=s.territories.a.troops;const r=attack(map,s,'a','b',{dice:1,rng:()=>0});assert.equal(r.attackerLoss,1);assert.equal(s.territories.a.troops,before-1);validateState(map,s);});
test('capture, required advance, card once, fortification ends turn',()=>{const s=game();ready(s);s.territories.b.troops=1;const r=attack(map,s,'a','b',{rng:draws(.99,.99,.99,0)});assert.equal(r.captured,true);assert.equal(s.territories.b.owner,0);assert.equal(s.territories.b.troops,3);assert.throws(()=>beginFortify(s));advanceTroops(s,1);assert.ok(connected(map,s,'a','c'));beginFortify(s);fortify(map,s,'b','c',1,()=>0);assert.equal(s.turn,1);assert.deepEqual(s.players[0].hand,['circle']);assert.equal(s.phase,'reinforce');assert.equal(s.turnStarted,true);validateState(map,s);});
test('elimination skips faction, round advances across original first slot',()=>{const s=game(3);ready(s);s.territories.b.troops=1;s.players[1].hand=['square'];attack(map,s,'a','b',{rng:draws(.99,.99,.99,0)});assert.deepEqual(s.players[0].hand,['square']);if(s.pendingAdvance)advanceTroops(s,0);beginFortify(s);endTurn(map,s,()=>0);assert.equal(s.turn,2);deploy(s,'c',s.reinforcements);beginAttack(s);beginFortify(s);endTurn(map,s);assert.equal(s.turn,0);assert.equal(s.round,2);});
test('blitz terminates and victory works for any faction',()=>{const s=game();s.territories={a:{owner:1,troops:20},b:{owner:0,troops:1},c:{owner:1,troops:1},d:{owner:1,troops:1}};s.turn=1;s.phase='attack';const r=attack(map,s,'a','b',{blitz:true,rng:draws(.99,.99,.99,0)});assert.equal(r.captured,true);assert.equal(s.winner,1);assert.equal(s.phase,'finished');validateState(map,s);});

test('return from fortify preserves turn, capture flag, cards and troops without awarding income',()=>{
 const s=game();ready(s);s.territories.b.troops=1;
 attack(map,s,'a','b',{rng:draws(.99,.99,.99,0)});
 if(s.pendingAdvance)advanceTroops(s,0);
 beginFortify(s);
 const before=JSON.parse(JSON.stringify(s));
 returnToAttack(s);assert.deepEqual(s,{...before,phase:'attack'});
 assert.throws(()=>returnToAttack(s));assert.throws(()=>startTurn(map,s));
 beginFortify(s);returnToAttack(s);beginFortify(s);
 fortify(map,s,'b','c',1,()=>0);
 assert.equal(s.turn,1);assert.equal(s.phase,'reinforce');assert.throws(()=>returnToAttack(s));
 assert.equal(s.players[0].hand.length,1);assert.equal(s.events.filter(e=>e.type==='fortify').length,1);
});
test('return to attack after skipping fortify is rejected',()=>{const s=game();ready(s);beginFortify(s);endTurn(map,s);assert.throws(()=>returnToAttack(s));});
