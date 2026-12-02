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
export function currentHonors(report){return report.honors?.version===4?report.honors:campaignHonors(report);}

// Derived entirely from archived events and checkpoints; no gameplay mutations.
export function campaignHonors(report){
 const factions=report.factions??[],c=report.chronicles??{},events=report.events??[],winner=report.winner;
 if(winner==null)return {version:4,metrics:[],earned:[],display:[]};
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
 // Sequence-based distinctions use only observed events, not inferred motives.
 const extra=new Map(metrics.map(a=>[a.id,{turns:0,silent:0,silentRun:0,attacked:false,failed:0,death:null,landAtDeath:null,hand:0,redeemable:false,missedSet:0,handKnown:true,captures:0,lossRun:0,besieged:0,fall:0,relocations:0}]));
 const initialLand=new Map((initial?.factions??[]).map(f=>[f.id,f.territories]));
 const totalLand=[...initialLand.values()].reduce((a,b)=>a+b,0);
 const regionOf=new Map();
 for(const e of events)if(e.type==='battle'&&e.region!=null)regionOf.set(e.to,e.region);
 const ids=c.territoryIds??[];
 const checkpoints=(c.snapshots??[]).filter(s=>s.kind==='round'||s.kind==='final');
 const pending=new Map();
 function finishAttacks(id){for(const [key,v] of pending)if(v.player===id){extra.get(id).failed+=v.loss;pending.delete(key);}}
 for(const e of events){
  const x=extra.get(e.player);if(!x)continue;
  if(e.type==='income'){finishAttacks(e.player);x.attacked=false;x.missedSet=Number.isInteger(e.redeemableValue)?e.redeemableValue:(x.handKnown&&x.hand>=3?4:0);}
  if(e.type==='battle'){
   x.attacked=true;
   const key=JSON.stringify([e.player,e.to]),v=pending.get(key)??{player:e.player,loss:0};
   v.loss+=e.attackerLoss??0;pending.set(key,v);
   if(e.captured){pending.delete(key);x.captures++;for(const [k,p] of pending)if(JSON.parse(k)[1]===e.to)pending.delete(k);}
  }
  if(e.type==='turn-end'){finishAttacks(e.player);x.turns++;x.silentRun=x.attacked?0:x.silentRun+1;x.silent=Math.max(x.silent,x.silentRun);x.attacked=false;}
  if(e.type==='card-earned')x.hand++;
  if(e.type==='exchange'){x.missedSet=0;const n=e.value===4?2:[8,12].includes(e.value)?3:null;if(n===null||x.hand<n)x.handKnown=false;else x.hand-=n;}
  if(e.type==='elimination'){
   const d=extra.get(e.defender);if(!d)continue;
   d.death=e.round??null;
   // Three valid cards always contain a set under Conquest's rules.
   d.redeemable=e.redeemableAtElimination===true||(e.redeemableAtElimination==null&&d.handKnown&&d.hand>=3);
   d.hand=0;
   if(Number.isInteger(e.inherited)&&e.inherited>=0)x.hand+=e.inherited;else x.handKnown=false;
  }
 }
 for(const a of metrics){
  const x=extra.get(a.id),start=initialLand.get(a.id);
  let last=null,run=0,runStart=0,previousRegion=null,previousRound=null;
  const peaks=[];
  for(const snap of checkpoints){
   const n=snap.factions?.find(f=>f.id===a.id)?.territories;
   if(!Number.isInteger(n))continue;
   if(last&&snap.round===last.round)continue;
   if(last&&snap.round===last.round+1&&n<last.n){if(!run)runStart=last.n;run++;if(run>=4&&runStart-n>=4&&(runStart-n)>=.4*runStart)x.besieged=Math.max(x.besieged,runStart-n);}
   else run=0;
   if(start!=null&&totalLand>0){
    for(const p of peaks)if(snap.round>p.round&&snap.round-p.round<=3&&p.n-n>=.6*p.n)x.fall=Math.max(x.fall,p.n-n);
    if(n>=start+Math.max(4,Math.ceil(start*.5))&&n>=Math.ceil(totalLand*.25))peaks.push({round:snap.round,n});
    while(peaks.length&&snap.round-peaks[0].round>3)peaks.shift();
   }
   // Require a complete region mapping for every held territory and a wholly different footprint.
   const owned=ids.filter((id,i)=>snap.board?.[i]?.[0]===a.id);
   const regions=new Set(owned.map(id=>regionOf.get(id)));
   if(n>0&&owned.length===n&&!regions.has(undefined)){
    if(previousRegion&&snap.round===previousRound+1&&![...regions].some(r=>previousRegion.has(r)))x.relocations++;
    previousRegion=regions;previousRound=snap.round;
   }else{previousRegion=null;previousRound=null;}
   last={round:snap.round,n};
  }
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
 award('unbreakable','The Unbreakable',81,a=>a.defenseKills>=30&&a.defenseKills*10>=a.defenseLoss*13,a=>a.defenseKills/a.defenseComparisons,a=>a.defenseKills+' enemy troops repelled at the cost of '+a.defenseLoss+' defenders.');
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
 // Every distinction competes on its own metric; exact ties remain shared.
 function distinction(key,title,priority,eligible,detail,score){
  award(key,title,priority,a=>eligible(a,extra.get(a.id)),a=>score(a,extra.get(a.id)),a=>detail(a,extra.get(a.id)),true);
 }
 distinction('forgotten','The Forgotten Kingdom',65,(a,x)=>x.death!=null&&x.death<=3,(a,x)=>'Eliminated in Round '+x.death,(a,x)=>-x.death);
 distinction('never-was','The Empire That Never Was',70,(a,x)=>x.death!=null&&a.conquests===0&&x.captures===0,(a,x)=>'Eliminated in Round '+x.death+' without a single territorial conquest',(a,x)=>-x.death);
 distinction('broken-shield','The Broken Shield',48,a=>a.defenseComparisons>=25&&a.defenseKills*10<=a.defenseLoss*6,a=>a.defenseKills+' enemy troops repelled at the cost of '+a.defenseLoss+' defenders',a=>a.defenseLoss/a.defenseComparisons);
 distinction('butchered','The Butchered',48,a=>a.attackComparisons>=25&&a.attackKills*4<=a.attackLoss*3,a=>a.attackLoss+' offensive losses for '+a.attackKills+' enemy troops killed',a=>a.attackLoss/a.attackComparisons);
 distinction('bankrupt','The Bankrupt Crown',44,(a,x)=>x.turns>=12&&a.regionalIncome===0,(a,x)=>x.turns+' completed turns without regional income',(a,x)=>x.turns);
 distinction('besieged','The Besieged',49,(a,x)=>x.besieged>=4,(a,x)=>'Lost '+x.besieged+' territories across consecutive declining rounds',(a,x)=>x.besieged);
 distinction('wasted','The Wasted Arsenal',52,(a,x)=>x.failed>=20,(a,x)=>x.failed+' troops lost attacking targets not captured that turn',(a,x)=>x.failed);
 distinction('false-dawn','The False Dawn',60,(a,x)=>x.fall>0,(a,x)=>'Lost '+x.fall+' territories within three rounds of a major territorial peak',(a,x)=>x.fall);
 distinction('last-to-know','The Last to Know',54,(a,x)=>x.death!=null&&x.redeemable&&x.missedSet>0,(a,x)=>'Eliminated after passing up a redeemable set worth at least '+x.missedSet+' reinforcement troops',(a,x)=>x.missedSet);
 distinction('silent','The Silent Banner',47,(a,x)=>x.silent>=6,(a,x)=>x.silent+' consecutive completed turns without attacking',(a,x)=>x.silent);
 distinction('nomad','The Nomad',51,(a,x)=>x.relocations>=2&&a.regionalIncome===0,(a,x)=>x.relocations+' complete regional displacements without regional income',(a,x)=>x.relocations);
 distinction('pyrrhic','The Pyrrhic Conqueror',53,a=>a.conquests>=15&&a.attackLoss>=3*a.conquests&&a.attackLoss>a.attackKills,a=>a.conquests+' conquests at a cost of '+a.attackLoss+' offensive troops',a=>a.attackLoss/a.conquests);
 const first=events.find(e=>e.type==='elimination');
 if(first&&byId.has(first.defender))earned.push({key:'first',title:'The First Casualty',faction:first.defender,priority:35,negative:true,detail:'First faction eliminated · Round '+first.round,value:1});
 const display=metrics.map(a=>{
 const ranked=earned.filter(e=>e.faction===a.id).sort((x,y)=>Number(x.negative)-Number(y.negative)||y.priority-x.priority||x.key.localeCompare(y.key));
 const good=ranked.filter(e=>!e.negative);
 const awards=good.length?good.slice(0,2):ranked.slice(0,1);
 if(awards.length===0)awards.push({key:'record',title:'Campaign distinction',faction:a.id,detail:a.conquests+' conquests · '+a.kills+' enemy troops eliminated · '+a.bonusesBroken+' bonuses broken',negative:false});
 return {faction:a.id,awards};
 });
 return {version:4,metrics,earned,display};
}
