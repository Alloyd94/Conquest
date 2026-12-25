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
// Explicit retention controls: same geometry, variable protected income,
// threat and available army. Compare both advance and fortify.
for(const personality of PERSONALITIES){
 const cases=[];
 for(const bonus of [0,2,8])for(const side of [4,16,64])for(const gate of [16,40])for(const phase of ['attack','fortify']){
  const m=structuredClone(map);m.regions.find(r=>r.id==='H').bonus=bonus;
  const s=fixture(personality,{home:1,gate,captured:3,target:1,side,rear:1},phase);
  const total=()=>Object.values(s.territories).reduce((n,t)=>n+t.troops,0),before=total();
  aiStep(m,s,seeded(34005));validateState(m,s);
  if(total()!==before)throw Error('Troops not conserved');
  cases.push({bonus,side,gate,phase,action:compact(s.events.find(e=>e.type==='advance'||e.type==='fortify')),retained:s.territories.gate.troops,forward:s.territories.captured.troops});
 }
 console.log('PRESERVATION_AUDIT '+JSON.stringify({personality,cases}));
}
