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

test('direct threats do not absorb distant defenders through a connected chain',()=>{
 const map={schemaVersion:1,territories:['a','b','c','x','y'].map(id=>({id,region:'R'})),regions:[{id:'R',bonus:2}],edges:[['a','x'],['b','x'],['b','y'],['c','y']]};
 const s=board(map,['a','b','c'],{a:12,b:10,c:20,x:33,y:8});
 const a=strategicAssessment(map,s,0);
 assert.equal(a.geography.threatNetworks.length,1);
 const x=a.geography.directThreats.find(t=>t.hostile==='x');
 assert.deepEqual(x.fronts,['a','b']);assert.equal(x.troops,22);assert.equal(x.hostileTroops,33);
 assert.equal(a.geography.directThreats.find(t=>t.hostile==='y').troops,30);
});
test('capture relieves every friendly frontier whose only hostile neighbor was target',()=>{
 const map={schemaVersion:1,territories:['a','b','x','y'].map(id=>({id,region:'R'})),regions:[{id:'R',bonus:2}],edges:[['a','x'],['b','x'],['x','y']]};
 const a=strategicAssessment(map,board(map,['a','b'],{a:10}),0);
 const o=a.opportunities.find(o=>o.from==='a'&&o.to==='x');
 assert.deepEqual(o.relievedFronts,['a','b']);assert.equal(o.frontierCountDelta,-1);
});
test('continuous economy remains visible despite territorial churn and missing historical boards',()=>{
 const own=world.territories.filter(x=>x.region==='F').map(x=>x.id).concat('siam');
 const s=board(world,own,{siam:22});
 s.checkpoints=Array.from({length:8},(_,i)=>({kind:'round',round:i+1,factions:[
 {id:0,territories:own.length,troops:26+i,baseIncome:3,regionalIncome:2},
 {id:1,territories:42-own.length,troops:60,baseIncome:12,regionalIncome:4}
 ]}));
 s.events=Array.from({length:8},(_,i)=>({type:'battle',round:2+Math.floor(i/2),player:i%2,defender:1-i%2,captured:true}));
 const a=strategicAssessment(world,s,0);
 assert.equal(a.continuity.uninterruptedRegionalIncome,true);
 assert.equal(a.continuity.minimumRegionalIncome,2);assert.equal(a.continuity.continuouslyHeldRegions,null);
 assert.equal(a.continuity.captures,4);assert.equal(a.continuity.losses,4);
 s.checkpoints.forEach(c=>c.board=world.territories.map(t=>[s.territories[t.id].owner,s.territories[t.id].troops]));
 const b=strategicAssessment(world,s,0);
 assert.deepEqual(b.continuity.continuouslyHeldRegions,['F']);assert.equal(b.continuity.continuouslyHeldIncome,2);
});
test('intermittent economic control is not treated as uninterrupted income',()=>{
 const s=board(world,['central-america','venezuela','peru']);
 s.checkpoints=Array.from({length:8},(_,i)=>({kind:'round',round:i+1,factions:[
 {id:0,territories:3,troops:3,baseIncome:3,regionalIncome:i===3?0:2},
 {id:1,territories:39,troops:40,baseIncome:13,regionalIncome:4}]}));
 const a=strategicAssessment(world,s,0);
 assert.equal(a.continuity.uninterruptedRegionalIncome,false);assert.equal(a.continuity.regionalRounds,7);
});
