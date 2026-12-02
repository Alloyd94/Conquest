import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {validateMap,battlefield} from '../js/maps.js';
const map=JSON.parse(readFileSync(new URL('../maps/united-states.json',import.meta.url)));
test('US has 48 contiguous states, 8 regions and 30 bonus troops',()=>{const a=validateMap(map);assert.equal(Object.keys(a).length,48);assert.equal(battlefield(map.id).territories,48);assert.deepEqual(map.regions.map(r=>r.bonus),[3,3,4,5,3,6,4,2]);assert.equal(map.edges.length,105);assert.ok(!a.az.includes('co')&&!a.nm.includes('ut'));assert.deepEqual([...new Set(map.territories.filter(t=>t.region==='H').flatMap(t=>a[t.id]).filter(id=>map.territories.find(t=>t.id===id).region!=='H'))],['ny']);assert.ok(map.territories.every(t=>t.art.d&&t.art.labels));});

test('US polygon boundaries match every movement edge',()=>{
 const segments=t=>t.art.d.split(/\s*M/).filter(Boolean).flatMap(part=>{const p=[...part.matchAll(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)].map(x=>[+x[1],+x[2]]);return p.map((a,i)=>[a,p[(i+1)%p.length]]);});
 const shared=(a,b,c,d)=>{const dx=b[0]-a[0],dy=b[1]-a[1],n=dx*dx+dy*dy;if(!n)return false;const cross=p=>dx*(p[1]-a[1])-dy*(p[0]-a[0]);if(Math.abs(cross(c))>1e-6||Math.abs(cross(d))>1e-6)return false;const pos=p=>((p[0]-a[0])*dx+(p[1]-a[1])*dy)/n;return Math.min(1,Math.max(pos(c),pos(d)))-Math.max(0,Math.min(pos(c),pos(d)))>1e-7;};
 const adj=validateMap(map),ts=map.territories,ss=ts.map(segments);for(let i=0;i<ts.length;i++)for(let j=i+1;j<ts.length;j++){const visible=ss[i].some(([a,b])=>ss[j].some(([c,d])=>shared(a,b,c,d)));assert.equal(visible,adj[ts[i].id].includes(ts[j].id),ts[i].id+' / '+ts[j].id);}
});
