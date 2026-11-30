import {el,svg} from './dom.js';
import {renderChronicles,downloadReport as download} from './report-view.js';
import {DESCRIPTIONS,personalityLabel,factionLabel} from './personalities.js';
import {makeFactions} from './setup.js';
import {loadMap,BATTLEFIELDS,battlefield} from './maps.js';
import {createCamera} from './camera.js';
import {SPEEDS,readSpeed,writeSpeed} from './settings.js?v=007a4';
import {troopAmount,fortifySelection,regionColor} from './qol.js';
import {createGame,claim,deployInitial,startTurn,deploy,beginAttack,beginFortify,returnToAttack,endTurn,income,owned,PERSONALITIES,PALETTE} from './engine.js';
import {adjacency,attack,advanceTroops,fortify,connected} from './combat.js';
import {aiStep} from './ai.js';
import {cardValue,exchange,bestSet} from './cards.js';
import {createSession,saveSession,loadSession,peekSession,archiveMatch,listHistory,matchReport} from './storage.js';
const $=id=>document.getElementById(id);
let map,session,source=null,target=null,amount=null,dice=3,speed=readSpeed(localStorage),paused=false,timer=null,screen='menu',lastBattle=null,showRegions=false,report=null,lastClock=performance.now(),clockActive=false,busy=false;
const S=()=>session.state;
const camera=createCamera($('board'));
function changeSpeed(value){speed=writeSpeed(localStorage,value);$('ai-speed').value=String(speed);liveSpeed.value=String(speed);schedule();}
function speedSelect(){const input=el('select');input.setAttribute('aria-label','AI speed');SPEEDS.forEach((s,i)=>input.append(new Option(s.label,String(i))));input.value=String(speed);input.onchange=()=>changeSpeed(input.value);return input;}
SPEEDS.forEach((s,i)=>$('ai-speed').append(new Option(s.label,String(i))));
$('ai-speed').value=String(speed);
$('ai-speed').onchange=()=>changeSpeed($('ai-speed').value);
$('zoom-in').onclick=()=>camera.zoomBy(1.35);
$('zoom-out').onclick=()=>camera.zoomBy(1/1.35);
$('zoom-fit').onclick=()=>camera.reset();

function button(parent,text,fn,{disabled=false,primary=false}={}){const b=el('button',text,primary?'primary':'');b.disabled=disabled;b.onclick=fn;parent.append(b);return b;}
function show(next){clearTimeout(timer);timer=null;screen=next;for(const id of ['menu','game','report'])$(id).hidden=id!==next;lastClock=performance.now();clockActive=next==='game'&&!document.hidden&&!paused&&session?.state.phase!=='finished';}
function error(e){const box=screen==='game'?$('error'):$('menu-error');box.hidden=false;box.textContent=e.message??String(e);if(screen==='game'){paused=true;clearTimeout(timer);timer=null;render();}}
function clearError(){$('error').hidden=true;$('menu-error').textContent='';}
function tick(){const now=performance.now();if(clockActive&&session){S().activeMs=(S().activeMs??0)+Math.max(0,now-lastClock);}lastClock=now;clockActive=screen==='game'&&!document.hidden&&!paused&&S().phase!=='finished';}
function persist(){session=saveSession(localStorage,map,session);}
function selectReset(){source=null;target=null;amount=null;}
function action(fn,{reset=false}={}){if(busy||screen!=='game')return;busy=true;try{tick();const s=S(),old=s.turn,phase=s.phase,priorPending=s.pendingAdvance,priorReinforcements=s.reinforcements,was=s.events.length;fn();if(s.phase==='reinforce'&&!s.turnStarted)startTurn(map,s);for(const e of s.events.slice(was))if(e.type==='battle')lastBattle=e;if(reset||old!==s.turn||phase!==s.phase)selectReset();if((!priorPending&&s.pendingAdvance)||priorReinforcements!==s.reinforcements)amount=null;persist();if(s.phase==='finished'){finish();return;}render();schedule();}catch(e){error(e);}finally{busy=false;}}
function schedule(){clearTimeout(timer);timer=null;if(screen!=='game'||paused||document.hidden||S().phase==='finished'||S().players[S().turn].type!=='ai'||$('overlay').open)return;timer=setTimeout(()=>{timer=null;if(screen==='game'&&!paused&&!document.hidden&&!$('overlay').open&&S().players[S().turn].type==='ai')action(()=>aiStep(map,S()));},Math.max(16,SPEEDS[speed].delay));}
function setPause(value){clearTimeout(timer);timer=null;tick();paused=value;clockActive=screen==='game'&&!paused&&!document.hidden&&S().phase!=='finished';render();schedule();}
for(const b of BATTLEFIELDS)$('map').append(new Option(b.name+' · '+b.territories,b.id));
$('map').value='crown-isles';
let slots=[];
function renderSlots(){
 const n=Number($('count').value),h=Number($('humans').value),root=$('faction-setup');
 slots=slots.slice(0,n);
 while(slots.length<n){const color=PALETTE.findIndex((_,i)=>!slots.some(s=>s.color===i));slots.push({color,personality:'Random'});}
 root.replaceChildren();
 slots.forEach((slot,i)=>{
 const row=el('div',undefined,'setup-row'),color=el('select'),role=el('select');
 color.setAttribute('aria-label','Faction '+(i+1)+' color');
 PALETTE.forEach(([name],j)=>color.append(new Option(name,String(j))));
 color.value=String(slot.color);color.onchange=()=>{const next=Number(color.value),other=slots.findIndex(s=>s.color===next);if(other>=0)slots[other].color=slot.color;slot.color=next;renderSlots();};
 role.setAttribute('aria-label','Faction '+(i+1)+' personality');
 if(i<h){role.append(new Option('Player','Human'));role.disabled=true;}else{['Random',...PERSONALITIES].forEach(p=>role.append(new Option(p,p)));role.value=slot.personality;role.onchange=()=>slot.personality=role.value;}
 const swatch=el('span',undefined,'setup-swatch');swatch.style.background=PALETTE[slot.color][1];
 row.append(swatch,color,role);root.append(row);
 });$('new').textContent=h===0?'Watch campaign':'New campaign';
}
function fillCounts(){const n=Number($('count').value),old=Number($('humans').value||1);$('humans').replaceChildren();for(let i=0;i<=n;i++)$('humans').append(new Option(i===0?'0 · Spectator':String(i),String(i)));$('humans').value=String(Math.min(old,n));renderSlots();}
$('humans').onchange=renderSlots;
for(let i=2;i<=12;i++)$('count').append(new Option(String(i),String(i)));$('count').value='5';fillCounts();$('count').onchange=fillCounts;
$('map').onchange=()=>{$('count').value=$('map').value==='six-realms'?'3':'5';$('troops').value=$('map').value==='six-realms'?'30':'36';fillCounts();};
function menu(){show('menu');clearError();try{$('resume').disabled=!peekSession(localStorage);$('history').disabled=!listHistory(localStorage).length;}catch(e){error(e);}}
async function enter(s,m){controlKey=null;map=m;session=s;camera.reset();selectReset();lastBattle=[...S().events].reverse().find(e=>e.type==='battle')??null;paused=false;clearError();if(S().phase==='reinforce'&&!S().turnStarted)startTurn(map,S());show('game');persist();if(S().phase==='finished')finish();else{render();schedule();}}
$('new').onclick=async()=>{try{clearError();if(peekSession(localStorage)&&!confirm('Replace the current saved campaign?'))return;const m=await loadMap($('map').value),n=Number($('count').value),h=Number($('humans').value),startingTroops=Number($('troops').value);if(!Number.isInteger(startingTroops)||startingTroops>200)throw Error('Choose a valid starting army (1–200).');const factions=makeFactions(slots.map((slot,i)=>({...slot,type:i<h?'human':'ai'})));await enter(createSession(createGame(m,{factions,startingTroops,first:Math.floor(Math.random()*n),cards:$('cards').checked})),m);}catch(e){error(e);}};
$('resume').onclick=async()=>{try{const info=peekSession(localStorage);if(!info)throw Error('No saved campaign');const m=await loadMap(info.mapId);await enter(loadSession(localStorage,m),m);}catch(e){error(e);}};
function position(t){return battlefield(map.id)?.orientation==='quarter-turn'?{x:t.y,y:6-t.x}:{x:t.x,y:t.y};}
function renderBoard(){const s=S(),b=$('board');b.replaceChildren();const coords=Object.fromEntries(map.territories.map(t=>[t.id,position(t)]));camera.setBounds(map.id,Object.values(coords));b.setAttribute('preserveAspectRatio','xMidYMid meet');const crossing=map.seaCrossings??[];
 for(const [a,c] of crossing){const p=coords[a],q=coords[c];svg('line',{x1:p.x,y1:p.y,x2:q.x,y2:q.y,stroke:'#b8ad8d','stroke-width':.035,'stroke-dasharray':'.09 .08'},b);}
 const human=s.players[s.turn].type==='human'&&!paused;
 for(const t of map.territories){const a=s.territories[t.id],p=coords[t.id],selected=t.id===source||t.id===target||s.pendingAdvance?.from===t.id||s.pendingAdvance?.to===t.id;const legal=human&&canSelect(t.id);const g=svg('g',{class:'tile',...(legal?{tabindex:'0'}:{}),role:'button','aria-label':t.name+', '+(a.owner===null?'unclaimed':s.players[a.owner].name)+', '+a.troops+' troops','aria-disabled':!legal},b);
 const region=map.regions.find(r=>r.id===t.region);const fill=showRegions?['#536b80','#7d6557','#5a7969','#79637d','#8a794f','#4e7582','#6a798e','#8c675e','#526d54','#786b95','#8d805b','#437e78','#8b7142'][t.region.charCodeAt(0)-65]??'#586b77':a.owner===null?'#52616a':s.players[a.owner].color;
 svg('rect',{x:p.x-.47,y:p.y-.47,width:.94,height:.94,rx:t.continent===2?.19:.07,fill,stroke:selected?'#fff0a8':regionColor(t.region),'stroke-width':selected?.085:.035,opacity:human&&!legal&&!selected?.72:1},g);
 const name=svg('text',{x:p.x,y:p.y-.15,'font-size':.15,'text-anchor':'middle'},g);name.textContent=t.name;
 const count=svg('text',{x:p.x,y:p.y+.18,'font-size':.32,'font-weight':700,'text-anchor':'middle'},g);count.textContent=a.owner===null?'·':a.troops;
 const badge=svg('text',{x:p.x,y:p.y+.37,'font-size':.125,'text-anchor':'middle'},g);badge.textContent=showRegions?(a.owner===null?'—':s.players[a.owner].name.slice(0,3))+' '+t.region+' +'+region.bonus:t.region+' +'+region.bonus;badge.style.fill=regionColor(t.region);
 if(legal){g.onclick=()=>choose(t.id);g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(t.id);}};}
 }}
function canSelect(id){const s=S(),t=s.territories[id];if(s.pendingAdvance)return false;if(s.phase==='draft')return t.owner===null;if(s.phase==='deployment'||s.phase==='reinforce')return t.owner===s.turn;if(s.phase==='attack')return (t.owner===s.turn&&t.troops>1)||(source&&t.owner!==s.turn&&adjacency(map)[source].includes(id));if(s.phase==='fortify')return t.owner===s.turn&&(t.troops>1||id===source||id===target||(source&&connected(map,s,source,id)));return false;}
function choose(id){const s=S();if(paused||s.players[s.turn].type!=='human'||!canSelect(id))return;if(['draft','deployment','reinforce'].includes(s.phase)){source=source===id?null:id;target=null;}else if(s.phase==='attack'){if(s.territories[id].owner===s.turn){source=source===id?null:id;target=null;}else target=target===id?null:id;}else if(s.phase==='fortify'){({source,target}=fortifySelection(source,target,id,i=>s.territories[i].troops>1,(a,b)=>connected(map,s,a,b)));}amount=null;render();}
function name(id){return map.territories.find(t=>t.id===id)?.name??'Select territory';}
function slider(parent,max,min=1){max=Math.max(min,max);amount=troopAmount(amount,max,min);const label=el('label');label.append(el('span','Troops: '+amount));const input=el('input');input.type='range';input.min=min;input.max=max;input.value=amount;input.setAttribute('aria-label','Troop quantity');input.oninput=()=>{amount=Number(input.value);label.firstChild.textContent='Troops: '+amount;};label.append(input);parent.append(label);button(parent,'−',()=>{amount=Math.max(min,amount-1);render();});button(parent,'+',()=>{amount=Math.min(max,amount+1);render();});button(parent,'All',()=>{amount=max;render();});}
function overlay(title,build){clearTimeout(timer);timer=null;$('overlay-title').textContent=title;$('overlay-content').replaceChildren();build($('overlay-content'));if(!$('overlay').open)$('overlay').showModal();}
$('close-overlay').onclick=()=>$('overlay').close();$('overlay').onclose=()=>schedule();
function regions(){overlay('Regional bonuses',p=>{for(const r of map.regions){const ids=map.territories.filter(t=>t.region===r.id),owner=S().territories[ids[0].id].owner;const held=owner!==null&&ids.every(t=>S().territories[t.id].owner===owner);const line=el('div',r.id+' · '+r.name+' +'+r.bonus+' · '+(held?S().players[owner].name:'Contested'));line.style.borderLeft='4px solid '+regionColor(r.id);line.style.paddingLeft='8px';p.append(line);}button(p,showRegions?'Show faction colors':'Show region colors',()=>{showRegions=!showRegions;render();$('overlay').close();});});}
function cardPanel(){const s=S(),p=s.players[s.turn];overlay(p.name+' · Cards',root=>{const chosen=new Set(),row=el('div',undefined,'card-row'),status=el('p'),allowed=s.cards&&s.phase==='reinforce'&&p.type==='human'&&!s.exchanged&&!paused;root.append(row,status);const trade=button(root,'Exchange',()=>{const ids=[...chosen];$('overlay').close();action(()=>exchange(s,ids));},{disabled:true,primary:true});const update=()=>{const value=cardValue(p.hand,[...chosen]);status.textContent=p.hand.length+'/5 cards · '+(value?'+'+value+' troops':'Select a matching pair, trio or three different cards');trade.disabled=!allowed||!value;};p.hand.forEach((c,i)=>{const b=button(row,{circle:'●',triangle:'▲',square:'■'}[c],()=>{if(chosen.has(i))chosen.delete(i);else chosen.add(i);b.classList.toggle('selected',chosen.has(i));update();});});update();});}
function personalityGuide(){overlay('AI personalities',root=>{root.append(el('p','Each AI follows a different strategy under the same game rules. Personalities are not difficulty settings.'));for(const p of PERSONALITIES){const item=el('div',undefined,'personality-entry');item.append(el('strong',p),el('p',DESCRIPTIONS[p]??'Distinct strategic priorities.'));root.append(item);}root.append(el('p','Random assigns an AI personality when the campaign begins.','muted'));});}
$('personality-guide').onclick=personalityGuide;
function menuPanel(){overlay('Campaign menu',p=>{const label=el('label','AI speed');label.append(speedSelect());p.append(label);button(p,'Save & return to menu',()=>{try{tick();persist();$('overlay').close();menu();}catch(e){error(e);}});button(p,'AI personalities',personalityGuide);button(p,'Export current report',()=>download(matchReport(map,session)));button(p,'Toggle map region colors',()=>{showRegions=!showRegions;render();$('overlay').close();});});}
// Keep the same interactive DOM nodes throughout consecutive AI actions.
const aiSpeedLabel=el('label','AI speed'), liveSpeed=speedSelect(), pauseButton=el('button','Pause','primary');
aiSpeedLabel.append(liveSpeed);pauseButton.onclick=()=>setPause(!paused);
let controlKey=null;
function render(){if(screen!=='game')return;const s=S(),p=s.players[s.turn],human=p.type==='human',l=$('left'),r=$('right'),f=$('feedback');const aiControls=!human||paused, key=aiControls?'ai':'human';
 const rebuild=!aiControls||controlKey!==key||!l.contains(aiSpeedLabel);controlKey=key;
 if(rebuild){l.replaceChildren();r.replaceChildren();}f.replaceChildren();$('standings').replaceChildren();for(const q of s.players){const land=owned(s,q.id),troops=land.reduce((n,i)=>n+s.territories[i].troops,0),e=el('div',undefined,'faction'+(q.id===s.turn?' active':'')+(!land.length&&s.phase!=='draft'?' dead':''));e.style.setProperty('--faction',q.color);e.append(el('strong',q.name),el('span',land.length+' land · '+troops+' troops','faction-numbers'),el('div',s.phase==='draft'||s.phase==='deployment'?'Pool '+q.pool:'+'+income(map,s,q.id)+' income'));$('standings').append(e);}
 $('turn').textContent=(s.round?'Round '+s.round:'Setup')+' · '+p.name+' · '+(s.pendingAdvance?'advance':s.phase);
 renderBoard();if(rebuild){button(l,'Menu',menuPanel);button(l,'Regions',regions);if(s.cards){const available=human&&!paused&&s.phase==='reinforce'&&!s.exchanged?bestSet(p.hand).value:0;const b=button(l,'Cards '+p.hand.length+'/5'+(available?' · +'+available:''),cardPanel);b.dataset.cards='true';if(available)b.classList.add('trade-ready');}if(human&&!paused&&!s.pendingAdvance&&(source||target))button(l,'Clear selection',()=>{selectReset();render();});
 }if(aiControls){const cardsButton=l.querySelector('[data-cards]');if(cardsButton)cardsButton.textContent='Cards '+p.hand.length+'/5';if(rebuild){l.append(aiSpeedLabel);r.append(pauseButton);}liveSpeed.value=String(speed);pauseButton.textContent=paused?'Resume':'Pause';f.append(el('strong',paused?'Paused':p.name+' · '+p.personality),el('div',s.phase,'muted'));showDice(f);return;}
 if(s.pendingAdvance){const a=s.pendingAdvance;slider(l,s.territories[a.from].troops-1,0);f.append(el('strong',name(a.from)+' → '+name(a.to)),el('div','Advance additional troops','muted'));button(r,'Advance',()=>action(()=>advanceTroops(s,amount),{reset:true}),{primary:true});showDice(f);return;}
 if(s.phase==='draft'){f.append(el('strong',source?name(source):'Select unclaimed territory'),el('div','Claim one territory','muted'));button(r,'Claim territory',()=>action(()=>claim(s,source),{reset:true}),{disabled:!source,primary:true});}
 if(s.phase==='deployment'){f.append(el('strong',source?name(source):'Select your territory'),el('div',p.pool+' troops left · one per turn','muted'));button(r,'Deploy 1',()=>action(()=>deployInitial(s,source),{reset:true}),{disabled:!source,primary:true});}
 if(s.phase==='reinforce'){if(s.reinforcements)slider(l,s.reinforcements);f.append(el('strong',source?name(source):'Select your territory'),el('div',s.reinforcements+' reinforcements left','muted'));button(r,'Deploy',()=>action(()=>deploy(s,source,Math.min(amount,s.reinforcements))),{disabled:!source||!s.reinforcements,primary:true});button(r,'Attack →',()=>action(()=>beginAttack(s),{reset:true}),{disabled:s.reinforcements!==0});}
 if(s.phase==='attack'){for(let n=1;n<=3;n++)button(l,n+' dice'+(dice===n?' ✓':''),()=>{dice=n;render();});f.append(el('strong',source?name(source)+(target?' → '+name(target):' → ?'):'Select attacking territory'),el('div',source&&target?s.territories[source].troops+' vs '+s.territories[target].troops:'Select adjacent enemy','muted'));const valid=!!(source&&target&&s.territories[source].troops>1&&s.territories[target].owner!==s.turn);button(r,'Roll attack',()=>action(()=>attack(map,s,source,target,{dice})),{disabled:!valid,primary:true});button(r,'Blitz',()=>action(()=>attack(map,s,source,target,{dice,blitz:true})),{disabled:!valid});button(r,'Fortify →',()=>action(()=>beginFortify(s),{reset:true}));showDice(f);}
 if(s.phase==='fortify'){if(source)slider(l,s.territories[source].troops-1);f.append(el('strong',source?name(source)+(target?' → '+name(target):' → ?'):'Select troop source'),el('div','Connected friendly territory','muted'));button(r,'Move troops',()=>action(()=>fortify(map,s,source,target,amount),{reset:true}),{disabled:!source||!target||s.territories[source].troops<=1,primary:true});button(r,'← Attack',()=>action(()=>returnToAttack(s),{reset:true}));button(r,'End turn',()=>action(()=>endTurn(map,s),{reset:true}));}
}
function showDice(f){if(!lastBattle)return;const row=el('div');for(const [arr,id] of [[lastBattle.lastAttack,lastBattle.player],[lastBattle.lastDefense,lastBattle.defender]]){for(const n of arr){const d=el('span',['','⚀','⚁','⚂','⚃','⚄','⚅'][n],'dice');d.style.background=S().players[id].color;row.append(d);}row.append(document.createTextNode(' '));}f.append(row,el('div','Losses '+lastBattle.attackerLoss+' / '+lastBattle.defenderLoss,'muted'));}
function finish(){tick();try{persist();report=archiveMatch(localStorage,map,session);}catch(e){report=matchReport(map,session);alert('Match history could not be saved: '+e.message);}renderReport(report);}
function renderReport(rep){report=rep;show('report');renderChronicles($('report-content'),rep);}
$('export-report').onclick=()=>download(report);$('report-back').onclick=menu;
$('history').onclick=()=>overlay('Campaign history',root=>{for(const rep of listHistory(localStorage))button(root,rep.mapName+' · '+factionLabel(rep.factions[rep.winner])+' · R'+rep.round,()=>{$('overlay').close();renderReport(rep);});});
document.addEventListener('visibilitychange',()=>{if(screen!=='game')return;tick();if(document.hidden){clearTimeout(timer);timer=null;try{persist();}catch(e){error(e);}}else schedule();});
window.addEventListener('pagehide',()=>{if(screen==='game'&&session){try{tick();persist();}catch{}}});menu();
