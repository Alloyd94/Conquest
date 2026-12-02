import test from 'node:test';
import assert from 'node:assert/strict';
import {survivalPressure,survivalAttack} from '../js/urgency.js';
function fixture(){const t={a:{owner:0,troops:22},b:{owner:1,troops:16},c:{owner:2,troops:16}};for(let i=0;i<90;i++)t['x'+i]={owner:1,troops:5};const regions=[{id:'A',ids:['a'],bonus:0},{id:'B',ids:['b',...Array.from({length:90},(_,i)=>'x'+i)],bonus:30},{id:'C',ids:['c'],bonus:2}];return {p:0,t,land:['a'],regions,held:{A:null,B:1,C:2},byRegion:Object.fromEntries(regions.map(r=>[r.id,r])),byId:{a:{region:'A'},b:{region:'B'},c:{region:'C'}},w:{guard:.6},enemies:()=>['b','c'],state:{phase:'attack',round:70,players:[{personality:'Consolidator',goal:'B'},{},{ }]}};}
test('extreme disparity increases willingness without forced target',()=>{const c=fixture();c.survival=survivalPressure(c);assert(c.survival>.7);assert(survivalAttack(c,'a','b',25));assert(survivalAttack(c,'a','c',25));});
test('no pressure during setup or parity',()=>{const c=fixture();c.state.phase='draft';assert.equal(survivalPressure(c),0);c.state.phase='attack';for(const t of Object.values(c.t))t.owner=0;assert.equal(survivalPressure(c),0);});
test('independent threatened home front is preserved',()=>{const c=fixture();c.survival=1;c.held.A=0;c.t.c.troops=100;assert.equal(survivalAttack(c,'a','b',25),null);});
test('no hopeless or purposeless attack',()=>{const c=fixture();c.survival=1;c.t.a.troops=3;assert.equal(survivalAttack(c,'a','b',25),null);c.t.a.troops=22;c.held.B=null;c.state.players[0].goal=null;assert.equal(survivalAttack(c,'a','b',25),null);});
