import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGame} from '../js/engine.js';
import {createSession,saveSession,archiveMatch,listHistory,loadSession} from '../js/storage.js';
import {exportBackup,inspectBackup,restoreBackup,BACKUP_KEYS} from '../js/backup.js';
const map=JSON.parse(readFileSync(new URL('../maps/six-realms.json',import.meta.url)));
const loadMap=async id=>{assert.equal(id,map.id);return map;};
function store(){const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};}
function session(id){return createSession(createGame(map,{factions:[{type:'human'},{type:'ai',personality:'Strategist'}],startingTroops:30}),id,'2026-11-30T00:00:00Z');}
function archive(db,id){const s=session(id);for(const t of Object.values(s.state.territories)){t.owner=0;t.troops=1;}s.state.phase='finished';s.state.winner=0;archiveMatch(db,map,s);}
test('backup restores active state, merges history and preserves duplicates',async()=>{
 const a=store(),b=store();saveSession(a,map,session('incoming'));saveSession(b,map,session('local'));archive(a,'shared');archive(a,'new');archive(b,'shared');archive(b,'old');a.setItem(BACKUP_KEYS[2],'4');
 const text=exportBackup(a),before=exportBackup(b);const cancelled=await restoreBackup(b,text,loadMap,()=>false);assert.equal(cancelled,null);assert.deepEqual(JSON.parse(exportBackup(b)).records,JSON.parse(before).records);
 const result=await restoreBackup(b,text,loadMap,s=>s.replaceActive&&s.added===1);
 assert.equal(result.added,1);assert.equal(loadSession(b,map).id,'incoming');assert.equal(listHistory(b).length,3);assert.equal(b.getItem(BACKUP_KEYS[2]),'4');
});
test('invalid data rejected before mutation; missing active save leaves local save intact',async()=>{
 const a=store(),b=store();saveSession(b,map,session('local'));const before=b.getItem(BACKUP_KEYS[0]);
 await assert.rejects(restoreBackup(b,'{}',loadMap,()=>true));assert.equal(b.getItem(BACKUP_KEYS[0]),before);
 await restoreBackup(b,exportBackup(a),loadMap,()=>true);assert.equal(b.getItem(BACKUP_KEYS[0]),before);
 const bad=JSON.parse(exportBackup(a));bad.records[BACKUP_KEYS[1]]='[{}]';await assert.rejects(inspectBackup(JSON.stringify(bad),loadMap));
});
test('failed write restores prior records',async()=>{
 const a=store(),b=store();saveSession(a,map,session('incoming'));archive(a,'new');saveSession(b,map,session('local'));const prior=b.getItem(BACKUP_KEYS[0]);const set=b.setItem;
 b.setItem=(k,v)=>{if(k===BACKUP_KEYS[1])throw Error('Quota');set(k,v);};
 await assert.rejects(restoreBackup(b,exportBackup(a),loadMap,()=>true),/previous data retained/);assert.equal(b.getItem(BACKUP_KEYS[0]),prior);assert.equal(b.getItem(BACKUP_KEYS[1]),null);
});
