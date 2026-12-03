import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {strategicAssessment} from '../tools/strategic-assessment.mjs';
const world=JSON.parse(readFileSync(new URL('../maps/world-classic.json',import.meta.url)));
const europe=JSON.parse(readFileSync(new URL('../maps/europe-balance-iii.json',import.meta.url)));
function board(map,own,stacks={}){
 return {round:9,territories:Object.fromEntries(map.territories.map(t=>[t.id,{owner:own.includes(t.id)?0:1,troops:stacks[t.id]??1}]))};
}
test('containment and opportunity coexist without ordering an attack',()=>{
 const s=board(world,['central-america','venezuela','peru'],{'central-america':22,'western-us':33,peru:4,brazil:4});
 const a=strategicAssessment(world,s,0),f=a.geography.commitments.find(x=>x.territory==='central-america');
 assert.equal(f.troops,22);assert.equal(f.maxThreat,33);assert.ok(f.armyShare>.7);
 assert.equal(a.economy.regional,0);assert.ok(a.opportunities.some(x=>x.from==='peru'&&x.to==='brazil'));
 assert.equal(a.trajectory.status,'insufficient-history');
});
test('economic gateway and military distribution are linked without treating all troops as spare',()=>{
 const own=world.territories.filter(x=>x.region==='F').map(x=>x.id).concat('siam');
 const s=board(world,own,{siam:22,india:33});
 const a=strategicAssessment(world,s,0);
 const f=a.geography.commitments.find(x=>x.territory==='siam');
 assert.equal(f.protectedIncome,2);assert.equal(a.economy.regional,2);
 assert.equal(a.military.frontier,22);assert.equal(a.military.interior,4);
 assert.equal(a.geography.components.length,1);
});
test('strong economy and uneven frontier coverage can coexist on the actual Europe map',()=>{
 const own=europe.territories.filter(x=>x.region==='D').map(x=>x.id);
 const s=board(europe,own);
 const a=strategicAssessment(europe,s,0);
 assert.equal(a.economy.regional,2);assert.ok(a.geography.commitments.length>0);
 assert.ok(a.geography.commitments.every(f=>f.protectedIncome===2));
 assert.equal(a.board.length,2);
});
test('same local board, different relative historical trajectory',()=>{
 const s=board(world,['central-america','venezuela','peru'],{'central-america':22,'western-us':33});
 function history(rivalStart){return Array.from({length:8},(_,i)=>({kind:'round',round:i+1,factions:[
 {id:0,territories:3,troops:24,baseIncome:3,regionalIncome:0},
 {id:1,territories:39,troops:80,baseIncome:13,regionalIncome:rivalStart+i}
 ]}));}
 s.checkpoints=history(0);const a=strategicAssessment(world,s,0);
 s.checkpoints=history(10);const b=strategicAssessment(world,s,0);
 assert.deepEqual(a.geography,b.geography);assert.notEqual(a.relative[0].ownRelativeIncomeTrend,b.relative[0].ownRelativeIncomeTrend);
});
test('deterministic read-only assessment; disconnected armies remain separate',()=>{
 const s=board(world,['madagascar','central-america']);
 const before=JSON.stringify(s),a=strategicAssessment(world,s,0);
 assert.deepEqual(a,strategicAssessment(world,s,0));assert.equal(JSON.stringify(s),before);
 assert.equal(a.geography.components.length,2);
 assert.equal(a.military.total,a.military.frontier+a.military.interior);
});
test('equal territorial and economic positions do not produce an artificial leader target',()=>{
 const own=world.territories.slice(0,21).map(x=>x.id);
 const s=board(world,own);
 const a=strategicAssessment(world,s,0);
 assert.equal(a.relative[0].troopGap,0);assert.equal(a.relative[0].landShare,.5);
 assert.ok(a.opportunities.every(x=>x.defender===1));assert.ok(!('target' in a));
});

test('shared hostile stack is counted once across two European frontier positions',()=>{
 const s=board(europe,['eu-54','eu-59'],{'eu-55':33,'eu-54':10,'eu-59':12});
 const a=strategicAssessment(europe,s,0),n=a.geography.threatNetworks.find(n=>n.fronts.includes('eu-54'));
 assert.ok(n.fronts.includes('eu-59'));assert.equal(n.troops,22);
 assert.ok(n.sharedThreats.includes('eu-55'));
 assert.equal(n.hostiles.filter(h=>h.territory==='eu-55').length,1);
 assert.equal(n.hostileTroops,n.hostiles.reduce((v,h)=>v+h.troops,0));
 assert.equal(a.availability.largestNetworkShare,1);
});
test('absolute gains and falling income share coexist',()=>{
 const s=board(world,['central-america','venezuela','peru']);
 s.checkpoints=Array.from({length:8},(_,i)=>({kind:'round',round:i+1,factions:[
 {id:0,territories:3,troops:3+i,baseIncome:3,regionalIncome:0},
 {id:1,territories:39,troops:40+i,baseIncome:13,regionalIncome:i}]}));
 const a=strategicAssessment(world,s,0);
 assert.equal(a.relativeContext.absoluteGainRelativeDecline,true);
 assert.equal(a.relativeContext.absoluteIncomeDelta,0);
 assert.ok(a.relativeContext.incomeShareDelta<0);
});
test('capture geometry identifies new frontier obligations without assuming combat success',()=>{
 const s=board(world,['central-america','venezuela','peru']);
 const a=strategicAssessment(world,s,0);
 const o=a.opportunities.find(x=>x.from==='peru'&&x.to==='argentina');
 assert.ok(o.sourceRemainsFrontier);assert.ok(o.targetIsFrontier);
 assert.equal(o.frontierCountDelta,1);
 assert.ok(o.networkFronts.includes('peru'));
 assert.equal(o.attackableTroops,0);
});
test('frontier networks partition friendly frontier troops; interior availability is an upper bound',()=>{
 const s=board(world,world.territories.filter(x=>x.region==='F').map(x=>x.id).concat('siam'),{siam:22});
 const a=strategicAssessment(world,s,0);
 assert.equal(a.geography.threatNetworks.reduce((v,n)=>v+n.troops,0),a.military.frontier);
 assert.equal(a.availability.interiorAboveGarrison,0);
});
