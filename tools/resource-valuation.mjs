// Mathematical Foundations II. Research only; no live AI imports.
import {rollDistribution,combatForecast} from './math-foundation.mjs';
const check=(n,label,min=0,max=250)=>{if(!Number.isSafeInteger(n)||n<min||n>max)throw Error('Invalid '+label);};
// Distribution of survivors after a maximum-dice fight to resolution.
// Index zero is defeat. Positive indices are survivors on capture.
export function survivorTable(a,d){
 check(a,'attackers');check(d,'defenders');
 const dp=Array.from({length:d+1},()=>Array(a+1));
 for(let j=0;j<=d;j++)for(let i=0;i<=a;i++){
  const v=new Float64Array(a+1);
  if(!j||!i)v[i]=1;
  else for(const o of rollDistribution(Math.min(i,3),Math.min(j,2))){
   const prior=dp[j-o.defenderLoss][i-o.attackerLoss];
   for(let k=0;k<=i;k++)v[k]+=o.p*prior[k];
  }
  dp[j][i]=v;
 }
 return dp[d];
}
// A specified linear route with one mandatory garrison left at each source.
// No enemy responses, voluntary stopping, alternative branches or extra funding.
// Route is an experiment, not a pathfinder. Every step uses the full survivor distribution.
export function routeCapacity(a,defenders){
 check(a,'attackers');if(!Array.isArray(defenders)||!defenders.length||defenders.length>12)throw Error('Expected 1–12 route targets');
 for(const d of defenders)check(d,'defenders',1);
 let mass=new Float64Array(a+1);mass[a]=1;
 let expectedCaptures=0;const steps=[];
 const cache=new Map();
 for(const d of defenders){
  if(!cache.has(d))cache.set(d,survivorTable(a,d));
  const table=cache.get(d),next=new Float64Array(a+1);
  let capture=0,arriving=0,expectedLoss=0;
  for(let i=1;i<=a;i++)if(mass[i]){
   const row=table[i];
   for(let k=0;k<=i;k++)if(row[k]){
    const p=mass[i]*row[k];
    expectedLoss+=p*(i-k);
    if(k>0){capture+=p;arriving+=p*k;next[k-1]+=p;}
   }
  }
  expectedCaptures+=capture;
  steps.push({defenders:d,captureProbability:capture,expectedArrivingTroops:arriving,expectedAttackerLoss:expectedLoss});
  mass=next;
 }
 return {steps,completionProbability:steps.at(-1).captureProbability,expectedCaptures};
}
// Describe expenditure in compatible physical units, not a composite penalty.
export function expenditure({attackers,defenders,income}){
 check(attackers,'attackers');check(defenders,'defenders',1);
 if(!Number.isFinite(income)||income<=0)throw Error('Invalid income');
 const f=combatForecast(attackers,defenders);
 return {...f,armyFraction:attackers?f.attackerLoss/attackers:0,replacementTurns:f.attackerLoss/income};
}
// Threat forecast is conditional on the rival attacking to resolution.
// Exposure is not an unconditional prediction of losing a region.
export function preservation({garrison,threat,protectedIncome=0}){
 check(garrison,'garrison',1);check(threat,'attackable threat');
 if(!Number.isFinite(protectedIncome)||protectedIncome<0)throw Error('Invalid protected income');
 const breach=combatForecast(threat,garrison).win;
 return {breachProbability:breach,conditionalIncomeExposure:breach*protectedIncome};
}
// Finite differences expose marginal value without imposing a readiness ceiling.
export function investment({attackers,defenders,additional}){
 check(attackers,'attackers');check(additional,'additional',1);check(attackers+additional,'funded attackers');
 const before=routeCapacity(attackers,defenders),after=routeCapacity(attackers+additional,defenders);
 return {before,after,completionGain:after.completionProbability-before.completionProbability,captureGain:after.expectedCaptures-before.expectedCaptures};
}
