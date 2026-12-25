// A dedicated worker keeps multi-turn simulations from blocking rendering.
import {awarenessPlanKind,awarenessRequest} from './awareness-iv.js';
export async function planInWorker(map,s){
 const kind=awarenessPlanKind(s);if(!kind)return undefined;
 if(typeof Worker==='undefined')throw Error('Awareness IV requires Web Worker support');
 const worker=new Worker(new URL('./awareness-iv-worker.js',import.meta.url),{type:'module'});
 try{return await new Promise((resolve,reject)=>{
  const timeout=setTimeout(()=>reject(Error('Awareness IV forecast exceeded the 90-second test budget')),90000);
  worker.onmessage=({data})=>{clearTimeout(timeout);data.error?reject(Error(data.error)):resolve(data.plan);};
  worker.onerror=e=>{clearTimeout(timeout);reject(Error(e.message||'Awareness IV worker failed'));};
  worker.postMessage({map,request:awarenessRequest(s,kind)});
 });}finally{worker.terminate();}
}
