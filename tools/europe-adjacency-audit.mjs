import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {validateMap} from '../js/maps.js';
const key=(a,b)=>[a,b].sort().join('|');
function inside(p,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;}
function shape(t){
 if(!/^(?:M-?[\d.]+,-?[\d.]+(?: L-?[\d.]+,-?[\d.]+)+ Z\s*)+$/.test(t.art.d))throw Error('Audit requires linear closed SVG paths: '+t.id);
 const polys=[...t.art.d.matchAll(/M[^Z]+Z/g)].map(p=>[...p[0].matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)].map(x=>[+x[1],+x[2]]));
 const pts=polys.flat(),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);return {...t,polys,bounds:[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)],segments:polys.flatMap(p=>p.map((a,i)=>[a,p[(i+1)%p.length]]))};
}
const box=(p,t,d=0)=>p[0]>=t.bounds[0]-d&&p[0]<=t.bounds[2]+d&&p[1]>=t.bounds[1]-d&&p[1]<=t.bounds[3]+d;
function nearest(p,t){let d=Infinity,q=null;for(const [a,b] of t.segments){const dx=b[0]-a[0],dy=b[1]-a[1],u=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1)));const v=[a[0]+u*dx,a[1]+u*dy],dd=Math.hypot(p[0]-v[0],p[1]-v[1]);if(dd<d){d=dd;q=v;}}return {d,q};}
export function auditEurope(map,{gap=5,spacing=1,minSupport=4}={}){
 validateMap(map);
 if(!(gap>0&&spacing>0&&minSupport>=0))throw Error('Invalid audit parameters');
 const edges=new Set(map.edges.map(e=>key(...e))),sea=new Set(map.seaCrossings.map(e=>key(...e))),shapes=map.territories.map(shape),scores=new Map();
 for(const a of shapes)for(const [p,q] of a.segments){const len=Math.hypot(q[0]-p[0],q[1]-p[1]),n=Math.ceil(len/spacing);for(let j=0;j<n;j++){const f=(j+.5)/n,x=[p[0]+f*(q[0]-p[0]),p[1]+f*(q[1]-p[1])];let best=null;for(const b of shapes){if(b.id===a.id||!box(x,b,gap))continue;const v=nearest(x,b);if(v.d<=gap&&(!best||v.d<best.d))best={...v,b};}if(!best)continue;const mid=[(x[0]+best.q[0])/2,(x[1]+best.q[1])/2];if(shapes.some(t=>t!==a&&t!==best.b&&box(mid,t)&&t.polys.some(poly=>inside(mid,poly))))continue;const k=key(a.id,best.b.id),v=scores.get(k)||{a:a.name,b:best.b.name,ids:k,length:0};v.length+=len/n/2;scores.set(k,v);}}
 const values=[...scores.values()].map(v=>({...v,length:+v.length.toFixed(1)})),[x,y,w,h]=map.art.viewBox;
 const labelOutside=p=>p.x<x||p.y<y||p.x>x+w||p.y>y+h;
 return {boundarySupport:Object.fromEntries(values.map(v=>[v.ids,v.length])),map:map.id,territories:shapes.length,pairs:shapes.length*(shapes.length-1)/2,landEdges:edges.size-sea.size,seaCrossings:sea.size,invalidSeaCrossings:[...sea].filter(k=>!edges.has(k)),missingCandidates:values.filter(v=>!edges.has(v.ids)&&v.length>=minSupport).sort((a,b)=>b.length-a.length),weakLandEdges:map.edges.filter(e=>!sea.has(key(...e))).map(e=>values.find(v=>v.ids===key(...e))||{ids:key(...e),length:0}).filter(v=>v.length<5),labelsOutside:shapes.flatMap(t=>[...(t.art.labels?.name??[]),...(t.art.labels?.count?[t.art.labels.count]:[])].filter(labelOutside).map(p=>({name:t.name,p}))),centersOutside:shapes.filter(t=>!t.polys.some(p=>inside(t.art.center,p))).map(t=>t.name)};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const path=process.argv[2];if(!path)throw Error('Usage: node tools/europe-adjacency-audit.mjs map.json');console.log(JSON.stringify(auditEurope(JSON.parse(readFileSync(path,'utf8'))),null,2));}
