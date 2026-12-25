import {validateLoadedState} from './save-validation.js';
import {personalityLabel} from './personalities.js';
import {campaignHonors,currentHonors} from './honors.js';
import {validateState} from './engine.js';
import {chronicles} from './chronicles.js';
const PREFIX='conquest.v1.';
const VERSION=1;
function read(store,key,fallback){const raw=store.getItem(PREFIX+key);return raw===null?fallback:JSON.parse(raw);}
function write(store,key,value){store.setItem(PREFIX+key,JSON.stringify(value));}
export function createSession(state,id=crypto.randomUUID(),now=new Date().toISOString()){
 return {version:VERSION,id,createdAt:now,savedAt:now,state};
}
export function saveSession(store,map,session,now=new Date().toISOString()){
 validateSession(map,session);
 const next={...session,savedAt:now};
 write(store,'active',next);return next;
}
export function validateSession(map,session){
 if(!session||session.version!==VERSION||typeof session.id!=='string'||!session.id||typeof session.createdAt!=='string')throw Error('Unsupported or invalid save');
 validateState(map,session.state);return session;
}
export function loadSession(store,map){
 const session=read(store,'active',null);return session===null?null:validateRestorableSession(map,session);
}
export function peekSession(store){const s=read(store,'active',null);return s?{id:s.id,mapId:s.state.mapId,savedAt:s.savedAt,version:s.version}:null;}
export function clearSession(store){store.removeItem(PREFIX+'active');}
export function exportSession(session){return JSON.stringify(session,null,2);}
export function validateRestorableSession(map,session){validateSession(map,session);validateLoadedState(map,session.state);return session;}
export function importSession(map,text){return validateRestorableSession(map,JSON.parse(text));}
export function matchReport(map,session){
 validateSession(map,session);
 const s=session.state;
 const factions=s.players.map(p=>({id:p.id,name:p.name,color:p.color,type:p.type,personality:p.personality,territories:0,troops:0,conquests:0,lost:0,casualties:0,battleRolls:0,regularIncome:0,cardIncome:0,exchanges:0,cardsEarned:0,cardsInherited:0,advanced:0,bonusesBroken:0,hand:p.hand.length}));
 for(const t of Object.values(s.territories))if(t.owner!==null){factions[t.owner].territories++;factions[t.owner].troops+=t.troops;}
 for(const e of s.events){const p=factions[e.player];if(!p)continue;
 switch(e.type){
 case 'battle':p.battleRolls+=e.rolls;p.casualties+=e.attackerLoss;factions[e.defender].casualties+=e.defenderLoss;if(e.captured){p.conquests++;factions[e.defender].lost++;}if(e.bonusBroken)p.bonusesBroken++;break;
 case 'income':p.regularIncome+=e.value;break;
 case 'exchange':p.cardIncome+=e.value;p.exchanges++;break;
 case 'card-earned':p.cardsEarned++;break;
 case 'elimination':p.cardsInherited+=e.inherited;break;
 case 'advance':p.advanced+=e.value;break;
 }}
 const report={version:VERSION,id:session.id,mapId:map.id,mapName:map.name,createdAt:session.createdAt,savedAt:session.savedAt,round:s.round,phase:s.phase,winner:s.winner,first:s.first,cards:s.cards,aiMode:s.aiMode??"legacy",factions,events:s.events,chronicles:chronicles(map,s),elapsedMs:Number.isFinite(s.activeMs)?s.activeMs:null};
 report.honors=campaignHonors(report);return report;
}
export function listHistory(store){const history=read(store,'history',[]);if(!Array.isArray(history))throw Error('Invalid history');return history;}
export function archiveMatch(store,map,session){
 if(session.state.phase!=='finished'||session.state.winner===null)throw Error('Match not finished');
 const report=matchReport(map,session),history=listHistory(store);
 // Repeated completion processing updates the same record, never creates duplicates.
 const next=[report,...history.filter(r=>r.id!==report.id)];
 write(store,'history',next);return report;
}
export function reportText(report){
 return ['CONQUEST — '+report.mapName,'Round: '+report.round,'Result: '+(report.winner===null?'In progress':report.factions[report.winner].name+' wins'),'First player: '+report.factions[report.first].name,'Cards: '+(report.cards?'Enabled':'Disabled'),'AI strategy: '+(report.aiMode??'legacy'),'',
 ...report.factions.flatMap(p=>[p.name+' ('+personalityLabel(p)+'): '+p.territories+' territories, '+p.troops+' troops',
 '  Conquests: '+p.conquests+' | Territories lost: '+p.lost+' | Casualties: '+p.casualties+' | Battle rolls: '+p.battleRolls,
 '  Regular reinforcements: '+p.regularIncome+' | Card reinforcements: '+p.cardIncome+' | Sets exchanged: '+p.exchanges,
 '  Cards earned: '+p.cardsEarned+' | Cards inherited: '+p.cardsInherited+' | Cards remaining: '+p.hand,
 '  Additional troops advanced: '+p.advanced+' | Enemy bonuses broken: '+p.bonusesBroken,'']),
 'CAMPAIGN HONORS:',...currentHonors(report).display.flatMap(f=>f.awards.map(a=>report.factions[f.faction].name+' — '+a.title+': '+a.detail)), 'ALL QUALIFYING HONORS (JSON):',JSON.stringify(currentHonors(report).earned),'',
 'Event log (JSON):',...report.events.map(e=>JSON.stringify(e))].join('\n');
}
