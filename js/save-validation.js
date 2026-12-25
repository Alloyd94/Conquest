import {PERSONALITIES} from './personalities.js';
import {SYMBOLS} from './cards.js';
const integer=n=>Number.isSafeInteger(n)&&n>=0;
const check=(ok,msg)=>{if(!ok)throw Error('Invalid saved '+msg);};
export function validateLoadedState(map,s){
 check(s&&Array.isArray(s.players)&&s.players.length>=2&&s.players.length<=12,'factions');
 check(['draft','deployment','reinforce','attack','fortify','finished'].includes(s.phase),'phase');
 check(integer(s.round)&&integer(s.reinforcements)&&Number.isInteger(s.first)&&s.players[s.first]&&Number.isInteger(s.turn)&&s.players[s.turn],'turn');
 check(s.players.every((p,i)=>p&&p.id===i&&typeof p.name==='string'&&typeof p.color==='string'&&integer(p.pool)&&Array.isArray(p.hand)&&p.hand.length<=5&&p.hand.every(c=>SYMBOLS.includes(c))&&['human','ai'].includes(p.type)&&(p.type==='human'||PERSONALITIES.includes(p.personality))),'faction records');
 check(['cards','exchanged','captured','turnStarted'].every(k=>typeof s[k]==='boolean'),'flags');
 check(s.phase==='finished'?Number.isInteger(s.winner)&&s.players[s.winner]&&Object.values(s.territories).every(t=>t.owner===s.winner):s.winner===null,'winner');
 if(s.pendingAdvance!=null){const {from,to}=s.pendingAdvance;check(s.phase==='attack'&&from!==to&&s.territories[from]?.owner===s.turn&&s.territories[to]?.owner===s.turn&&s.territories[from].troops>1&&map.edges.some(([a,b])=>a===from&&b===to||a===to&&b===from),'pending advance');}
 check(Array.isArray(s.events),'event log');
 const ids=new Set(map.territories.map(t=>t.id));
 check(s.aiMode===undefined||['legacy','awareness-iv'].includes(s.aiMode),'AI strategy');
 if(s.awarenessIV!==undefined){
  const a=s.awarenessIV,validRoute=r=>r&&ids.has(r.source)&&Array.isArray(r.path)&&r.path.length<=30&&r.path.every(id=>ids.has(id));
  check(s.aiMode==='awareness-iv'&&a&&a.memory&&typeof a.memory==='object'&&!Array.isArray(a.memory),'Awareness IV memory');
  for(const [id,r] of Object.entries(a.memory))check(s.players[Number(id)]&&r.actor===Number(id)&&validRoute(r)&&integer(r.createdRound)&&integer(r.age),'Awareness IV commitment');
  if(a.turn!==null){const t=a.turn;check(t&&t.actor===s.turn&&t.round===s.round&&[null,'fight','continue','finish'].includes(t.stage)&&Array.isArray(t.captures)&&t.captures.every(id=>ids.has(id))&&integer(t.rolls)&&integer(t.forecastRolls),'Awareness IV turn');
   check(!t.selected||validRoute(t.selected),'Awareness IV selected route');
   check(!t.path||Array.isArray(t.path)&&t.path.length<=30&&t.path.every(id=>ids.has(id)),'Awareness IV remaining path');
  }
 }

 for(const e of s.events){
  check(e&&typeof e.type==='string'&&Number.isInteger(e.player)&&s.players[e.player],'event');
  if(e.type==='battle'){check(Number.isInteger(e.defender)&&s.players[e.defender]&&ids.has(e.from)&&ids.has(e.to)&&integer(e.attackerLoss)&&integer(e.defenderLoss)&&integer(e.rolls),'battle event');
   if(e.diceRolls!==undefined)check(Array.isArray(e.diceRolls)&&e.diceRolls.every(r=>r&&Array.isArray(r.attack)&&r.attack.length>=1&&r.attack.length<=3&&Array.isArray(r.defense)&&r.defense.length>=1&&r.defense.length<=2&&[...r.attack,...r.defense].every(n=>Number.isInteger(n)&&n>=1&&n<=6)&&integer(r.attackerLoss)&&integer(r.defenderLoss)),'dice record');
  }
  if(e.type==='elimination')check(Number.isInteger(e.defender)&&s.players[e.defender]&&integer(e.inherited),'elimination event');
 }
 if(s.checkpoints!==undefined)check(Array.isArray(s.checkpoints)&&s.checkpoints.every(c=>c&&integer(c.round)&&Array.isArray(c.board)&&c.board.length===ids.size&&Array.isArray(c.factions)&&c.factions.length===s.players.length&&c.factions.every((f,i)=>f&&f.id===i&&integer(f.territories)&&integer(f.troops)&&integer(f.baseIncome)&&integer(f.regionalIncome)&&Array.isArray(f.regions))),'checkpoints');
 return s;
}
