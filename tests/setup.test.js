import test from 'node:test';import assert from 'node:assert/strict';import {makeFactions} from '../js/setup.js';
test('custom colors and personalities',()=>{const f=makeFactions([{color:3,type:'human'},{color:0,type:'ai',personality:'Economist'}]);assert.equal(f[0].name,'Crimson');assert.equal(f[1].personality,'Economist');});
test('spectator random personalities cover all five',()=>{const f=makeFactions(Array.from({length:5},(_,color)=>({color,type:'ai',personality:'Random'})),()=>.5);assert.equal(new Set(f.map(x=>x.personality)).size,5);assert.ok(f.every(x=>x.type==='ai'));});
test('duplicate colors rejected',()=>assert.throws(()=>makeFactions([{color:0,type:'human'},{color:0,type:'human'}])));

test('Balanced is opt-in, not randomly assigned',()=>{const slots=Array.from({length:12},(_,color)=>({color,type:'ai',personality:'Random'}));assert.ok(makeFactions(slots,()=>.5).every(f=>f.personality!=='Balanced'));slots[0].personality='Balanced';assert.equal(makeFactions(slots,()=>.5)[0].personality,'Balanced');});
