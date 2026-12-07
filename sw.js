// Bump this release and all entry URLs together for every deployed patch.
const RELEASE='010a331';
const PREFIX='conquest-shell-';
const CACHE=PREFIX+RELEASE;
const base=new URL('./',self.location.href);
const assets=[
  "index.html",
  "style.css?v=010a331",
  "manifest.webmanifest",
  "icons/conquest.svg",
  "icons/conquest-192.png",
  "icons/conquest-512.png",
  "js/campaign-log.js",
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
  "js/main.js?v=010a331",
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
  "maps/europe.json",
  "maps/europe-balance-iii.json",
  "js/opening.js",
  "js/trajectory.js",
  "js/reassessment.js",
  "js/defensive-value.js",
  "js/investment.js",
  "js/strategic-assessment.js",
  "js/strategic-exposure.js",
  "js/regional-investment.js",
  "js/personality-interpretation.js",
  "js/reinforcement-planner.js",
  "js/operational-intent.js",
  "js/attack-planner.js",
  "js/movement-planner.js",
  "maps/europe-balance-iii-fixed.json",
  "maps/europe-balance-iii-audited.json",
  "maps/europe-balance-iii-final.json",
  "js/economy.js",
  "maps/europe-economy-k.json"
];
const url=p=>new URL(p,base).href;
const known=new Set(assets.map(url));
const hashes={
  "index.html": "5766684fe182f7573b9da446595e41ad9a2b9d81",
  "style.css?v=010a331": "62209fe04b86dcd3cecef6b767f55acea495031a",
  "manifest.webmanifest": "e9106c00b691b61a19648a17f7d845fbfb158d39",
  "icons/conquest.svg": "07ff042078d4e05d5e1e61e2fdc00256aa71990a",
  "icons/conquest-192.png": "c88a10411c7bd48317cbe0c7d98d2f755628e517",
  "icons/conquest-512.png": "23c47765ec46ee78cc11be89068c6e00e014d642",
  "js/campaign-log.js": "6c3f4d86624070e2c29d48278e55aca2e03587ca",
  "js/ai.js": "a42decf016fa8d07c51f8e4bacab10fd2a9fd93c",
  "js/architect.js": "b7dcb938f2dbeca1819fe15e4eabb2628682a9db",
  "js/backup-view.js": "e31840be7a90619135056c34060781b03dc3d7d5",
  "js/backup.js": "901a07fe780fdf568ee85322f27952db612812d3",
  "js/board-view.js": "75fb20469358523c845c04258fa1887159c0c0af",
  "js/camera.js": "7ebb7112004229d08803ec2234f2a4cc20d152b3",
  "js/campaign-store.js": "f89317a3c2f7dda32beba1acff0b6cbdf188eab7",
  "js/cards.js": "28cd12a445e27b511949da7b52b28f3874ae1372",
  "js/chronicles.js": "83b204b133b9b265facda7dc6ee5bd33a0093f2b",
  "js/combat.js": "3aeb2e7d72e5f56cf9dd09563f0ba1756196d04a",
  "js/disruptor.js": "da52fc205b10d815173b0e7b0259285813b6800d",
  "js/dom.js": "4c00f2eda9694e0ec645c16e0c78ea07bcf78875",
  "js/engine.js": "d8e908f57e4b65b356b7f5f042f168c1bf44a697",
  "js/honors.js": "d99f853df58170fe5b2bf93a8ad1c4a55630e0cf",
  "js/main.js?v=010a331": "5f93c800b9282c6d836df067cebd63b1e2aba9c4",
  "js/maps.js": "2c7ee1485bf6ce9e8332a3efda4f5b2ca2d9a3f0",
  "js/personalities.js": "9353149025c9402246b2a39fa8bc378b89769411",
  "js/player-controls.js": "40aefc59915a14eef701ddce9496b15d4fcb596c",
  "js/qol.js": "1a92f91f72b635fa8bba02deec38032e9d88d36d",
  "js/report-view.js": "1726b63873b4a26ee47273812d80703d1d662ff5",
  "js/selection.js": "5f57a09d78da87bf934be735a2f21126eca31f11",
  "js/settings.js?v=007a4": "01af0d062dd85891ff08ef99badee459a4db5354",
  "js/setup-view.js": "d26abf7070766d2da1062a577198a505336205ba",
  "js/setup.js": "5a1b5eadbb4dadb86ded7a76f0727edaf09dfc6c",
  "js/storage.js": "b19124d2e245ffe410acc73b06f168dfe218c2b2",
  "maps/crown-isles.json": "411fd9ea9984904f7902b4a0e0bc6a8af21dc485",
  "maps/six-realms.json": "5b368c803c6cf513d0fbbd691a7a184dd80a1c9e",
  "js/offline.js": "a1f710b5768e6a0c436a560fad8194b85a3fe924",
  "js/campaign-lock.js": "0fbef15f5b62d254ad4e06f88e21cd5a635ea3c3",
  "js/save-validation.js": "9405e70bc728d69eb4faeb4b7ee59f379af14295",
  "maps/world-classic.json": "03a534b10e04f16e7ac55ea592f593f0f565e1cf",
  "maps/united-states.json": "fb5fe79c9be6b2c1056dbcc5eb2d2cfcc1dbd834",
  "js/awareness.js": "5da385ae86506b7133b9cc9404e0417133f7bb46",
  "js/strategy.js": "873584422a87ec395c0d5cbb10e5ab752343216b",
  "js/commitment.js": "57cad317ba1c1e155220821197fc05387d467800",
  "js/urgency.js": "7f9e87b3db49a9fa5931102021647499af61c8e0",
  "maps/europe.json": "a6e123edd5230276aa11f6b21cc01662d52e6f56",
  "maps/europe-balance-iii.json": "6e7b1e876cd0d056fe4b38c87e94fe17febf1031",
  "js/opening.js": "05eeaa2b480149bc1adc9831843fc287f15f0c0b",
  "js/trajectory.js": "f29fcde26b63787fb2053b568d908e85fe9bdd25",
  "js/reassessment.js": "62f37a0d482650b915de1b194e158188578d705c",
  "js/defensive-value.js": "48ffb176c767cc2b161d1c9556660a49088400ad",
  "js/investment.js": "09ce987bc53eab8a453844195fa369f8b22d9eb4",
  "js/strategic-assessment.js": "eaf3112f97fbebd02259ee7b452d8a7db8751f62",
  "js/strategic-exposure.js": "628975f238142ac65b90d4bfdbaca341f8b37f64",
  "js/regional-investment.js": "0f6af64db6e1df6425eb0526102a944fb691b75e",
  "js/personality-interpretation.js": "0b8bc7eaf8e560e7289a03f6c4bc74e5a246fdc0",
  "js/reinforcement-planner.js": "940b1bb0c88f9b63d8ff0901c63021302a50969e",
  "js/operational-intent.js": "8d87936958e8dc4423c875a08d68ec55ff5d4d89",
  "js/attack-planner.js": "a9ad5363f620765821ac8421e08dbad367c9429b",
  "js/movement-planner.js": "29075cb3809cbbdc6789eafb99f9393f81c5df3b",
  "maps/europe-balance-iii-fixed.json": "9a9b6e043ebba714287b4a2e039228183cca6f23",
  "maps/europe-balance-iii-audited.json": "f922c26cc5de5e770554c94e85264033fa8ec884",
  "maps/europe-balance-iii-final.json": "87b518f1b7f7b742785e2a853761a063dc36b0a9",
  "js/economy.js": "e6bfd8058c8ed7e654188c2357b7b38132ea9e66",
  "maps/europe-economy-k.json": "57e915ba530b44dc05b3f6f6962f3971bf74da65"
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
