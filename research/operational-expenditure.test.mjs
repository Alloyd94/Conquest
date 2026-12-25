import test from 'node:test';import assert from 'node:assert/strict';import {compileTopology} from './force-responsibility.mjs';import {observeOperation} from './operational-expenditure.mjs';
function fixture(){const ids=['home','s','a','b','c','x'];const top=compileTopology({territories:ids.map(id=>({id,region:id==='a'?'r1':id==='b'?'r2':'other'})),regions:[{id:'r1',bonus:3},{id:'r2',bonus:4},{id:'other',bonus:0}],edges:[['home','s'],['s','a'],['a','b'],['b','c'],['s','x']]});const before={territories:Object.fromEntries(ids.map((id,i)=>[id,{owner:i<2?0:1,troops:[1,40,6,3,10,12][i]}]))};const after=structuredClone(before);Object.assign(after.territories,{s:{owner:0,troops:1},a:{owner:0,troops:1},b:{owner:0,troops:30}});return {top,before,after,op:{player:0,source:'s',spearhead:'b',captured:['a','b'],attackerLoss:8,defenderLoss:9}};}
const run=f=>observeOperation(f.top,f.before,f.after,f.op);
test('accounts for casualties separately from garrisons',()=>{const r=run(fixture());assert.equal(r.army,r.remaining+r.attackerLoss+r.immobilized);assert.equal(r.immobilized,2);assert.equal(r.mobile,29)});
test('partial route yields economic accomplishments',()=>{const r=run(fixture());assert.equal(r.nominalBonusDenied,7);assert.equal(r.brokenBonuses.length,2)});
test('retained original threat requires recovery',()=>{const r=run(fixture());assert.equal(r.currentOriginalDemand,12);assert.equal(r.originalRecoveryShortfall,11);assert.equal(r.originalRecoveryConnected,true)});
test('partial return can satisfy both fronts',()=>{const r=run(fixture());assert.ok(r.resolutionOptions.options.some(o=>o.destination==='s'&&o.moved===11&&o.connectedShortfall===0))});
test('full return exposes forward position',()=>{const r=run(fixture());assert.ok(r.resolutionOptions.options.some(o=>o.destination==='s'&&o.moved===29&&o.sourceShortfall===9))});
test('rejects invented friendly troops',()=>{const f=fixture();f.after.territories.b.troops++;assert.throws(()=>run(f),/conservation/)});
test('rejects wrong enemy casualty accounting',()=>{const f=fixture();f.op.defenderLoss--;assert.throws(()=>run(f),/enemy troop/)});
test('rejects unrecorded conquest',()=>{const f=fixture();f.op.captured.pop();assert.throws(()=>run(f),/ownership/)});
test('rejects unsettled advance',()=>{const f=fixture();f.after.pendingAdvance={from:'a',to:'b'};assert.throws(()=>run(f),/unsettled/)});
test('read only',()=>{const f=fixture(),copy=structuredClone(f.after);run(f);assert.deepEqual(f.after,copy)});
test('source threat removed when no alternate enemy connection',()=>{const f=fixture();f.top.g.get('s').delete('x');f.top.g.get('x').delete('s');const r=run(f);assert.equal(r.currentOriginalDemand,1);assert.equal(r.originalRecoveryShortfall,0)});
test('rejects reversed capture route',()=>{const f=fixture();f.op.captured.reverse();assert.throws(()=>run(f),/route/)});
test('rejects enemy ownership changes outside operation',()=>{const f=fixture();f.after.territories.x.owner=2;assert.throws(()=>run(f),/enemy change/)});
test('no captures still records inflicted damage',()=>{const f=fixture();f.after=structuredClone(f.before);f.after.territories.s.troops=38;f.after.territories.a.troops=4;Object.assign(f.op,{spearhead:'s',captured:[],attackerLoss:2,defenderLoss:2});const r=run(f);assert.equal(r.remaining,38);assert.equal(r.nominalBonusDenied,0);assert.equal(r.defenderLoss,2)});
