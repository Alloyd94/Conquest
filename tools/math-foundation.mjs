// Experimental mathematical foundation. Not imported by live AI.
// Exact maximum-dice combat forecast for bounded army sizes.
// Attacker count excludes the mandatory source garrison.
const distributions=new Map();
function dice(n){if(!n)return [[]];return dice(n-1).flatMap(a=>[1,2,3,4,5,6].map(v=>[...a,v]));}
export function rollDistribution(a,d){
 if(!Number.isInteger(a)||a<1||a>3||!Number.isInteger(d)||d<1||d>2)throw Error('Invalid dice counts');
 const key=a+':'+d;if(distributions.has(key))return distributions.get(key);
 const counts=new Map();let total=0;
 for(const x of dice(a))for(const y of dice(d)){
  x.sort((m,n)=>n-m);y.sort((m,n)=>n-m);
  let al=0,dl=0;for(let i=0;i<Math.min(a,d);i++)if(x[i]>y[i])dl++;else al++;
  const k=al+':'+dl;counts.set(k,(counts.get(k)??0)+1);total++;
 }
 const dist=Object.freeze([...counts].map(([k,n])=>{const [attackerLoss,defenderLoss]=k.split(':').map(Number);return Object.freeze({attackerLoss,defenderLoss,p:n/total});}));
 distributions.set(key,dist);return dist;
}
export function combatForecast(a,d){
 if(!Number.isSafeInteger(a)||!Number.isSafeInteger(d)||a<0||d<0||a>250||d>250)throw Error('Exact forecast domain: 0–250 troops per side');
 const dp=Array.from({length:a+1},()=>Array(d+1));
 for(let i=0;i<=a;i++)for(let j=0;j<=d;j++){
  if(!j){dp[i][j]={win:1,attackerLoss:0,defenderLoss:0,winSurvivors:i};continue;}
  if(!i){dp[i][j]={win:0,attackerLoss:0,defenderLoss:0,winSurvivors:0};continue;}
  const v={win:0,attackerLoss:0,defenderLoss:0,winSurvivors:0};
  for(const o of rollDistribution(Math.min(3,i),Math.min(2,j))){
   const next=dp[i-o.attackerLoss][j-o.defenderLoss];
   v.win+=o.p*next.win;v.attackerLoss+=o.p*(o.attackerLoss+next.attackerLoss);
   v.defenderLoss+=o.p*(o.defenderLoss+next.defenderLoss);v.winSurvivors+=o.p*next.winSurvivors;
  }dp[i][j]=v;
 }
 const v=dp[a][d];return {...v,conditionalSurvivors:v.win>0?v.winSurvivors/v.win:null};
}
export function legacyMilitary(a,d,r){return Math.min(4,a/d)*1.6-d*.2-Math.max(0,r-1)*.35;}
// A scale probe, not a combat forecast or proposed production ranking.
export function proportionalProbe(a,d,g){return 6.4*a/(a+d)-4*d/(a+d)-4*g/(a+d+g);}
