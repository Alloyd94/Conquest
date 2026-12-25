// Bump this release and all entry URLs together for every deployed patch.
const RELEASE='ivtest01';
const PREFIX='conquest-shell-';
const CACHE=PREFIX+RELEASE;
const base=new URL('./',self.location.href);
const assets=[
  "index.html",
  "style.css?v=ivtest01",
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
  "js/main.js?v=ivtest01",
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
  "maps/europe-economy-k.json",
  "js/awareness-iv-client.js",
  "js/awareness-iv-worker.js",
  "js/awareness-iv.js",
  "research/adaptive-continuation.mjs",
  "research/commitment-memory.mjs",
  "research/committed-positioning.mjs",
  "research/committed-ranking.mjs",
  "research/committed-response.mjs",
  "research/comparative-judgment.mjs",
  "research/contextual-ranking.mjs",
  "research/contextual-response.mjs",
  "research/contextual-temporal.mjs",
  "research/execution-fixture.mjs",
  "research/force-affordability.mjs",
  "research/force-responsibility.mjs",
  "research/hybrid-feasibility.mjs",
  "research/independent-discovery.mjs",
  "research/multifaction-judgment.mjs",
  "research/operation-execution.mjs",
  "research/operational-feasibility.mjs",
  "research/opponent-response.mjs",
  "research/outcome-forecast.mjs",
  "research/positioning-temporal.mjs",
  "research/progressive-forecast.mjs",
  "research/responsibility-transformation.mjs",
  "research/reuse-transfer.mjs",
  "research/unified-outcomes.mjs"
];
const url=p=>new URL(p,base).href;
const known=new Set(assets.map(url));
const hashes={
  "index.html": "1a356365e4e0cd7d2394049b58e240175434d84b",
  "style.css?v=ivtest01": "62209fe04b86dcd3cecef6b767f55acea495031a",
  "manifest.webmanifest": "e9106c00b691b61a19648a17f7d845fbfb158d39",
  "icons/conquest.svg": "07ff042078d4e05d5e1e61e2fdc00256aa71990a",
  "icons/conquest-192.png": "c88a10411c7bd48317cbe0c7d98d2f755628e517",
  "icons/conquest-512.png": "23c47765ec46ee78cc11be89068c6e00e014d642",
  "js/campaign-log.js": "6c3f4d86624070e2c29d48278e55aca2e03587ca",
  "js/ai.js": "eb3f78656db4fb2d0d4399f7424f03b669b4f1bf",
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
  "js/engine.js": "2ae9302282007c006ce29efbdbbfbf8e7821ade9",
  "js/honors.js": "d99f853df58170fe5b2bf93a8ad1c4a55630e0cf",
  "js/main.js?v=ivtest01": "43399abc35e63c28baec41eff9786c9b1185a201",
  "js/maps.js": "2c7ee1485bf6ce9e8332a3efda4f5b2ca2d9a3f0",
  "js/personalities.js": "9353149025c9402246b2a39fa8bc378b89769411",
  "js/player-controls.js": "40aefc59915a14eef701ddce9496b15d4fcb596c",
  "js/qol.js": "bcd05f97dcdfa4e68a6a966d8bb2830e8e326947",
  "js/report-view.js": "1726b63873b4a26ee47273812d80703d1d662ff5",
  "js/selection.js": "5f57a09d78da87bf934be735a2f21126eca31f11",
  "js/settings.js?v=007a4": "01af0d062dd85891ff08ef99badee459a4db5354",
  "js/setup-view.js": "1a94d1787c35b3904bce3d15fa49c945584f9e4b",
  "js/setup.js": "5a1b5eadbb4dadb86ded7a76f0727edaf09dfc6c",
  "js/storage.js": "6441fdeccc18df7c140ce47d989b51b5f2970596",
  "maps/crown-isles.json": "411fd9ea9984904f7902b4a0e0bc6a8af21dc485",
  "maps/six-realms.json": "5b368c803c6cf513d0fbbd691a7a184dd80a1c9e",
  "js/offline.js": "a1f710b5768e6a0c436a560fad8194b85a3fe924",
  "js/campaign-lock.js": "0fbef15f5b62d254ad4e06f88e21cd5a635ea3c3",
  "js/save-validation.js": "377f811629db18397ba6174ffdf52dd1e036e129",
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
  "maps/europe-economy-k.json": "57e915ba530b44dc05b3f6f6962f3971bf74da65",
  "js/awareness-iv-client.js": "e3fbb88383d816c0a241900a5a8510ad25981a13",
  "js/awareness-iv-worker.js": "d93ec2cb7e9243462ceccac721ebf266b9bf86b0",
  "js/awareness-iv.js": "c79d5aa1539121547b00748380ed794fa68b4c92",
  "research/adaptive-continuation.mjs": "17c14c93e6e6cfc34487567b73ea26b520f7263a",
  "research/commitment-memory.mjs": "d7371d2e36ea94e7a53c1092d976f51103c96f29",
  "research/committed-positioning.mjs": "8bf948f9f8aa84348e22ef0634a0fafd1d5a7e29",
  "research/committed-ranking.mjs": "2578fe0b7d1d251cf8eee24b8cf95a3c52494007",
  "research/committed-response.mjs": "0e0d383dc12a5d2aa97f6f63e13cf82f0a9d93eb",
  "research/comparative-judgment.mjs": "91850a459a34ff217a78bc0538800c30bcd36e53",
  "research/contextual-ranking.mjs": "21ac1dfbe0da73cfc4158f44d646ac0ec6d8eae3",
  "research/contextual-response.mjs": "d724c0564b448618cf7329c78976389feb73c663",
  "research/contextual-temporal.mjs": "34c08eb1c0d40683cf017ac3f06538b69cb1544c",
  "research/execution-fixture.mjs": "f3777dc170aa376501c87e4ba0329f8ec0d5cc1e",
  "research/force-affordability.mjs": "fbf4f3663f839e9ea9b55817cff3d5b127a1db40",
  "research/force-responsibility.mjs": "dec1ea89dfbb8505c461cfc23ea3d7a6c678cc8a",
  "research/hybrid-feasibility.mjs": "0e9153c069ba9e34f9e8a6707bf7d224f50f404b",
  "research/independent-discovery.mjs": "01e2d3c82c2b31f5dc7fd7b8ef667f827bcffe75",
  "research/multifaction-judgment.mjs": "c5f7629d1cc033fc7fead2177a3c29180326b2cb",
  "research/operation-execution.mjs": "e2d27b3fb0ff68b9abc7fa7a4b33ba63e4844c39",
  "research/operational-feasibility.mjs": "8da95ddf689953d48dcc711fc49dcdb4b9aee4ff",
  "research/opponent-response.mjs": "3644c52a274b4afeb9c1789dc2c8768ab200ea25",
  "research/outcome-forecast.mjs": "a1de2ce375d78cac63c9d1af3329e7a247bd4c45",
  "research/positioning-temporal.mjs": "0faa037458337869be6de0595dbffd581bdba8a8",
  "research/progressive-forecast.mjs": "51c2409806c6785560a551678c4700d42e289337",
  "research/responsibility-transformation.mjs": "30c0f76fe39a655dcd064a5c1582cbc2f9db5584",
  "research/reuse-transfer.mjs": "1090780bf327169a2962662199422a57ee1cd575",
  "research/unified-outcomes.mjs": "7099544c0af44c5b1b894f7cd206c2fafc814667"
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
