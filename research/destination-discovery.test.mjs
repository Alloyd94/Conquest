import test from 'node:test';import assert from 'node:assert/strict';import {discover} from './destination-discovery.mjs';
function fixture({army=40,gate=6,third=false,broken=false,short=false}={}){
 const ids=['home','start',...Array.from({length:16},(_,i)=>'e'+i),'end'];
 const map={schemaVersion:1,territories:ids.map(id=>({id,region:['e15','end'].includes(id)?'asset':'other'})),regions:[{id:'asset',bonus:8},{id:'other',bonus:0}],edges:ids.slice(1).map((id,i)=>[ids[i],id])};if(short)map.edges.push(['start','e15']);
 const state={territories:Object.fromEntries(ids.map(id=>[id,{owner:['home','start'].includes(id)?0:third&&id==='e0'?2:broken&&id==='end'?2:1,troops:id==='start'?army:id==='e0'?gate:1}]))};return {map,state};}
function run(o){const {map,state}=fixture(o);const before=JSON.stringify(state);const r=discover(map,state,0);assert.equal(JSON.stringify(state),before);return r;}
test('16 enemy steps, actual destination and cost',()=>{const [r]=run();assert.equal(r.path.length,16);assert.equal(r.required,40);assert.equal(r.deficit,0);assert.equal(r.bonus,8);});
test('underfunded route remains visible',()=>assert.equal(run({army:25})[0].deficit,15));
test('third-party transit allowed and identified',()=>assert.deepEqual(run({third:true})[0].thirdParty,[2]));
test('no denial value for already broken region',()=>assert.equal(run({broken:true}).length,0));
test('strong gate raises cost',()=>assert.ok(run({gate:30})[0].deficit>0));
test('cheaper direct route chosen',()=>assert.deepEqual(run({short:true})[0].path,['e15']));
test('interior army not treated as instantly deployable',()=>{const {map,state}=fixture();state.territories.home.troops=100;state.territories.start.troops=1;assert.equal(discover(map,state,0)[0].available,1);});
