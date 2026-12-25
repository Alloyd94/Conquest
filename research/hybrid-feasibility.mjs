// Research-only hybrid feasibility. Bulk samples preserve the exact dice transition
// law; estimated route probabilities have finite-sample uncertainty. No game RNG.
import {rollOutcomes,assessRoute} from './operational-feasibility.mjs';
const laws=Array.from({length:4},(_,a)=>Array.from({length:3},(_,d)=>a&&d?rollOutcomes(a,d):null));
const full=laws[3][2];
const p0=full.find(x=>x[1]===0)[2],p1=full.find(x=>x[1]===1)[2],p2=full.find(x=>x[1]===2)[2];
const loss1=laws[3][1].find(x=>x[0]===1)[2];
const ratio=(2*p0+p1)/(p1+2*p2), q=p2/(1-p0),first=loss1/(1-loss1);
const MAX_UNITS=1_000_000,MAX_PATH=30,MAX_SAMPLES=4096,EXACT_CELLS=2_000_000;
function validate(army,ds,reserve){if(!Number.isSafeInteger(army)||army<1||army>MAX_UNITS||!Number.isSafeInteger(reserve)||reserve<1||!Array.isArray(ds)||!ds.length||ds.length>MAX_PATH||ds.some(d=>!Number.isSafeInteger(d)||d<1||d>MAX_UNITS))throw Error('invalid hybrid route or outside research input bounds');}
export function screenRoute(army,ds,{arrivalReserve=3}={}){
 validate(army,ds,arrivalReserve);
 const expectedUnrestrictedLoss=ds.reduce((s,d)=>s+first+(d-1)*ratio+(first-ratio)*(-q)*(1-(-q)**(d-1))/(1+q),0);
 return {expectedUnrestrictedLoss,expectedMargin:army-ds.length-expectedUnrestrictedLoss-arrivalReserve,completionImpossible:army<=ds.length,arrivalImpossible:army-ds.length<arrivalReserve,method:'screen-only'};
}
export function exactEligible(army,ds){return army<=256&&ds.every(d=>d<=256)&&army*(ds[0]+1)+army*(army+1)/2*ds.slice(1).reduce((s,d)=>s+d+1,0)<=EXACT_CELLS;}
// Separate deterministic random stream; open interval avoids log(0) in gamma/geometric.
function sampler(seed,budget){let s=seed>>>0;const work={transitions:0,draws:0,bulkRolls:0};
 const u=()=>{if(++work.draws+work.transitions>budget)throw Error('hybrid work budget exhausted');s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^(s>>>15),s|1);t^=t+Math.imul(t^(t>>>7),t|61);return (((t^(t>>>14))>>>0)+.5)/4294967296;};
 const gamma=k=>{const d=k-1/3,c=1/Math.sqrt(9*d);for(let i=0;i<128;i++){const x=Math.sqrt(-2*Math.log(u()))*Math.cos(2*Math.PI*u()),z=1+c*x;if(z<=0)continue;const v=z*z*z,w=u();if(w<1-.0331*x**4||Math.log(w)<.5*x*x+d*(1-v+Math.log(v)))return d*v;}throw Error('gamma sampler retry limit');};
 // Order-statistic beta split: exact binomial law, logarithmic recursion in n.
 const binomial=(n,p)=>{let count=0;while(n>16&&p>0&&p<1){const k=Math.floor(n/2)+1,x=gamma(k),y=gamma(n+1-k),b=x/(x+y);if(b>p){n=k-1;p=p/b;}else{count+=k;n-=k;p=(p-b)/(1-b);}}if(p>=1)return count+n;if(p<=0)return count;while(n--)count+=Number(u()<p);return count;};
 const battle=(army,defenders)=>{let a=army-1,d=defenders;while(a>0&&d>0){if(++work.transitions+work.draws>budget)throw Error('hybrid work budget exhausted');
   // Safe batch: even all two-casualty rolls cannot change dice counts before the final roll.
   const n=a>=3&&d>=2?Math.min(Math.floor((a-3)/2)+1,Math.floor((d-2)/2)+1):0;
   if(n>=8){const z=binomial(n,p0),one=binomial(n-z,p1/(1-p0)),two=n-z-one;a-=2*z+one;d-=2*two+one;work.bulkRolls+=n;continue;}
   if(a>=3&&d===1){const misses=Math.floor(Math.log(u())/Math.log(loss1)),limit=a-2;if(misses<limit){a-=misses;d=0;}else a-=limit;work.bulkRolls+=Math.min(misses+1,limit);continue;}
   let r=u();for(const [al,dl,p] of laws[Math.min(3,a)][Math.min(2,d)]){r-=p;if(r<=0){a-=al;d-=dl;break;}}
 }return {remaining:d===0?a:0,loss:army-1-a};};
 return {battle,work};
}
export function wilson(k,n){const p=k/n,z=1.95996398454,z2=z*z,c=(p+z2/(2*n))/(1+z2/n),h=z*Math.sqrt(p*(1-p)/n+z2/(4*n*n))/(1+z2/n);return [Math.max(0,c-h),Math.min(1,c+h)];}
export function assessHybridRoute(army,ds,{arrivalReserve=3,samples=1024,seed=1701,forceSample=false,maxWork=2_000_000}={}){
 validate(army,ds,arrivalReserve);if(!Number.isSafeInteger(samples)||samples<32||samples>MAX_SAMPLES||!Number.isSafeInteger(seed)||!Number.isSafeInteger(maxWork)||maxWork<1||maxWork>10_000_000)throw Error('invalid hybrid sampling options');
 const screen=screenRoute(army,ds,{arrivalReserve});
 if(!forceSample&&exactEligible(army,ds)){const r=assessRoute(army,ds,{arrivalReserve});return {...r,method:'exact',samples:0,completionInterval:[r.completion,r.completion],arrivalInterval:[r.arrival,r.arrival],screen};}
 const {battle,work}=sampler(seed,maxWork);let success=0,useful=0,loss=0,arrivals=0,captures=0;const reach=ds.map(()=>0);
 try{for(let i=0;i<samples;i++){let a=army;for(let j=0;j<ds.length;j++){const b=battle(a,ds[j]);loss+=b.loss;if(!b.remaining){a=0;break;}a=b.remaining;reach[j]++;captures++;}if(a){success++;arrivals+=a;if(a>=arrivalReserve)useful++;}}}
 catch(e){if(!/budget exhausted|retry limit/.test(e.message))throw e;return {method:'unavailable',reason:e.message,samples:0,completion:null,arrival:null,completionInterval:null,arrivalInterval:null,screen,work};}
 return {method:'sampled-bulk',samples,completion:success/samples,arrivalReserve,arrival:useful/samples,meanArrival:success?arrivals/success:null,expectedLoss:loss/samples,expectedCaptures:captures/samples,failed:1-success/samples,reach:reach.map(k=>k/samples),distribution:null,completionInterval:screen.completionImpossible?[0,0]:wilson(success,samples),arrivalInterval:screen.arrivalImpossible?[0,0]:wilson(useful,samples),screen,work};
}
