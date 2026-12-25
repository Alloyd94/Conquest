import {createCampaignLog} from './campaign-log.js';
import {acquireCampaignLock} from './campaign-lock.js';
import {initializeOffline} from './offline.js';
import {openCampaignStore} from './campaign-store.js';
import {backupPanel} from './backup-view.js';
import {renderPlayerControls,renderDice} from './player-controls.js';
import {canSelectTerritory,chooseTerritory} from './selection.js';
import {el,button} from './dom.js';
import {renderBattlefield} from './board-view.js';
import {renderChronicles,downloadReport as download} from './report-view.js';
import {DESCRIPTIONS,RANDOM_PERSONALITIES,factionLabel} from './personalities.js';
import {createSetupView} from './setup-view.js';
import {loadMap} from './maps.js';
import {createCamera} from './camera.js';
import {SPEEDS,readSpeed,writeSpeed} from './settings.js?v=007a4';
import {troopAmount,regionColor,canSkipToEnd,nextFaction,fastForward} from './qol.js';
import {createGame,claim,deployInitial,startTurn,deploy,beginAttack,beginFortify,returnToAttack,endTurn,income,owned,PERSONALITIES} from './engine.js';
import {attack,advanceTroops,fortify} from './combat.js';
import {aiStep} from './ai.js';
import {planInWorker} from './awareness-iv-client.js';
async function pacedAiStep(map,s){const plan=await planInWorker(map,s);return aiStep(map,s,Math.random,plan);}
import {prepareOpening,advanceOpening} from './opening.js';
import {cardValue,exchange,bestSet} from './cards.js';
import {createSession,saveSession,loadSession,peekSession,archiveMatch,listHistory,matchReport} from './storage.js';
const $=id=>document.getElementById(id);
let store,storageFailed=false,restoring=false;
let map,session,source=null,target=null,amount=null,dice=3,speed=2,paused=false,timer=null,screen='menu',lastBattle=null,showRegions=false,report=null,lastClock=performance.now(),clockActive=false,busy=false;
const S=()=>session.state;
const camera=createCamera($('board'));
const campaignLog=createCampaignLog({layout:$('battlefield-layout'),panel:$('campaign-log'),entries:$('log-entries'),toggle:$('log-toggle'),close:$('log-close'),live:$('log-live')});
let battleFeedback=null,battleTimer=null,advanceSpaceUntil=0;
function changeSpeed(value){if(!store||storageFailed||restoring)return;speed=writeSpeed(store,value);store.flush().catch(saveFailure);$('ai-speed').value=String(speed);liveSpeed.value=String(speed);schedule();}
function speedSelect(){const input=el('select');input.setAttribute('aria-label','AI speed');SPEEDS.forEach((s,i)=>input.append(new Option(s.label,String(i))));input.value=String(speed);input.onchange=()=>changeSpeed(input.value);return input;}
SPEEDS.forEach((s,i)=>$('ai-speed').append(new Option(s.label,String(i))));
$('ai-speed').value=String(speed);
$('ai-speed').onchange=()=>changeSpeed($('ai-speed').value);
$('zoom-in').onclick=()=>camera.zoomBy(1.35);
$('zoom-out').onclick=()=>camera.zoomBy(1/1.35);
$('zoom-fit').onclick=()=>camera.reset();

function show(next){clearTimeout(timer);timer=null;screen=next;for(const id of ['menu','game','report'])$(id).hidden=id!==next;lastClock=performance.now();clockActive=next==='game'&&!document.hidden&&!paused&&session?.state.phase!=='finished';}
function error(e){const box=screen==='game'?$('error'):$('menu-error');box.hidden=false;box.textContent=e.message??String(e);if(screen==='game'){paused=true;clearTimeout(timer);timer=null;render();}}
function clearError(){$('error').hidden=true;$('menu-error').textContent='';}
function tick(){const now=performance.now();if(clockActive&&session){S().activeMs=(S().activeMs??0)+Math.max(0,now-lastClock);}lastClock=now;clockActive=screen==='game'&&!document.hidden&&!paused&&S().phase!=='finished';}
async function persist(){session=saveSession(store,map,session);try{await store.flush();}catch(e){saveFailure(e);throw e;}}
function saveFailure(e){storageFailed=true;paused=true;clearTimeout(timer);timer=null;$('storage-recovery').hidden=false;$('storage-message').textContent='Save not confirmed. Gameplay is locked until retry succeeds. '+e.message;for(const id of ['new','resume','history','backup'])$(id).disabled=true;if(screen==='game')render();}
$('retry-save').onclick=async()=>{if(busy||restoring||!store)return;busy=true;try{await store.flush();storageFailed=false;$('storage-recovery').hidden=true;clearError();if(screen==='game'){if(S().phase==='finished')await finish();else render();}else{$('new').disabled=false;$('backup').disabled=false;menu();}}catch(e){saveFailure(e);}finally{busy=false;schedule();}};
function selectReset(){source=null;target=null;amount=null;}
async function action(fn,{reset=false}={}){if(storageFailed||restoring||busy||screen!=='game')return;busy=true;try{tick();const s=S(),old=s.turn,phase=s.phase,priorPending=s.pendingAdvance,priorReinforcements=s.reinforcements,was=s.events.length;await fn();advanceOpening(map,s);if(s.phase==='reinforce'&&!s.turnStarted)startTurn(map,s);for(const e of s.events.slice(was))if(e.type==='battle'){lastBattle=e;battleFeedback={...e,until:performance.now()+850};clearTimeout(battleTimer);battleTimer=setTimeout(()=>{battleFeedback=null;if(screen==='game')renderBoard();},900);}if(reset||old!==s.turn||phase!==s.phase)selectReset();if((!priorPending&&s.pendingAdvance)||priorReinforcements!==s.reinforcements)amount=null;await persist();if(!priorPending&&s.pendingAdvance)advanceSpaceUntil=performance.now()+650;if(s.phase==='finished'){await finish();return;}render();}catch(e){error(e);}finally{busy=false;schedule();}}
function schedule(){clearTimeout(timer);timer=null;if(storageFailed||restoring||busy||screen!=='game'||paused||document.hidden||S().phase==='finished'||S().players[S().turn].type!=='ai'||$('overlay').open)return;timer=setTimeout(()=>{timer=null;if(screen==='game'&&!paused&&!document.hidden&&!$('overlay').open&&S().players[S().turn].type==='ai')action(()=>pacedAiStep(map,S()));},Math.max(16,SPEEDS[speed].delay));}
async function skipToEnd(){
 if(busy||storageFailed||restoring||screen!=='game'||!canSkipToEnd(S())||$('overlay').open)return;
 busy=true;clearTimeout(timer);timer=null;clearTimeout(battleTimer);battleFeedback=null;tick();paused=false;clockActive=!document.hidden;
 try{
  let progress;
  overlay('Simulating remaining turns',root=>{progress=el('p','Round '+S().round+' · Completing the campaign');root.append(progress,el('p','Normal AI decisions and dice rolls are preserved. The full report will be available after victory.','muted'));button(root,'Stop simulation',()=>$('overlay').close());});
  const s=S();const result=await fastForward({state:s,step:async()=>{const advanced=await pacedAiStep(map,s);advanceOpening(map,s);if(s.phase==='reinforce'&&!s.turnStarted)startTurn(map,s);return advanced;},shouldContinue:()=>$('overlay').open&&!document.hidden&&!storageFailed,checkpoint:async()=>{tick();await persist();progress.textContent='Round '+s.round+' · '+s.players[s.turn].name;},yieldControl:()=>new Promise(resolve=>setTimeout(resolve,0))});
  tick();paused=true;clockActive=false;if($('overlay').open)$('overlay').close();selectReset();lastBattle=[...s.events].reverse().find(e=>e.type==='battle')??null;
  if(result.finished){await finish();return;}
  await persist();render();if(result.limited)$('feedback').append(el('p','Simulation limit reached. Use Skip to End again to continue.','muted'));
 }catch(e){if($('overlay').open)$('overlay').close();error(e);}finally{busy=false;schedule();}
}
function setPause(value){if(storageFailed)return;clearTimeout(timer);timer=null;tick();paused=value;clockActive=screen==='game'&&!paused&&!document.hidden&&S().phase!=='finished';render();schedule();}
const setupView=createSetupView($);
function menu(){show('menu');setupView.home();clearError();try{$('resume').disabled=!peekSession(store);$('history').disabled=!listHistory(store).length;}catch(e){error(e);}}
async function enter(s,m,review=false){controlKey=null;campaignLog.reset();battleFeedback=null;advanceSpaceUntil=0;map=m;session=s;camera.reset();selectReset();lastBattle=[...S().events].reverse().find(e=>e.type==='battle')??null;paused=review;clearError();if(S().phase==='reinforce'&&!S().turnStarted)startTurn(map,S());await persist();show('game');if(S().phase==='finished')await finish();else{render();schedule();}}
$('new').onclick=async()=>{if(!store||busy||restoring||storageFailed)return;busy=true;try{clearError();if(peekSession(store)&&!confirm('Replace the current saved campaign?'))return;const m=await loadMap($('map').value),{n,startingTroops,factions,cards,allocation,deployment,firstMode,aiMode}=setupView.read();const state=prepareOpening(m,createGame(m,{factions,startingTroops,first:firstMode==='ordered'?0:Math.floor(Math.random()*n),cards,aiMode}),{allocation,deployment});await enter(createSession(state),m,allocation!=='manual');}catch(e){error(e);}finally{busy=false;schedule();}};
$('resume').onclick=async()=>{if(!store||busy||restoring||storageFailed)return;busy=true;try{const info=peekSession(store);if(!info)throw Error('No saved campaign');const m=await loadMap(info.mapId);await enter(loadSession(store,m),m);}catch(e){error(e);}finally{busy=false;schedule();}};
function renderBoard(){renderBattlefield({board:$('board'),map,state:S(),camera,source,target,paused,showRegions,canSelect,choose,battleFeedback:battleFeedback?.until>performance.now()?battleFeedback:null});}
function canSelect(id){return canSelectTerritory(map,S(),source,target,id);}
function choose(id){if(busy||storageFailed)return;const next=chooseTerritory(map,S(),source,target,id,paused);if(!next)return;({source,target}=next);amount=null;render();}
function name(id){return map.territories.find(t=>t.id===id)?.name??'Select territory';}
function slider(parent,max,min=1){max=Math.max(min,max);amount=troopAmount(amount,max,min);const label=el('label');label.append(el('span','Troops: '+amount));const input=el('input');input.type='range';input.min=min;input.max=max;input.value=amount;input.setAttribute('aria-label','Troop quantity');input.oninput=()=>{amount=Number(input.value);label.firstChild.textContent='Troops: '+amount;};label.append(input);parent.append(label);button(parent,'−',()=>{amount=Math.max(min,amount-1);render();});button(parent,'+',()=>{amount=Math.min(max,amount+1);render();});button(parent,'All',()=>{amount=max;render();});}
function overlay(title,build){clearTimeout(timer);timer=null;$('overlay-title').textContent=title;$('overlay-content').replaceChildren();build($('overlay-content'));if(!$('overlay').open)$('overlay').showModal();}
$('close-overlay').onclick=()=>$('overlay').close();$('overlay').onclose=()=>schedule();$('overlay').oncancel=e=>{if(restoring)e.preventDefault();};
function regions(){overlay('Regional bonuses',p=>{for(const r of map.regions){const ids=map.territories.filter(t=>t.region===r.id),owner=S().territories[ids[0].id].owner;const held=owner!==null&&ids.every(t=>S().territories[t.id].owner===owner);const line=el('div',(map.art?'':r.id+' · ')+r.name+' +'+r.bonus+' · '+(held?S().players[owner].name:'Contested'));line.style.borderLeft='4px solid '+(r.color??regionColor(r.id));line.style.paddingLeft='8px';p.append(line);}button(p,showRegions?'Show faction colors':'Show region colors',()=>{showRegions=!showRegions;render();$('overlay').close();});});}
function cardPanel(){const s=S(),p=s.players[s.turn];overlay(p.name+' · Cards',root=>{const chosen=new Set(),row=el('div',undefined,'card-row'),status=el('p'),allowed=s.cards&&s.phase==='reinforce'&&p.type==='human'&&!s.exchanged&&!paused;root.append(row,status);const trade=button(root,'Exchange',()=>{const ids=[...chosen];$('overlay').close();action(()=>exchange(s,ids));},{disabled:true,primary:true});const update=()=>{const value=cardValue(p.hand,[...chosen]);status.textContent=p.hand.length+'/5 cards · '+(value?'+'+value+' troops':'Select a matching pair, trio or three different cards');trade.disabled=!allowed||!value;};p.hand.forEach((c,i)=>{const b=button(row,{circle:'●',triangle:'▲',square:'■'}[c],()=>{if(chosen.has(i))chosen.delete(i);else chosen.add(i);b.classList.toggle('selected',chosen.has(i));update();});});update();});}
function personalityGuide(){overlay('AI personalities',root=>{root.append(el('p','Each AI follows a different strategy under the same game rules. Personalities are not difficulty settings.'));for(const p of PERSONALITIES){const item=el('div',undefined,'personality-entry');item.append(el('strong',p),el('p',DESCRIPTIONS[p]??'Distinct strategic priorities.'));root.append(item);}const manual=PERSONALITIES.filter(p=>!RANDOM_PERSONALITIES.includes(p));root.append(el('p',manual.length?'Random assigns a personality at the start of the campaign. '+manual.join(', ')+' must be selected manually; all other personalities are included in Random.':'All personalities can be selected manually or assigned through Random.','muted'));});}
$('personality-guide').onclick=personalityGuide;
const RULES=[["Objective","Conquer every territory on the battlefield. A faction is eliminated when it loses its last territory."],["Start a campaign","Choose a battlefield, 2–12 factions, faction colors, AI personalities and starting troops per faction. Choose 1 player faction for solo play, more for local pass-and-play, or 0 for spectator mode. Random assigns AI personalities; they represent strategies, not difficulty levels. Choose whether reinforcement cards are enabled. The first faction is chosen randomly."],["Opening setup","Select an unclaimed territory and press Claim territory. Factions alternate claiming one territory with one troop until the board is filled. Strategic Draft uses AI choices; Random Allocation distributes territories evenly at random. Then place remaining troops manually, strategically or randomly. Automated territory starts open paused for inspection. Once all starting troops are placed, round one begins."],["1 · Reinforce","At the start of your turn, receive one troop per three territories (rounded down), with a minimum of three, plus the bonuses of any regions you entirely control. Large-scale economy maps (currently Europe — Grand Campaign) instead use floor(2 + √(3 × territories)) base troops and the regional bonuses displayed on the battlefield. Retired standard-economy Europe saves retain their original rules. Select your territory, set the quantity using the slider, −, + or All, then press Deploy. Distribute all reinforcements before pressing Attack →."],["2 · Attack","Select one of your territories with at least two troops, then a neighboring enemy territory. Shared borders and dashed sea routes indicate connections. Choose 1, 2 or 3 dice, then press Roll attack for one roll or Blitz to repeat until you capture the target or only one troop remains in the attacking territory. The attacker rolls up to the selected number of dice, limited by troops available to attack; the defender automatically rolls up to two. Compare the highest dice against each other, then the second-highest if both sides have one. Each comparison costs the losing side one troop; ties favor the defender. You must always leave at least one troop behind."],["After a conquest","The game automatically moves the minimum required troops into the captured territory (based on the final attack dice, limited by available troops). If additional troops can move, choose an amount and press Advance; zero extra is allowed. Continue attacking as often as you wish, or press Fortify →."],["3 · Fortify","Select a friendly source and a different friendly destination connected by a continuous chain of your own territories, including sea routes. Choose a quantity and press Move troops. You may fortify once per turn and the move automatically ends your turn. Alternatively, press End turn without moving, or ← Attack to resume attacking before committing a fortification."],["Reinforcement cards (optional)","Capture at least one territory during your turn to earn one random card at the end of that turn, provided your hand has room. Hold up to five cards. Eliminating a faction transfers its cards up to your hand limit; excess cards are discarded. During Reinforce, open Cards, select a valid set and press Exchange. Exchange at most once per turn: two matching symbols = +4 troops; three matching = +8; one of each (● ▲ ■) = +12. Set values never increase."],["Read the map","Faction-colored territory fills show ownership; the large number shows stationed troops. On Crown Isles, colored outlines and floating region titles identify regions and their bonuses. On Six Realms, region letters and bonuses appear on tiles. Dashed lines are sea crossings. The top scoreboard shows land, troops and reinforcement income (or remaining starting pool during setup)."],["Other controls","Regions lists bonuses and controlling factions; Show region colors switches to the regional inspection view. Clear selection cancels the current selection when available. Use + / − on the map to zoom, Fit to reset, drag to pan or pinch to zoom on touchscreens. Menu provides rules, AI speed, AI personalities, report export and Save & return to menu. Pause / Resume and AI speed control AI turns. Skip to End accelerates the remaining campaign when no human factions are still playing."],["Saving and sharing","Campaign progress saves automatically in this browser. Resume campaign continues the active save; starting another campaign replaces it after confirmation. Campaign history contains completed matches. Backup & recovery exports or restores local saves. Once Offline ready appears, the game can be played without an internet connection. Pass-and-play is on one device, not online multiplayer."]];
function rulesGuide(){overlay('Rules & instructions',root=>{const page=el('article',undefined,'rules-guide');for(const [heading,body] of RULES){page.append(el('h3',heading),el('p',body));}root.append(page);});}
$('rules-guide').onclick=rulesGuide;
$('backup').onclick=()=>overlay('Backup & recovery',root=>backupPanel(root,{store:store,loadMap,onBusy:value=>{restoring=value;$('close-overlay').disabled=value;},onRestore:()=>{speed=readSpeed(store);$('ai-speed').value=String(speed);liveSpeed.value=String(speed);menu();}}));
function menuPanel(){overlay('Campaign menu',p=>{const label=el('label','AI speed');label.append(speedSelect());p.append(label);button(p,'Save & return to menu',async()=>{if(busy||storageFailed)return;busy=true;try{tick();await persist();$('overlay').close();menu();}catch(e){error(e);}finally{busy=false;schedule();}});button(p,'Rules & instructions',rulesGuide);button(p,'AI personalities',personalityGuide);button(p,'Export current report',()=>download(matchReport(map,session)));button(p,'Toggle map region colors',()=>{showRegions=!showRegions;render();$('overlay').close();});});}
// Keep the same interactive DOM nodes throughout consecutive AI actions.
const aiSpeedLabel=el('label','AI speed'), liveSpeed=speedSelect(), pauseButton=el('button','Pause','primary');
aiSpeedLabel.append(liveSpeed);pauseButton.onclick=()=>setPause(!paused);
const skipButton=el('button','Skip to End');skipButton.onclick=skipToEnd;
let controlKey=null;
function render(){if(screen!=='game')return;const s=S(),p=s.players[s.turn],human=p.type==='human',l=$('left'),r=$('right'),f=$('feedback');const aiControls=!human||paused, key=aiControls?'ai':'human';
 const rebuild=!aiControls||controlKey!==key||!l.contains(aiSpeedLabel);controlKey=key;
 if(rebuild){l.replaceChildren();r.replaceChildren();}f.replaceChildren();$('standings').replaceChildren();const upNext=nextFaction(s);for(const q of s.players){const land=owned(s,q.id),troops=land.reduce((n,i)=>n+s.territories[i].troops,0),e=el('div',undefined,'faction'+(q.id===s.turn?' active':q.id===upNext?' next':'')+(!land.length&&s.phase!=='draft'?' dead':''));e.style.setProperty('--faction',q.color);const heading=el('div',undefined,'faction-heading');heading.append(el('strong',q.name));if(q.id===s.turn)e.setAttribute('aria-current','true');if(q.id===upNext)heading.append(el('small','Up Next','faction-next'));e.append(heading,el('span',land.length+' land · '+troops+' troops','faction-numbers'),el('div',s.phase==='draft'||s.phase==='deployment'?'Pool '+q.pool:'+'+income(map,s,q.id)+' income'));$('standings').append(e);}
 $('turn').textContent=(s.round?'Round '+s.round:'Setup')+' · '+p.name+' · '+(s.pendingAdvance?'advance':s.phase)+(s.aiMode==='awareness-iv'?' · Awareness IV':'');
 renderBoard();campaignLog.update(s,map);if(rebuild){button(l,'Menu',menuPanel);button(l,'Regions',regions);if(s.cards){const available=human&&!paused&&s.phase==='reinforce'&&!s.exchanged?bestSet(p.hand).value:0;const b=button(l,'Cards '+p.hand.length+'/5'+(available?' · +'+available:''),cardPanel);b.dataset.cards='true';if(available)b.classList.add('trade-ready');}if(human&&!paused&&!s.pendingAdvance&&(source||target))button(l,'Clear selection',()=>{selectReset();render();});
 }if(aiControls){const cardsButton=l.querySelector('[data-cards]');if(cardsButton)cardsButton.textContent='Cards '+p.hand.length+'/5';if(rebuild){l.append(aiSpeedLabel);r.append(pauseButton,skipButton);}skipButton.hidden=!canSkipToEnd(s);liveSpeed.value=String(speed);pauseButton.textContent=paused?'Resume':'Pause';f.append(el('strong',paused?'Paused':p.name+' · '+p.personality),el('div',s.phase,'muted'));showDice(f);return;}
 renderPlayerControls({state:s,left:l,right:r,feedback:f,source,target,dice,name,slider,showDice,commands:{
 advance:()=>action(()=>advanceTroops(s,amount),{reset:true}),
 claim:()=>action(()=>claim(s,source),{reset:true}),
 deployInitial:()=>action(()=>deployInitial(s,source),{reset:true}),
 deploy:()=>action(()=>deploy(s,source,Math.min(amount,s.reinforcements))),
 beginAttack:()=>action(()=>beginAttack(s),{reset:true}),
 setDice:n=>{dice=n;render();},
 attack:blitz=>action(()=>attack(map,s,source,target,blitz?{dice,blitz:true}:{dice})),
 beginFortify:()=>action(()=>beginFortify(s),{reset:true}),
 fortify:()=>action(()=>fortify(map,s,source,target,amount),{reset:true}),
 returnToAttack:()=>action(()=>returnToAttack(s),{reset:true}),
 endTurn:()=>action(()=>endTurn(map,s),{reset:true})
 }});
}
document.addEventListener('keydown',e=>{
 if(e.code==='Space'&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&screen==='game'&&!paused&&!$('overlay').open&&S().players[S().turn].type==='human'&&S().pendingAdvance&&(e.repeat||performance.now()<advanceSpaceUntil)){e.preventDefault();advanceSpaceUntil=performance.now()+650;return;}
 if(e.code!=='Space'||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.defaultPrevented||screen!=='game'||busy||paused||storageFailed||restoring||$('overlay').open||S().players[S().turn].type!=='human')return;
 if(e.target?.closest?.('input,select,textarea,button,[contenteditable],#log-entries,[role=button]'))return;
 const b=$('right').querySelector('[data-space-confirm]:not(:disabled)');if(b){e.preventDefault();b.click();}
});
function showDice(f){renderDice(f,lastBattle,S().players);}
async function finish(){tick();try{await persist();report=archiveMatch(store,map,session);await store.flush();}catch(e){saveFailure(e);return;}renderReport(report);}
function renderReport(rep){report=rep;show('report');renderChronicles($('report-content'),rep);}
$('export-report').onclick=()=>download(report);$('report-back').onclick=menu;
$('history').onclick=()=>overlay('Campaign history',root=>{for(const rep of listHistory(store))button(root,rep.mapName+' · '+factionLabel(rep.factions[rep.winner])+' · R'+rep.round,()=>{$('overlay').close();renderReport(rep);});});
document.addEventListener('visibilitychange',()=>{if(screen!=='game')return;tick();if(document.hidden){clearTimeout(timer);timer=null;if(!busy&&!storageFailed)persist().catch(error);}else schedule();});
window.addEventListener('pagehide',()=>{if(screen==='game'&&session){if(!busy&&!storageFailed){tick();persist().catch(()=>{});}}});async function initialize(){
 try{await acquireCampaignLock();store=await openCampaignStore(localStorage);speed=readSpeed(store);$('ai-speed').value=String(speed);liveSpeed.value=String(speed);$('new').disabled=false;$('backup').disabled=false;menu();}
 catch(e){error(Error('Campaign storage could not open. Existing data was not deleted. '+e.message));}
}
initialize();

initializeOffline($('offline-status'),$('install-app'));
