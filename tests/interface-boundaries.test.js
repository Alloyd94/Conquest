import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGame} from '../js/engine.js';
import {canSelectTerritory,chooseTerritory} from '../js/selection.js';
import {createSession,matchReport,reportText} from '../js/storage.js';
const map=JSON.parse(readFileSync(new URL('../maps/six-realms.json',import.meta.url)));
test('selection during draft and paused play',()=>{
 const s=createGame(map,{factions:[{type:'human'},{type:'ai',personality:'Economist'}],startingTroops:30,first:0});
 const id=map.territories[0].id;
 assert.equal(canSelectTerritory(map,s,null,null,id),true);
 assert.deepEqual(chooseTerritory(map,s,null,null,id,false),{source:id,target:null});
 assert.deepEqual(chooseTerritory(map,s,id,null,id,false),{source:null,target:null});
 assert.equal(chooseTerritory(map,s,null,null,id,true),null);
 s.pendingAdvance={from:id,to:id};assert.equal(canSelectTerritory(map,s,null,null,id),false);
});
test('attack selection switches source and clears target',()=>{
 const s=createGame(map,{factions:[{type:'human'},{type:'ai',personality:'Economist'}],startingTroops:30,first:0});
 const [a,b]=map.edges[0];s.phase='attack';s.territories[a]={owner:0,troops:5};s.territories[b]={owner:1,troops:2};
 assert.deepEqual(chooseTerritory(map,s,null,null,a,false),{source:a,target:null});
 assert.deepEqual(chooseTerritory(map,s,a,null,b,false),{source:a,target:b});
 assert.deepEqual(chooseTerritory(map,s,a,b,a,false),{source:null,target:null});
});
test('report export labels local player without changing internal type',()=>{
 const s=createGame(map,{factions:[{type:'human'},{type:'ai',personality:'Economist'}],startingTroops:30,first:0});
 const report=matchReport(map,createSession(s,'label-test','2026-11-30T00:00:00Z'));
 assert.equal(report.factions[0].type,'human');assert.match(reportText(report),/Amber \(Player\)/);
});
test('setup view imports without DOM',async()=>{assert.equal(typeof (await import('../js/setup-view.js')).createSetupView,'function');});
