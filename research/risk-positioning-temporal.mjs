import {recoveryValue} from './competitive-risk.mjs';
import {projectionIncrement} from './urgency-projection.mjs';
// Research-only: paired two-focal-turn conditional forecasts, no intent probabilities.
import {attack,advanceTroops,fortify,connected} from '../js/combat.js';
import {beginFortify,endTurn,deploy,beginAttack,income,validateState} from '../js/engine.js';
import {coverage} from './responsibility-transformation.mjs';
import {transferFromCoverage} from './reuse-transfer.mjs';
import {responseOptions} from './opponent-response.mjs';
import {forceBudget,affordabilityContext} from './force-affordability.mjs';
import {seeded} from './execution-fixture.mjs';
import {contextualResponse} from './contextual-response.mjs';
const modes=['hold','focal','third-party','best-local','contextual'];

const sum=(a,f)=>a.reduce((s,x)=>s+f(x),0);
function snapshot(ctx,s){const {map,top,player}=ctx;const factions=s.players.map(p=>{const land=top.ids.filter(id=>s.territories[id].owner===p.id);return {id:p.id,troops:sum(land,id=>s.territories[id].troops),land:land.length,income:income(map,s,p.id)};});const own=top.ids.find(id=>s.territories[id].owner===player);const c=own?coverage(top,s,player,own):null;return {factions,demand:c?.frontierDemand??0,shortfall:c?sum(c.assessment.borders,b=>b.shortfall):0,winner:s.winner};}
function value(c,b,a,projectionCycles,defenseScale){const w=c.weights,own=a.factions[c.player],old=b.factions[c.player],r=c.rivals.map(x=>x.id);const pressure=(s,k)=>.7*Math.max(...r.map(i=>s.factions[i][k]))+.3*sum(r,i=>s.factions[i][k])/r.length;
 // Signed net strength, not casualty accounting: income actually deployed during the horizon is included once.
 return w.casualty*(own.troops-old.troops)+w.enemyCasualty*(pressure(b,'troops')-pressure(a,'troops'))+(projectionCycles===0?w.income*(own.income-old.income+pressure(b,'income')-pressure(a,'income')):w.casualty*projectionIncrement(b,a,c.player,r,projectionCycles))-defenseScale*w.shortfall*(a.shortfall-b.shortfall)-defenseScale*w.demand*(a.demand-b.demand)+w.territory*(own.land-old.land);}
export function comparePositioningTemporal(ctx,move,route,{samples=32,seed=17,policies=['hold','focal','third-party'],maxRolls=60000,maxOptions=8,responseSamples=4,responseLimit=2,projectionCycles=12,defenseScale=1,riskPower=4}={}){
 if(!Number.isSafeInteger(projectionCycles)||projectionCycles<0||projectionCycles>30)throw Error('invalid projection horizon');
 if(![0,1].includes(defenseScale))throw Error('invalid diagnostic defense scale');
 const {map,before,player,top}=ctx,t=before.territories;const actions=['hold',route?'mobilize':'defend'];
 if(!move||move.from===move.to||t[move.from]?.owner!==player||t[move.to]?.owner!==player||!Number.isSafeInteger(move.amount)||move.amount<1||move.amount>=t[move.from].troops||!connected(map,before,move.from,move.to)||route&&route.source!==move.to)throw Error('invalid positioning transfer');const int=(x,l,h)=>Number.isSafeInteger(x)&&x>=l&&x<=h;
 if(!int(samples,1,128)||!int(seed,0,4294967295)||!int(maxRolls,1,2000000)||!int(maxOptions,1,32)||!Array.isArray(policies)||!policies.length||new Set(policies).size!==policies.length||policies.some(x=>!modes.includes(x)))throw Error('invalid temporal budget');
 if(before.cards)throw Error('cards-enabled temporal forecast not supported');
 if(before.phase!=='attack'||before.turn!==player||before.pendingAdvance||before.winner!==null||before.reinforcements!==0||route&&(t[route.source]?.owner!==player||!Array.isArray(route.path)||!route.path.length||route.path.length>30||new Set([route.source,...route.path]).size!==route.path.length+1||route.path.some((id,i)=>!t[id]||t[id].owner===player||!top.g.get(i?route.path[i-1]:route.source)?.has(id))))throw Error('invalid temporal route');
 const base=snapshot(ctx,before),c=affordabilityContext(ctx,forceBudget(ctx)),quota=Math.floor(maxRolls/(policies.length*actions.length));let rolls=0;const reports=[];const cache=new Map();let responseCalls=0,responseHits=0;
 for(const policy of policies){const results=[];for(const action of actions){let used=0,blocked=false;const rows=[];
 for(let i=0;i<samples;i++){const s=structuredClone(before);let captures=0,closed=false,rivalTurns=0,focalTurns=0;const deploys=Array(s.players.length).fill(0);let step=0;
 const random=()=>seeded((seed+Math.imul(i+1,2654435761)+Math.imul(++step,2246822519))>>>0);
 function fight(from,path,rng,recover){const actor=s.turn;for(const to of path){if(s.territories[to].owner===actor||!top.g.get(from)?.has(to))break;while(s.territories[from].troops>1){if(used>=quota){blocked=true;return;}used++;rolls++;const b=attack(map,s,from,to,{rng,dice:3,blitz:false});if(b.captured){if(actor===player)captures++;if(s.pendingAdvance)advanceTroops(s,s.territories[from].troops-1);from=to;break;}}if(s.territories[to].owner!==actor||s.winner!==null)break;}
 if(s.winner!==null)return;beginFortify(s);if(recover){const best=transferFromCoverage(coverage(top,s,actor,from),s,from,{maxOptions}).options.sort((a,b)=>a.connectedShortfall-b.connectedShortfall||a.moved-b.moved||a.destination.localeCompare(b.destination))[0];if(best.moved){fortify(map,s,from,best.destination,best.moved,rng);return;}}endTurn(map,s,rng);}
 function hold(rng){beginFortify(s);endTurn(map,s,rng);}
 function defensive(actor){const owned=top.ids.filter(id=>s.territories[id].owner===actor),front=owned.filter(id=>[...top.g.get(id)].some(j=>s.territories[j].owner!==actor));return (front.length?front:owned).sort((a,b)=>threat(b)-threat(a)||a.localeCompare(b))[0];}
 function threat(id){return Math.max(0,...[...top.g.get(id)].filter(j=>s.territories[j].owner!==s.turn).map(j=>s.territories[j].troops))-s.territories[id].troops;}
 function reinforce(id){if(s.reinforcements){deploys[s.turn]+=s.reinforcements;deploy(s,id,s.reinforcements);}beginAttack(s);}
 focalTurns++;if(action!=='hold'){beginFortify(s);fortify(map,s,move.from,move.to,move.amount,random());}else hold(random());
 while(!blocked&&s.winner===null&&s.turn!==player&&rivalTurns<s.players.length-1){const actor=s.turn,opts=responseOptions(map,s,player);let choice=policy==='focal'?opts.focal[0]:policy==='third-party'?opts.thirdParty[0]:policy==='best-local'?opts.options[0]:null;if(policy==='contextual'){const key=JSON.stringify([actor,s.reinforcements,top.ids.map(id=>[s.territories[id].owner,s.territories[id].troops])]);let r=cache.get(key);if(r)responseHits++;else{r=contextualResponse(map,s,player,{samples:responseSamples,limit:responseLimit,maxRolls:Math.min(2000,quota-used),seed});used+=r.rolls;rolls+=r.rolls;responseCalls++;if(r.complete)cache.set(key,r);}if(!r.complete){blocked=true;break;}choice=r.preferred.choice;reinforce(choice?.from??r.defensive);}else reinforce(choice?.from??defensive(actor));rivalTurns++;if(choice)fight(choice.from,[choice.to],random(),policy==='contextual');else hold(random());}
 if(!blocked&&s.winner===null&&s.turn===player){focalTurns++;const available=!!route&&s.territories[route.source].owner===player&&route.path.every(id=>s.territories[id].owner!==player);closed=action==='mobilize'&&!available;reinforce(action==='mobilize'&&available?route.source:defensive(player));if(action==='mobilize'&&available)fight(route.source,route.path,random(),true);else hold(random());}
 if(blocked)break;validateState(map,s);const after=snapshot(ctx,s);rows.push({captures,closed,rivalTurns,focalTurns,deploys,after,value:riskPower===0?value(c,base,after,projectionCycles,defenseScale):recoveryValue(c,base,after,projectionCycles,riskPower),won:s.winner===player,lost:after.factions[player].land===0});}
 const mean=f=>rows.length?sum(rows,f)/rows.length:null;
 results.push({action,status:blocked?'budget-limited':'sampled',samples:rows.length,rolls:used,meanValue:mean(x=>x.value),meanCaptures:mean(x=>x.captures),closureRate:mean(x=>Number(x.closed)),winRate:mean(x=>Number(x.won)),eliminationRate:mean(x=>Number(x.lost)),meanTroops:mean(x=>x.after.factions[player].troops),meanIncome:mean(x=>x.after.factions[player].income),meanDeployments:mean(x=>x.deploys[player]),rows});}
 const hold=results.find(x=>x.action==='hold');for(const r of results){r.relativeValue=r.status==='sampled'&&hold.status==='sampled'?r.meanValue-hold.meanValue:null;}
 const terminal=results.some(x=>x.winRate>0||x.eliminationRate>0);reports.push({policy,results,terminal,preferred:results.every(x=>x.status==='sampled')&&!terminal?[...results].sort((a,b)=>b.relativeValue-a.relativeValue||a.action.localeCompare(b.action))[0].action:null});}
 return {reports,rolls,responseCalls,responseHits,complete:reports.every(r=>r.results.every(x=>x.status==='sampled')),method:'two focal turns with intervening surviving rival turns; conditional policies only; terminal net-strength heuristic, no intent probabilities'};
}
