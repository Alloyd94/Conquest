import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {functionalDefense} from '../tools/defensive-value.mjs';
const world=JSON.parse(readFileSync(new URL('../maps/world-classic.json',import.meta.url)));
const europe=JSON.parse(readFileSync(new URL('../maps/europe-balance-iii.json',import.meta.url)));
const south=world.territories.filter(t=>t.region==='B').map(t=>t.id);
function board(map,owned,stacks={}){
 return {territories:Object.fromEntries(map.territories.map(t=>[t.id,{owner:owned.includes(t.id)?0:1,troops:stacks[t.id]??1}]))};
}
function at(map,state,id){return functionalDefense(map,state,0).find(x=>x.territory===id);}
test('Central America alone cannot exclusively shelter South America while Brazil is exposed',()=>{
 const s=board(world,[...south,'central-america'],{'central-america':12,'western-us':16});
 const a=at(world,s,'central-america');
 assert.equal(a.directIncome,0);assert.equal(a.bufferedIncome,0);assert.equal(a.maxThreat,16);
 assert.equal(at(world,s,'brazil').directIncome,2);
});
test('external gateway exclusively shelters Australia',()=>{
 // Use the real Australia gateway for an unambiguous single-entry economic buffer.
 const australia=world.territories.filter(t=>t.region==='F').map(t=>t.id);
 const s=board(world,[...australia,'siam'],{siam:12,india:16});
 const a=at(world,s,'siam');
 assert.equal(a.directIncome,0);assert.equal(a.bufferedIncome,2);
 assert.deepEqual(new Set(a.shelteredTerritories),new Set(australia));
 assert.equal(a.shelteredTroops,4);
});
test('completed region frontier receives direct income credit',()=>{
 const s=board(world,south);
 assert.equal(at(world,s,'venezuela').directIncome,2);
 assert.equal(at(world,s,'brazil').directIncome,2);
});
test('former Central America choke becomes interior after expansion',()=>{
 const s=board(world,[...south,'central-america','western-us','eastern-us']);
 assert.equal(at(world,s,'central-america'),undefined);
 assert.ok(at(world,s,'western-us'));
});
test('large fortress without completed economy does not receive phantom income credit',()=>{
 const s=board(world,['siam','indonesia','new-guinea','western-australia'],{siam:20,'indonesia':8});
 const a=at(world,s,'siam');
 assert.equal(a.directIncome,0);assert.equal(a.bufferedIncome,0);
 assert.equal(a.shelteredTroops,0);
});
test('near-complete regional prospects are visible at frontier',()=>{
 const s=board(world,['venezuela','peru','brazil']);
 assert.ok(at(world,s,'brazil').nearRegions.includes('B'));
 assert.equal(at(world,s,'brazil').directIncome,0);
});
test('last territory is a distinct survival commitment',()=>{
 const s=board(world,['madagascar'],{madagascar:25});
 const a=at(world,s,'madagascar');assert.equal(a.lastTerritory,true);
 assert.equal(a.frontierCount,1);assert.equal(a.directIncome,0);
});
test('Europe uses its actual topology: completed Portugal frontier has direct economic value',()=>{
 const portugal=europe.territories.filter(t=>t.region==='D').map(t=>t.id);
 const s=board(europe,portugal);
 const result=functionalDefense(europe,s,0);
 assert.ok(result.length>0);assert.ok(result.every(a=>a.directIncome===2));
});
test('assessment is deterministic, read-only, and excludes disconnected holdings from shelter',()=>{
 const australia=world.territories.filter(t=>t.region==='F').map(t=>t.id);
 const s=board(world,[...australia,'siam','madagascar']);
 const before=JSON.stringify(s),a=functionalDefense(world,s,0);
 assert.deepEqual(a,functionalDefense(world,s,0));
 assert.equal(JSON.stringify(s),before);
 assert.ok(!at(world,s,'siam').shelteredTerritories.includes('madagascar'));
});
test('no hostile frontier produces no defensive commitments',()=>{
 const s=board(world,world.territories.map(t=>t.id));
 assert.deepEqual(functionalDefense(world,s,0),[]);
});
