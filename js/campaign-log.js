import {el} from './dom.js';
// Consume the existing event stream without modifying campaign state.
export function createCampaignLog({layout,panel,entries,toggle,close,live}){
 let cursor=0,history=null,activeBattle=null,turnHadBattle=false,follow=true;
 const mobile=matchMedia('(max-width:900px), (pointer:coarse)');
 function sync(){toggle.setAttribute('aria-expanded',String(mobile.matches?layout.classList.contains('log-mobile-open'):!layout.classList.contains('log-closed')));}
 function jump(){follow=true;entries.scrollTop=entries.scrollHeight;live.textContent='Live ↓';}
 toggle.onclick=()=>{layout.classList.remove('log-closed');if(mobile.matches)layout.classList.add('log-mobile-open');sync();if(follow)jump();};
 close.onclick=()=>{layout.classList.remove('log-mobile-open');if(!mobile.matches)layout.classList.add('log-closed');sync();};
 live.onclick=jump;entries.addEventListener('scroll',()=>{follow=entries.scrollHeight-entries.scrollTop-entries.clientHeight<24;live.textContent=follow?'Live ↓':'Jump to live ↓';});mobile.addEventListener('change',()=>{layout.classList.remove('log-mobile-open');sync();});sync();
 function reset(){cursor=0;history=null;activeBattle=null;turnHadBattle=false;follow=true;entries.replaceChildren();}
 function update(state,map){
  if(history!==state.events||cursor>state.events.length){if(cursor>state.events.length)reset();history=state.events;}
  const names=new Map(map.territories.map(t=>[t.id,t.name])),name=id=>names.get(id)??id;
  const faction=id=>state.players[id]?.name??'Faction';
  function row(e,msg,cls='',detail=''){const item=el('div',undefined,'log-entry '+cls);item.style.setProperty('--log-color',state.players[e.player]?.color??'#ddd');item.append(el('strong',faction(e.player)),document.createTextNode(' '+msg));if(detail)item.append(el('div',detail,'log-detail'));entries.append(item);return item;}
  function battleText(b){return (b.captured?'captured ':'attacked ')+name(b.to)+' from '+name(b.from)+'.';}
  for(;cursor<state.events.length;cursor++){
   const e=state.events[cursor];
   // Elimination is emitted immediately before its capturing battle.
   if(e.type!=='battle'&&e.type!=='elimination')activeBattle=null;
   switch(e.type){
    case 'income':turnHadBattle=false;row(e,'begins Round '+e.round+' · +'+e.value+' troops','log-turn',e.base+' base + '+e.regional+' regional');break;
    case 'claim':row(e,'claimed '+name(e.territory)+'.');break;
    case 'initial-deploy':row(e,'deployed 1 to '+name(e.territory)+'.');break;
    case 'deploy':row(e,'deployed '+e.value+' to '+name(e.territory)+'.');break;
    case 'exchange':row(e,'exchanged cards for '+e.value+' troops.');break;
    case 'battle':{
     turnHadBattle=true;
     if(!activeBattle||activeBattle.player!==e.player||activeBattle.from!==e.from||activeBattle.to!==e.to||activeBattle.captured){activeBattle={...e,node:row(e,battleText(e),'', '')};}
     else{activeBattle.attackerLoss+=e.attackerLoss;activeBattle.defenderLoss+=e.defenderLoss;activeBattle.rolls+=e.rolls;activeBattle.captured=e.captured;}
     const b=activeBattle;b.node.replaceChildren(el('strong',faction(e.player)),document.createTextNode(' '+battleText(b)),el('div','Lost '+b.attackerLoss+' · Defeated '+b.defenderLoss+' · '+b.rolls+' roll'+(b.rolls===1?'':'s'),'log-detail'));b.node.classList.toggle('log-important',b.captured);
     if(e.bonusBroken){const r=map.regions.find(r=>r.id===e.region);row(e,'broke '+faction(e.defender)+"’s "+(r?.name??'regional')+' bonus.','log-important');}
     break;}
    case 'advance':if(e.value)row(e,'advanced '+e.value+' additional troops into '+name(e.to)+'.');break;
    case 'fortify':row(e,'moved '+e.value+' from '+name(e.from)+' to '+name(e.to)+'.');break;
    case 'card-earned':row(e,'earned a card.');break;
    case 'elimination':row(e,'eliminated '+faction(e.defender)+' · '+e.inherited+' cards inherited.','log-important');break;
    case 'turn-end':row(e,turnHadBattle?'ended its turn.':'ended its turn without attacking.');break;
    case 'victory':row(e,'won the campaign.','log-important');break;
   }
  }
  if(follow&&panel.getClientRects().length)jump();
 }
 return {reset,update};
}
