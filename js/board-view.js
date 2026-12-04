import {adjacency} from './combat.js';
import {svg} from './dom.js';
import {battlefield} from './maps.js';
import {regionColor} from './qol.js';

export function territoryPosition(map,t){const orientation=battlefield(map.id)?.orientation;return orientation==='quarter-turn'?{x:t.y,y:6-t.x}:{x:t.x,y:t.y};}
export function renderBattlefield({board:b,map,state:s,camera,source,target,paused,showRegions,canSelect,choose,battleFeedback}){if(map.art)return renderCartography({board:b,map,state:s,camera,source,target,paused,showRegions,canSelect,choose,battleFeedback});b.replaceChildren();const coords=Object.fromEntries(map.territories.map(t=>[t.id,territoryPosition(map,t)]));camera.setBounds(map.id,Object.values(coords));b.setAttribute('preserveAspectRatio','xMidYMid meet');const crossing=map.seaCrossings??[];
 for(const [a,c] of crossing){const p=coords[a],q=coords[c];svg('line',{x1:p.x,y1:p.y,x2:q.x,y2:q.y,stroke:'#b8ad8d','stroke-width':.035,'stroke-dasharray':'.09 .08'},b);}
 const human=s.players[s.turn].type==='human'&&!paused;
 const available=id=>human&&s.phase==='attack'&&!s.pendingAdvance&&source&&s.territories[id].owner!==s.turn&&adjacency(map)[source].includes(id);
 for(const t of map.territories){const a=s.territories[t.id],p=coords[t.id],selected=t.id===source||t.id===target||s.pendingAdvance?.from===t.id||s.pendingAdvance?.to===t.id;const legal=human&&canSelect(t.id);const g=svg('g',{class:'tile',...(legal?{tabindex:'0'}:{}),role:'button','aria-label':t.name+', '+(a.owner===null?'unclaimed':s.players[a.owner].name)+', '+a.troops+' troops','aria-disabled':!legal},b);
 const region=map.regions.find(r=>r.id===t.region);const fill=showRegions?['#536b80','#7d6557','#5a7969','#79637d','#8a794f','#4e7582','#6a798e','#8c675e','#526d54','#786b95','#8d805b','#437e78','#8b7142'][t.region.charCodeAt(0)-65]??'#586b77':a.owner===null?'#52616a':s.players[a.owner].color;
 svg('rect',{x:p.x-.47,y:p.y-.47,width:.94,height:.94,rx:t.continent===2?.19:.07,fill,stroke:selected?'#fff0a8':available(t.id)?'#bdebd0':regionColor(t.region),'stroke-width':selected?.085:available(t.id)?.065:.035,opacity:human&&!legal&&!selected?.72:1},g);
 const name=svg('text',{x:p.x,y:p.y-.15,'font-size':.15,'text-anchor':'middle'},g);name.textContent=t.name;
 const count=svg('text',{x:p.x,y:p.y+.18,'font-size':.32,'font-weight':700,'text-anchor':'middle'},g);count.textContent=a.owner===null?'·':a.troops;
 const badge=svg('text',{x:p.x,y:p.y+.37,'font-size':.125,'text-anchor':'middle'},g);badge.textContent=showRegions?(a.owner===null?'—':s.players[a.owner].name.slice(0,3))+' '+t.region+' +'+region.bonus:t.region+' +'+region.bonus;badge.style.fill=regionColor(t.region);
 if(legal){g.onclick=()=>choose(t.id);g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(t.id);}};}
 }drawBattle(b,battleFeedback,coords,1);}

/** Art coordinates are presentation-only; original x/y and edges remain engine data. */
function renderCartography({board:b,map,state:s,camera,source,target,paused,showRegions,canSelect,choose,battleFeedback}){
 b.replaceChildren();
 const [x,y,w,h]=map.art.viewBox;
 camera.setBounds(map.id,[{x:x/100+.65,y:y/100+.65},{x:(x+w)/100-.65,y:(y+h)/100-.65}]);
 b.setAttribute('preserveAspectRatio','xMidYMid meet');
 const root=svg('g',{transform:'scale(.01)',class:'cartography'},b);
 const defs=svg('defs',{},root),pattern=svg('pattern',{id:'cart-water',width:55,height:39,patternUnits:'userSpaceOnUse'},defs);
 svg('path',{d:'M8 15q8 -3 16 0t16 0',fill:'none',stroke:'#a0b6c1','stroke-opacity':.055},pattern);
 const decor=svg('g',{'pointer-events':'none'},root);
 svg('rect',{x,y,width:w,height:h,fill:'#142e40'},decor);
 svg('rect',{x,y,width:w,height:h,fill:'url(#cart-water)'},decor);
 const byId=Object.fromEntries(map.territories.map(t=>[t.id,t]));
 const regionById=Object.fromEntries(map.regions.map(r=>[r.id,r]));
 for(const d of map.art.crossingPaths??[])svg('path',{d,fill:'none',stroke:'#c7bda0','stroke-width':2.5,'stroke-dasharray':'6 6'},decor);
 for(const [a,c] of map.art.compact?[]:map.seaCrossings){if(map.art.wrapEdge?.includes(a)&&map.art.wrapEdge?.includes(c))continue;const [x1,y1]=byId[a].art.center,[x2,y2]=byId[c].art.center;svg('line',{x1,y1,x2,y2,stroke:'#c7bda0','stroke-width':2.5,'stroke-dasharray':'6 6'},decor);}
 const human=s.players[s.turn].type==='human'&&!paused;
 const available=id=>human&&s.phase==='attack'&&!s.pendingAdvance&&source&&s.territories[id].owner!==s.turn&&adjacency(map)[source].includes(id);
 const tiles=svg('g',{},root),outlines=svg('g',{'pointer-events':'none'},root),highlights=svg('g',{'pointer-events':'none'},root),labels=svg('g',{'pointer-events':'none','text-anchor':'middle'},root),callouts=svg('g',{'pointer-events':'none','aria-label':'Region names and bonuses'},root);
 if(map.art.compact){const routes=svg('g',{'pointer-events':'none'},root);root.insertBefore(routes,outlines);for(const [a,c] of map.seaCrossings){const [x1,y1]=byId[a].art.center,[x2,y2]=byId[c].art.center;svg('line',{x1,y1,x2,y2,stroke:'#c7bda0','stroke-width':1.7,'stroke-dasharray':'4 5',opacity:.82},routes);}}
 const regionFills=['#536b80','#7d6557','#5a7969','#79637d','#8a794f','#4e7582','#6a798e','#8c675e','#526d54','#786b95','#8d805b','#437e78','#8b7142'];
 for(const t of map.territories){
  const a=s.territories[t.id],r=regionById[t.region],[cx,cy]=t.art.center;
  const selected=t.id===source||t.id===target||s.pendingAdvance?.from===t.id||s.pendingAdvance?.to===t.id,legal=human&&canSelect(t.id);
  const owner=a.owner===null?null:s.players[a.owner];
  const g=svg('g',{class:'tile','data-territory':t.id,...(legal?{tabindex:0}:{}),role:'button','aria-label':t.name+', '+(owner?.name??'unclaimed')+', '+a.troops+' troops','aria-disabled':!legal},tiles);
  svg('path',{class:'cart-tile',d:t.art.d,fill:showRegions?(map.art.compact?r.color:regionFills[t.region.charCodeAt(0)-65]):owner?.color??'#53616a',stroke:'#25323a','stroke-width':1.8,'stroke-linejoin':'round',opacity:human&&!legal&&!selected?.72:1},g);
  svg('title',{},g).textContent=t.name+' · '+r.name+' +'+r.bonus;
  if(available(t.id)&&!selected)svg('path',{d:t.art.d,fill:'none',stroke:'#bdebd0','stroke-width':3,'stroke-dasharray':'6 3','stroke-linejoin':'round'},highlights);
  if(selected)svg('path',{d:t.art.d,fill:'none',stroke:'#fff0a8','stroke-width':4.5,'stroke-linejoin':'round'},highlights);
  const custom=t.art.labels;
  if(custom){
   if(custom.leader)svg('polyline',{points:custom.leader,fill:'none',stroke:'#e0e6e8','stroke-width':1.15,'stroke-linecap':'round','stroke-linejoin':'round'},labels);
   for(const n of custom.name)svg('text',{x:n.x,y:n.y,class:'cart-custom-name',style:'font-size:'+n.size+'px'},labels).textContent=n.text;
   const n=custom.count;svg('text',{x:n.x,y:n.y,class:'cart-custom-count',style:'font-size:'+n.size+'px',fill:showRegions&&owner?owner.color:'#fff'},labels).textContent=a.owner===null?'·':a.troops;
  }else{
   svg('text',{x:cx,y:cy-10,class:'cart-name'},labels).textContent=t.name;
   svg('text',{x:cx,y:cy+13,class:'cart-count',fill:showRegions&&owner?owner.color:'#fff'},labels).textContent=a.owner===null?'·':a.troops;
   if(showRegions&&owner)svg('text',{x:cx,y:cy+28,class:'cart-owner',fill:owner.color},labels).textContent=owner.name;
  }
  if(legal){g.onclick=()=>choose(t.id);g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(t.id);}};}
 }
 for(const r of map.regions){
  const clip=svg('clipPath',{id:'cart-clip-'+r.id},defs);svg('path',{d:r.art.d,'fill-rule':'evenodd'},clip);
  svg('path',{d:r.art.d,fill:'none',stroke:r.color,'stroke-width':map.art.compact?4:7,'clip-path':'url(#cart-clip-'+r.id+')'},outlines);
  if(map.art.compact){
   const [lx,ly]=r.art.label,caption=r.name+' +'+r.bonus,wide=caption.length*6.1+12;
   svg('path',{d:r.art.leader,stroke:r.color,'stroke-width':1.2,'stroke-opacity':.9,fill:'none'},callouts);
   svg('circle',{cx:r.art.anchor[0],cy:r.art.anchor[1],r:2,fill:r.color},callouts);
   svg('rect',{x:lx-wide/2,y:ly-11,width:wide,height:17,rx:3,fill:'#14232d','fill-opacity':.94,stroke:r.color,'stroke-width':.8},callouts);
   svg('text',{x:lx,y:ly+1,'text-anchor':'middle','font-size':10,'font-weight':700,fill:r.color},callouts).textContent=caption;
   continue;
  }
  svg('path',{d:r.art.leader,stroke:r.color,'stroke-width':1.5,fill:'none'},callouts);
  svg('circle',{cx:r.art.anchor[0],cy:r.art.anchor[1],r:2.6,fill:r.color},callouts);
  const label=svg('text',{class:'cart-region-title',fill:r.color,'text-anchor':'middle',x:r.art.label[0],y:r.art.label[1]},callouts);
  label.append(document.createTextNode(r.name));svg('tspan',{x:r.art.label[0],dy:17},label).textContent='+'+r.bonus;
 }
 drawBattle(root,battleFeedback,Object.fromEntries(map.territories.map(t=>[t.id,{x:t.art.center[0],y:t.art.center[1]}])),100);
}
function drawBattle(root,b,coords,scale){if(!b||!coords[b.from]||!coords[b.to])return;const a=coords[b.from],z=coords[b.to],dx=z.x-a.x,dy=z.y-a.y,len=Math.hypot(dx,dy);if(!len)return;const u=dx/len,v=dy/len,g=svg('g',{class:'battle-feedback','aria-hidden':'true'},root);const x=a.x+dx*.72,y=a.y+dy*.72,k=scale*.11;svg('path',{class:'battle-direction',d:'M '+(a.x+dx*.28)+' '+(a.y+dy*.28)+' L '+x+' '+y+' M '+(x-u*k-v*k*.6)+' '+(y-v*k+u*k*.6)+' L '+x+' '+y+' L '+(x-u*k+v*k*.6)+' '+(y-v*k-u*k*.6),'stroke-width':scale*.025},g);for(const [p,loss] of [[a,b.attackerLoss],[z,b.defenderLoss]]){if(loss)svg('text',{class:'battle-loss',x:p.x,y:p.y-scale*.26,'font-size':scale*.19,'stroke-width':scale*.025},g).textContent='−'+loss;}}
