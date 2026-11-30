import {svg} from './dom.js';
import {battlefield} from './maps.js';
import {regionColor} from './qol.js';

export function territoryPosition(map,t){const orientation=battlefield(map.id)?.orientation;return orientation==='quarter-turn'?{x:t.y,y:6-t.x}:{x:t.x,y:t.y};}
export function renderBattlefield({board:b,map,state:s,camera,source,target,paused,showRegions,canSelect,choose}){b.replaceChildren();const coords=Object.fromEntries(map.territories.map(t=>[t.id,territoryPosition(map,t)]));camera.setBounds(map.id,Object.values(coords));b.setAttribute('preserveAspectRatio','xMidYMid meet');const crossing=map.seaCrossings??[];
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
