import {investment,preservation,expenditure} from './resource-valuation.mjs';
for(const a of [5,10,20,30,40,60]){
 const v=investment({attackers:a,defenders:[5,5,5],additional:5});
 console.log('RESOURCE_PROBE '+JSON.stringify({kind:'route',a,additional:5,first:v.before.steps[0].captureProbability,completion:v.before.completionProbability,completionGain:v.completionGain,expectedCaptures:v.before.expectedCaptures,captureGain:v.captureGain}));
}
for(const garrison of [3,5,10,20])for(const protectedIncome of [0,5])console.log('RESOURCE_PROBE '+JSON.stringify({kind:'preservation',garrison,threat:10,protectedIncome,...preservation({garrison,threat:10,protectedIncome})}));
for(const attackers of [10,20,40,100])console.log('RESOURCE_PROBE '+JSON.stringify({kind:'expenditure',attackers,defenders:5,income:3,...expenditure({attackers,defenders:5,income:3})}));
