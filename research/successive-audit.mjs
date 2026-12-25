import {expedition} from './lifecycle-fixture.mjs';
import {multiplayer} from './multifaction-fixture.mjs';
import {runCampaign} from './successive-turns.mjs';
import {writeFileSync} from 'node:fs';
const rows=[];for(const name of ['weak','reserve','ready','three'])for(const seed of [17,37,57]){
 const f=name==='three'?(()=>{const {ctx}=multiplayer({bonus:4});return {map:ctx.map,state:structuredClone(ctx.before)};})():expedition({army:name==='ready'?40:8});if(name==='reserve')f.state.territories.home.troops=40;
 const start=performance.now(),r=runCampaign(f.map,f.state,{seed,executionSeed:seed+1000,maxTurns:18});rows.push({name,seed,...r,ms:performance.now()-start});console.log(name,seed,r.stop,r.winner,r.records.length,r.records.map(x=>x.action[0]).join(''),r.records.filter(x=>x.fallback).length);
}writeFileSync(new URL('successive-audit.json',import.meta.url),JSON.stringify(rows,null,2));
