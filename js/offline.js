export async function initializeOffline(status,install){
 let prompt=null;
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e;install.hidden=false;});
 install.onclick=async()=>{if(!prompt)return;const p=prompt;prompt=null;install.hidden=true;try{await p.prompt();await p.userChoice;}catch{}};
 window.addEventListener('appinstalled',()=>{install.hidden=true;prompt=null;});
 if(!('serviceWorker' in navigator)){status.textContent='Offline installation is unavailable in this browser.';return;}
 const ready=()=>{status.textContent='Offline ready · You can play without a connection.';};
 try{
  const reg=await navigator.serviceWorker.register(new URL('../sw.js',import.meta.url),{updateViaCache:'none'});
  const update=()=>{status.textContent='Update ready · Close all Conquest tabs and reopen to apply.';};
  function watch(worker){
   if(!worker)return;
   worker.addEventListener('statechange',()=>{
    if(worker.state==='installed'&&navigator.serviceWorker.controller)update();
    if(worker.state==='redundant'&&!navigator.serviceWorker.controller)status.textContent='Offline setup failed · Reopen while online to retry.';
   });
  }
  reg.addEventListener('updatefound',()=>watch(reg.installing));watch(reg.installing);
  if(navigator.serviceWorker.controller)ready();
  else status.textContent='Preparing offline files…';
  navigator.serviceWorker.addEventListener('controllerchange',ready);
  if(reg.waiting)update();
  // Only report readiness once the page has an active controlling worker.
  if(!navigator.serviceWorker.controller)await navigator.serviceWorker.ready;
  if(navigator.serviceWorker.controller&&!reg.waiting)ready();
 }catch(e){status.textContent=navigator.serviceWorker.controller?'Offline cache available · Update check unavailable.':'Offline setup unavailable · Reopen while online to retry.';}
}
