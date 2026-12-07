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
for(const personality of PERSONALITIES){
 const movement=[],reinforcement=[],fortification=[],controls=[];
 for(const side of [1,12])for(const gate of [8,16,32,64])for(const target of [1,6]){
  const s=fixture(personality,{gate,captured:3,target,side,rear:1},'attack'),rng=seeded(34001);
  aiStep(map,s,rng);validateState(map,s);
  const advance=compact(s.events.at(-1)),distribution=[s.territories.gate.troops,s.territories.captured.troops];
  const before=s.events.length;aiStep(map,s,rng);validateState(map,s);
  movement.push({gate,target,side,optional:gate-1,advance,distribution,next:s.events.length>before?compact(s.events.at(-1)):s.phase});
 }
 for(const target of [4,12,24])for(const captured of [8,20,40])for(const budget of [3,12]){
  const s=fixture(personality,{gate:2,captured,target,side:2},'reinforce',budget),rng=seeded(34002);
  let steps=0;while(s.phase==='reinforce'&&steps++<100){aiStep(map,s,rng);validateState(map,s);}
  if(s.phase==='reinforce')throw Error('reinforcement limit');
  const deployments=s.events.filter(e=>e.type==='deploy').map(compact),before=s.events.length;
  aiStep(map,s,rng);validateState(map,s);
  reinforcement.push({target,captured,budget,deployments,next:s.events.length>before?compact(s.events.at(-1)):s.phase});
 }
 for(const home of [8,32,64])for(const target of [1,12]){
  const s=fixture(personality,{home,gate:2,captured:5,target,side:1},'fortify'),rng=seeded(34003);
  const before=s.events.length;aiStep(map,s,rng);validateState(map,s);
  fortification.push({home,target,move:s.events.slice(before).filter(e=>e.type==='fortify').map(compact)});
 }
 // Same state, compare an enemy corridor with an isolated enemy leaf.
 for(const corridor of [false,true])for(const side of [1,30]){
  const m=structuredClone(map);
  if(!corridor){m.edges=m.edges.filter(e=>!(e.includes('target')&&e.includes('rear')));m.edges.push(['side','rear']);}
  const s=fixture(personality,{home:64,gate:32,captured:3,target:1,side,rear:1},'attack');
  // Gate protects home; strong side is negative control for draining it.
  const before=Object.values(s.territories).reduce((n,t)=>n+t.troops,0);
  aiStep(m,s,seeded(34004));validateState(m,s);
  if(Object.values(s.territories).reduce((n,t)=>n+t.troops,0)!==before)throw Error('Troops not conserved');
  controls.push({corridor,side,advance:compact(s.events.at(-1)),gate:s.territories.gate.troops,captured:s.territories.captured.troops});
 }
 console.log('ALLOCATION_AUDIT '+JSON.stringify({personality,movement,reinforcement,fortification,controls}));
}
