import {el,svg} from './dom.js';
import {currentHonors} from './honors.js';
import {personalityLabel,factionLabel} from './personalities.js';
import {PALETTE} from './engine.js';
import {reedWinners,roundTicks} from './qol.js';
import {reportText} from './storage.js';
function reportFactionColor(rep,id){return rep.factions.find(f=>f.id===id)?.color??rep.chronicles?.factions?.find(f=>f.id===id)?.color??PALETTE.find(([name])=>name===rep.factions.find(f=>f.id===id)?.name)?.[1]??'#8b7954';}

// Use the recorded human faction(s), never the current setup menu, to interpret the result.
export function campaignResult(rep){
 const winner=rep.factions.find(f=>f.id===rep.winner),humans=rep.factions.filter(f=>f.type==='human');
 const solo=humans.length===1?humans[0]:null;
 const outcome=solo?(solo.id===rep.winner?'victory':'defeat'):'complete';
 const subject=solo??winner;
 const order=rep.chronicles?.finishOrder;
 const placement=subject&&Array.isArray(order)?order.indexOf(subject.id)+1:0;
 const eliminated=solo&&solo.id!==rep.winner?rep.chronicles?.factions?.find(f=>f.id===solo.id)?.eliminatedRound:null;
 return {outcome,subject,winner,placement,eliminated};
}
// Official placement is survival order, not a speculative composite score.
export function campaignLeaderboard(rep){
 const byId=new Map(rep.factions.map(f=>[f.id,f]));
 const order=rep.chronicles?.finishOrder;
 const ranks=new Map();
 if(byId.has(rep.winner)){
  ranks.set(rep.winner,1);
  if(Array.isArray(order)&&order.length===byId.size&&new Set(order).size===byId.size&&order[0]===rep.winner&&order.every(id=>byId.has(id))){order.forEach((id,i)=>ranks.set(id,i+1));}
  else if(Array.isArray(rep.events)){
   const eliminated=rep.events.filter(e=>e.type==='elimination').map(e=>e.defender);
   if(eliminated.length===byId.size-1&&new Set(eliminated).size===eliminated.length&&eliminated.every(id=>byId.has(id)&&id!==rep.winner)){[...eliminated].reverse().forEach((id,i)=>ranks.set(id,i+2));}
  }
 }
 return rep.factions.map(f=>({faction:f,rank:ranks.get(f.id)??null})).sort((a,b)=>(a.rank??Infinity)-(b.rank??Infinity));
}
function renderResult(root,rep){
 const {outcome,subject,winner,placement,eliminated}=campaignResult(rep);
 const panel=el('section',undefined,'campaign-result '+outcome);
 panel.style.setProperty('--result-faction',reportFactionColor(rep,subject?.id));
 panel.append(el('p',rep.mapName,'result-kicker'));
 const emblem=el('div',outcome==='defeat'?'◆':'✦','result-emblem');emblem.setAttribute('aria-hidden','true');panel.append(emblem);
 panel.append(el('h2',outcome==='victory'?'VICTORY':outcome==='defeat'?'DEFEAT':'CAMPAIGN COMPLETE','result-title'));
 const winnerText=(winner?.name??'Unknown faction')+' conquers the battlefield.';
 panel.append(el('p',outcome==='defeat'?(subject?.name??'Your faction')+(eliminated!=null?' fell in round '+eliminated: ' was defeated')+'. '+winnerText:winnerText,'result-subtitle'));
 const stats=el('div',undefined,'result-stats');
 const duration=Number.isFinite(rep.elapsedMs)?Math.floor(rep.elapsedMs/60000)+'m '+Math.floor(rep.elapsedMs/1000)%60+'s':null;
 const items=[['Campaign rounds',rep.round]];
 if(placement>0)items.push(['Final placement',placement+' / '+rep.factions.length]);
 if(duration!==null)items.push(['Duration',duration]);
 for(const [label,value] of items){const cell=el('div');cell.append(el('strong',String(value)),el('span',label));stats.append(cell);}
 panel.append(stats,el('p','Campaign Leaderboard below ↓','result-scroll'));
 root.append(panel);
}

function renderHonors(root,rep){const honors=currentHonors(rep);if(!honors.display.length)return;root.append(el('h2','Campaign Honors'));for(const group of honors.display){const f=rep.factions[group.faction],block=el('div',undefined,'honor-faction');block.style.setProperty('--honor-color',reportFactionColor(rep,group.faction));block.append(el('strong',factionLabel(f),'honor-heading'));for(const a of group.awards){const item=el('div',undefined,'honor-item');item.append(el('strong',a.title),el('div',a.detail,'muted'));block.append(item);}root.append(block);}}
export function renderChronicles(root,rep){root.replaceChildren();renderResult(root,rep);root.append(el('h2','Campaign Leaderboard'),el('p','Final placement by elimination order.','muted'));const wrap=el('div');wrap.style.overflowX='auto';const table=el('table'),tr=el('tr');for(const h of ['Place','Faction','Land','Troops','Captures','Losses','Income'])tr.append(el('th',h));table.append(tr);for(const {faction:p,rank} of campaignLeaderboard(rep)){const r=el('tr'),place=el('td',rank===null?'—':String(rank)),cell=el('td');if(rank===1){place.style.color='#e8c37b';place.style.fontWeight='800';place.setAttribute('aria-label','First place · Winner');}cell.style.borderLeft='3px solid '+reportFactionColor(rep,p.id);cell.append(el('strong',p.name),el('div',personalityLabel(p),'muted faction-personality'));r.append(place,cell);for(const v of [p.territories,p.troops,p.conquests,p.casualties,p.regularIncome+p.cardIncome])r.append(el('td',String(v)));table.append(r);}wrap.append(table);root.append(wrap);const c=rep.chronicles;if(c?.snapshots?.length){for(const [metric,title] of [['territories','Territorial control'],['troops','Military strength'],['income','Potential regular income']]){root.append(el('h2',title));const chart=svg('svg',{viewBox:'0 0 320 145',role:'img','aria-label':title},root),snaps=c.snapshots,values=f=>metric==='income'?f.baseIncome+f.regionalIncome:f[metric],max=Math.max(1,...snaps.flatMap(s=>s.factions.map(values))),maxRound=Math.max(1,...snaps.map(s=>s.round));for(let i=0;i<5;i++){const y=12+i*28;svg('line',{x1:30,y1:y,x2:310,y2:y,stroke:'#52616a','stroke-width':.5},chart);svg('text',{x:25,y:y+3,'font-size':8,fill:'#c9d1d8','text-anchor':'end'},chart).textContent=Math.round(max*(4-i)/4);}for(const f of c.factions)svg('polyline',{points:snaps.map(s=>(30+280*s.round/maxRound)+','+(124-112*values(s.factions[f.id])/max)).join(' '),fill:'none',stroke:f.color,'stroke-width':2},chart);for(const round of roundTicks(maxRound)){const x=30+280*round/maxRound;svg('line',{x1:x,y1:124,x2:x,y2:128,stroke:'#c9d1d8'},chart);svg('text',{x,y:137,fill:'#c9d1d8','font-size':8,'text-anchor':'middle'},chart).textContent=round;}chart.setAttribute('aria-label',title+' by round');}const legend=el('p');for(const f of c.factions){const span=el('span','● '+factionLabel(rep.factions[f.id])+'  ');span.style.color=f.color;legend.append(span);}root.append(legend);renderHonors(root,rep);const winners=reedWinners(c.territories);if(winners.length){root.append(el('h2','The Last Stand Award'),el('p','Longest defensive winning streak: at least five consecutive rolls without losing a defending troop.'));for(const reed of winners){const owner=factionLabel(rep.factions[reed.longestDefenseOwner]);const item=el('div',reed.name+' ('+owner+') — won '+reed.longestDefense+' defensive rolls in a row without losing a troop'+(reed.longestDefenseRound!=null?' · Round '+reed.longestDefenseRound:'')+'.','stat reed-honor');item.style.setProperty('--honor-color',reportFactionColor(rep,reed.longestDefenseOwner));root.append(item);}}}}
export function downloadReport(rep){const blob=new Blob([reportText(rep)+'\n\nCHRONICLES JSON\n'+JSON.stringify({...rep.chronicles,honors:currentHonors(rep)})],{type:'text/plain'}),url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download='conquest-'+rep.id+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
