import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {defensiveInvestment} from '../js/investment.js';
import {adjacency} from '../js/combat.js';
const map=JSON.parse(readFileSync(new URL('../maps/world-classic.json',import.meta.url)));
function fixture(){
 const land=['central-america','venezuela','peru'];
 const t=Object.fromEntries(map.territories.map(x=>[x.id,{owner:land.includes(x.id)?0:1,troops:1}]));
 t['central-america'].troops=22;t['western-us'].troops=33;t.peru.troops=4;t.argentina.troops=4;t.brazil.troops=4;
 const adj=adjacency(map),byId=Object.fromEntries(map.territories.map(x=>[x.id,x]));
 const regions=map.regions.map(r=>({...r,ids:map.territories.filter(x=>x.region===r.id).map(x=>x.id)}));
 const state={territories:t,round:9,players:[{personality:'Architect'}],events:[],checkpoints:Array.from({length:8},(_,i)=>({kind:'round',round:i+1,factions:[{id:0,territories:3,troops:27,baseIncome:3,regionalIncome:0},{id:1,territories:39,troops:80,baseIncome:13,regionalIncome:5}]}))};
 return {p:0,t,land,adj,byId,regions,held:{},state,objective:{id:'B',effort:1},w:{attack:1.5},reserve:i=>i==='central-america'?12:1,enemies:i=>adj[i].filter(j=>t[j].owner!==0)};
}
test('contained faction can invest fresh troops elsewhere while leaving deterrent intact',()=>{
 const c=fixture(),before=JSON.stringify(c.state);
 const p=defensiveInvestment(map,c,10);assert.ok(p);assert.notEqual(p.i,'central-america');assert.ok(p.anchor.includes('central-america'));assert.equal(p.n,4);assert.equal(p.need,6);assert.equal(JSON.stringify(c.state),before);
});
test('productive income, accumulation, disruption or insufficient history prevent special investment',()=>{
 for(const modify of [c=>c.state.checkpoints.forEach(s=>s.factions[0].regionalIncome=2),c=>c.state.checkpoints.at(-1).factions[0].troops=40,c=>c.state.events.push({type:'battle',player:0,round:8,captured:true,bonusBroken:true}),c=>c.state.checkpoints.pop()]){
 const c=fixture();modify(c);assert.equal(defensiveInvestment(map,c,10),null);}
});
test('a staging project beyond the funding window is rejected',()=>{
 const c=fixture();c.t.peru.troops=3;assert.equal(defensiveInvestment(map,c,10),null);
});
test('no affordable alternative or credible containment means ordinary deployment',()=>{
 const c=fixture();c.t['central-america'].troops=4;assert.equal(defensiveInvestment(map,c,10),null);
 const d=fixture();d.objective.id='F';assert.equal(defensiveInvestment(map,d,10),null);
});
