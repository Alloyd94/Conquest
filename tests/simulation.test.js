import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {runBatch,seeded} from '../tools/simulation.mjs';
const map=JSON.parse(readFileSync(new URL('../maps/six-realms.json',import.meta.url)));
test('seeded simulation is reproducible and accounts for every match',()=>{const options={games:2,seed:42,maxRounds:3};const a=runBatch(map,options);assert.deepEqual(a,runBatch(map,options));assert.equal(a.matches.length,2);assert.equal(Object.values(a.totals).reduce((n,p)=>n+p.entries,0),8);assert.equal(Object.values(a.totals).reduce((n,p)=>n+p.wins,0),a.completed);});
test('seeded random stream stays in range',()=>{const r=seeded(0);for(let i=0;i<100;i++){const n=r();assert.ok(n>=0&&n<1);}});
