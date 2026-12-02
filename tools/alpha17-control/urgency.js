// Awareness III.2: local, bounded risk adjustment when waiting has a measurable cost.
const willingness={Architect:.55,Consolidator:.65,Geographer:.75,Economist:.85,Balanced:.85,Strategist:1,Disruptor:1};
export function urgentAttack(c,i,j,normal){
 const a=c.t[i].troops-1,d=c.t[j].troops,q=c.t[j].owner;
 if(a>=normal||a<3||!d||q===null||q===c.p)return null;
 const r=c.byRegion[c.byId[j].region],home=c.byRegion[c.byId[i].region];
 const breaks=c.held[r.id]===q,completes=r.ids.every(k=>k===j||c.t[k].owner===c.p);
 const ownIncome=Math.max(3,Math.floor(c.land.length/3))+c.regions.reduce((n,k)=>n+(c.held[k.id]===c.p?k.bonus:0),0);
 const rivalLand=Object.values(c.t).filter(t=>t.owner===q).length;
 const rivalIncome=Math.max(3,Math.floor(rivalLand/3))+c.regions.reduce((n,k)=>n+(c.held[k.id]===q?k.bonus:0),0);
 const gap=rivalIncome-ownIncome;
 if(gap<2||c.powers[q]<c.powers[c.p]*1.15||(!breaks&&!completes))return null;
 // Existing completed home economies must be adequately defended.
 if(c.land.some(k=>c.held[c.byId[k].region]===c.p&&c.t[k].troops<c.reserve(k)))return null;
 const other=Math.max(0,...c.enemies(i).filter(k=>k!==j).map(k=>c.t[k].troops));
 const reserve=Math.max(1,Math.ceil(other*c.w.guard));
 // Maintain a viable garrison against independent threats. Do not abandon a held-region choke to a second front.
 if(c.held[home.id]===c.p&&other>0)return null;
 if(a-Math.ceil(d*.9)<reserve+2)return null;
 const pressure=Math.min(1,gap/Math.max(3,ownIncome));
 const weight=willingness[c.state.players[c.p].personality]??.85;
 const floor=Math.max(3,Math.ceil(d*Math.max(1.05,normal/Math.max(1,d)-.65*pressure*weight)));
 if(a<floor)return null;
 return {score:Math.min(4,1+pressure*weight+r.bonus*.35),floor};
}
