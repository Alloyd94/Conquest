import {baseIncome} from './economy.js';
// Awareness III.2: local, bounded risk adjustment when waiting has a measurable cost.
const willingness={Architect:.55,Consolidator:.65,Geographer:.75,Economist:.85,Balanced:.85,Strategist:1,Disruptor:1};
export function urgentAttack(c,i,j,normal){
 const a=c.t[i].troops-1,d=c.t[j].troops,q=c.t[j].owner;
 if(a>=normal||a<3||!d||q===null||q===c.p)return null;
 const r=c.byRegion[c.byId[j].region],home=c.byRegion[c.byId[i].region];
 const breaks=c.held[r.id]===q,completes=r.ids.every(k=>k===j||c.t[k].owner===c.p);
 const ownIncome=baseIncome(c.map,c.land.length)+c.regions.reduce((n,k)=>n+(c.held[k.id]===c.p?k.bonus:0),0);
 const rivalLand=Object.values(c.t).filter(t=>t.owner===q).length;
 const rivalIncome=baseIncome(c.map,rivalLand)+c.regions.reduce((n,k)=>n+(c.held[k.id]===q?k.bonus:0),0);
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

// Awareness IV.1: the opportunity cost of waiting, independent of target identity.
// No effect during setup, parity, or when the rival lacks sustained economic superiority.
export function survivalPressure(c){
 if(['draft','deployment'].includes(c.state.phase)||c.state.survivalStudyControl)return 0;
 const n=c.state.players.length,lands=Array(n).fill(0),troops=Array(n).fill(0),regional=Array(n).fill(0);
 for(const t of Object.values(c.t))if(t.owner!==null){lands[t.owner]++;troops[t.owner]+=t.troops;}
 for(const r of c.regions)if(c.held[r.id]!=null)regional[c.held[r.id]]+=r.bonus;
 const incomes=lands.map((l,i)=>l?baseIncome(c.map,l)+regional[i]:0);
 const rival=incomes.map((v,i)=>i).filter(i=>i!==c.p&&lands[i]>0).sort((a,b)=>incomes[b]-incomes[a]||troops[b]-troops[a])[0];
 if(rival===undefined||!lands[c.p])return 0;
 const own=incomes[c.p],gap=incomes[rival]-own,ratio=incomes[rival]/own,share=lands[rival]/Object.keys(c.t).length;
 if(gap<8||ratio<2||share<.30||troops[rival]<troops[c.p]*1.25)return 0;
 const clamp=v=>Math.max(0,Math.min(1,v));
 // Recent round-end trajectory is corroboration, not a mandatory trigger.
 const past=c.state.checkpoints?.filter(s=>s.round<=c.state.round-3).at(-1);
 const priorOwn=past?.board?.filter(t=>t[0]===c.p).length;
 const priorRival=past?.board?.filter(t=>t[0]===rival).length;
 const trend=priorOwn!==undefined&&priorRival!==undefined?clamp(((lands[rival]-priorRival)-(lands[c.p]-priorOwn))/Math.max(3,Object.keys(c.t).length*.10)):0;
 return clamp(.40*clamp((ratio-2)/5)+.30*clamp((share-.30)/.30)+.20*clamp((troops[rival]/Math.max(1,troops[c.p])-1.25)/3)+.10*trend);
}
export function survivalAttack(c,i,j,normal){
 const pressure=c.survival??0;if(pressure<=0)return null;
 const a=c.t[i].troops-1,d=c.t[j].troops,q=c.t[j].owner;
 if(a>=normal||a<3||q==null||q===c.p||!d)return null;
 const r=c.byRegion[c.byId[j].region],home=c.byRegion[c.byId[i].region];
 const breaks=c.held[r.id]===q,completes=r.ids.every(k=>k===j||c.t[k].owner===c.p);
 const own=r.ids.filter(k=>c.t[k].owner===c.p).length;
 const near=own>0&&own/r.ids.length>=.5;
 const objective=c.objective?.id===r.id||c.state.players[c.p].goal===r.id;
 const last=Object.values(c.t).filter(t=>t.owner===q).length===1;
 // Any rival may be the target if the move has a concrete strategic return.
 if(!breaks&&!completes&&!near&&!objective&&!last)return null;
 const other=Math.max(0,...c.enemies(i).filter(k=>k!==j).map(k=>c.t[k].troops));
 const held=c.held[home.id]===c.p;
 const reserve=Math.max(1,Math.ceil(other*c.w.guard));
 // Preserve a productive home front against independent threats.
 if(held&&other>0&&a-Math.ceil(d*.9)<reserve+2)return null;
 const weight=willingness[c.state.players[c.p].personality]??.85;
 const floor=Math.max(3,Math.ceil(d*Math.max(.95,(normal-1)/d-.65*pressure*weight)+1));
 if(a<floor||a-Math.ceil(d*.85)<(held?reserve:1))return null;
 return {floor,score:Math.min(3,pressure*weight*(1.5+(breaks||completes?1.5:0))),survival:true};
}
