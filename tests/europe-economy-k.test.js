import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {baseIncome} from '../js/economy.js';
import {income,createGame,startTurn,validateState} from '../js/engine.js';
import {BATTLEFIELDS,battlefield,validateMap} from '../js/maps.js';
import {strategicAssessment} from '../js/strategic-assessment.js';
import {regionProspects} from '../js/strategy.js';
import {aiStep} from '../js/ai.js';
import {seeded} from '../tools/simulation.mjs';
const read=id=>JSON.parse(readFileSync(new URL('../maps/'+id+'.json',import.meta.url)));
const classic=read('europe-balance-iii-final'),k=read('europe-economy-k');
test('official Europe uses K, preserves geometry and bonuses, and retires the standard map',()=>{
 assert.deepEqual(k,{...classic,id:k.id,name:k.name,economy:'diminishing-k',regions:classic.regions.map(r=>({...r,bonus:Math.round(r.bonus*1.5)}))});
 assert.equal(k.regions.reduce((s,r)=>s+r.bonus,0),112);
 assert.equal(validateMap(k)['eu-95'].includes('eu-102'),true);
 assert.equal(battlefield(classic.id).retired,true);assert.ok(!battlefield(k.id).retired);assert.equal(k.name,'Europe — Grand Campaign');assert.equal(battlefield(k.id).name,k.name);assert.deepEqual(BATTLEFIELDS.filter(b=>!b.retired&&b.id.startsWith('europe')).map(b=>b.id),[k.id]);
 assert.throws(()=>validateMap({...classic,economy:'unknown'}));
});
test('all land counts, including elimination, follow the correct formula; other maps retain classic',()=>{
 for(let t=0;t<=181;t++){assert.equal(baseIncome(k,t),t?Math.floor(2+Math.sqrt(3*t)):0);for(const m of [classic,read('world-classic'),read('united-states'),read('crown-isles'),undefined])assert.equal(baseIncome(m,t),t?Math.max(3,Math.floor(t/3)):0);}
});
test('turn start, income event, checkpoint and strategic assessment agree; JSON save round trip retains map identity',()=>{
 for(const map of [classic,k]){
 const s=createGame(map,{factions:[{type:'human'},{type:'human'}],startingTroops:100});
 for(const t of map.territories)s.territories[t.id]={owner:t.region==='Q'?0:1,troops:1};
 for(const p of s.players)p.pool=0;
 s.phase='reinforce';s.round=1;s.turn=0;s.turnStarted=false;
 const expectedBase=map===k?7:3,expectedRegional=map===k?6:4;
 assert.equal(income(map,s,0),expectedBase+expectedRegional);
 assert.equal(startTurn(map,s),expectedBase+expectedRegional);
 assert.equal(s.events.at(-1).base,expectedBase);assert.equal(s.events.at(-1).regional,expectedRegional);
 assert.equal(s.checkpoints[0].factions[0].baseIncome,expectedBase);
 assert.equal(s.checkpoints[0].factions[0].regionalIncome,expectedRegional);
 assert.equal(strategicAssessment(map,s,0).economy.income,expectedBase+expectedRegional);
 const loaded=JSON.parse(JSON.stringify(s));assert.equal(loaded.mapId,map.id);validateState(map,loaded);
 }
});
test('K AI opening and several full rounds preserve correct income records',()=>{
 const rng=seeded(320008),s=createGame(k,{factions:['Architect','Economist','Disruptor','Balanced','Strategist','Geographer','Consolidator','Architect'].map(personality=>({type:'ai',personality})),startingTroops:65});
 let actions=0;while(s.phase!=='finished'&&s.round<=3&&actions<10000){assert.ok(aiStep(k,s,rng));validateState(k,s);actions++;}
 assert.ok(s.round>=4||s.phase==='finished');const owners={};
 for(const e of s.events){if(e.type==='claim')owners[e.territory]=e.player;if(e.type==='battle'&&e.captured)owners[e.to]=e.player;if(e.type==='income'){const count=Object.values(owners).filter(p=>p===e.player).length;assert.equal(e.base,baseIncome(k,count));assert.equal(e.regional,k.regions.filter(r=>k.territories.filter(t=>t.region===r.id).every(t=>owners[t.id]===e.player)).reduce((a,r)=>a+r.bonus,0));}}
});
