import test from 'node:test';import assert from 'node:assert/strict';import {urgentAttack} from '../js/urgency.js';
function fixture(){const t={a:{owner:0,troops:15},b:{owner:1,troops:12},c:{owner:1,troops:1},d:{owner:0,troops:3},e:{owner:1,troops:4}},regions=[{id:'A',ids:['a','d'],bonus:2},{id:'B',ids:['b','c','e'],bonus:8}],adj={a:['b','d'],b:['a','c'],c:['b','e'],d:['a'],e:['c']};return {p:0,t,regions,held:{A:0,B:1},byRegion:Object.fromEntries(regions.map(r=>[r.id,r])),byId:Object.fromEntries(regions.flatMap(r=>r.ids.map(k=>[k,{region:r.id}]))),land:['a','d'],powers:[30,70],reserve:()=>1,w:{guard:.6},enemies:i=>adj[i].filter(j=>t[j].owner!==0),state:{players:[{personality:'Strategist'}]},adj};}
test('economic pressure permits a bounded near-parity bonus break',()=>{const c=fixture();assert.ok(urgentAttack(c,'a','b',19));});
test('no urgency without economic pressure',()=>{const c=fixture();c.regions[1].bonus=2;assert.equal(urgentAttack(c,'a','b',19),null);});
test('no suicidal attack',()=>{const c=fixture();c.t.a.troops=9;assert.equal(urgentAttack(c,'a','b',19),null);});
test('protect a held choke against independent threats',()=>{const c=fixture();c.adj.a.push('e');assert.equal(urgentAttack(c,'a','b',19),null);});
test('defensive deficit blocks urgency',()=>{const c=fixture();c.reserve=i=>i==='d'?4:1;assert.equal(urgentAttack(c,'a','b',19),null);});
test('personality changes risk tolerance',()=>{const c=fixture();assert.ok(urgentAttack(c,'a','b',19));c.state.players[0].personality='Architect';assert.equal(urgentAttack(c,'a','b',19),null);});
