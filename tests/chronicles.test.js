import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,claim,deployInitial,startTurn,deploy,beginAttack,beginFortify,endTurn} from '../js/engine.js';
import {attack} from '../js/combat.js';
import {chronicles,expectedKills,campaignAnalytics} from '../js/chronicles.js';
const map={schemaVersion:1,id:'test',regions:[{id:'a',bonus:2},{id:'b',bonus:2}],territories:['a','b','c','d'].map((id,i)=>({id,region:i<2?'a':'b'})),edges:[['a','b'],['b','c'],['c','d']]};
function game(){const s=createGame(map,{factions:[{type:'human'},{type:'human'}],startingTroops:4});for(const t of map.territories)claim(s,t.id);while(s.phase==='deployment')deployInitial(s,Object.keys(s.territories).find(k=>s.territories[k].owner===s.turn));startTurn(map,s);return s;}
test('initial and round checkpoints remain independent of later board mutations',()=>{const s=game();assert.equal(s.checkpoints[0].round,0);assert.equal(s.checkpoints[0].factions[0].troops,4);for(let i=0;i<2;i++){deploy(s,i?'b':'a',s.reinforcements);beginAttack(s);beginFortify(s);endTurn(map,s);}assert.equal(s.checkpoints[1].round,1);assert.equal(s.checkpoints[1].factions[0].troops,7);assert.equal(s.checkpoints[0].factions[0].troops,4);assert.equal(chronicles(map,s).factions[0].baseIncome,6);});
test('dice history, ties and defensive streak',()=>{const s=game();deploy(s,'a',s.reinforcements);beginAttack(s);attack(map,s,'a','b',{dice:1,rng:()=>0});attack(map,s,'a','b',{dice:1,rng:()=>0});const r=chronicles(map,s);assert.equal(r.factions[0].attackCasualties,2);assert.equal(r.factions[1].defenseKills,2);assert.equal(r.factions[0].dice[0],2);assert.equal(r.territories.find(t=>t.id==='b').longestDefense,2);assert.equal(r.territories.find(t=>t.id==='b').longestDefenseOwner,1);assert.equal(expectedKills(1,1),15/36);});
test('final checkpoint and elimination placement',()=>{const s=game();s.territories={a:{owner:0,troops:20},b:{owner:1,troops:1},c:{owner:0,troops:1},d:{owner:0,troops:1}};s.phase='attack';let i=0;attack(map,s,'a','b',{rng:()=>[.99,.99,.99,0][i++%4]});const r=chronicles(map,s);assert.deepEqual(r.finishOrder,[0,1]);assert.equal(r.snapshots.at(-1).kind,'final');assert.equal(r.snapshots.at(-1).factions[0].territories,4);});

test('analytics count actual income, directed captures and entire consecutive battles including elimination',()=>{
 const rep={factions:[{id:0,regularIncome:10,cardIncome:4},{id:1,regularIncome:0,cardIncome:0},{id:2,regularIncome:0,cardIncome:0}],events:[
 {type:'income',player:0,round:1,base:6,regional:4},
 {type:'battle',player:0,defender:1,round:1,from:'a',to:'b',attackerLoss:2,defenderLoss:0,rolls:1},
 {type:'elimination',player:0,defender:1,round:1},
 {type:'battle',player:0,defender:1,round:1,from:'a',to:'b',attackerLoss:1,defenderLoss:3,rolls:2,captured:true},
 {type:'advance',player:0,from:'a',to:'b',value:1},
 {type:'battle',player:0,defender:2,round:1,from:'b',to:'c',attackerLoss:2,defenderLoss:1,rolls:2},
 {type:'turn-end',player:0,round:1},
 {type:'battle',player:2,defender:0,round:1,from:'c',to:'b',attackerLoss:1,defenderLoss:2,rolls:2,captured:true}]};
 const a=campaignAnalytics(rep);assert.deepEqual(a.economy.get(0),{base:6,regional:4,cards:4});assert.equal(a.rivalries.get(0).get(1),1);assert.equal(a.rivalries.get(2).get(0),1);assert.equal(a.deadliestRound.total,12);assert.equal(a.deadliestRound.captures,2);assert.equal(a.deadliestRound.engaged.size,3);assert.equal(a.deadliestBattle.total,6);assert.equal(a.deadliestBattle.rolls,3);assert.equal(a.deadliestBattle.captured,true);
});
test('analytics separates interrupted attacks, counts unsuccessful sequences and leaves absent battles unknown',()=>{
 const factions=[{id:0,regularIncome:0,cardIncome:0},{id:1,regularIncome:0,cardIncome:0}];const b={type:'battle',player:0,defender:1,round:1,from:'a',to:'b',attackerLoss:3,defenderLoss:2,rolls:3,captured:false};const a=campaignAnalytics({factions,events:[b,{type:'battle',...b,to:'c',attackerLoss:1,defenderLoss:0},b]});assert.equal(a.deadliestBattle.total,5);assert.equal(a.deadliestBattle.captured,false);assert.equal(a.deadliestRound.total,11);assert.equal(campaignAnalytics({factions,events:[]}).deadliestBattle,null);
});
