import assert from 'node:assert/strict';
import {createGame,validateState} from '../js/engine.js';
import {checkpoint} from '../js/chronicles.js';
import {lifecycleStep} from './operational-lifecycle.mjs';
import {seeded} from './execution-fixture.mjs';
export {seeded};
// Synthetic Mediterranean-style expedition: four separate enemy bonuses,
// independent threat to the origin, another threat at the forward position.
// Not the actual Europe map or a replay of a human campaign.
export function expedition({army=40,flank=true,cards=false,size=8,isolated=false}={}){
 const ids=['home','base','a','b','c','d','x','y'],defs=[1,army,6,3,2,3,12,10];
 const regions=[{id:'home',bonus:2},{id:'r1',bonus:2},{id:'r2',bonus:3},{id:'r3',bonus:2},{id:'r4',bonus:4},{id:'other',bonus:0}];
 const territories=ids.map((id,i)=>({id,region:i<2?'home':i<6?'r'+(i-1):'other'}));
 const edges=[['home','base'],['base','a'],['a','b'],['b','c'],['c','d'],['d','y'],flank?['base','x']:['y','x']];
 const units=Object.fromEntries(ids.map((id,i)=>[id,{owner:i<2?0:1,troops:defs[i]}]));
 if(isolated){territories.push({id:'isolated',region:'other'});edges.push(['y','isolated']);units.isolated={owner:0,troops:1};}
 for(let i=territories.length;i<size;i++){
  const id='f'+i,prev=i===(isolated?9:8)?'home':'f'+(i-1),r='fregion'+Math.floor(i/8);
  if(!regions.some(a=>a.id===r))regions.push({id:r,bonus:2});
  territories.push({id,region:r});edges.push([prev,id]);units[id]={owner:i%7===0?1:0,troops:1};
 }
 const map={id:'research-expedition-'+size,schemaVersion:1,economy:'diminishing-k',territories,regions,edges};
 const state=createGame(map,{factions:[{type:'ai',personality:'Balanced'},{type:'ai',personality:'Architect'}],startingTroops:Math.ceil(territories.length/2),cards});
 Object.assign(state,{phase:'attack',turn:0,round:1,turnStarted:true,reinforcements:0,territories:units});for(const p of state.players)p.pool=0;
 checkpoint(map,state,'initial',0);validateState(map,state);
 return {map,state,a:{player:0,round:1,source:'base',path:['a','b','c','d']}};
}
export function runLife(f,life,rng=seeded(17)){
 let steps=0;while(life.op.status==='active'&&steps++<2000)lifecycleStep(life,f.state,rng);
 assert.ok(steps<2000,'lifecycle terminated');return life;
}
