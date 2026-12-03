import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {strategicExposure,breakthroughExposure} from '../tools/exposure.mjs';
const map=JSON.parse(readFileSync(new URL('../maps/world-classic.json',import.meta.url)));
function board(own,stacks={}){
 return {territories:Object.fromEntries(map.territories.map(t=>[t.id,{owner:own.includes(t.id)?0:1,troops:stacks[t.id]??1}]))};
}
const south=map.territories.filter(t=>t.region==='B').map(t=>t.id);
const australia=map.territories.filter(t=>t.region==='F').map(t=>t.id);
test('large interior army does not imply frontier coverage',()=>{
 const s=board(south,{argentina:100,venezuela:1,brazil:1,'central-america':15,'north-africa':15});
 const a=strategicExposure(map,s,0);
 assert.equal(a.totalTroops,103);assert.equal(a.frontierTroops,2);assert.equal(a.interiorTroops,101);
 assert.deepEqual(new Set(a.regions[0].weakGates),new Set(['venezuela','brazil']));
});
test('independent regional entrances are not counted as separate bonuses',()=>{
 const a=strategicExposure(map,board(south),0);
 assert.equal(a.regions.length,1);assert.equal(a.regions[0].bonus,2);
 assert.deepEqual(new Set(a.regions[0].directGates),new Set(['venezuela','brazil']));
});
test('external buffer is visible in economic exposure',()=>{
 const a=strategicExposure(map,board([...australia,'siam'],{siam:2,india:20}),0);
 assert.deepEqual(a.regions.find(r=>r.id==='F').bufferGates,['siam']);
 assert.deepEqual(a.regions.find(r=>r.id==='F').weakGates,['siam']);
});
test('breakthrough reveals nearby income without crediting an unbroken bonus as denied',()=>{
 const s=board(map.territories.filter(t=>!australia.includes(t.id)&&t.id!=='siam').map(t=>t.id),{india:20,siam:3});
 const a=breakthroughExposure(map,s,0,'india','siam',{sourceTroops:3,targetTroops:14});
 assert.equal(a.deniedIncome,0);assert.ok(a.nextThreatenedRegions.includes('F'));assert.equal(a.nextThreatenedIncome,2);
 assert.ok(a.nextEnemyTerritories.includes('indonesia'));assert.ok(a.newEnemyFronts.includes('indonesia'));
});
test('capture in an already incomplete enemy region cannot deny its bonus',()=>{
 const s=board(['central-america',...south],{'central-america':20,'western-us':3,'eastern-us':15});
 const a=breakthroughExposure(map,s,0,'central-america','western-us',{sourceTroops:2,targetTroops:15});
 assert.equal(a.deniedIncome,0);assert.ok(!a.brokenRegions.includes('A'));
 assert.ok(a.weakerOwnFronts.includes('central-america'));
});
test('capture can break a genuinely held bonus while weakening the attackers remaining frontier',()=>{
 const s=board(['venezuela','peru','argentina'],{venezuela:20,'central-america':3,brazil:15});
 const a=breakthroughExposure(map,s,0,'venezuela','central-america',{sourceTroops:2,targetTroops:15});
 assert.equal(a.deniedIncome,5);assert.ok(a.brokenRegions.includes('A'));
 assert.ok(a.weakerOwnFronts.includes('venezuela'));
});
test('hypothetical capture is deterministic and read-only',()=>{
 const s=board(['central-america',...south],{'central-america':20});
 const before=JSON.stringify(s),opts={sourceTroops:3,targetTroops:15};
 assert.deepEqual(breakthroughExposure(map,s,0,'central-america','western-us',opts),breakthroughExposure(map,s,0,'central-america','western-us',opts));
 assert.equal(JSON.stringify(s),before);
 assert.throws(()=>breakthroughExposure(map,s,0,'central-america','western-us',{sourceTroops:10,targetTroops:20}));
 assert.throws(()=>breakthroughExposure(map,s,0,'central-america','japan',opts));
});
test('eliminated faction has empty exposure',()=>{
 const a=strategicExposure(map,board([]),0);assert.equal(a.totalTroops,0);assert.deepEqual(a.fronts,[]);assert.deepEqual(a.regions,[]);
});
