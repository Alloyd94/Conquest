import {el} from './dom.js';
import {BATTLEFIELDS,battlefield} from './maps.js';
import {PERSONALITIES,PALETTE} from './engine.js';
import {makeFactions} from './setup.js';

export function createSetupView($){
for(const b of BATTLEFIELDS.filter(b=>!b.retired))$('map').append(new Option(b.name+' · '+b.territories,b.id));
$('map').value='world-classic';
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
for(let i=2;i<=PALETTE.length;i++)$('count').append(new Option(String(i),String(i)));$('count').value=String(battlefield($('map').value).defaultFactions);$('troops').value=String(battlefield($('map').value).defaultTroops);fillCounts();$('count').onchange=fillCounts;
$('map').onchange=()=>{const selected=battlefield($('map').value);$('count').value=String(selected.defaultFactions);$('troops').value=String(selected.defaultTroops);fillCounts();};

 return {read(){const n=Number($('count').value),h=Number($('humans').value),startingTroops=Number($('troops').value);if(!Number.isInteger(startingTroops)||startingTroops>200)throw Error('Choose a valid starting army (1–200).');return {n,startingTroops,factions:makeFactions(slots.map((slot,i)=>({...slot,type:i<h?'human':'ai'}))),cards:$('cards').checked};}};
}
