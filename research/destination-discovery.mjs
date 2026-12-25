// Research-only: no imports from the live AI, no state mutation or policy changes.
import {adjacency} from '../js/combat.js';
import {baseIncome} from '../js/economy.js';
export function discover(map,state,player){
 const t=state.territories,g=adjacency(map),ids=Object.keys(t).sort();
 if(ids.some(i=>t[i].owner==null||!Number.isInteger(t[i].troops)||t[i].troops<1))throw Error('requires claimed board');
 const economies=new Map();
 for(const i of ids){const p=t[i].owner;const e=economies.get(p)??{land:0,troops:0,bonus:0};e.land++;e.troops+=t[i].troops;economies.set(p,e);}
 const assets=map.regions.flatMap(r=>{const members=map.territories.filter(x=>x.region===r.id).map(x=>x.id),owner=t[members[0]].owner;if(!r.bonus||!members.every(i=>t[i].owner===owner))return [];economies.get(owner).bonus+=r.bonus;return [{region:r.id,owner,bonus:r.bonus,members}];});
 for(const e of economies.values())e.income=baseIncome(map,e.land)+e.bonus;
 const routes=[];
 for(const source of ids.filter(i=>t[i].owner===player&&g[i].some(j=>t[j].owner!==player))){
  const dist=new Map([[source,0]]),paths=new Map([[source,[]]]),settled=new Set();
  while(true){let i=null;for(const [j,d] of dist)if(!settled.has(j)&&(i===null||d<dist.get(i)))i=j;if(i===null)break;settled.add(i);
   for(const j of g[i]){if(t[j].owner===player||settled.has(j))continue;const d=dist.get(i)+1+Math.ceil(.85*t[j].troops);if(d<(dist.get(j)??Infinity)){dist.set(j,d);paths.set(j,[...paths.get(i),j]);}}
  }
  for(const asset of assets.filter(a=>a.owner!==player)){
   const target=asset.members.filter(i=>dist.has(i)).sort((a,b)=>dist.get(a)-dist.get(b)||a.localeCompare(b))[0];if(!target)continue;
   const path=paths.get(target),required=3+dist.get(target),available=t[source].troops;
   const broken=assets.filter(a=>a.owner!==player&&a.members.some(i=>path.includes(i)));
   const independent=g[source].filter(i=>t[i].owner!==player&&i!==path[0]).map(i=>({territory:i,owner:t[i].owner,troops:t[i].troops}));
   routes.push({kind:'deny-income',source,target,region:asset.region,rival:asset.owner,rivalIncome:economies.get(asset.owner).income,ownIncome:economies.get(player).income,path,available,required,deficit:Math.max(0,required-available),estimatedLoss:dist.get(target)-path.length,bonus:asset.bonus,broken:broken.map(a=>({region:a.region,owner:a.owner,bonus:a.bonus})),thirdParty:[...new Set(path.map(i=>t[i].owner).filter(p=>p!==asset.owner))],independent});
  }
 }
 return routes;
}
