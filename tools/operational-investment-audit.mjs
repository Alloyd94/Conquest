import {createGame,validateState,PERSONALITIES} from '../js/engine.js';
import {aiStep} from '../js/ai.js';
import {seeded} from './simulation.mjs';
// Primary army faces an already affordable attack. Secondary gate competes
// for the same finite reinforcement budget. Isolated leaf is a negative control.
for(const personality of PERSONALITIES){
 const cases=[];
 for(const corridor of [false,true])for(const primary of [8,12,20,40])for(const threat of [2,12])for(const bonus of [0,4])for(const budget of [3,10])for(const seed of [34201,34202,34203]){
  const map={id:'operational-investment',schemaVersion:1,territories:[
   {id:'home',region:'H'},{id:'gate',region:'H'},{id:'army',region:'A'},{id:'target',region:'T'},{id:'rear',region:'R'},{id:'deep',region:'D'},{id:'end',region:'E'},{id:'side',region:'S'}],
   regions:[{id:'H',bonus},{id:'A',bonus:0},{id:'T',bonus:0},{id:'R',bonus:0},{id:'D',bonus:0},{id:'E',bonus:0},{id:'S',bonus:0}],
   edges:[['home','gate'],['gate','army'],['gate','side'],['army','target'],['rear','deep'],['deep','end'],corridor?['target','rear']:['side','rear']]};
  const s=createGame(map,{factions:[{type:'ai',personality},{type:'ai',personality:'Balanced'},{type:'ai',personality:'Balanced'}],startingTroops:35,cards:false});
  for(const t of map.territories)s.territories[t.id]={owner:['home','gate','army'].includes(t.id)?0:t.id==='side'?2:1,troops:({home:1,gate:4,army:primary,target:3,rear:3,deep:2,end:2,side:threat})[t.id]};
  Object.assign(s,{phase:'reinforce',turn:0,round:9,turnStarted:true,reinforcements:budget,aiTurn:{player:0,round:9,rolls:0,cardChecked:true,objectiveChecked:true,commitmentChecked:true,investments:[]}});
  const rng=seeded(seed);let steps=0;
  const total=()=>Object.values(s.territories).reduce((n,t)=>n+t.troops,0);
  const before=total();
  while(s.phase==='reinforce'&&steps++<100){aiStep(map,s,rng);validateState(map,s);}
  if(s.phase==='reinforce'||total()!==before+budget)throw Error('Invalid deployment');
  const deploy=s.events.filter(e=>e.type==='deploy'),armyDeploy=deploy.filter(e=>e.territory==='army').reduce((n,e)=>n+e.value,0),gateDeploy=deploy.filter(e=>e.territory==='gate').reduce((n,e)=>n+e.value,0);
  while(s.turn===0&&s.phase!=='finished'&&steps++<1000){aiStep(map,s,rng);validateState(map,s);}
  if(steps>=1000)throw Error('Turn limit');
  const firstEnd=s.events.length;
  const battles=s.events.filter(e=>e.type==='battle'&&e.player===0);
  while(s.turn!==0&&s.phase!=='finished'&&steps++<2000){aiStep(map,s,rng);validateState(map,s);}
  if(steps>=2000)throw Error('Opponent turn limit');
  cases.push({corridor,primary,threat,bonus,budget,seed,armyDeploy,gateDeploy,caps:battles.filter(e=>e.captured).length,routeCaps:battles.filter(e=>e.captured&&['target','rear','deep','end'].includes(e.to)).length,loss:battles.reduce((n,e)=>n+e.attackerLoss,0),sideRemoved:battles.some(e=>e.captured&&e.to==='side'),homeSafe:s.territories.home.owner===0,gateSafe:s.territories.gate.owner===0,alive:Object.values(s.territories).some(t=>t.owner===0)});
 }
 console.log('OPERATIONAL_AUDIT '+JSON.stringify({personality,cases}));
}
