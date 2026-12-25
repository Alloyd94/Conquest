import {el,svg} from './dom.js';
import {BATTLEFIELDS,battlefield,loadMap} from './maps.js';
import {PERSONALITIES,PALETTE} from './engine.js';
import {makeFactions} from './setup.js';

export function createSetupView($){
for(const b of BATTLEFIELDS.filter(b=>!b.retired))$('map').append(new Option(b.name+' · '+b.territories,b.id));
$('map').value='world-classic';
let slots=[];
const pages=['menu-home','menu-battlefields','menu-config','menu-settings'];
function page(id){for(const p of pages)$(p).hidden=p!==id;}
$('open-new').onclick=()=>page('menu-battlefields');
$('open-settings').onclick=()=>page('menu-settings');
$('battlefield-back').onclick=$('settings-back').onclick=()=>page('menu-home');
$('config-back').onclick=()=>page('menu-battlefields');
$('configure').onclick=()=>page('menu-config');
function highlight(){for(const b of $('map-cards').children){const yes=b.dataset.map===$('map').value;b.classList.toggle('selected-map',yes);b.setAttribute('aria-pressed',String(yes));}}
for(const b of BATTLEFIELDS.filter(b=>!b.retired)){
 const card=el('button',undefined,'map-card');card.type='button';card.dataset.map=b.id;
 const preview=svg('svg',{viewBox:'0 0 100 60','aria-hidden':'true'},card);
 const info=el('span',undefined,'map-info');info.append(el('strong',b.name),el('small',b.territories+' territories · '+b.defaultFactions+' recommended factions'));if(b.economy==='diminishing-k')info.append(el('small','Diminishing territorial income · enhanced regional bonuses'));card.append(info);
 card.onclick=()=>{$('map').value=b.id;$('map').onchange();};$('map-cards').append(card);
 loadMap(b.id).then(m=>{if(!m.art)return;const v=m.art.viewBox;preview.setAttribute('viewBox',Array.isArray(v)?v.join(' '):v);for(const t of m.territories){if(t.art?.d)svg('path',{d:t.art.d,fill:m.regions.find(r=>r.id===t.region)?.color??'#b88b45',stroke:'#101b25','stroke-width':.6},preview);}}).catch(()=>{});
}
highlight();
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
for(let i=2;i<=PALETTE.length;i++)$('count').append(new Option(String(i),String(i)));$('count').value=String(battlefield($('map').value).defaultFactions);$('troops').value=String(battlefield($('map').value).defaultTroops);fillCounts();$('count').onchange=fillCounts;
$('map').onchange=()=>{const selected=battlefield($('map').value);$('count').value=String(selected.defaultFactions);$('troops').value=String(selected.defaultTroops);fillCounts();highlight();};

 return {home(){page('menu-home');},read(){const n=Number($('count').value),h=Number($('humans').value),startingTroops=Number($('troops').value);if(!Number.isInteger(startingTroops)||startingTroops>200)throw Error('Choose a valid starting army (1–200).');return {n,startingTroops,factions:makeFactions(slots.map((slot,i)=>({...slot,type:i<h?'human':'ai'}))),cards:$('cards').checked,aiMode:$('ai-mode').value,allocation:$('allocation').value,deployment:$('deployment').value,firstMode:$('first-mode').value};}};
}
