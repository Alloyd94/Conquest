import test from 'node:test';
import assert from 'node:assert/strict';
import {fixtures,replayFixture} from './playtest-defense-audit.mjs';
import {createOutcomeContext} from './unified-outcomes.mjs';
import {discoverObjectives} from './objective-discovery.mjs';
import {rankPositioning} from './objective-positioning.mjs';
import {expedition} from './lifecycle-fixture.mjs';
import {deadlock} from './urgency-deadlock-fixture.mjs';
const options={initial:8,maximum:8,samples:8,maxRoutes:9,maxRolls:480000,maxDefense:2,maxMobilize:2};
function ctxFor(id){const f=fixtures.cases.find(x=>x.id===id),{map,state}=replayFixture(f);return {ctx:createOutcomeContext(map,state),f};}
test('objective discovery deterministic, legal, bounded and read-only',()=>{
 const {ctx}=ctxFor('crimson-round6'),before=structuredClone(ctx.before),a=discoverObjectives(ctx);
 assert.deepEqual(a,discoverObjectives(ctx));assert.deepEqual(ctx.before,before);
 assert.ok(a.objectiveExpanded<=a.limits.maxExpanded);
 for(const pool of [a.shortlist,a.preparation]){
  assert.ok(pool.length<=12);assert.equal(new Set(pool.map(r=>r.label)).size,pool.length);
  for(const r of pool){assert.equal(ctx.before.territories[r.source].owner,ctx.player);assert.ok(r.path.length<=a.limits.maxDepth);
   assert.equal(new Set([r.source,...r.path]).size,r.path.length+1);
   for(const [i,x] of r.path.entries()){assert.notEqual(ctx.before.territories[x].owner,ctx.player);assert.ok(ctx.top.g.get(i?r.path[i-1]:r.source).has(x));}
  }
 }
 assert.ok(a.preparation.every(r=>r.preparationOnly));assert.ok(a.shortlist.every(r=>!r.preparationOnly));
 const tiny=discoverObjectives(ctx,{maxDepth:1,beamWidth:1,maxExpanded:2,maxCandidates:2});
 assert.ok(tiny.objectiveExpanded<=2);assert.ok(tiny.shortlist.every(r=>r.path.length===1));
});
test('Ontario South America completion and distinct disruption both survive to final comparison',()=>{
 const {ctx,f}=ctxFor('crimson-round6'),a=rankPositioning(ctx,{...options,seed:f.seed});
 const goal=f.routes.find(r=>r.includes('peru')),raid=f.routes.find(r=>r.at(-1)==='venezuela');
 assert.ok(a.selectedRoutes.includes(JSON.stringify(goal)));assert.ok(a.selectedRoutes.includes(JSON.stringify(raid)));
 assert.equal(a.status,'conditional-agreement');
});
test('direct Egypt disruption is considered; offensive alternatives can win',()=>{
 const {ctx,f}=ctxFor('jade-round24'),a=rankPositioning(ctx,{...options,seed:f.seed});
 assert.ok(a.selectedRoutes.includes(JSON.stringify(['southern-europe','egypt'])));
 assert.equal(a.preferred.action,'attack-now');
 assert.ok(a.policies[0].ranking.find(r=>r.label===JSON.stringify(['southern-europe','egypt'])&&r.action==='attack-now').score>0);
});
test('R36 retains comparable four-capture Africa operation, not necessarily exact route ordering',()=>{
 const {ctx,f}=ctxFor('jade-round36'),a=rankPositioning(ctx,{...options,seed:f.seed});
 const wanted=new Set(['east-africa','madagascar','south-africa','congo']);
 assert.ok(a.selectedRoutes.some(l=>{const [source,...path]=JSON.parse(l);return source==='middle-east'&&path.length===wanted.size&&path.every(x=>wanted.has(x));}));
 assert.equal(a.preferred.action,'attack-now');
});
test('heavy-front retains genuine defense and reinforces threatened base; inferior deadlock does not force suicidal attack',()=>{
 const h=expedition({army:4});h.state.territories.home.troops=80;for(const id of ['a','b','c','d','x','y'])h.state.territories[id].troops=50;
 const a=rankPositioning(createOutcomeContext(h.map,h.state),options);
 // The identical full transfer can also be an offensive mobilization.
 assert.ok(['defend','mobilize'].includes(a.preferred.action));
 assert.equal(a.preferred.move.from,'home');assert.equal(a.preferred.move.to,'base');assert.equal(a.preferred.move.amount,79);
 assert.ok(a.policies[0].ranking.some(r=>r.action==='defend'&&r.move.to==='base'&&r.score>0));
 const d=deadlock('inferior'),b=rankPositioning(createOutcomeContext(d.map,d.state),options);assert.equal(b.preferred.action,'hold');
});
test('remembered operation remains a candidate, not an automatic attack',()=>{
 const {ctx,f}=ctxFor('crimson-round6'),[source,...path]=f.routes[1];
 const remembered={source,path,label:JSON.stringify([source,...path]),preparationOnly:false};
 const a=rankPositioning(ctx,{...options,seed:f.seed,remembered});
 assert.ok(a.selectedRoutes.includes(remembered.label));assert.equal(a.status,'conditional-agreement');
});
