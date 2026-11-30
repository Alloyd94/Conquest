// Bump this release and all entry URLs together for every deployed patch.
const RELEASE='008a17';
const PREFIX='conquest-shell-';
const CACHE=PREFIX+RELEASE;
const base=new URL('./',self.location.href);
const assets=[
  "index.html",
  "style.css?v=008a17",
  "manifest.webmanifest",
  "icons/conquest.svg",
  "icons/conquest-192.png",
  "icons/conquest-512.png",
  "js/ai.js",
  "js/backup-view.js",
  "js/backup.js",
  "js/board-view.js",
  "js/camera.js",
  "js/campaign-store.js",
  "js/cards.js",
  "js/chronicles.js",
  "js/combat.js",
  "js/dom.js",
  "js/engine.js",
  "js/honors.js",
  "js/main.js?v=008a17",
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
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  try{await cache.addAll(assets.map(p=>new Request(url(p),{cache:'reload'})));}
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
  event.respondWith(caches.open(CACHE).then(c=>c.match(url('index.html'))).then(r=>r??new Response('<!doctype html><meta charset=utf-8><title>Conquest recovery</title><h1>Offline files missing</h1><p>Reconnect to the internet and reopen Conquest. Your campaign database has not been deleted.</p>',{headers:{'Content-Type':'text/html'}})));return;
 }
 if(known.has(u.href)){
  event.respondWith(caches.open(CACHE).then(c=>c.match(req)).then(r=>r??Response.error()));
 }
});
