import test from 'node:test';import assert from 'node:assert/strict';import {makeFactions} from '../js/setup.js';
test('custom colors and personalities',()=>{const f=makeFactions([{color:3,type:'human'},{color:0,type:'ai',personality:'Economist'}]);assert.equal(f[0].name,'Crimson');assert.equal(f[1].personality,'Economist');});
test('spectator random personalities cover all six',()=>{const f=makeFactions(Array.from({length:6},(_,color)=>({color,type:'ai',personality:'Random'})),()=>.5);assert.equal(new Set(f.map(x=>x.personality)).size,6);assert.ok(f.every(x=>x.type==='ai'));});
test('duplicate colors rejected',()=>assert.throws(()=>makeFactions([{color:0,type:'human'},{color:0,type:'human'}])));

test('Architect is opt-in; Balanced joins Random',()=>{const slots=Array.from({length:12},(_,color)=>({color,type:'ai',personality:'Random'}));assert.ok(makeFactions(slots,()=>.5).every(f=>f.personality!=='Architect'));assert.equal(new Set(makeFactions(slots,()=>.5).map(f=>f.personality)).size,6);assert.ok(makeFactions(slots,()=>.5).some(f=>f.personality==='Balanced'));slots[0].personality='Architect';assert.equal(makeFactions(slots,()=>.5)[0].personality,'Architect');});
