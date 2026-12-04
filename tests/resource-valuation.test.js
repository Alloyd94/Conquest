import test from 'node:test';import assert from 'node:assert/strict';
import {combatForecast} from '../tools/math-foundation.mjs';
import {survivorTable,routeCapacity,expenditure,preservation,investment} from '../tools/resource-valuation.mjs';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`);
test('survivor distribution agrees with exact single combat forecast',()=>{
 for(const [a,d] of [[1,1],[2,3],[5,5],[20,5],[40,35]]){const row=survivorTable(a,d)[a],f=combatForecast(a,d);near(row.reduce((s,p)=>s+p,0),1);near(1-row[0],f.win);near(row.reduce((s,p,i)=>s+p*i,0),f.winSurvivors);near(routeCapacity(a,[d]).completionProbability,f.win);}
});
test('route keeps garrisons and cannot continue with zero attackable troops',()=>{
 near(routeCapacity(1,[1,1]).completionProbability,0);
 near(routeCapacity(2,[1,1]).completionProbability,(125/216)*(15/36));
 const v=routeCapacity(20,[5,5,5]);assert.ok(v.steps[0].captureProbability>=v.steps[1].captureProbability);assert.ok(v.steps[1].captureProbability>=v.steps[2].captureProbability);
});
test('additional troops can improve a route even when its first battle is nearly certain',()=>{
 const v=investment({attackers:20,defenders:[5,5,5],additional:20});
 assert.ok(v.before.steps[0].captureProbability>.99);assert.ok(v.completionGain>.01);assert.ok(v.captureGain>0);
});
test('expected expenditure measures distinguish recovery and army share',()=>{
 const a=expenditure({attackers:20,defenders:5,income:3}),b=expenditure({attackers:20,defenders:5,income:9});
 near(a.attackerLoss,b.attackerLoss);near(a.armyFraction,b.armyFraction);near(a.replacementTurns,3*b.replacementTurns);
});
test('preservation separates physical breach odds and conditional asset exposure',()=>{
 const a=preservation({garrison:5,threat:5,protectedIncome:0}),b=preservation({garrison:5,threat:5,protectedIncome:5}),c=preservation({garrison:10,threat:5,protectedIncome:5});
 near(a.breachProbability,b.breachProbability);near(a.conditionalIncomeExposure,0);assert.ok(b.conditionalIncomeExposure>0);assert.ok(c.conditionalIncomeExposure<b.conditionalIncomeExposure);
});
