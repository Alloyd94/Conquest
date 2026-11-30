import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGame,claim} from '../js/engine.js';
import {createSession,saveSession,loadSession,peekSession,clearSession,exportSession,importSession,archiveMatch,listHistory,matchReport} from '../js/storage.js';
const map=JSON.parse(readFileSync(new URL('../maps/six-realms.json',import.meta.url)));
function store(){const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};}
function session(){return createSession(createGame(map,{factions:[{type:'human'},{type:'ai',personality:'Economist'}],startingTroops:36}),'test-match','2026-11-30T00:00:00Z');}
test('draft save and resume, export and import',()=>{const db=store(),s=session();claim(s.state,map.territories[0].id);const saved=saveSession(db,map,s);assert.deepEqual(loadSession(db,map),saved);assert.equal(peekSession(db).mapId,map.id);assert.deepEqual(importSession(map,exportSession(saved)),saved);clearSession(db);assert.equal(loadSession(db,map),null);});
test('invalid save is rejected without overwriting existing save',()=>{const db=store(),s=session();const saved=saveSession(db,map,s);assert.throws(()=>saveSession(db,map,{...s,version:99}));assert.deepEqual(loadSession(db,map),saved);});
test('history idempotency and report totals',()=>{const db=store(),s=session();assert.throws(()=>archiveMatch(db,map,s));for(const t of Object.values(s.state.territories)){t.owner=0;t.troops=1;}s.state.phase='finished';s.state.winner=0;s.state.events.push({type:'income',player:0,value:3},{type:'exchange',player:0,value:12},{type:'battle',player:0,defender:1,rolls:2,attackerLoss:1,defenderLoss:2,captured:true,bonusBroken:true});const r=archiveMatch(db,map,s);archiveMatch(db,map,s);assert.equal(listHistory(db).length,1);assert.equal(r.factions[0].cardIncome,12);assert.equal(r.factions[1].casualties,2);assert.equal(matchReport(map,s).winner,0);});
test('storage failures propagate to caller',()=>{const db=store();db.setItem=()=>{throw Error('Quota exceeded');};assert.throws(()=>saveSession(db,map,session()),/Quota/);});
