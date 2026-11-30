import {validateRestorableSession} from './storage.js';
import {battlefield} from './maps.js';
import {PERSONALITIES} from './personalities.js';

export const BACKUP_KEYS=Object.freeze(['conquest.v1.active','conquest.v1.history','conquest.preference.aiSpeed']);
const format='conquest-backup';
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
function requireValid(ok,message){if(!ok)throw Error(message);}
export function exportBackup(store){
 // Preserve raw records, even if a damaged record cannot be parsed.
 return JSON.stringify({format,version:1,createdAt:new Date().toISOString(),records:Object.fromEntries(BACKUP_KEYS.map(k=>[k,store.getItem(k)]))},null,2);
}
export async function inspectBackup(text,loadMap){
 const b=JSON.parse(text);
 requireValid(object(b)&&b.format===format&&b.version===1&&object(b.records),'Unsupported backup format');
 requireValid(BACKUP_KEYS.every(k=>Object.hasOwn(b.records,k)&&(b.records[k]===null||typeof b.records[k]==='string')),'Invalid backup records');
 const [a,h,s]=BACKUP_KEYS.map(k=>b.records[k]);
 const active=a===null?null:JSON.parse(a),history=h===null?[]:JSON.parse(h);
 if(active!==null){
  requireValid(object(active)&&object(active.state)&&battlefield(active.state.mapId),'Unknown saved battlefield');
  const st=active.state;
  requireValid(Array.isArray(st.players)&&st.players.length>=2&&st.players.length<=12&&Array.isArray(st.events)&&['draft','deployment','reinforce','attack','fortify','finished'].includes(st.phase),'Invalid campaign state');
  requireValid(st.players.every(p=>object(p)&&typeof p.name==='string'&&typeof p.color==='string'&&Array.isArray(p.hand)&&['human','ai'].includes(p.type)&&(p.type==='human'||PERSONALITIES.includes(p.personality))),'Invalid campaign factions');
  validateRestorableSession(await loadMap(st.mapId),active);
 }
 requireValid(Array.isArray(history),'Invalid campaign history');
 const ids=new Set();
 for(const rep of history){
  requireValid(object(rep)&&rep.version===1&&typeof rep.id==='string'&&rep.id&&!ids.has(rep.id)&&battlefield(rep.mapId)&&typeof rep.mapName==='string'&&Array.isArray(rep.factions)&&Array.isArray(rep.events)&&Number.isInteger(rep.round)&&rep.phase==='finished'&&Number.isInteger(rep.winner)&&rep.factions[rep.winner]&&rep.factions[rep.first],'Invalid archived campaign');
  requireValid(rep.factions.every((f,i)=>object(f)&&f.id===i&&typeof f.name==='string'&&['human','ai'].includes(f.type)),'Invalid archived factions');
  requireValid(rep.chronicles==null||(object(rep.chronicles)&&Array.isArray(rep.chronicles.snapshots)&&Array.isArray(rep.chronicles.factions)&&Array.isArray(rep.chronicles.territories)),'Invalid archived chronicles');
  requireValid(rep.honors==null||(object(rep.honors)&&Array.isArray(rep.honors.display)&&Array.isArray(rep.honors.earned)),'Invalid archived honors');
  ids.add(rep.id);
 }
 requireValid(s===null||/^[0-4]$/.test(s),'Invalid AI speed preference');
 return {active,history,speed:s,records:Object.fromEntries(BACKUP_KEYS.map(k=>[k,b.records[k]]))};
}
export async function restoreBackup(store,text,loadMap,approve){
 const incoming=await inspectBackup(text,loadMap);
 // Keep local history and merge by ID; never delete the active save when backup lacks one.
 const previous=Object.fromEntries(BACKUP_KEYS.map(k=>[k,store.getItem(k)]));
 let localHistory;
 try{localHistory=previous[BACKUP_KEYS[1]]===null?[]:JSON.parse(previous[BACKUP_KEYS[1]]);requireValid(Array.isArray(localHistory),'Invalid local history');}
 catch{throw Error('Local history is damaged. Export a backup before attempting manual recovery. No data was changed.');}
 const merged=[...localHistory,...incoming.history.filter(r=>!localHistory.some(l=>l.id===r.id))];
 const next={...previous,[BACKUP_KEYS[1]]:JSON.stringify(merged)};
 if(incoming.active!==null)next[BACKUP_KEYS[0]]=incoming.records[BACKUP_KEYS[0]];
 if(incoming.speed!==null)next[BACKUP_KEYS[2]]=incoming.speed;
 const summary={incoming:incoming.history.length,added:merged.length-localHistory.length,replaceActive:incoming.active!==null&&previous[BACKUP_KEYS[0]]!==null,hasActive:incoming.active!==null};
 if(!approve(summary))return null;
 const changed=[];
 try{
  for(const k of BACKUP_KEYS){if(next[k]===previous[k])continue;store.setItem(k,next[k]);changed.push(k);}
  if(store.flush)await store.flush();
 }catch(e){
  try{for(const k of changed.reverse()){if(previous[k]===null)store.removeItem(k);else store.setItem(k,previous[k]);}if(store.flush)await store.flush();}
  catch{throw Error('Restore failed and rollback could not finish. Keep your external backup and do not start another campaign.');}
  throw Error('Restore failed; previous data retained. '+e.message);
 }
 return summary;
}
