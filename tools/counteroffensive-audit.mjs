import {createGame,validateState,PERSONALITIES} from '../js/engine.js';
import {aiStep} from '../js/ai.js';
import {seeded} from './simulation.mjs';

// Synthetic connected board: gate--captured--target--rear--rival;
// gate--home and gate--side. No historic replay or proposed policy.
const map={id:'allocation-audit',schemaVersion:1,
 territories:[{id:'home',region:'H'},{id:'gate',region:'G'},{id:'captured',region:'G'},{id:'target',region:'R'},{id:'rear',region:'R'},{id:'rival',region:'X'},{id:'side',region:'S'}],
 regions:[{id:'H',bonus:2},{id:'G',bonus:0},{id:'R',bonus:4},{id:'X',bonus:0},{id:'S',bonus:0}],
 edges:[['home','gate'],['gate','captured'],['captured','target'],['target','rear'],['rear','rival'],['gate','side']]};
function fixture(personality,stacks,phase,budget=0){
 const s=createGame(map,{factions:[{type:'ai',personality},{type:'ai',personality:'Balanced'},{type:'ai',personality:'Balanced'}],startingTroops:35,cards:false});
 for(const t of map.territories)s.territories[t.id]={owner:['home','gate','captured'].includes(t.id)?0:t.id==='side'||t.id==='rival'?2:1,troops:stacks[t.id]??1};
 Object.assign(s,{phase,turn:0,round:9,turnStarted:true,reinforcements:budget,pendingAdvance:phase==='attack'?{from:'gate',to:'captured'}:null,
 aiTurn:{player:0,round:9,rolls:1,cardChecked:true,objectiveChecked:true,commitmentChecked:true,investments:[]}});
 return s;
}
const compact=e=>e&&({type:e.type,from:e.from,to:e.to,territory:e.territory,value:e.value,kind:e.investment?.kind,target:e.investment?.target,need:e.investment?.need,score:e.movement?.score,mode:e.intent?.mode});
// Observe actual intervening AI turns, not assumed enemy inactivity.
for(const personality of PERSONALITIES){
 const cases=[];
 for(const bonus of [0,2,8])for(const side of [15,60])for(const gate of [15,21,40])for(const seed of [34010,34011,34012]){
  const m=structuredClone(map);m.regions.find(r=>r.id==='H').bonus=bonus;
  const s=fixture(personality,{home:1,gate,captured:3,target:1,side,rear:1},'attack');
  const rng=seeded(seed);let steps=0;
  const run=condition=>{while(s.phase!=='finished'&&condition()&&steps++<2000){aiStep(m,s,rng);validateState(m,s);}if(steps>=2000)throw Error('Action limit');};
  run(()=>s.turn===0);
  const firstEnd=s.events.length,retained=s.territories.gate.owner===0?s.territories.gate.troops:0;
  run(()=>s.turn!==0);
  const returnIndex=s.events.length,returned=s.phase!=='finished'&&s.turn===0;
  const homeSafe=s.territories.home.owner===0,gateSafe=s.territories.gate.owner===0;
  const threatAtReturn=s.territories.side.owner===0?0:s.territories.side.troops;
  const gateAtReturn=gateSafe?s.territories.gate.troops:0;
  if(returned)run(()=>s.turn===0);
  const ownEvents=s.events.slice(returnIndex).filter(e=>e.player===0);
  const first=s.events.slice(0,firstEnd).filter(e=>e.player===0);
  cases.push({bonus,side,gate,seed,retained,returned,homeSafe,gateSafe,threatAtReturn,gateAtReturn,
   firstRemoved:first.some(e=>e.type==='battle'&&e.captured&&e.to==='side'),
   counterRemoved:ownEvents.some(e=>e.type==='battle'&&e.captured&&e.to==='side'),
   counterAttempts:ownEvents.filter(e=>e.type==='battle'&&e.to==='side').length,
   counterDeploy:ownEvents.filter(e=>e.type==='deploy'&&e.territory==='gate').reduce((n,e)=>n+e.value,0),
   ownCaps:s.events.filter(e=>e.player===0&&e.type==='battle'&&e.captured).length,
   ownLoss:s.events.filter(e=>e.player===0&&e.type==='battle').reduce((n,e)=>n+e.attackerLoss,0),
   homeFinal:s.territories.home.owner===0,sideFinal:s.territories.side.owner===0,
   gateLostDuring:s.events.slice(firstEnd,returnIndex).some(e=>e.type==='battle'&&e.captured&&e.to==='gate'&&e.defender===0)});
 }
 console.log('COUNTER_AUDIT '+JSON.stringify({personality,cases}));
}
