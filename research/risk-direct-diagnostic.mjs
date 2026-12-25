// Revalue existing identical Stage 2G.5 samples without new combat randomness.
import fs from 'node:fs';import {competitiveUtility as u} from './competitive-risk.mjs';
const d=JSON.parse(fs.readFileSync(new URL('./urgency-diagnostic.json',import.meta.url)));const out=[];
for(const r of d.reports.reports){const h=r.results.find(a=>a.action==='hold').rows.map(x=>u(x.after,0,[1,2],12,4));const meanHold=h.reduce((s,x)=>s+x,0)/h.length;for(const a of r.results){const v=a.rows.map(x=>u(x.after,0,[1,2],12,4));out.push({policy:r.policy,action:a.action,samples:v.length,min:Math.min(...v),mean:v.reduce((s,x)=>s+x,0)/v.length,max:Math.max(...v),aboveMeanHold:v.filter(x=>x>meanHold+1e-12).length});}}
console.log(JSON.stringify(out,null,2));
