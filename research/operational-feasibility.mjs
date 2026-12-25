// Exact finite-state combat probabilities, conditional on continuing with max dice
// and advancing all legal troops after each capture. No live policy changes.
const outcomes=new Map();
function dice(n){if(!n)return [[]];return dice(n-1).flatMap(a=>Array.from({length:6},(_,i)=>[...a,i+1]));}
for(let a=1;a<=3;a++)for(let d=1;d<=2;d++){
 const counts=new Map();let total=0;
 for(const ar of dice(a))for(const dr of dice(d)){const x=[...ar].sort((a,b)=>b-a),y=[...dr].sort((a,b)=>b-a);let al=0,dl=0;for(let i=0;i<Math.min(a,d);i++)x[i]>y[i]?dl++:al++;const k=`${al},${dl}`;counts.set(k,(counts.get(k)??0)+1);total++;}
 outcomes.set(`${a},${d}`,[...counts].map(([k,n])=>[...k.split(',').map(Number),n/total]));
}
export function rollOutcomes(a,d){return outcomes.get(`${a},${d}`).map(x=>[...x]);}
const cache=new Map();
export function battleDistribution(army,defenders){
 if(!Number.isInteger(army)||army<1||!Number.isInteger(defenders)||defenders<1)throw Error('invalid army');
 const k=`${army},${defenders}`;if(cache.has(k))return cache.get(k);
 // a is mobile attackers excluding the mandatory source garrison. On success all advance.
 const dp=Array.from({length:army},()=>new Float64Array(defenders+1));dp[army-1][defenders]=1;
 const success=new Float64Array(army),failure=new Float64Array(defenders+1);
 for(let a=army-1;a>=0;a--)for(let d=defenders;d>=0;d--){const p=dp[a][d];if(!p)continue;if(!d){success[a]+=p;continue;}if(!a){failure[d]+=p;continue;}
 for(const [al,dl,w] of outcomes.get(`${Math.min(3,a)},${Math.min(2,d)}`))dp[a-al][d-dl]+=p*w;
 }
 const result={success,failure};if(cache.size<30000)cache.set(k,result);return result;
}
export function assessRoute(army,defenders,{arrivalReserve=3}={}){
 if(!Number.isInteger(army)||army<1||!Number.isInteger(arrivalReserve)||arrivalReserve<1||!defenders.length||defenders.some(d=>!Number.isInteger(d)||d<1))throw Error('invalid route');
 let active=new Float64Array(army+1);active[army]=1;let failed=0,expectedLoss=0,expectedCaptures=0;const reach=[];
 for(let i=0;i<defenders.length;i++){
 const d=defenders[i],next=new Float64Array(army+1);
 for(let a=1;a<=army;a++){const p=active[a];if(!p)continue;const b=battleDistribution(a,d);
 for(let s=1;s<b.success.length;s++){const q=p*b.success[s];next[s]+=q;expectedLoss+=q*(a-1-s);}
 const f=b.failure.reduce((x,y)=>x+y,0)*p;failed+=f;expectedLoss+=f*(a-1);
 }
 active=next;const probability=active.reduce((x,y)=>x+y,0);reach.push(probability);expectedCaptures+=probability;
 }
 const completion=reach.at(-1),arrival=active.slice(arrivalReserve).reduce((x,y)=>x+y,0),mean=active.reduce((x,p,i)=>x+p*i,0);
 return {completion,arrivalReserve,arrival,meanArrival:completion?mean/completion:null,expectedLoss,expectedCaptures,failed,reach,distribution:Array.from(active)};
}
export function minimumArmy(defenders,probability,{arrivalReserve=3,maxArmy=256}={}){
 if(!(probability>0&&probability<1))throw Error('probability must be between zero and one');let lo=1,hi=Math.min(maxArmy,Math.max(2,defenders.length+arrivalReserve));
 while(assessRoute(hi,defenders,{arrivalReserve}).arrival<probability){if(hi===maxArmy)return null;hi=Math.min(maxArmy,hi*2);}
 while(lo<hi){const mid=Math.floor((lo+hi)/2);if(assessRoute(mid,defenders,{arrivalReserve}).arrival>=probability)hi=mid;else lo=mid+1;}return lo;
}
