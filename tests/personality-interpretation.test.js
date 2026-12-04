import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PERSONALITIES} from '../js/personalities.js';
import {INTERPRETATION,interpretEvidence,interpretationEvidence,comparePersonalities} from '../tools/personality-interpretation.mjs';
const world=JSON.parse(readFileSync(new URL('../maps/world-classic.json',import.meta.url)));
const europe=JSON.parse(readFileSync(new URL('../maps/europe-balance-iii.json',import.meta.url)));
const context={income:5,pressure:0,economicPressure:0,relativeDecline:0,fragmentation:0,economicExposure:0,regionalIncome:0,continuousIncome:null,historyKnown:false};
const candidate=(id,extra={},kind='capture')=>({id,kind,evidence:{economicGain:0,progress:0,denial:0,access:0,cohesion:0,security:0,exposure:0,cost:0,defendability:1,rivalLead:0,preparation:0,captureCost:0,...extra},feasibility:{estimatedAdditionalTroops:0,conditionalOnCapture:kind==='capture'}});
const alternatives=[candidate('economy',{economicGain:1}),candidate('denial',{denial:1}),candidate('access',{access:1}),candidate('cohesion',{cohesion:1}),candidate('security',{security:1},'defend'),candidate('hold',{},'hold')];
const evaluate=(p,candidates=alternatives,c=context)=>interpretEvidence({context:c,candidates},p);
test('all seven personalities use identical alternatives and retain every strategic preference',()=>{
 assert.deepEqual(Object.keys(INTERPRETATION),PERSONALITIES);
 for(const p of PERSONALITIES){
  const e=evaluate(p);
  assert.deepEqual(e.evaluations.map(x=>x.id).sort(),alternatives.map(x=>x.id).sort());
  assert.ok(Object.values(e.weights).every(v=>v>0));
  for(const v of e.evaluations){
   assert.ok(Number.isFinite(v.score));
   assert.equal(v.score,Object.values(v.terms).reduce((a,b)=>a+b,0));
  }
 }
});
test('isolated equal-scale benefits distinguish specialist preferences',()=>{
 for(const [p,want] of Object.entries({Consolidator:'cohesion',Disruptor:'denial',Geographer:'access',Economist:'economy'})){
  assert.equal(evaluate(p).evaluations[0].id,want,p);
 }
});
test('Architect values defensible economic development over isolated security, but prefers security to exposed development',()=>{
 const options=[candidate('secure-economy',{economicGain:1,defendability:1}),candidate('security',{security:1},'defend'),candidate('exposed-economy',{economicGain:1,defendability:.2,exposure:2})];
 const architect=evaluate('Architect',options).evaluations;
 assert.deepEqual(architect.map(x=>x.id),['secure-economy','security','exposed-economy']);
 const economist=evaluate('Economist',options).evaluations;
 const term=(xs,id,k)=>xs.find(x=>x.id===id).terms[k];
 assert.ok(term(architect,'security','security')>term(economist,'security','security'));
 assert.ok(term(architect,'secure-economy','interaction')>term(architect,'exposed-economy','interaction'));
});
test('everyone can agree on overwhelming opportunity outside their specialization',()=>{
 const options=[...alternatives,candidate('exceptional',{economicGain:3,denial:3,access:2,cohesion:2,security:2})];
 for(const p of PERSONALITIES)assert.equal(evaluate(p,options).evaluations[0].id,'exceptional',p);
});
test('context changes economic evaluations for every personality, Strategist adapts more',()=>{
 const changed={...context,pressure:.8,economicPressure:1,fragmentation:.7,economicExposure:.6};
 for(const p of PERSONALITIES){
  const before=evaluate(p),after=evaluate(p,alternatives,changed);
  assert.ok(after.weights.economy>before.weights.economy,p);
  assert.ok(after.weights.security>before.weights.security,p);
  assert.ok(after.weights.cohesion>before.weights.cohesion,p);
 }
 const ratio=p=>evaluate(p,alternatives,changed).weights.economy/evaluate(p).weights.economy;
 assert.ok(ratio('Strategist')>ratio('Balanced'));
});
test('interactions distinguish economic defensibility and consequential denial',()=>{
 const secure=candidate('secure',{economicGain:1,defendability:1});
 const exposed=candidate('exposed',{economicGain:1,defendability:.2,exposure:2});
 const a=evaluate('Architect',[secure,exposed]).evaluations;
 assert.equal(a[0].id,'secure');assert.ok(a[0].terms.interaction>a[1].terms.interaction);
 const d=evaluate('Disruptor',[candidate('isolated',{denial:1}),candidate('follow-on',{denial:1,access:1})]).evaluations;
 assert.equal(d[0].id,'follow-on');assert.ok(d[0].terms.interaction>d[1].terms.interaction);
});
test('holding can outrank expensive alternatives for all personalities',()=>{
 const options=[candidate('costly',{economicGain:.1,exposure:3,cost:4}),candidate('hold',{},'hold')];
 for(const p of PERSONALITIES)assert.equal(evaluate(p,options).evaluations[0].id,'hold',p);
});
function board(map,own,stacks={}){
 return {round:9,territories:Object.fromEntries(map.territories.map(t=>[t.id,{owner:own.includes(t.id)?0:1,troops:stacks[t.id]??1}]))};
}
test('real maps provide deterministic shared evidence without mutation',()=>{
 for(const [map,own,stacks] of [[world,['central-america','venezuela','peru'],{'central-america':22,'western-us':33,peru:4}],[europe,['eu-54','eu-59'],{'eu-54':10,'eu-59':12,'eu-55':33}]]){
  const s=board(map,own,stacks),before=JSON.stringify(s),result=comparePersonalities(map,s,0);
  assert.deepEqual(result,comparePersonalities(map,s,0));
  assert.equal(JSON.stringify(s),before);assert.equal(result.interpretations.length,7);
  assert.ok(result.evidence.candidates.some(c=>c.kind==='defend'));
  assert.ok(result.evidence.candidates.some(c=>c.kind==='capture'));
  for(const i of result.interpretations){
   assert.equal(i.evaluations.length,result.evidence.candidates.length);
   for(const e of i.evaluations){const source=result.evidence.candidates.find(c=>c.id===e.id);assert.deepEqual(e.evidence,source.evidence);assert.deepEqual(e.feasibility,source.feasibility);}
  }
 }
});
test('remote economic growth changes preferences without changing local capture geometry',()=>{
 const s=board(world,['central-america','venezuela','peru'],{'central-america':22,'western-us':33,peru:4});
 // Split the remote world among several rivals, then transfer remote holdings
 // to one rival without touching the source, target, or either adjacency.
 const local=new Set(['central-america','venezuela','peru','western-us','eastern-us','brazil','argentina','north-africa']);
 let i=0;
 for(const [id,t] of Object.entries(s.territories))if(!local.has(id))t.owner=2+(i++%6);
 const a=interpretationEvidence(world,s,0);
 for(const [id,t] of Object.entries(s.territories))if(!local.has(id))t.owner=1;
 const b=interpretationEvidence(world,s,0);
 assert.ok(b.context.pressure>a.context.pressure);
 const get=x=>x.candidates.find(c=>c.id==='capture:peru>brazil');
 for(const field of ['ownSurplus','captureCost','frontierDelta','preparation','otherThreat','newThreat'])assert.equal(get(a).evidence[field],get(b).evidence[field]);
 for(const p of PERSONALITIES)assert.ok(interpretEvidence(b,p).weights.economy>interpretEvidence(a,p).weights.economy,p);
});
