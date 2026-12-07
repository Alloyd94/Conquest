import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {validateMap,battlefield} from '../js/maps.js';const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url)));test('approved Europe Balance III is playable and legacy map is retained',()=>{const m=read('maps/europe-balance-iii.json');assert.deepEqual(m,read('candidates/europe-balance-iii.json'));const a=validateMap(m);assert.equal(Object.keys(a).length,181);assert.equal(m.regions.length,18);assert.equal(m.regions.reduce((s,r)=>s+r.bonus,0),72);assert.equal(m.regions.find(r=>r.id==='M').bonus,6);assert.equal(battlefield('europe').retired,true);assert.equal(battlefield(m.id).retired,true);assert.equal(battlefield(m.id).defaultTroops,65);assert.deepEqual(a['eu-95'].sort(),['eu-102','eu-64','eu-82','eu-94'].sort());});

test('Alpha 30 Europe removed only Lisbon–Estremadura; old saves retain original map',()=>{const old=read('maps/europe-balance-iii.json'),m=read('maps/europe-balance-iii-fixed.json'),a=validateMap(m);assert.equal(battlefield(m.id).retired,true);assert.equal(battlefield(m.id).defaultTroops,65);assert.deepEqual(m,{...old,id:m.id,edges:old.edges.filter(e=>!(e.includes('eu-41')&&e.includes('eu-48')))});assert.ok(!a['eu-41'].includes('eu-48'));assert.ok(!a['eu-48'].includes('eu-41'));assert.ok(validateMap(old)['eu-41'].includes('eu-48'));});

import {auditEurope} from '../tools/europe-adjacency-audit.mjs';
test('audited Europe applies reviewed topology and local art changes, preserves prior maps and remains connected',()=>{
 const old=read('maps/europe-balance-iii-fixed.json'),m=read('maps/europe-balance-iii-audited.json');
 const add=[['eu-26','eu-104'],['eu-140','eu-155'],['eu-116','eu-143'],['eu-98','eu-108'],['eu-31','eu-46'],['eu-119','eu-128'],['eu-19','eu-117'],['eu-84','eu-134'],['eu-103','eu-120'],['eu-27','eu-107'],['eu-96','eu-106'],['eu-121','eu-163'],['eu-16','eu-112'],['eu-124','eu-145']];
 const remove=[['eu-99','eu-102'],['eu-148','eu-166'],['eu-119','eu-126']];
 const extra=[['eu-101','eu-102'],['eu-123','eu-128']];
 const key=e=>e.slice().sort().join('|'),rm=new Set(remove.map(key));
 const expected=[...old.edges,...add].filter(e=>!rm.has(key(e))).concat(extra);
 assert.deepEqual(m.edges,expected);
 assert.deepEqual(m.seaCrossings,old.seaCrossings.map(e=>key(e)===key(remove[0])?extra[0]:e));
 const territoryArt=['eu-13','eu-16','eu-166','eu-123','eu-126','eu-128'],regionArt=['B','P'];
 const strip=(items,allowed)=>items.map(x=>allowed.includes(x.id)?{...x,art:{...x.art,d:null}}:x);
 assert.deepEqual({...m,id:old.id,edges:old.edges,seaCrossings:old.seaCrossings,territories:strip(m.territories,territoryArt),regions:strip(m.regions,regionArt)},{...old,territories:strip(old.territories,territoryArt),regions:strip(old.regions,regionArt)});
 for(const id of territoryArt)assert.notEqual(m.territories.find(x=>x.id===id).art.d,old.territories.find(x=>x.id===id).art.d);
 for(const id of regionArt)assert.notEqual(m.regions.find(x=>x.id===id).art.d,old.regions.find(x=>x.id===id).art.d);
 assert.equal(m.edges.length,409);assert.equal(m.seaCrossings.length,35);
 assert.equal(battlefield(old.id).retired,true);assert.equal(battlefield(m.id).retired,true);assert.equal(battlefield(m.id).defaultTroops,65);
 const a=validateMap(m);
 for(const [i,j] of [...add,...extra]){assert.ok(a[i].includes(j));assert.ok(a[j].includes(i));}
 for(const [i,j] of [...remove,['eu-13','eu-112'],['eu-41','eu-48'],['eu-176','eu-177']]){assert.ok(!a[i].includes(j));assert.ok(!a[j].includes(i));}
 const report=auditEurope(m);
 assert.equal(report.pairs,16290);assert.equal(report.landEdges,374);
 assert.deepEqual(report.invalidSeaCrossings,[]);assert.deepEqual(report.labelsOutside,[]);assert.deepEqual(report.weakLandEdges,[]);
 assert.deepEqual(report.missingCandidates.map(v=>v.ids).sort(),['eu-176|eu-177']);
 for(const e of [['eu-13','eu-112'],['eu-148','eu-166'],['eu-119','eu-126']])assert.equal(report.boundarySupport[key(e)]??0,0);
 assert.ok(report.boundarySupport[key(['eu-123','eu-128'])]>=15);
});

test('final Europe sea routes preserve strategic Sicily–Crete corridor and older saves',()=>{
 const old=read('maps/europe-balance-iii-audited.json'),m=read('maps/europe-balance-iii-final.json');
 const key=e=>e.slice().sort().join('|'),remove=key(['eu-10','eu-25']),add=[['eu-97','eu-100'],['eu-97','eu-98']];
 assert.deepEqual(m,{...old,id:m.id,edges:old.edges.filter(e=>key(e)!==remove).concat(add),seaCrossings:old.seaCrossings.filter(e=>key(e)!==remove).concat(add)});
 assert.equal(m.edges.length,410);assert.equal(m.seaCrossings.length,36);
 assert.equal(battlefield(old.id).retired,true);assert.equal(battlefield(m.id).retired,true);assert.equal(battlefield(m.id).defaultTroops,65);
 const a=validateMap(m);assert.ok(a['eu-95'].includes('eu-102'));assert.ok(a['eu-10'].includes('eu-29'));assert.ok(!a['eu-10'].includes('eu-25'));
 const report=auditEurope(m);assert.deepEqual(report.invalidSeaCrossings,[]);assert.deepEqual(report.weakLandEdges,[]);assert.deepEqual(report.missingCandidates.map(v=>v.ids).sort(),['eu-176|eu-177']);
});
