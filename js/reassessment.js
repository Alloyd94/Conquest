// IV.2.4a: modest, evidence-based revision of existing objective persistence.
// No new attack threshold, reserve rule, leader preference, or forced switch.
import {strategicTrajectory} from './trajectory.js';
export function reconsiderObjective(c,prospects,normalMargin){
 const old=prospects.find(r=>r.id===c.state.players[c.p].goal),best=prospects[0];
 if(!old||!best||old.id===best.id||best.score-old.score>=normalMargin)return null;
 if(c.state.round<9||!c.state.checkpoints?.length)return null;
 const trajectory=strategicTrajectory(c.state,c.p);
 if(!trajectory.reassessmentSignal)return null;
 // The current theater must itself show repeated exchanges, not merely global stagnation.
 const events=(c.state.events??[]).filter(e=>e.type==='battle'&&e.captured&&e.round>c.state.round-8&&e.round<c.state.round&&e.region===old.id);
 const gains=events.filter(e=>e.player===c.p).length,losses=events.filter(e=>e.defender===c.p).length;
 if(gains<2||losses<2||Math.abs(gains-losses)>1)return null;
 // Keep any feasible near-completion, active preparation, and meaningful disruption.
 if(old.missing<=2&&old.effort<=2||trajectory.breaks>0)return null;
 if(c.land.some(i=>c.held[c.byId[i].region]===c.p&&c.enemies(i).length&&c.t[i].troops<c.reserve(i)))return null;
 if(best.effort>2.5||best.effort>=old.effort||best.score-old.score<normalMargin*.5)return null;
 // At least one accessible alternative attack can be funded without spending existing reserves.
 const budget=best.income;
 const affordable=c.land.some(i=>c.enemies(i).some(j=>c.byId[j].region===best.id&&c.t[i].troops+budget-c.reserve(i)>=Math.max(4,Math.ceil(c.t[j].troops*1.8)+1)));
 if(!affordable)return null;
 return best;
}
