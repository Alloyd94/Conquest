// Stage 2E.3: conditional next-rival-turn scenarios, not predicted intentions.
import {adjacency,attack,advanceTroops} from '../js/combat.js';
import {deploy,beginAttack,beginFortify,endTurn,income,validateState} from '../js/engine.js';
import {seeded} from './execution-fixture.mjs';
const modes=['hold','focal','third-party','best-local'];
function snapshot(map,s){return s.players.map(p=>({id:p.id,troops:Object.values(s.territories).filter(t=>t.owner===p.id).reduce((n,t)=>n+t.troops,0),land:Object.values(s.territories).filter(t=>t.owner===p.id).length,income:income(map,s,p.id),cards:p.hand.length}));}
export function responseOptions(map,state,focal,{limit=8}={}){
 if(!Number.isInteger(limit)||limit<1||limit>32)throw Error('invalid shortlist');
 validateState(map,state);if(state.phase!=='reinforce'||!state.turnStarted||state.pendingAdvance||state.winner!==null||state.turn===focal||!state.players[focal])throw Error('next rival reinforcement baseline required');
 const g=adjacency(map),t=state.territories,actor=state.turn,options=[];
 for(const from of Object.keys(t).sort())if(t[from].owner===actor)for(const to of g[from])if(t[to].owner!==actor){
 const region=map.regions.find(r=>r.id===map.territories.find(x=>x.id===to).region),bonus=map.territories.filter(x=>x.region===region.id).every(x=>t[x.id].owner===t[to].owner)?region.bonus:0;
 // Cheap opportunity prioritization, not a success probability or decision veto.
 const margin=t[from].troops+state.reinforcements-1-.86*t[to].troops;
 options.push({from,to,target:t[to].owner,bonus,margin,priority:margin+2*bonus});}
 options.sort((a,b)=>b.priority-a.priority||a.from.localeCompare(b.from)||a.to.localeCompare(b.to));
 return {actor,scanned:options.length,options:options.slice(0,limit),focal:options.filter(x=>x.target===focal).slice(0,limit),thirdParty:options.filter(x=>x.target!==focal).slice(0,limit)};
}
export function forecastResponses(map,state,focal,{samples=32,seed=17,maxRolls=20000,limit=8}={}){
 if(!Number.isInteger(samples)||samples<1||samples>256||!Number.isInteger(seed)||seed<0||seed>4294967295||!Number.isInteger(maxRolls)||maxRolls<1||maxRolls>2000000)throw Error('invalid response budget');
 const opts=responseOptions(map,state,focal,{limit}),before=snapshot(map,state),quota=Math.floor(maxRolls/3);let rolls=0;
 const g=adjacency(map),actor=state.turn;
 // Hold reinforces a threatened frontier; attack concentrates this turn's income at its source.
 const owned=Object.keys(state.territories).filter(i=>state.territories[i].owner===actor).sort();
 const threat=i=>Math.max(0,...g[i].filter(j=>state.territories[j].owner!==actor).map(j=>state.territories[j].troops))-state.territories[i].troops;
 const defensive=[...owned].sort((a,b)=>threat(b)-threat(a)||a.localeCompare(b))[0];
 const reports=[];
 for(const mode of modes){const choice=mode==='focal'?opts.focal[0]:mode==='third-party'?opts.thirdParty[0]:mode==='best-local'?opts.options[0]:null;
 if(mode!=='hold'&&!choice){reports.push({mode,status:'no-route',samples:0});continue;}
 let used=0,blocked=false;const rows=[];
 for(let i=0;i<samples;i++){const s=structuredClone(state),random=seeded((seed+Math.imul(i+1,2654435761))>>>0);if(s.reinforcements)deploy(s,choice?.from??defensive,s.reinforcements);beginAttack(s);let captured=false;
 if(choice){while(s.territories[choice.from].troops>1){if(used>=quota||rolls>=maxRolls){blocked=true;break;}used++;rolls++;const b=attack(map,s,choice.from,choice.to,{rng:random,dice:3,blitz:false});if(b.captured){captured=true;if(s.pendingAdvance)advanceTroops(s,s.territories[choice.from].troops-1);break;}}}
 if(blocked)break;
 if(s.winner===null){beginFortify(s);endTurn(map,s,random);}validateState(map,s);
 const after=snapshot(map,s),delta=after.map((p,j)=>({id:p.id,troops:p.troops-before[j].troops,land:p.land-before[j].land,income:p.income-before[j].income,cards:p.cards-before[j].cards}));
 rows.push({captured,winner:s.winner,focalEliminated:after.find(p=>p.id===focal).land===0,delta});}
 const mean=(id,k)=>rows.reduce((n,r)=>n+r.delta.find(p=>p.id===id)[k],0)/rows.length;
 reports.push({mode,choice,status:blocked?'budget-limited':'sampled',samples:rows.length,rolls:used,captureRate:rows.length?rows.filter(r=>r.captured).length/rows.length:null,focalEliminationRate:rows.length?rows.filter(r=>r.focalEliminated).length/rows.length:null,meanDelta:rows.length?before.map(p=>({id:p.id,troops:mean(p.id,'troops'),land:mean(p.id,'land'),income:mean(p.id,'income'),cards:mean(p.id,'cards')})):null});}
 return {actor,focal,scanned:opts.scanned,reports,rolls,complete:reports.every(r=>r.status!=='budget-limited'),method:'conditional one-rival-turn scenarios; no policy probabilities, no combined expected value'};
}
