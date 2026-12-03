import {mkdtempSync,cpSync,readFileSync,writeFileSync,rmSync,mkdirSync,createWriteStream} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createGame,validateState} from '../js/engine.js';
import {aiStep} from '../js/ai.js';
import {seeded} from './simulation.mjs';
const cases=[{map:'crown-isles',seed:2001,personalities:Array(6).fill('Architect')},{map:'six-realms',seed:2201,personalities:['Disruptor','Architect','Consolidator']}];
const dir=mkdtempSync(join(tmpdir(),'conquest-trace-'));
const digest=s=>createHash('sha256').update(JSON.stringify(s)).digest('hex');
function patch(file,pairs){
 const path=join(dir,'js',file);let src=readFileSync(path,'utf8');
 for(const [before,after] of pairs){assert.equal(src.split(before).length,2,'Trace anchor must occur exactly once: '+file+' '+before);src=src.replace(before,after);}
 writeFileSync(path,src);
}
try{
 cpSync(new URL('../js',import.meta.url),join(dir,'js'),{recursive:true});
 writeFileSync(join(dir,'package.json'),'{"type":"module"}');
 // The sink is external to state. Patch only a temporary copy, never shipped modules.
 const emit=(stage,expr)=>'globalThis.__conquestAuditTrace?.('+JSON.stringify(stage)+','+expr+');';
 patch('ai.js',[
 ['const a=c.t[i].troops-1,d=c.t[j].troops,r=c.reserve(i);','const a=c.t[i].troops-1,d=c.t[j].troops,r=c.reserve(i);'+emit('legacy-candidate','{i,j,a,d,r}')],
 ["&&c.held[c.byId[j].region]!==c.leader)continue;","&&c.held[c.byId[j].region]!==c.leader){"+emit('legacy-recover','{i,j,a,d,r}')+"continue;}"],
 ['if(ready&&((a<normal&&!urgent)||a-Math.max(1,d*.8)<Math.min(2,r-1)))continue;','if(ready&&((a<normal&&!urgent)||a-Math.max(1,d*.8)<Math.min(2,r-1))){'+emit('legacy-readiness','{i,j,a,d,r,normal,urgent}')+'continue;}'],
 ['if(extra===-Infinity)continue;','if(extra===-Infinity){'+emit('legacy-architect','{i,j,a,d,r}')+'continue;}'],
 ['if(!plan||s.aiTurn.rolls>=map.territories.length*12){beginFortify(s);return true;}',''+emit('attack-choice','{plan,rolls:s.aiTurn.rolls,cap:map.territories.length*12}')+'if(!plan||s.aiTurn.rolls>=map.territories.length*12){beginFortify(s);return true;}'],
 ['const plan=reinforcementPlan(map,s,c);','const plan=reinforcementPlan(map,s,c);'+emit('reinforcement-choice','plan')],
 ['const m=chooseAdvance(map,s,c),inherited=inheritPurpose(s,m.a,m.b);','const m=chooseAdvance(map,s,c),inherited=inheritPurpose(s,m.a,m.b);'+emit('advance-choice','m')],
 ['const m=chooseFortification(map,s,c);if(m)','const m=chooseFortification(map,s,c);'+emit('fortification-choice','m')+'if(m)']
 ]);
 patch('disruptor.js',[
 ['if(ready&&a<normal&&!urgent)continue;',emit('disruptor-candidate','{i,j,a,d,normal,urgent,ready}')+'if(ready&&a<normal&&!urgent){'+emit('disruptor-readiness','{i,j,a,d,normal}')+'continue;}']
 ]);
 patch('attack-planner.js',[
 ['if(!local)continue;','if(!local){'+emit('missing-interpretation','{i,j,base}')+'continue;}'],
 ["if(!projection){if(base.v>=0)", "if(!projection){"+emit('projection-fallback','{i,j,base,hold}')+"if(base.v>=0)"],
 ['if(defense.dangerous)continue;','if(defense.dangerous){'+emit('defensive-veto','{i,j,base,hold,defense,local,loss:projection.loss,sourceTroops:projection.sourceTroops,targetTroops:projection.targetTroops}')+'continue;}'],
 ['if(rank<0)continue;',emit('strategic-rank','{i,j,base,rank,strategic,hold,security,purpose,defense,local}')+'if(rank<0)continue;']
 ]);
 patch('reinforcement-planner.js',[
 ['if(overlap.duplicateRegion)continue;','if(overlap.duplicateRegion){'+emit('funded-overlap','{id:e.id,from:e.from,to:e.to,overlap}')+'continue;}'],
 ['const need=readiness(e);\n  if(!need)continue;','const need=readiness(e);\n  if(!need){'+emit('already-funded','{id:e.id,from:e.from,to:e.to,score:e.score,hold}')+'continue;}'],
 ['if(merit<=0)continue;','if(merit<=0){'+emit('investment-merit','{id:e.id,from:e.from,to:e.to,need,post,hold}')+'continue;}'],
 ['options.sort(order);',emit('investment-options','options')+'options.sort(order);'],
 ['const i=ranked[0].i,f=defenseById.get(i);',emit('preservation-options','ranked')+'const i=ranked[0].i,f=defenseById.get(i);']
 ]);
 patch('movement-planner.js',[
 ['let best={a,b,n:0,score:0,mode:\'retain\'};',emit('advance-floor','{a,b,floor,limit}')+"let best={a,b,n:0,score:0,mode:'retain'};"],
 ['// If values tie,',emit('advance-option','{a,b,n,score}')+'// If values tie,'],
 ['if(limit<1)continue;',emit('fortification-floor','{a,floor,limit}')+'if(limit<1)continue;'],
 ['if(score>.01&&(!best||score>best.score+1e-9))',emit('fortification-option','{a,b,n,gain,score}')+'if(score>.01&&(!best||score>best.score+1e-9))']
 ]);
 const {aiStep:tracedStep}=await import(pathToFileURL(join(dir,'js','ai.js')).href);
 mkdirSync('decision-trace-results',{recursive:true});
 for(const spec of cases){
  const map=JSON.parse(readFileSync(new URL('../maps/'+spec.map+'.json',import.meta.url)));
  const initial=createGame(map,{factions:spec.personalities.map(personality=>({type:'ai',personality})),startingTroops:36});
  const baseline=structuredClone(initial),traced=structuredClone(initial);
  const a=seeded(spec.seed),b=seeded(spec.seed);let drawsA=0,drawsB=0,actions=0;
  const counts={},first={},last={},strongest={};let records=[],meta=null;
  const path='decision-trace-results/'+spec.map+'.jsonl';
  const out=createWriteStream(path);let streamError=null;out.on('error',e=>{streamError=e;});
  globalThis.__conquestAuditTrace=(stage,data)=>{
   counts[stage]=(counts[stage]??0)+1;
   const entry={...meta,stage,data};
   if(!first[stage])first[stage]=structuredClone(entry);
   last[stage]=structuredClone(entry);
   const ratio=data?.a!==undefined&&data?.d>0?data.a/data.d:data?.i&&data?.j?((traced.territories[data.i]?.troops??1)-1)/Math.max(1,traced.territories[data.j]?.troops??1):0;
   if(ratio>(strongest[stage]?.ratio??0))strongest[stage]={ratio,entry:structuredClone(entry)};
   records.push(entry);
  };
  while(baseline.phase!=='finished'&&baseline.round<=150&&actions<100000){
   meta={round:traced.round,player:traced.turn,phase:traced.phase,action:actions};
   records=[];
   assert.equal(aiStep(map,baseline,()=>{drawsA++;return a();}),tracedStep(map,traced,()=>{drawsB++;return b();}));
   actions++;validateState(map,baseline);validateState(map,traced);
   assert.equal(drawsA,drawsB,'RNG divergence at '+actions);
   // Compare full states at round changes and campaign end, compact board and latest event each action.
   const compact=s=>[s.phase,s.round,s.turn,s.territories,s.pendingAdvance,s.aiTurn,s.players,s.events.length,s.events.at(-1)];
   assert.deepEqual(compact(baseline),compact(traced),'Action divergence '+actions);
   if(baseline.round!==meta.round||baseline.phase==='finished')assert.equal(digest(baseline),digest(traced));
   // Retain complete candidate evidence for noncombat decisions and all rejected attacks;
   // for routine rolls retain the selected attack and aggregate stage counts.
   const choice=records.find(r=>r.stage==='attack-choice');
   const keep=choice?.data?.plan?records.filter(r=>r.stage==='attack-choice'):records;
   for(const entry of keep){if(streamError)throw streamError;if(!out.write(JSON.stringify(entry)+'\n'))await once(out,'drain');}
  }
  assert.equal(digest(baseline),digest(traced));delete globalThis.__conquestAuditTrace;
  out.end();await once(out,'finish');
  const summary={spec,actions,draws:drawsA,equivalent:true,round:baseline.round,winner:baseline.winner,finished:baseline.phase==='finished',counts,first,last,strongest};
  writeFileSync('decision-trace-results/'+spec.map+'-summary.json',JSON.stringify(summary,null,2));
  console.log('DECISION_TRACE '+JSON.stringify({spec,actions,draws:drawsA,equivalent:true,round:baseline.round,winner:baseline.winner,counts}));
 }
}finally{delete globalThis.__conquestAuditTrace;rmSync(dir,{recursive:true,force:true});}
