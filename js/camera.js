export function bounds(points,pad=.65){
 const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
 if(!points.length||!xs.every(Number.isFinite)||!ys.every(Number.isFinite))throw Error('Invalid camera points');
 const x=Math.min(...xs)-pad,y=Math.min(...ys)-pad;
 return {x,y,w:Math.max(...xs)+pad-x,h:Math.max(...ys)+pad-y};
}
export function fitBox(b,width,height){
 const aspect=width>0&&height>0?width/height:b.w/b.h;
 const w=Math.max(b.w,b.h*aspect),h=w/aspect;
 return {x:b.x+(b.w-w)/2,y:b.y+(b.h-h)/2,w,h};
}
export function cameraView(fit,zoom,cx,cy){
 const w=fit.w/zoom,h=fit.h/zoom;
 cx=Math.max(fit.x+w/2,Math.min(fit.x+fit.w-w/2,cx));
 cy=Math.max(fit.y+h/2,Math.min(fit.y+fit.h-h/2,cy));
 return {x:cx-w/2,y:cy-h/2,w,h};
}
export function createCamera(board){
 let b=null,fit=null,view=null,zoom=1,cx=0,cy=0,key=null,gesture=null,blockedUntil=0;
 const pointers=new Map();
 function apply(){if(!b)return;const r=board.getBoundingClientRect();fit=fitBox(b,r.width,r.height);view=cameraView(fit,zoom,cx,cy);cx=view.x+view.w/2;cy=view.y+view.h/2;board.setAttribute('viewBox',[view.x,view.y,view.w,view.h].join(' '));}
 function reset(){if(!b)return;zoom=1;cx=b.x+b.w/2;cy=b.y+b.h/2;apply();}
 function setBounds(id,points){if(key!==id||!b){key=id;b=bounds(points);reset();}else apply();}
 function point(x,y){const r=board.getBoundingClientRect();return {x:view.x+(x-r.left)/Math.max(1,r.width)*view.w,y:view.y+(y-r.top)/Math.max(1,r.height)*view.h};}
 function zoomAt(next,x,y){if(!view)return;const p=point(x,y),r=board.getBoundingClientRect();zoom=Math.max(1,Math.min(5,next));cx=p.x+(.5-(x-r.left)/Math.max(1,r.width))*fit.w/zoom;cy=p.y+(.5-(y-r.top)/Math.max(1,r.height))*fit.h/zoom;apply();}
 function zoomBy(factor){const r=board.getBoundingClientRect();zoomAt(zoom*factor,r.left+r.width/2,r.top+r.height/2);}
 function metrics(){const p=[...pointers.values()];if(p.length>1)return {x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2,d:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)};return {...p[0],d:0};}
 board.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;if(!view)return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});gesture={...metrics(),drag:pointers.size>1};if(gesture.drag){blockedUntil=performance.now()+500;for(const id of pointers.keys())try{board.setPointerCapture(id);}catch{}}});
 board.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId)||!gesture)return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});const m=metrics(),dx=m.x-gesture.x,dy=m.y-gesture.y;if(!gesture.drag&&Math.hypot(dx,dy)<7)return;gesture.drag=true;blockedUntil=performance.now()+500;for(const id of pointers.keys())try{if(!board.hasPointerCapture(id))board.setPointerCapture(id);}catch{}
 const r=board.getBoundingClientRect();cx-=dx*view.w/Math.max(1,r.width);cy-=dy*view.h/Math.max(1,r.height);apply();if(m.d>0&&gesture.d>0)zoomAt(zoom*m.d/gesture.d,m.x,m.y);gesture={...m,drag:true};});
 function end(e){if(!pointers.has(e.pointerId))return;if(gesture?.drag)blockedUntil=performance.now()+350;pointers.delete(e.pointerId);gesture=pointers.size?{...metrics(),drag:true}:null;}
 window.addEventListener('pointerup',end);window.addEventListener('pointercancel',end);
 board.addEventListener('click',e=>{if(e.detail!==0&&performance.now()<blockedUntil){e.stopImmediatePropagation();e.preventDefault();}else if(gesture?.drag){e.stopImmediatePropagation();e.preventDefault();}},true);
 board.addEventListener('wheel',e=>{if(!view)return;e.preventDefault();zoomAt(zoom*Math.exp(-e.deltaY*.002),e.clientX,e.clientY);},{passive:false});
 new ResizeObserver(apply).observe(board);
 return {setBounds,reset,zoomBy};
}
