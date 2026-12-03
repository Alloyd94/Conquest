import {owned,income,claim,deployInitial,startTurn,deploy,beginAttack,beginFortify,endTurn,validateState} from './engine.js';
import {adjacency,attack,advanceTroops,fortify,connected} from './combat.js';
import {bestSet,exchange} from './cards.js';

import {defensiveInvestment} from './investment.js';
import {PROFILES} from './personalities.js';
import {assessWorld,awarenessValue,preparation} from './awareness.js';
import {strategicObjective,objectiveValue,strategicPreparation} from './strategy.js';
import {commitment,committedDeployment,committedFortification} from './commitment.js';
import {urgentAttack,survivalPressure,survivalAttack} from './urgency.js';
import {disruptorPlan} from './disruptor.js';
import {frontier,architectRegion,architectDraft,architectReserve,architectAttack,architectDefense,architectOffense} from './architect.js';
export {PROFILES} from './personalities.js';
// A Strategist changes posture as the balance of power changes.
export function strategicPosture({ownPower,rivalPower,frontPressure,land,total,alive}){
 if(land<=Math.max(2,total*.09)||frontPressure>1.25)return 'recover';
 if(alive>2&&rivalPower>ownPower*1.45)return 'contain';
 if(land>=total*.42&&ownPower>rivalPower*1.25)return 'press';
 return 'build';
}
const postures={
 recover:{attack:1.65,guard:.83,goal:.8,break:1.1},
 contain:{attack:1.38,guard:.65,goal:.85,break:2.1},
 press:{attack:1.30,guard:.48,goal:1.3,break:1.0},
 build:{attack:1.45,guard:.65,goal:1.25,break:1.2}
};
const maps=new WeakMap();
function geometry(map){
 if(!maps.has(map)){
 const adj=adjacency(map), byId=Object.fromEntries(map.territories.map(t=>[t.id,t])), regions=map.regions.map(r=>({...r,ids:map.territories.filter(t=>t.region===r.id).map(t=>t.id)}));
 const byRegion=Object.fromEntries(regions.map(r=>[r.id,r]));
 const choke=Object.fromEntries(map.territories.map(t=>[t.id,adj[t.id].filter(j=>byId[j].region!==t.region).length*.9+(map.seaCrossings??[]).filter(e=>e.includes(t.id)).length*1.5+adj[t.id].length*.3]));
 maps.set(map,{adj,byId,regions,byRegion,choke});
 }return maps.get(map);
}
const sum=a=>a.reduce((x,y)=>x+y,0);
function context(map,state){
 const g=geometry(map),p=state.turn;let w=PROFILES[state.players[p].personality],t=state.territories,land=owned(state,p);
 if(!w)throw Error('Unknown AI personality');
 const held=Object.fromEntries(g.regions.map(r=>[r.id,r.ids.every(i=>t[i].owner===t[r.ids[0]].owner)?t[r.ids[0]].owner:null]));
 const powers=state.players.map(q=>sum(owned(state,q.id).map(i=>t[i].troops))+income(map,state,q.id)*2.5+owned(state,q.id).length*.6);
 const enemies=i=>g.adj[i].filter(j=>t[j].owner!==null&&t[j].owner!==p);
 let posture=null,leader=null;
 if(state.players[p].personality==='Strategist'&&!['draft','deployment'].includes(state.phase)){
 const rivals=state.players.filter(q=>q.id!==p&&powers[q.id]>0).sort((a,b)=>powers[b.id]-powers[a.id]);
 leader=rivals[0]?.id??null;
 const fronts=land.filter(i=>enemies(i).length);
 const pressure=fronts.length?sum(fronts.map(i=>Math.max(...enemies(i).map(j=>t[j].troops))))/Math.max(1,sum(fronts.map(i=>t[i].troops))):0;
 posture=strategicPosture({ownPower:powers[p],rivalPower:leader===null?0:powers[leader],frontPressure:pressure,land:land.length,total:map.territories.length,alive:rivals.length+1});
 w={...w,...postures[posture]};
 }
 const architect=state.players[p].personality==='Architect';
 const reserve=i=>{const e=enemies(i);return e.length?Math.max(1,Math.ceil((Math.max(...e.map(j=>t[j].troops))+Math.max(0,e.length-1)*1.1)*(w.guard+(held[g.byId[i].region]===p?.13:0)))):1;};
 const c={...g,p,w,t,land,held,powers,enemies,reserve,state,posture,leader,architect,disruptor:state.players[p].personality==='Disruptor'};
 if(architect){c.reserve=i=>architectReserve(c,i,reserve(i));c.frontier=frontier(c,land);}
 c.world=assessWorld(c);
 c.survival=survivalPressure(c);
 const turn=state.aiTurn;
 if(turn?.player===p&&turn.round===state.round&&turn.objectiveRegion){const r=g.byRegion[turn.objectiveRegion];if(r&&held[r.id]!==p)c.objective={id:r.id,score:turn.objectiveScore,effort:turn.objectiveEffort};}
 return c;
}
function chooseGoal(c){
 let best=null,score=-Infinity;
 for(const r of c.regions){
 const missing=r.ids.filter(i=>c.t[i].owner!==c.p),access=missing.filter(i=>c.adj[i].some(j=>c.t[j].owner===c.p)).length;
 if(!missing.length||!access)continue;
 const v=(r.ids.length-missing.length)*1.7+r.bonus*1.5*c.w.econ+access*.45-sum(missing.map(i=>c.t[i].troops))*.23-r.ids.filter(i=>c.adj[i].some(j=>c.byId[j].region!==r.id)).length*.24+(c.state.players[c.p].goal===r.id?2:0);
 const adjusted=v+(c.architect?architectRegion(c,r):0);
 if(adjusted>score){score=adjusted;best=r.id;}
 }c.state.players[c.p].goal=best;return best;
}
function targetValue(c,j){
 const q=c.t[j].owner,r=c.byRegion[c.byId[j].region],own=r.ids.filter(i=>c.t[i].owner===c.p).length;
 const disrupt=c.held[r.id]===q?r.bonus*(1.4+Math.max(0,c.powers[q]/Math.max(1,c.powers[c.p])-1)*.5):0;
 const strategic=c.posture==='contain'?(q===c.leader?2.5+(c.held[r.id]===q?r.bonus:0):-1.5):c.posture==='recover'?(own>0?1: -1):0;
 return strategic+(r.id===c.state.players[c.p].goal?5*c.w.goal:0)+own*.7+(r.ids.length-own===1?r.bonus*2.6:0)+disrupt*c.w.break+c.choke[j]*c.w.geo*.3+(c.powers[q]>=Math.max(...c.powers)?1:0)-c.enemies(j).length*.2;
}
function candidates(c,ready){
 const result=[];
 for(const i of c.land)for(const j of c.enemies(i)){
 const a=c.t[i].troops-1,d=c.t[j].troops,r=c.reserve(i);
 if(ready&&c.posture==='recover'&&c.held[c.byId[i].region]===c.p&&a-Math.ceil(d*.9)<r&&c.held[c.byId[j].region]!==c.leader)continue;
 const normal=Math.max(3,Math.ceil(d*c.w.attack)+1),urgent=ready?(urgentAttack(c,i,j,normal)??survivalAttack(c,i,j,normal)):null;
 if(ready&&((a<normal&&!urgent)||a-Math.max(1,d*.8)<Math.min(2,r-1)))continue;
 const extra=c.architect?architectAttack(c,i,j,ready):0;
 if(extra===-Infinity)continue;
 const cost=c.architect?0:d*.2+Math.max(0,r-1)*.35;
 result.push({i,j,v:targetValue(c,j)+Math.min(4,a/d)*1.6-cost+extra+awarenessValue(c,i,j)+objectiveValue(c,i,j)+(urgent?.score??0),urgent:!!urgent,survival:!!urgent?.survival});
 }return result.sort((a,b)=>b.v-a.v);
}
function draftChoice(c,rng){
 let best=null,value=-Infinity;
 for(const i of Object.keys(c.t).filter(i=>c.t[i].owner===null)){
 const r=c.byRegion[c.byId[i].region],my=r.ids.filter(j=>c.t[j].owner===c.p).length,free=r.ids.filter(j=>c.t[j].owner===null).length;
 const viable=r.ids.every(j=>c.t[j].owner===null||c.t[j].owner===c.p);let denial=0;
 for(const q of c.state.players)if(q.id!==c.p){const theirs=r.ids.filter(j=>c.t[j].owner===q.id).length;if(theirs&&r.ids.every(j=>c.t[j].owner===null||c.t[j].owner===q.id))denial=Math.max(denial,theirs/r.ids.length*3+(free===1?3:free===2?1:0));}
 const v=c.w.region*(viable?my*1.3+r.bonus/r.ids.length*2+(free===1?4:0):my*.27)+c.w.link*c.adj[i].filter(j=>c.t[j].owner===c.p).length+c.w.deny*denial+c.w.geo*c.choke[i]+c.w.econ*(viable?r.bonus/free:0)+rng()*c.w.noise;
 const adjusted=v+(c.architect?architectDraft(c,i):0);
 if(adjusted>value){value=adjusted;best=i;}
 }return best;
}
function placement(c,rng,plan){
 if(c.architect){const defense=architectDefense(c);if(defense&&c.held[c.byId[defense].region]===c.p)return defense;}
 const vulnerable=c.land.filter(i=>c.enemies(i).length&&c.held[c.byId[i].region]===c.p&&c.t[i].troops<c.reserve(i)).sort((a,b)=>(c.reserve(b)-c.t[b].troops)-(c.reserve(a)-c.t[a].troops));
 if(vulnerable.length)return vulnerable[0];
 let best=c.land[0],value=-Infinity;
 for(const i of c.land){const e=c.enemies(i);const v=e.length?Math.max(0,c.reserve(i)-c.t[i].troops)*1.2+(c.held[c.byId[i].region]===c.p?1.5:0)+c.choke[i]*c.w.geo*.25+Math.max(0,...e.map(j=>targetValue(c,j)))*.28+(plan?.i===i?2.5:0)-c.t[i].troops*.35+rng()*.6:-10;if(v>value){value=v;best=i;}}
 return best;
}
function maybeExchange(c){
 const s=c.state,h=s.players[c.p].hand,b=bestSet(h);
 if(!s.cards||s.exchanged||!b.value)return false;
 const pressured=sum(c.land.map(i=>c.t[i].troops))<Math.max(15,c.land.length*2.3)||c.land.length<8;
 const name=s.players[c.p].personality,plan=c.disruptor?disruptorPlan(c,s.reinforcements+b.value):candidates(c,false)[0];
 const opportunity=plan&&c.t[plan.i].troops+s.reinforcements+b.value>=Math.ceil(c.t[plan.j].troops*c.w.attack)+2;
 if(h.length>=5||b.value===12||pressured||(name==='Strategist'&&(c.posture==='recover'||(c.posture==='contain'&&opportunity&&b.value>=8)))||(name==='Disruptor'&&opportunity)||(b.value>=8&&(name!=='Economist'||h.length>=4))||(name==='Geographer'&&opportunity&&h.length>=4)){exchange(s,b.indices);return true;}
 return false;
}
function fortifyChoice(map,c){
 const committed=committedFortification(c);if(committed)return committed;
 const offensive=c.architect?architectOffense(c,0):c.disruptor?disruptorPlan(c,0):null;
 let best=null,value=1;
 for(const a of c.land){const spare=c.t[a].troops-c.reserve(a);if(spare<1)continue;
 for(const b of c.land){if(a===b||!c.enemies(b).length||!connected(map,c.state,a,b))continue;
 const need=Math.max(0,c.reserve(b)-c.t[b].troops),goal=Math.max(0,...c.enemies(b).map(j=>targetValue(c,j))),v=Math.min(spare,need)*3+goal*.65+Math.min(spare,8)*.4-(c.enemies(a).length?2:0)+(offensive?.i===b?Math.min(spare,12)*.6:0)+Math.max(0,...c.enemies(b).map(j=>objectiveValue(c,b,j,spare)))*.65;
 if(v>=value){value=v;best={a,b,n:need>0?Math.min(spare,Math.max(need,Math.ceil(spare*.65))):spare};}
 }}return best;
}
// One bounded, synchronous action; the interface controls pacing between actions.
export function aiStep(map,s,rng=Math.random){
 if(s.phase==='finished'||s.players[s.turn].type!=='ai')return false;
 const c=context(map,s),player=s.players[s.turn];
 if(s.phase==='draft'){claim(s,draftChoice(c,rng));return true;}
 if(s.phase==='deployment'){chooseGoal(c);const plan=c.disruptor?disruptorPlan(c,1):null;deployInitial(s,plan?.i??placement(c,rng,candidates(c,false)[0]));return true;}
 if(s.phase==='reinforce'){
 if(!s.turnStarted){startTurn(map,s);return true;}
 if(!s.aiTurn||s.aiTurn.player!==s.turn||s.aiTurn.round!==s.round){s.aiTurn={player:s.turn,round:s.round,rolls:0,cardChecked:false};}
 if(!s.aiTurn.objectiveChecked){
  s.aiTurn.objectiveChecked=true;
  const objective=strategicObjective(c);
  if(objective){s.aiTurn.objectiveRegion=objective.id;s.aiTurn.objectiveScore=objective.score;s.aiTurn.objectiveEffort=objective.effort;c.objective=objective;player.goal=objective.id;}
 }
 if(c.objective)player.goal=c.objective.id;
 else if(!player.goal||c.held[player.goal]===c.p)chooseGoal(c);
 if(!s.aiTurn.commitmentChecked){s.aiTurn.commitmentChecked=true;const p=commitment(c);player.commitment=p?{region:p.region,i:p.i,j:p.j}:null;}
 if(!s.aiTurn.cardChecked){s.aiTurn.cardChecked=true;if(maybeExchange(c))return true;}
 if(s.reinforcements>0){
 const interventionPlan=preparation(c,s.reinforcements);
 if(interventionPlan){deploy(s,interventionPlan.i,interventionPlan.need);return true;}
 const committed=committedDeployment(c,s.reinforcements);
 if(committed){s.aiTurn.commitmentBudget=committed.cap;s.aiTurn.commitmentSpent=(s.aiTurn.commitmentSpent??0)+committed.n;deploy(s,committed.i,committed.n);return true;}
 if(!s.aiTurn.investmentChecked){
  s.aiTurn.investmentChecked=true;
  const investment=defensiveInvestment(map,c,s.reinforcements);
  if(investment){s.aiTurn.investment={i:investment.i,j:investment.j,n:investment.n,need:investment.need,anchor:investment.anchor};deploy(s,investment.i,investment.n);return true;}
 }
 const strategicPlan=strategicPreparation(c,s.reinforcements);
 if(strategicPlan){deploy(s,strategicPlan.i,strategicPlan.need);return true;}
 if(c.disruptor){
 const turn=s.aiTurn;turn.defenseBudget??=Math.floor(s.reinforcements*.33);turn.defenseSpent??=0;
 const vulnerable=c.land.filter(i=>c.enemies(i).length&&c.held[c.byId[i].region]===c.p&&c.t[i].troops<c.reserve(i)).sort((a,b)=>(c.reserve(b)-c.t[b].troops)-(c.reserve(a)-c.t[a].troops));
 const remaining=turn.defenseBudget-turn.defenseSpent;
 if(vulnerable.length&&remaining>0){const i=vulnerable[0],n=Math.min(s.reinforcements,remaining,c.reserve(i)-c.t[i].troops);turn.defenseSpent+=n;deploy(s,i,n);return true;}
 const plan=disruptorPlan(c,s.reinforcements);deploy(s,plan?.i??c.land[0],s.reinforcements);return true;
 }
 if(c.architect){
 const turn=s.aiTurn;turn.defenseBudget??=Math.floor(s.reinforcements*.5);turn.defenseSpent??=0;
 const defense=architectDefense(c),remaining=turn.defenseBudget-turn.defenseSpent;
 if(defense!==undefined&&remaining>0){const n=Math.min(s.reinforcements,remaining,Math.max(1,c.reserve(defense)-c.t[defense].troops));turn.defenseSpent+=n;deploy(s,defense,n);return true;}
 const plan=architectOffense(c,s.reinforcements);deploy(s,plan?.i??c.land[0],s.reinforcements);return true;
 }
 const plan=candidates(c,false)[0],v=c.land.filter(i=>c.enemies(i).length&&c.held[c.byId[i].region]===c.p&&c.t[i].troops<c.reserve(i)).sort((a,b)=>(c.reserve(b)-c.t[b].troops)-(c.reserve(a)-c.t[a].troops));
 const i=v[0]??plan?.i??c.land[0],n=v.length?Math.min(s.reinforcements,Math.max(1,c.reserve(i)-c.t[i].troops)):s.reinforcements;
 deploy(s,i,n);return true;
 }beginAttack(s);return true;
 }
 if(s.phase==='attack'){
 if(s.pendingAdvance){const a=s.pendingAdvance.from;advanceTroops(s,Math.max(0,c.t[a].troops-c.reserve(a)));return true;}
 if(!s.aiTurn||s.aiTurn.player!==s.turn||s.aiTurn.round!==s.round)s.aiTurn={player:s.turn,round:s.round,rolls:0,cardChecked:true};
 if(c.objective)player.goal=c.objective.id;
 else if(player.goal===null||player.goal===undefined||c.held[player.goal]===c.p)chooseGoal(c);
 const plan=c.disruptor?disruptorPlan(c,0,true):candidates(c,true)[0];
 // Re-evaluate after each roll; conservative cap prevents runaway turns.
 if(!plan||plan.v<0||s.aiTurn.rolls>=map.territories.length*12){beginFortify(s);return true;}
 s.aiTurn.rolls++;if(plan.survival)s.aiTurn.survivalRolls=(s.aiTurn.survivalRolls??0)+1;if(plan.urgent)s.aiTurn.urgentRolls=(s.aiTurn.urgentRolls??0)+1;attack(map,s,plan.i,plan.j,{rng});return true;
 }
 if(s.phase==='fortify'){const m=fortifyChoice(map,c);if(m)fortify(map,s,m.a,m.b,m.n,rng);else endTurn(map,s,rng);return true;}
 throw Error('Unknown AI phase: '+s.phase);
}
export function simulate(map,state,{maxRounds=150,maxActions=100000,rng=Math.random}={}){
 let actions=0;
 while(state.phase!=='finished'&&state.round<=maxRounds&&actions<maxActions){
 if(!aiStep(map,state,rng))break;actions++;validateState(map,state);
 }
 return {winner:state.winner,round:state.round,actions,finished:state.phase==='finished',stop:state.phase==='finished'?'victory':actions>=maxActions?'action-limit':state.round>maxRounds?'round-limit':'human-turn'};
}
