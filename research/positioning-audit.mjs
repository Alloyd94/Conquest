import {expedition,seeded} from './lifecycle-fixture.mjs';
import {positioningTurn} from './positioning.mjs';
import {writeFileSync} from 'node:fs';
const rows=[];
for(const [name,army,reserve,enemy] of [['reserve',8,40,null],['interior',4,80,null],['heavy-front',4,80,50],['ready',40,1,null],['weak',8,1,null]])for(const seed of [17,37,57]){
 const f=expedition({army});f.state.territories.home.troops=reserve;if(enemy!==null)for(const id of ['a','b','c','d','x','y'])f.state.territories[id].troops=enemy;
 const start=performance.now(),r=positioningTurn(f.map,f.state,{forecast:{samples:12,initial:8,maximum:16,seed},rng:seeded(seed+1000),samples:12,seed});
 rows.push({name,army,reserve,enemy,seed,status:r.status,action:r.intent?.action??null,move:r.intent?.move??null,path:r.pendingPreparation?.path??null,score:r.intent?.score??null,prior:r.ranking.policies[0]?.ranking.filter(x=>!x.move)[0],captures:r.captured,rolls:r.ranking.rolls,ms:performance.now()-start,top:r.ranking.policies[0]?.ranking.slice(0,4).map(x=>({action:x.action,score:x.score,move:x.move??null}))});
}
writeFileSync(new URL('positioning-audit.json',import.meta.url),JSON.stringify(rows,null,2));console.table(rows.map(({name,seed,status,action,move,score,prior,captures,rolls})=>({name,seed,status,action,amount:move?.amount,score:score?.toFixed(2),previous:prior?.action,captures:captures?.length,rolls})));
