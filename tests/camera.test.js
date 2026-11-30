import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bounds,fitBox,cameraView} from '../js/camera.js';
for(const id of ['six-realms','crown-isles'])test('full map fits '+id+' across viewport ratios',()=>{
 const m=JSON.parse(readFileSync(new URL('../maps/'+id+'.json',import.meta.url)));
 const points=m.territories.map(t=>id==='crown-isles'?{x:t.y,y:6-t.x}:{x:t.x,y:t.y});
 const b=bounds(points);
 for(const [w,h] of [[780,230],[400,550],[1600,800]]){const f=fitBox(b,w,h),v=cameraView(f,1,b.x+b.w/2,b.y+b.h/2);for(const p of points){assert.ok(p.x-.47>=v.x-1e-9);assert.ok(p.y-.47>=v.y-1e-9);assert.ok(p.x+.47<=v.x+v.w+1e-9);assert.ok(p.y+.47<=v.y+v.h+1e-9);}}
});
test('zoomed camera remains inside fitted bounds',()=>{const f=fitBox(bounds([{x:0,y:-1},{x:12,y:6}]),800,300),v=cameraView(f,3,100,-100);assert.ok(v.x+v.w<=f.x+f.w+1e-9);assert.ok(v.y>=f.y-1e-9);});
