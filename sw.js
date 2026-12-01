// Bump this release and all entry URLs together for every deployed patch.
const RELEASE='008a22';
const PREFIX='conquest-shell-';
const CACHE=PREFIX+RELEASE;
const base=new URL('./',self.location.href);
const assets=[
  "index.html",
  "style.css?v=008a22",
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
  "js/main.js?v=008a22",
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
  "js/save-validation.js"
];
const url=p=>new URL(p,base).href;
const known=new Set(assets.map(url));
const hashes={
  "index.html": "27153cb37fadc03975a2070ded3d5dc55deffaac",
  "style.css?v=008a22": "91e4457d215afe08c2b70d74ff74247720cef649",
  "manifest.webmanifest": "e9106c00b691b61a19648a17f7d845fbfb158d39",
  "icons/conquest.svg": "07ff042078d4e05d5e1e61e2fdc00256aa71990a",
  "icons/conquest-192.png": "c88a10411c7bd48317cbe0c7d98d2f755628e517",
  "icons/conquest-512.png": "23c47765ec46ee78cc11be89068c6e00e014d642",
  "js/ai.js": "1b2b6196c4955528e52667eb89eabd830fbaf88d",
  "js/architect.js": "e932eea8c2d90852e483c8594d307ea686e854ae",
  "js/backup-view.js": "e31840be7a90619135056c34060781b03dc3d7d5",
  "js/backup.js": "901a07fe780fdf568ee85322f27952db612812d3",
  "js/board-view.js": "40e77b025228e1de850d49a57ff75529c97aa8bc",
  "js/camera.js": "7ebb7112004229d08803ec2234f2a4cc20d152b3",
  "js/campaign-store.js": "f89317a3c2f7dda32beba1acff0b6cbdf188eab7",
  "js/cards.js": "28cd12a445e27b511949da7b52b28f3874ae1372",
  "js/chronicles.js": "c70b6e30987156207fbf2e530e7c400b048c01b7",
  "js/combat.js": "3f0b23d4aef2e488ccb4e90082f26a39639de802",
  "js/disruptor.js": "33153d8aeeb16967d028c467f464583144d6b3e4",
  "js/dom.js": "4c00f2eda9694e0ec645c16e0c78ea07bcf78875",
  "js/engine.js": "c9c557815881d7894062ebe7fd0cd09a18d6de58",
  "js/honors.js": "fad633636deaff15ee35b6d09f98d8bbbcef5662",
  "js/main.js?v=008a22": "1bb1e9d2c4530809b3edae22fcf656bc6c7c33e5",
  "js/maps.js": "ac649eaea3c0a3bdc197db6b2f263766241a7063",
  "js/personalities.js": "16756d9435e64cf704cb120161cf6ad8e0132f67",
  "js/player-controls.js": "add318e1f87281454efd047a40fc2d2be918fafd",
  "js/qol.js": "0cb4d61e9ef77ebee8ef8197a066d5a217ec8717",
  "js/report-view.js": "88c6fa87f5e255a93ffbdbdcc297c5510e2cfbff",
  "js/selection.js": "5f57a09d78da87bf934be735a2f21126eca31f11",
  "js/settings.js?v=007a4": "01af0d062dd85891ff08ef99badee459a4db5354",
  "js/setup-view.js": "5e60a6534b119cb4179e2b5ecb241c62b59487c2",
  "js/setup.js": "5a1b5eadbb4dadb86ded7a76f0727edaf09dfc6c",
  "js/storage.js": "8cf757bbf73d381eb1bfc0e69b747167dd5626c6",
  "maps/crown-isles.json": "7d29d49bb9746119d7e0a7aacb883806ac5de4fb",
  "maps/six-realms.json": "5b368c803c6cf513d0fbbd691a7a184dd80a1c9e",
  "js/offline.js": "a1f710b5768e6a0c436a560fad8194b85a3fe924",
  "js/campaign-lock.js": "0fbef15f5b62d254ad4e06f88e21cd5a635ea3c3",
  "js/save-validation.js": "9405e70bc728d69eb4faeb4b7ee59f379af14295"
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
