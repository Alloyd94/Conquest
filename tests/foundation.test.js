import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateMap} from '../js/maps.js';
import {createGame,claim,deployInitial,income} from '../js/engine.js';
import {cardValue,bestSet,exchange,earnCard,inheritCards} from '../js/cards.js';
const load=id=>JSON.parse(readFileSync(new URL('../maps/'+id+'.json',import.meta.url)));
for(const [id,size] of [['six-realms',30],['crown-isles',63]])test(id+' map and draft with 2–12 factions',()=>{
 const map=load(id);assert.equal(map.territories.length,size);validateMap(map);
 for(let n=2;n<=12;n++){
 const s=createGame(map,{factions:Array.from({length:n},()=>({type:'ai',personality:'Economist'})),startingTroops:36,first:n-1});
 for(const t of map.territories)claim(s,t.id);
 while(s.phase==='deployment')deployInitial(s,map.territories.find(t=>s.territories[t.id].owner===s.turn).id);
 assert.equal(s.phase,'reinforce');assert.equal(s.turn,n-1);
 for(const p of s.players){assert.equal(Object.values(s.territories).filter(t=>t.owner===p.id).reduce((a,t)=>a+t.troops,0),36);assert.ok(income(map,s,p.id)>=3);}
 assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
 }
});
test('card values, cap and exchange limit',()=>{
 assert.equal(cardValue(['circle','circle'],[0,1]),4);assert.equal(cardValue(['square','square','square'],[0,1,2]),8);
 assert.equal(bestSet(['circle','circle','square','triangle']).value,12);
 const s=createGame(load('six-realms'),{factions:[{type:'human'},{type:'human'}],startingTroops:36});
 s.phase='reinforce';s.players[0].hand=['circle','square','triangle','circle','circle'];s.captured=true;
 assert.equal(earnCard(s),null);assert.equal(exchange(s,[0,1,2]),12);assert.throws(()=>exchange(s,[0,1]));
 s.players[1].hand=['square','square','square','square'];assert.equal(inheritCards(s,0,1),3);assert.equal(s.players[0].hand.length,5);assert.equal(s.players[1].hand.length,0);
});
