// Bump this release and all entry URLs together for every deployed patch.
const RELEASE='010a12';
const PREFIX='conquest-shell-';
const CACHE=PREFIX+RELEASE;
const base=new URL('./',self.location.href);
const assets=[
  "index.html",
  "style.css?v=010a12",
  "manifest.webmanifest",
  "icons/conquest.svg",
  "icons/conquest-192.png",
  "icons/conquest-512.png",
  "js/ai.js",
  "js/architect.js",
  "js/backup-view.js",
  "js/backup.js",
  "js/board-view.js",
  "js/camera.js",
  "js/campaign-store.js",
  "js/cards.js",
  "js/chronicles.js",
  "js/combat.js",
  "js/disruptor.js",
  "js/dom.js",
  "js/engine.js",
  "js/honors.js",
  "js/main.js?v=010a12",
  "js/maps.js",
  "js/personalities.js",
  "js/player-controls.js",
  "js/qol.js",
  "js/report-view.js",
  "js/selection.js",
  "js/settings.js?v=007a4",
  "js/setup-view.js",
  "js/setup.js",
  "js/storage.js",
  "maps/crown-isles.json",
  "maps/six-realms.json",
  "js/offline.js",
  "js/campaign-lock.js",
  "js/save-validation.js",
  "maps/world-classic.json",
  "maps/united-states.json",
  "js/awareness.js",
  "js/strategy.js",
  "js/commitment.js",
  "js/urgency.js",
  "maps/europe.json"
];
const url=p=>new URL(p,base).href;
const known=new Set(assets.map(url));
const hashes={
  "index.html": "875906970f69b9da2166ba3b3c58fa487abc500e",
  "style.css?v=010a12": "44e89b01217e5b5869b553d94735beb07bd5183d",
  "manifest.webmanifest": "e9106c00b691b61a19648a17f7d845fbfb158d39",
  "icons/conquest.svg": "07ff042078d4e05d5e1e61e2fdc00256aa71990a",
  "icons/conquest-192.png": "c88a10411c7bd48317cbe0c7d98d2f755628e517",
  "icons/conquest-512.png": "23c47765ec46ee78cc11be89068c6e00e014d642",
  "js/ai.js": "3c32d6039d8c91242014df86cbf0e31db73c6bf4",
  "js/architect.js": "b7dcb938f2dbeca1819fe15e4eabb2628682a9db",
  "js/backup-view.js": "e31840be7a90619135056c34060781b03dc3d7d5",
  "js/backup.js": "901a07fe780fdf568ee85322f27952db612812d3",
  "js/board-view.js": "c375d787730220e409899e7a745934b887179d7e",
  "js/camera.js": "7ebb7112004229d08803ec2234f2a4cc20d152b3",
  "js/campaign-store.js": "f89317a3c2f7dda32beba1acff0b6cbdf188eab7",
  "js/cards.js": "28cd12a445e27b511949da7b52b28f3874ae1372",
  "js/chronicles.js": "c70b6e30987156207fbf2e530e7c400b048c01b7",
  "js/combat.js": "3aeb2e7d72e5f56cf9dd09563f0ba1756196d04a",
  "js/disruptor.js": "2ab1471dc489806a5e780618fa1caea3bca2e0c0",
  "js/dom.js": "4c00f2eda9694e0ec645c16e0c78ea07bcf78875",
  "js/engine.js": "a867c184db60c784cf22f40814228b1750a870f5",
  "js/honors.js": "d99f853df58170fe5b2bf93a8ad1c4a55630e0cf",
  "js/main.js?v=010a12": "1261978bfc5063703ffc63ed4107e25417c7fa22",
  "js/maps.js": "7e10d0cc1ca00e62134497514810e5a9de97bba4",
  "js/personalities.js": "cccc574ba5cd15f94b96b2b608a23ec531eb6fb4",
  "js/player-controls.js": "add318e1f87281454efd047a40fc2d2be918fafd",
  "js/qol.js": "e029b2f3cf0bbfe5598bd6ab81444c0b62c6b1da",
  "js/report-view.js": "0d709bec68a834586589c42a4d4ae48bd516bf44",
  "js/selection.js": "5f57a09d78da87bf934be735a2f21126eca31f11",
  "js/settings.js?v=007a4": "01af0d062dd85891ff08ef99badee459a4db5354",
  "js/setup-view.js": "1573663148fc73c1a0191dbfc0ac104d9fe4d38f",
  "js/setup.js": "5a1b5eadbb4dadb86ded7a76f0727edaf09dfc6c",
  "js/storage.js": "b19124d2e245ffe410acc73b06f168dfe218c2b2",
  "maps/crown-isles.json": "411fd9ea9984904f7902b4a0e0bc6a8af21dc485",
  "maps/six-realms.json": "5b368c803c6cf513d0fbbd691a7a184dd80a1c9e",
  "js/offline.js": "a1f710b5768e6a0c436a560fad8194b85a3fe924",
  "js/campaign-lock.js": "0fbef15f5b62d254ad4e06f88e21cd5a635ea3c3",
  "js/save-validation.js": "9405e70bc728d69eb4faeb4b7ee59f379af14295",
  "maps/world-classic.json": "03a534b10e04f16e7ac55ea592f593f0f565e1cf",
  "maps/united-states.json": "fb5fe79c9be6b2c1056dbcc5eb2d2cfcc1dbd834",
  "js/awareness.js": "1e7241e52b5addcb078fa870fa29068eb0c0e02e",
  "js/strategy.js": "aba26a7c6b2f2a096470bd28a3f44e08b8d2b7de",
  "js/commitment.js": "e1022864ce473d524e4219263c1caa6e5855626a",
  "js/urgency.js": "58f9e6923cf0d7737bc680ce67189fd036eef6b0",
  "maps/europe.json": "e072983c5748e482f7499beccabdfd10aa208532"
};
async function verified(path){
 const response=await fetch(new Request(url(path),{cache:'reload'}));
 if(!response.ok)throw Error('Missing release asset '+path);
 const bytes=new Uint8Array(await response.clone().arrayBuffer()),prefix=new TextEncoder().encode('blob '+bytes.length+'\0');
 const input=new Uint8Array(prefix.length+bytes.length);input.set(prefix);input.set(bytes,prefix.length);
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-1',input)),v=>v.toString(16).padStart(2,'0')).join('');
 if(hash!==hashes[path])throw Error('Release asset mismatch '+path);
 return response;
}
async function cached(path){
 const cache=await caches.open(CACHE),existing=await cache.match(url(path));
 if(existing)return existing;
 const response=await verified(path);await cache.put(url(path),response.clone());return response;
}
async function navigation(){
 try{await Promise.all(assets.map(cached));return await cached('index.html');}
 catch{return new Response('<!doctype html><meta charset=utf-8><title>Conquest recovery</title><h1>Offline files missing</h1><p>Reconnect and reopen Conquest. If an update is available, close all Conquest windows and reopen. Your campaign database has not been deleted.</p><button onclick="location.reload()">Retry</button>',{headers:{'Content-Type':'text/html'}});}
}
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  try{const responses=await Promise.all(assets.map(verified));await Promise.all(assets.map((p,i)=>cache.put(url(p),responses[i])));}
  catch(e){await caches.delete(CACHE);throw e;}
  // Do not skipWaiting: existing tabs retain their original release until closed.
 })());
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);
  await self.clients.claim();
 })());
});
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);
 if(req.method!=='GET'||u.origin!==base.origin||!u.pathname.startsWith(base.pathname))return;
 if(req.mode==='navigate'&&(u.pathname===base.pathname||u.pathname===new URL('index.html',base).pathname)){
  event.respondWith(navigation());return;
 }
 if(known.has(u.href)){
  event.respondWith(cached(assets.find(p=>url(p)===u.href)).catch(()=>Response.error()));
 }
});
