import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json'};
let servedRelease=null,breakAsset=false;
const prior='25af64026724df0c2047ef6d64def46db6961e5f';
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost');
  const path=resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));
  if(!path.startsWith(root.endsWith(sep)?root:root+sep))throw Error('Invalid path');
  if(breakAsset&&url.pathname==='/maps/six-realms.json'){res.writeHead(503);res.end();return;}
  const body=servedRelease?execFileSync('git',['show',servedRelease+':'+path.slice(root.length)],{cwd:root,maxBuffer:4*1024*1024}):await readFile(path);
  res.writeHead(200,{'Content-Type':mime[extname(path)]??'application/octet-stream','Cache-Control':'no-store'});res.end(body);
 }catch{res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/';
let browser;
const readRecord=(page,key)=>page.evaluate(key=>new Promise((resolve,reject)=>{
 const req=indexedDB.open('conquest-campaigns',1);
 req.onerror=()=>reject(req.error);
 req.onsuccess=()=>{const db=req.result,tx=db.transaction('records'),r=tx.objectStore('records').get(key);r.onsuccess=()=>resolve(r.result??null);r.onerror=()=>reject(r.error);tx.oncomplete=()=>db.close();};
}),key);
const save=async page=>JSON.parse(await readRecord(page,'conquest.v1.active'));
const waitSave=async(page,predicate)=>{for(let i=0;i<100;i++){const s=await save(page);if(s&&predicate(s))return s;await page.waitForTimeout(50);}throw Error('Durable save did not reach expected state');};
const button=(page,name)=>page.getByRole('button',{name,exact:true});
const tile=page=>page.locator('#board .tile[aria-disabled="false"]').first();
const visible=locator=>locator.waitFor({state:'visible'});
async function run(name,options,fn){
 const context=await browser.newContext({serviceWorkers:'block',...options});
 const page=await context.newPage();
 page.setDefaultTimeout(10000);
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.status()>=400&&/\.(js|json|css)(\?|$)/.test(r.url()))errors.push(r.status()+' '+r.url());});
 try{
  await page.goto(url);
  await fn(page);
  assert.deepEqual(errors,[]);
  assert.equal(await page.locator('#error').isVisible(),false);
  assert.equal(await page.locator('#menu-error').textContent(),'');
  console.log('PASS '+name);
 }catch(e){
  await mkdir('browser-artifacts',{recursive:true});
  await page.screenshot({path:'browser-artifacts/'+name+'.png'}).catch(()=>{});
  console.error(name,errors);throw e;
 }finally{await context.close();}
}
try{
 browser=await chromium.launch({headless:true});
 await run('desktop-pass-and-play',{viewport:{width:1280,height:800}},async page=>{
  assert.equal(await page.locator('#map').inputValue(),'world-classic');
  assert.equal(await page.locator('#map option[value="six-realms"]').count(),0);
  await page.locator('#open-settings').click();await button(page,'Rules & instructions').click();
  await visible(page.getByRole('heading',{name:'Rules & instructions',exact:true}));
  assert.equal(await page.locator('.rules-guide h3').count(),11);
  await page.locator('#close-overlay').click();await page.locator('#settings-back').click();
  await page.locator('#open-new').click();await page.locator('[data-map="world-classic"]').click();await page.locator('#configure').click();
  assert.equal(await page.locator('#count').inputValue(),'5');
  assert.equal(await page.locator('#troops').inputValue(),'35');
  await page.locator('#count').selectOption('2');
  await page.locator('#humans').selectOption('2');
  await page.locator('#troops').fill('21');
  assert.equal(await page.locator('#cards').isChecked(),true);
  await page.locator('.cards-setting').click({position:{x:12,y:12}});
  assert.equal(await page.locator('#cards').isChecked(),false);
  await page.getByLabel('Faction 1 color').selectOption('1');
  assert.equal(await page.getByLabel('Faction 2 color').inputValue(),'0');
  assert.equal(await page.getByLabel('Faction 1 personality').locator('option:checked').textContent(),'Player');
  await button(page,'New campaign').click();
  await visible(page.locator('#game'));
  assert.equal(await page.locator('#board .tile').count(),42);
  assert.equal(await page.locator('.faction.active[aria-current="true"]').count(),1);assert.equal(await page.locator('.faction.next .faction-next').textContent(),'Up Next');assert.equal(await button(page,'Skip to End').count(),0);
  assert.equal(await page.locator('#board .cart-custom-count').count(),42);
  assert.equal(await page.locator('#board .cart-custom-name').filter({hasText:'Madagascar'}).count(),1);
  const initial=await save(page);
  assert.equal(initial.state.cards,false);
  await button(page,'Menu').click();
  await button(page,'Rules & instructions').click();
  await visible(page.getByRole('heading',{name:'2 · Attack',exact:true}));
  await page.locator('#close-overlay').click();
  assert.deepEqual((await save(page)).state,initial.state);
  await tile(page).focus();
  await page.keyboard.press('Enter');
  assert.equal(await button(page,'Claim territory').isEnabled(),true);
  await page.locator('body').click({position:{x:2,y:2}});await page.keyboard.press('Space');
  await waitSave(page,s=>s.state.events.length===1);
  assert.ok((await page.locator('#log-entries').textContent()).includes('claimed'));
  for(let i=1;i<42;i++){
   await tile(page).focus();await page.keyboard.press('Enter');
   await button(page,'Claim territory').click();
   await waitSave(page,s=>s.state.events.filter(e=>e.type==='claim').length===i+1);
  }
  assert.equal((await save(page)).state.phase,'reinforce');
  await tile(page).click();
  await button(page,'All').click();
  await page.locator('body').click({position:{x:2,y:2}});await page.keyboard.press('Space');
  await waitSave(page,s=>s.state.reinforcements===0);
  await page.keyboard.press('Space');await waitSave(page,s=>s.state.phase==='attack');
  await button(page,'2 dice').click();
  await visible(button(page,'2 dice ✓'));
  await button(page,'Fortify →').click();
  await button(page,'← Attack').click();
  await waitSave(page,s=>s.state.phase==='attack');
  const original=await page.locator('#board').getAttribute('viewBox');
  await page.locator('#zoom-in').click();
  assert.notEqual(await page.locator('#board').getAttribute('viewBox'),original);
  await page.locator('#zoom-fit').click();
  await button(page,'Menu').click();
  await button(page,'Save & return to menu').click();
  await visible(page.locator('#menu'));
  const before=await save(page);
  await page.locator('#open-settings').click();await button(page,'Backup & recovery').click();
  const downloadPromise=page.waitForEvent('download');
  await button(page,'Download backup').click();
  const downloaded=await downloadPromise;
  const backupBytes=await readFile(await downloaded.path());
  assert.equal(JSON.parse(backupBytes.toString()).format,'conquest-backup');
  await page.locator('#close-overlay').click();
  // Simulate a new browser with no current save, then restore the downloaded file.
  await page.evaluate(()=>new Promise((resolve,reject)=>{const req=indexedDB.open('conquest-campaigns',1);req.onsuccess=()=>{const db=req.result,tx=db.transaction('records','readwrite');tx.objectStore('records').delete('conquest.v1.active');tx.oncomplete=()=>{db.close();resolve();};tx.onerror=()=>reject(tx.error);};req.onerror=()=>reject(req.error);}));
  await page.reload();
  await page.locator('#open-settings').click();await button(page,'Backup & recovery').click();
  await page.getByLabel('Choose backup file').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:backupBytes});
  page.once('dialog',d=>d.accept());
  await button(page,'Restore backup').click();
  await page.getByText('Restored 0 history records.',{exact:true}).waitFor();
  await page.locator('#close-overlay').click();
  await page.reload();
  await button(page,'Resume campaign').click();
  await visible(page.locator('#game'));
  const after=await save(page);
  assert.equal(after.id,before.id);
  assert.deepEqual(after.state.territories,before.state.territories);
  assert.equal(after.state.phase,'attack');
  await button(page,'Fortify →').click();
  await button(page,'End turn').click();
  await waitSave(page,s=>s.state.turn!==before.state.turn);
 });
 await run('legacy-migration',{viewport:{width:1280,height:800}},async page=>{
  await page.waitForFunction(()=>!document.getElementById('new').disabled);
  const legacy=await page.evaluate(async()=>{
   const {createGame}=await import('/js/engine.js');
   const {loadMap}=await import('/js/maps.js');
   const {createSession,matchReport}=await import('/js/storage.js');
   const map=await loadMap('six-realms');
   const state=createGame(map,{factions:[{type:'human'},{type:'human'}],startingTroops:15});
   const active=createSession(state,'legacy-active');
   const finished=createSession(structuredClone(state),'legacy-history');
   for(const t of Object.values(finished.state.territories)){t.owner=0;t.troops=1;}
   finished.state.phase='finished';finished.state.winner=0;
   const records={'conquest.v1.active':JSON.stringify(active),'conquest.v1.history':JSON.stringify([matchReport(map,finished)]),'conquest.preference.aiSpeed':'3'};
   for(const [k,v] of Object.entries(records))localStorage.setItem(k,v);
   return records;
  });
  await page.goto(url+'maps/six-realms.json');
  await page.evaluate(()=>new Promise((resolve,reject)=>{const req=indexedDB.deleteDatabase('conquest-campaigns');req.onsuccess=resolve;req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Migration fixture database blocked'));}));
  await page.goto(url);
  await page.waitForFunction(()=>!document.getElementById('new').disabled);
  for(const [k,v] of Object.entries(legacy)){assert.equal(await readRecord(page,k),v);assert.equal(await page.evaluate(k=>localStorage.getItem(k),k),v);}
  await button(page,'Resume campaign').click();
  await visible(page.locator('#game'));
  await tile(page).click();await button(page,'Claim territory').click();
  await waitSave(page,s=>s.state.events.length===1);
  await page.reload();
  await page.waitForFunction(()=>!document.getElementById('new').disabled);
  assert.equal((await save(page)).state.events.length,1);
  assert.equal(await page.evaluate(()=>localStorage.getItem('conquest.v1.active')),legacy['conquest.v1.active']);
  await button(page,'Campaign history').click();
  await page.getByRole('button',{name:/The Six Realms.*Amber.*R0/}).click();
  await visible(page.locator('#report'));
 });
 await run('europe-audited-map',{viewport:{width:1280,height:800}},async page=>{
  await page.locator('#open-new').click();await page.locator('[data-map="europe-economy-k"]').click();await page.locator('#configure').click();
  assert.equal(await page.locator('#map').inputValue(),'europe-economy-k');
  assert.equal(await page.locator('#troops').inputValue(),'65');
  await page.locator('#humans').selectOption('8');
  await button(page,'New campaign').click();await visible(page.locator('#game'));
  assert.equal(await page.locator('#board .cart-tile').count(),181);
  const s=await save(page);assert.equal(s.state.mapId,'europe-economy-k');
  const map=await page.evaluate(async()=>await (await fetch('/maps/europe-economy-k.json')).json());
  const by=Object.fromEntries(map.territories.map(t=>[t.id,t]));
  for(const id of ['eu-13','eu-16','eu-166','eu-123','eu-126','eu-128']){
   assert.equal(await page.locator('#board [data-territory="'+id+'"] .cart-tile').getAttribute('d'),by[id].art.d);
  }
  const route=(a,b)=>{const [x1,y1]=by[a].art.center,[x2,y2]=by[b].art.center;return page.locator('#board line[stroke-dasharray="4 5"][x1="'+x1+'"][y1="'+y1+'"][x2="'+x2+'"][y2="'+y2+'"]');};
  assert.equal(await route('eu-101','eu-102').count(),1);
  assert.equal(await route('eu-97','eu-100').count(),1);
  assert.equal(await route('eu-97','eu-98').count(),1);
  assert.equal(await route('eu-10','eu-25').count(),0);
  assert.equal(await route('eu-102','eu-95').count(),1);
  assert.equal(await route('eu-99','eu-102').count(),0);
  assert.equal(await route('eu-102','eu-99').count(),0);
  await mkdir('browser-artifacts',{recursive:true});
  await page.screenshot({path:'browser-artifacts/europe-audited-desktop.png'});
 });
 await run('europe-economy-k',{viewport:{width:1280,height:800}},async page=>{
  await page.locator('#open-new').click();
  assert.equal(await page.locator('[data-map="europe-balance-iii-final"]').count(),0);
  assert.equal(await page.locator('[data-map^="europe"]').count(),1);
  assert.ok((await page.locator('[data-map="europe-economy-k"]').textContent()).includes('Europe — Grand Campaign'));
  assert.ok(!(await page.locator('[data-map="europe-economy-k"]').textContent()).includes('Experimental'));
  await page.locator('[data-map="europe-economy-k"]').click();
  await page.locator('#configure').click();
  assert.equal(await page.locator('#map').inputValue(),'europe-economy-k');
  assert.equal(await page.locator('#troops').inputValue(),'65');
  await page.locator('#humans').selectOption('8');
  await button(page,'New campaign').click();await visible(page.locator('#game'));
  assert.equal(await page.locator('#board .cart-tile').count(),181);
  const s=await save(page);assert.equal(s.state.mapId,'europe-economy-k');
  await button(page,'Regions').click();
  await visible(page.getByText('Scandinavia +6 · Contested',{exact:true}));
 });
 await run('mobile-spectator',{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2},async page=>{
  await page.locator('#open-new').click();await page.locator('[data-map="crown-isles"]').click();await page.locator('#configure').click();
  await page.locator('#count').selectOption('6');
  await page.locator('#humans').selectOption('0');
  await page.getByLabel('Faction 1 personality').selectOption('Disruptor');
  await page.getByLabel('Faction 2 personality').selectOption('Strategist');
  await page.evaluate(()=>{const e=document.getElementById('ai-speed');e.value='0';e.dispatchEvent(new Event('change'));});
  await button(page,'Watch campaign').tap();
  await visible(page.locator('#game'));
  await button(page,'Pause').tap();
  await visible(button(page,'Resume'));
  await visible(button(page,'Skip to End'));
  await page.locator('#log-toggle').tap();await visible(page.locator('#campaign-log'));await page.locator('#log-close').tap();assert.equal(await page.locator('#campaign-log').isVisible(),false);
  const before=await save(page);
  assert.equal(before.state.players[0].personality,'Disruptor');
  assert.equal(before.state.players[1].personality,'Strategist');
  assert.equal(await page.locator('#board .tile').count(),63);
  assert.equal(await page.locator('#board .cart-tile').count(),63);
  assert.equal(await page.locator('#board .cart-region-title').count(),13);
  assert.equal(await page.locator('#board .cart-region-title').filter({hasText:'Crimson Bay'}).count(),1);
  assert.equal(await page.locator('#board .tile[tabindex]').count(),0);
  await page.waitForTimeout(750);
  assert.equal((await save(page)).state.events.length,before.state.events.length);
  await button(page,'Regions').tap();
  await button(page,'Show region colors').tap();
  await page.locator('#left select[aria-label="AI speed"]').selectOption('4');
  await button(page,'Resume').tap();
  await waitSave(page,s=>s.state.events.length>before.state.events.length);
  await button(page,'Pause').tap();
  await visible(button(page,'Resume'));
  await page.setViewportSize({width:844,height:390});
  await page.locator('#zoom-fit').tap();
  assert.equal(await page.locator('#board .tile').count(),63);
  assert.equal(await page.locator('#board .cart-tile').count(),63);
  assert.equal(await page.locator('#board .cart-region-title').count(),13);
  assert.equal(await page.locator('#board .cart-region-title').filter({hasText:'Crimson Bay'}).count(),1);
 });
 await run('concurrent-tabs',{viewport:{width:1280,height:800}},async page=>{
  await page.waitForFunction(()=>!document.getElementById('new').disabled);
  const other=await page.context().newPage();
  await other.goto(url);
  await other.getByText(/Conquest is open in another tab or window/).waitFor();
  assert.equal(await other.locator('#new').isDisabled(),true);
  await other.close();
 });
 await run('offline-campaign',{serviceWorkers:'allow',viewport:{width:1280,height:800}},async page=>{
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await page.getByText('Offline ready · You can play without a connection.',{exact:true}).waitFor();
  await page.evaluate(async()=>{const c=await caches.open('conquest-shell-ivtest01');await c.delete(new URL('maps/six-realms.json',location.href));const r=await fetch('maps/six-realms.json');if(!r.ok||!await c.match(new URL('maps/six-realms.json',location.href)))throw Error('Cache repair failed');});
  await page.context().setOffline(true);
  try{
   await page.goto(url+'index.html?v=offline-test');
   await page.locator('#open-settings').click();await button(page,'Rules & instructions').click();
   await visible(page.getByRole('heading',{name:'Reinforcement cards (optional)',exact:true}));
   await page.locator('#close-overlay').click();await page.locator('#settings-back').click();
   await page.getByText('Offline ready · You can play without a connection.',{exact:true}).waitFor();
   await page.locator('#open-new').click();await page.locator('[data-map="crown-isles"]').click();await page.locator('#configure').click();
   await page.locator('#count').selectOption('2');
   await page.locator('#humans').selectOption('2');
   await page.locator('#troops').fill('32');
   await button(page,'New campaign').click();
   await visible(page.locator('#game'));
   assert.equal(await page.locator('#board .tile').count(),63);
  assert.equal(await page.locator('#board .cart-tile').count(),63);
  assert.equal(await page.locator('#board .cart-region-title').count(),13);
  assert.equal(await page.locator('#board .cart-region-title').filter({hasText:'Crimson Bay'}).count(),1);
   await tile(page).locator('path').click({position:{x:30,y:30}}).catch(async()=>{await tile(page).focus();await page.keyboard.press('Enter');});await button(page,'Claim territory').click();
   const original=await waitSave(page,s=>s.state.events.length===1);
   await page.reload();await button(page,'Resume campaign').click();await visible(page.locator('#game'));
   assert.equal((await save(page)).id,original.id);
   assert.deepEqual((await save(page)).state.territories,original.state.territories);
   await button(page,'Menu').click();await button(page,'Save & return to menu').click();await visible(page.locator('#menu'));
   await page.locator('#open-new').click();await page.locator('[data-map="world-classic"]').click();await page.locator('#configure').click();
   await page.locator('#count').selectOption('2');
   await page.locator('#humans').selectOption('0');
   await page.locator('#troops').fill('30');
   await page.getByLabel('Faction 1 personality').selectOption('Consolidator');
   await page.getByLabel('Faction 2 personality').selectOption('Architect');
   await page.evaluate(()=>{const e=document.getElementById('ai-speed');e.value='4';e.dispatchEvent(new Event('change'));});
   page.once('dialog',d=>d.accept());
   await button(page,'Watch campaign').click();
   await visible(button(page,'Skip to End'));await button(page,'Skip to End').click();
   await page.locator('#report').waitFor({state:'visible',timeout:180000});
   await visible(page.getByRole('heading',{name:'CAMPAIGN COMPLETE',exact:true}));
   assert.equal(await page.locator('#report-content svg[role="img"]').count(),1);
   await visible(page.getByRole('img',{name:'Territorial control by round',exact:true}));
   assert.equal(await page.locator('#report-content .economy-bar').count(),2);
   assert.equal(await page.locator('#report-content .rivalry-matrix').count(),1);
   assert.equal(await page.locator('#report-content .milestone').count(),2);
   assert.equal(await page.locator('#report-content .campaign-result').count(),1);
   await visible(page.getByRole('heading',{name:'Campaign Leaderboard',exact:true}));
   await visible(page.getByRole('heading',{name:'Economic Breakdown',exact:true}));
   await visible(page.getByRole('heading',{name:'Campaign Rivalries',exact:true}));
   await visible(page.getByRole('heading',{name:'Campaign Milestones',exact:true}));
   const finished=await save(page);assert.equal(finished.state.phase,'finished');assert.equal(finished.state.players[1].personality,'Architect');
   const history=JSON.parse(await readRecord(page,'conquest.v1.history'));assert.ok(history.some(r=>r.id===finished.id));
   const downloadPromise=page.waitForEvent('download');await button(page,'Export report').click();
   const downloaded=await downloadPromise;assert.ok((await readFile(await downloaded.path(),'utf8')).includes('CHRONICLES JSON'));
   await button(page,'Return to menu').click();await page.reload();await button(page,'Campaign history').click();
   await page.getByRole('button',{name:/The World.*R\d+/}).click();await visible(page.locator('#report'));
  }finally{await page.context().setOffline(false);}
 });
 await run('awareness-iv-offline-worker',{serviceWorkers:'allow',viewport:{width:1280,height:800}},async page=>{
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await page.getByText('Offline ready · You can play without a connection.',{exact:true}).waitFor();
  await page.context().setOffline(true);
  try{
   await page.locator('#open-new').click();await page.locator('[data-map="world-classic"]').click();await page.locator('#configure').click();
   await page.locator('#count').selectOption('2');await page.locator('#humans').selectOption('0');await page.locator('#troops').fill('30');
   await page.locator('#allocation').selectOption('random');await page.locator('#deployment').selectOption('random');
   await page.locator('#first-mode').selectOption('ordered');await page.locator('#ai-mode').selectOption('awareness-iv');
   await button(page,'Watch campaign').click();await visible(page.locator('#game'));
   assert.equal((await save(page)).state.aiMode,'awareness-iv');assert.equal((await save(page)).state.cards,true);
   await button(page,'Resume').click();
   let played;for(let i=0;i<300;i++){played=await save(page);if(played.state.events.some(e=>e.type==='turn-end'&&e.awarenessIV))break;await page.waitForTimeout(100);}
   assert.ok(played.state.events.some(e=>e.type==='turn-end'&&e.awarenessIV),'Awareness IV turn completes offline');
   assert.ok(played.state.events.some(e=>e.type==='deploy'&&e.awarenessIV),'Worker-derived deployment persisted');
   assert.ok(played.state.events.filter(e=>e.type==='battle').every(e=>e.rolls===1),'Visible combat remains single roll');
  }finally{await page.context().setOffline(false);}
 });
 // Exercise actual previous release on the same origin, then a failed and successful update.
 servedRelease=prior;
 await run('offline-upgrade',{serviceWorkers:'allow',viewport:{width:1280,height:800}},async page=>{
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await page.getByText('Offline ready · You can play without a connection.',{exact:true}).waitFor();
  await page.locator('#open-new').click();await page.locator('[data-map="world-classic"]').click();await page.locator('#configure').click();await page.locator('#count').selectOption('2');await page.locator('#humans').selectOption('2');await page.locator('#troops').fill('25');
  await button(page,'New campaign').click();await visible(page.locator('#game'));await tile(page).click();await button(page,'Claim territory').click();
  const saved=await waitSave(page,s=>s.state.events.length===1);
  await button(page,'Menu').click();await button(page,'Save & return to menu').click();await visible(page.locator('#menu'));
  servedRelease=null;breakAsset=true;
  await page.evaluate(async()=>{const reg=await navigator.serviceWorker.getRegistration();await reg.update();});
  await page.waitForFunction(async()=>{const r=await navigator.serviceWorker.getRegistration();return !r.installing&&!r.waiting;});
  assert.equal(await page.evaluate(async()=> (await caches.keys()).includes('conquest-shell-010a24')),true);
  await page.reload();await page.getByText(/v0.1.0-alpha.24/).waitFor();
  breakAsset=false;
  await page.evaluate(async()=>{const reg=await navigator.serviceWorker.getRegistration();await reg.update();});
  await page.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration()).waiting,{},{timeout:30000});
  const context=page.context();
  // A single fixed delay is not a synchronization point for worker activation.
  // Release the old controlled client between retries; never force skipWaiting.
  let upgraded=false;
  for(let attempt=0;attempt<15;attempt++){
   await page.goto('about:blank');await page.waitForTimeout(1000);
   await page.goto(url);
   if(await page.getByText(/v0.1.0-alpha.33.1/).isVisible()){upgraded=true;break;}
  }
  assert.ok(upgraded,'New offline release did not activate after releasing old client');
  await context.setOffline(true);
  try{await button(page,'Resume campaign').click();await visible(page.locator('#game'));assert.equal((await save(page)).id,saved.id);assert.deepEqual((await save(page)).state.territories,saved.state.territories);}
  finally{await context.setOffline(false);}
 });
}finally{await browser?.close();await new Promise(r=>server.close(r));}
