// Measure only lost ground regained, never subsequent expansion.
export function territorialRecovery(history){
 let peak=0,trough=null,previousPeak=0;
 let best={recovery:0,recoveryFrom:0,recoveryTo:0,recoveryPeak:0};
 for(const n of history){
  if(!Number.isInteger(n)||n<=0)continue;
  if(trough!==null){
   trough=Math.min(trough,n);
   const regained=Math.min(n,previousPeak)-trough;
   if(regained>=3&&regained>best.recovery)best={recovery:regained,recoveryFrom:trough,recoveryTo:trough+regained,recoveryPeak:previousPeak};
   if(n>=previousPeak)trough=null;
  }
  if(n>peak)peak=n;
  if(trough===null&&peak-n>=Math.max(3,Math.ceil(peak*.3))){trough=n;previousPeak=peak;}
 }
 return best;
}
// Old archived reports are derived again rather than mutating saved records.
export function currentHonors(report){return report.honors?.version===2?report.honors:campaignHonors(report);}

// Derived entirely from archived events and checkpoints; no gameplay mutations.
export function campaignHonors(report){
 const factions=report.factions??[],c=report.chronicles??{},events=report.events??[],winner=report.winner;
 if(winner==null)return {version:2,metrics:[],earned:[],display:[]};
 const metrics=factions.map((f,i)=>({id:f.id??i,conquests:f.conquests??0,lost:f.lost??0,casualties:f.casualties??0,cardIncome:f.cardIncome??0,bonusesBroken:f.bonusesBroken??0,regionalIncome:0,kills:0,attackKills:0,attackLoss:0,defenseKills:0,defenseLoss:0,attackComparisons:0,defenseComparisons:0,expected:0,actual:0,fortified:0,eliminations:0,usurped:0,peakLand:0,peakArmy:0,recovery:0,recoveryFrom:0,recoveryTo:0,bastion:0,failedCost:0,regions:new Set()}));
 const byId=new Map(metrics.map(f=>[f.id,f])),history=metrics.map(()=>[]),land=metrics.map(()=>0);
 const initial=c.snapshots?.find(s=>s.kind==='initial');
 for(const f of initial?.factions??[]){land[f.id]=f.territories;history[f.id].push(f.territories);}
 const hasInitial=!!initial;
 let attempt=null;
 function closeAttempt(){if(attempt&&!attempt.captured){const a=byId.get(attempt.player);a.failedCost=Math.max(a.failedCost,attempt.loss);}attempt=null;}
 for(const e of events){
 const a=byId.get(e.player);if(!a)continue;
 if(e.type==='battle'){
 const d=byId.get(e.defender);if(!d)continue;
 if(!attempt||attempt.player!==e.player||attempt.from!==e.from||attempt.to!==e.to||attempt.round!==e.round){closeAttempt();attempt={player:e.player,from:e.from,to:e.to,round:e.round,loss:0,captured:false};}
 attempt.loss+=e.attackerLoss??0;attempt.captured=!!e.captured;
 a.attackKills+=e.defenderLoss??0;a.attackLoss+=e.attackerLoss??0;d.defenseKills+=e.attackerLoss??0;d.defenseLoss+=e.defenderLoss??0;
 a.attackComparisons+=(e.attackerLoss??0)+(e.defenderLoss??0);d.defenseComparisons+=(e.attackerLoss??0)+(e.defenderLoss??0);
 if(e.captured){if(e.defender===winner&&e.player!==winner)a.usurped++;if(e.region!=null)a.regions.add(e.region);if(hasInitial){land[e.player]++;land[e.defender]--;history[e.player].push(land[e.player]);history[e.defender].push(land[e.defender]);}closeAttempt();}
 }else if(e.type==='turn-end'||e.type==='income'||e.type==='fortify'||e.type==='advance')closeAttempt();
 if(e.type==='income')a.regionalIncome+=e.regional??0;
 if(e.type==='fortify')a.fortified+=e.value??0;
 if(e.type==='elimination')a.eliminations++;
 }
 closeAttempt();
 for(const a of metrics){
 const f=c.factions?.find(x=>x.id===a.id),snaps=(c.snapshots??[]).map(s=>({round:s.round,...s.factions.find(x=>x.id===a.id)}));
 a.kills=a.attackKills+a.defenseKills;a.expected=(f?.expectedAttackKills??0)+(f?.expectedDefenseKills??0);a.actual=a.kills;
 a.peakArmy=Math.max(0,...snaps.map(s=>s.troops??0));a.peakLand=Math.max(0,...snaps.map(s=>s.territories??0),...history[a.id]);
 const recovery=territorialRecovery(hasInitial?history[a.id]:snaps.map(s=>s.territories??0));
 Object.assign(a,recovery);
 let run=0,last=null;
 for(const s of snaps.filter(x=>x.round>0)){if(s.round===last)continue;run=s.territories>0&&s.territories<=3?(last===s.round-1?run+1:1):0;a.bastion=Math.max(a.bastion,run);last=s.round;}
 a.regions=a.regions.size;
 }
 const earned=[];
 function award(key,title,priority,eligible,value,detail,negative=false){
 const candidates=metrics.filter(eligible);if(!candidates.length)return;const best=Math.max(...candidates.map(value));
 for(const a of candidates.filter(x=>Math.abs(value(x)-best)<1e-9))earned.push({key,title,faction:a.id,priority,negative,detail:detail(a),value:best});
 }
 const positive=k=>a=>a[k]>0,loser=a=>a.id!==winner;
 award('usurper','The Usurper',100,a=>loser(a)&&a.usurped>0,a=>a.usurped,a=>a.usurped+' territories captured from the eventual victor');
 award('phoenix','The Phoenix',99,a=>a.recovery>=3,a=>a.recovery,a=>'Recovered '+a.recovery+' lost territories ('+a.recoveryFrom+' → '+a.recoveryTo+', prior peak '+a.recoveryPeak+')');
 award('bastion','The Last Bastion',95,a=>a.bastion>=2,a=>a.bastion,a=>a.bastion+' consecutive round-end checkpoints with 1–3 territories');
 award('saboteur','The Saboteur',90,positive('bonusesBroken'),a=>a.bonusesBroken,a=>a.bonusesBroken+' enemy regional bonuses broken');
 award('kingslayer','The Kingslayer',85,positive('eliminations'),a=>a.eliminations,a=>a.eliminations+' factions eliminated');
 award('iron','The Iron Legion',82,a=>a.attackComparisons>=20,a=>a.attackKills/a.attackComparisons,a=>a.attackKills+' enemy troops killed for '+a.attackLoss+' offensive losses');
 award('unbreakable','The Unbreakable',81,a=>a.defenseComparisons>=20,a=>a.defenseKills/a.defenseComparisons,a=>a.defenseKills+' enemy troops killed for '+a.defenseLoss+' defensive losses');
 award('gilded','The Gilded Crown',75,positive('regionalIncome'),a=>a.regionalIncome,a=>a.regionalIncome+' regional reinforcement troops');
 award('quartermaster','The Quartermaster',72,positive('cardIncome'),a=>a.cardIncome,a=>a.cardIncome+' card reinforcement troops');
 award('marathon','The Marathoner',70,positive('fortified'),a=>a.fortified,a=>a.fortified+' troops moved through fortification');
 award('conqueror','The Conqueror',65,positive('conquests'),a=>a.conquests,a=>a.conquests+' territorial conquests');
 award('colossus','The Colossus',60,positive('peakArmy'),a=>a.peakArmy,a=>a.peakArmy+' troops at a recorded checkpoint');
 award('warlord','The Warlord',59,positive('kills'),a=>a.kills,a=>a.kills+' enemy troops eliminated');
 award('paper','The Paper Empire',55,a=>loser(a)&&a.peakLand>0,a=>a.peakLand,a=>'Rose to '+a.peakLand+' territories before falling',true);
 award('cursed','The Cursed Legion',58,a=>a.expected>=20&&a.actual<a.expected,a=>(a.expected-a.actual)/a.expected,a=>Math.round(100*(a.expected-a.actual)/a.expected)+'% fewer combat kills than dice expectation',true);
 award('fool','The Fool’s Errand',50,a=>a.failedCost>=3,a=>a.failedCost,a=>a.failedCost+' troops lost in one unsuccessful attack sequence',true);
 award('meat','The Meat Grinder',45,positive('casualties'),a=>a.casualties,a=>a.casualties+' combat casualties',true);
 award('door','The Revolving Door',40,positive('lost'),a=>a.lost,a=>a.lost+' territories lost',true);
 award('tourist','The Regional Tourist',42,a=>a.regions>=2&&a.regionalIncome===0,a=>a.regions,a=>'Captured territory in '+a.regions+' regions without regional income',true);
 const first=events.find(e=>e.type==='elimination');
 if(first&&byId.has(first.defender))earned.push({key:'first',title:'The First Casualty',faction:first.defender,priority:35,negative:true,detail:'First faction eliminated · Round '+first.round,value:1});
 const display=metrics.map(a=>{
 const ranked=earned.filter(e=>e.faction===a.id).sort((x,y)=>Number(x.negative)-Number(y.negative)||y.priority-x.priority||x.key.localeCompare(y.key));
 const good=ranked.filter(e=>!e.negative);
 const awards=good.length?good.slice(0,2):ranked.slice(0,1);
 if(awards.length===0)awards.push({key:'record',title:'Campaign distinction',faction:a.id,detail:a.conquests+' conquests · '+a.kills+' enemy troops eliminated · '+a.bonusesBroken+' bonuses broken',negative:false});
 return {faction:a.id,awards};
 });
 return {version:2,metrics,earned,display};
}
