import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {validateMap} from '../js/maps.js';
const pair=(a,b)=>JSON.stringify([a,b].sort());
const point=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
const path=d=>typeof d==='string'&&/^\s*M/i.test(d)&&/^[MmLlHhVvCcSsQqTtAaZz0-9eE+.,\s-]+$/.test(d);
export function inspectMap(map){
 const adj=validateMap(map),ids=new Set(map.territories.map(t=>t.id)),edges=new Set(map.edges.map(([a,b])=>pair(a,b))),sea=new Set();
 if(typeof map.id!=='string'||! /^[a-z0-9-]+$/.test(map.id)||!map.name)throw Error('Invalid map identity');
 const vb=map.art?.viewBox;
 if(!Array.isArray(vb)||vb.length!==4||!vb.every(Number.isFinite)||vb[2]<=0||vb[3]<=0)throw Error('Invalid art viewBox');
 const inside=p=>point(p)&&p[0]>=vb[0]&&p[0]<=vb[0]+vb[2]&&p[1]>=vb[1]&&p[1]<=vb[1]+vb[3];
 for(const t of map.territories){
  if(!/^[a-z0-9-]+$/.test(t.id)||!t.name||!Number.isFinite(t.x)||!Number.isFinite(t.y)||!Number.isInteger(t.continent)||!path(t.art?.d)||!inside(t.art?.center))throw Error('Invalid territory: '+t.id);
 }
 if(!Array.isArray(map.seaCrossings))throw Error('Missing seaCrossings array');
 for(const [a,b] of map.seaCrossings){const k=pair(a,b);if(!ids.has(a)||!ids.has(b)||!edges.has(k)||sea.has(k))throw Error('Invalid sea crossing: '+a+' / '+b);sea.add(k);}
 const byId=Object.fromEntries(map.territories.map(t=>[t.id,t]));
 const regions=map.regions.map(r=>{
  if(!/^[A-M]$/.test(r.id)||!r.name||!/^#[0-9a-f]{6}$/i.test(r.color)||!path(r.art?.d)||!path(r.art?.leader)||!inside(r.art?.label)||!inside(r.art?.anchor))throw Error('Invalid region: '+r.id);
  const members=map.territories.filter(t=>t.region===r.id);
  const borders=members.filter(t=>adj[t.id].some(id=>byId[id].region!==r.id));
  const seen=new Set(),q=[members[0].id];while(q.length){const id=q.pop();if(seen.has(id))continue;seen.add(id);q.push(...adj[id].filter(n=>byId[n].region===r.id));}
  return {id:r.id,name:r.name,territories:members.length,bonus:r.bonus,borderTerritories:borders.length,externalEdges:members.reduce((n,t)=>n+adj[t.id].filter(id=>byId[id].region!==r.id).length,0),connected:seen.size===members.length};
 });
 const chokePoints=map.territories.filter(t=>{const seen=new Set([t.id]),q=[map.territories.find(a=>a.id!==t.id)?.id].filter(Boolean);while(q.length){const id=q.pop();if(seen.has(id))continue;seen.add(id);q.push(...adj[id]);}return seen.size<ids.size;}).map(t=>t.id);
 return {id:map.id,territories:ids.size,edges:edges.size,seaCrossings:sea.size,regions,chokePoints,degreeOne:map.territories.filter(t=>adj[t.id].length===1).map(t=>t.id)};
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function previewMap(map){
 const report=inspectMap(map),byId=Object.fromEntries(map.territories.map(t=>[t.id,t])),regions=Object.fromEntries(map.regions.map(r=>[r.id,r]));
 const palette=['#a77b35','#4e82ae','#4e9371','#a54d52','#8969a3'];
 const routes=map.seaCrossings.map(([a,b])=>{const [x1,y1]=byId[a].art.center,[x2,y2]=byId[b].art.center;return '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="#c7bda0" stroke-width="2.5" stroke-dasharray="6 6"/>';}).join('');
 const tiles=map.territories.map((t,i)=>'<path class="tile" d="'+esc(t.art.d)+'" data-region="'+regions[t.region].color+'" data-owner="'+palette[i%palette.length]+'" fill="#53616a" stroke="#25323a" stroke-width="1.8"><title>'+esc(t.name+' · '+regions[t.region].name)+'</title></path>').join('');
 const outlines=map.regions.map(r=>'<clipPath id="clip-'+r.id+'"><path d="'+esc(r.art.d)+'" fill-rule="evenodd"/></clipPath><path d="'+esc(r.art.d)+'" fill="none" stroke="'+r.color+'" stroke-width="7" clip-path="url(#clip-'+r.id+')"/>').join('');
 const labels=map.territories.map(t=>'<text x="'+t.art.center[0]+'" y="'+(t.art.center[1]-10)+'" font-size="13">'+esc(t.name)+'</text><text x="'+t.art.center[0]+'" y="'+(t.art.center[1]+13)+'" font-size="23">12</text>').join('');
 const calls=map.regions.map(r=>'<path d="'+esc(r.art.leader)+'" fill="none" stroke="'+r.color+'" stroke-width="1.5"/><circle cx="'+r.art.anchor[0]+'" cy="'+r.art.anchor[1]+'" r="2.6" fill="'+r.color+'"/><text x="'+r.art.label[0]+'" y="'+r.art.label[1]+'" fill="'+r.color+'" font-size="15">'+esc(r.name)+'<tspan x="'+r.art.label[0]+'" dy="17">+'+r.bonus+'</tspan></text>').join('');
 return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(map.name)+'</title><style>body{background:#14212c;color:#e5edf2;font:14px system-ui;margin:16px}button{padding:10px;margin:4px;background:#263a49;color:white;border:1px solid #70818c;border-radius:5px}svg{width:100%;height:auto;background:#142e40}text{font-family:system-ui;font-weight:700;text-anchor:middle;paint-order:stroke;stroke:#16232c;stroke-width:2.6px}pre{white-space:pre-wrap}</style><h1>'+esc(map.name)+'</h1><p>Workshop preview · sample troops, not a playable campaign</p><button data-mode="neutral">Neutral</button><button data-mode="region">Regions</button><button data-mode="owner">Sample ownership</button><svg viewBox="'+map.art.viewBox.join(' ')+'">'+routes+tiles+outlines+'<g fill="#fff" pointer-events="none">'+labels+calls+'</g></svg><details><summary>Graph diagnostics</summary><pre>'+esc(JSON.stringify(report,null,2))+'</pre></details><script>document.querySelectorAll("button").forEach(b=>b.onclick=()=>document.querySelectorAll(".tile").forEach(t=>t.setAttribute("fill",t.dataset[b.dataset.mode]||"#53616a")))</script></html>';
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [input,output]=process.argv.slice(2);if(!input)throw Error('Usage: node tools/map-workshop.mjs input.json [preview.html]');
 const map=JSON.parse(readFileSync(input,'utf8'));console.log(JSON.stringify(inspectMap(map),null,2));if(output)writeFileSync(output,previewMap(map));
}
