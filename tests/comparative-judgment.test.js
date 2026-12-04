import test from 'node:test';import assert from 'node:assert/strict';
import {stoppingValue,allocationReturn,compareAllocations} from '../tools/comparative-judgment.mjs';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`);
test('one-die decision compares incremental capture return with actual expected loss',()=>{
 const x=stoppingValue({attackers:1,defenders:1,captureReturn:3});
 near(x.attack,15/36*3-21/36);assert.equal(x.preferred,'attack');
 assert.equal(stoppingValue({attackers:1,defenders:1,captureReturn:1}).preferred,'hold');
});
test('same physical odds can justify different decisions with different purpose or resource cost',()=>{
 const base={attackers:5,defenders:5,captureReturn:1};
 const low=stoppingValue(base),high=stoppingValue({...base,captureReturn:15});
 assert.equal(low.preferred,'hold');assert.equal(high.preferred,'attack');
 assert.ok(stoppingValue({...base,captureReturn:15,ownLossPrice:3}).attack<high.attack);
});
test('partial progress is not gated by full route completion',()=>{
 const r=allocationReturn({attackers:19,defenders:[5,5,5],stepReturns:[8,0,0]});
 assert.ok(r.completion<.9);assert.ok(r.gross>7.9);
 assert.equal(stoppingValue({attackers:19,defenders:5,captureReturn:8}).preferred,'attack');
});
test('optional stopping can improve value after bad rolls without requiring full commitment',()=>{
 const a=stoppingValue({attackers:19,defenders:5,captureReturn:8});
 const b=stoppingValue({attackers:9,defenders:5,captureReturn:8});
 assert.ok(a.attack>=b.attack);assert.equal(a.preferred,'attack');
 assert.equal(stoppingValue({attackers:2,defenders:5,captureReturn:1}).preferred,'hold');
});
test('additional allocation has value beyond a nearly certain opening battle',()=>{
 const r=compareAllocations({budget:5,options:[{id:'route',attackers:20,defenders:[5,5,5],stepReturns:[8,8,8],additional:5},{id:'unchanged',attackers:20,defenders:[5,5,5],stepReturns:[8,8,8],additional:0}]});
 assert.ok(r.find(x=>x.id==='route').grossGain>0);near(r.find(x=>x.id==='unchanged').netGain,0);
});
