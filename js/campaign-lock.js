export async function acquireCampaignLock(locks=globalThis.navigator?.locks){
 if(!locks)throw Error('This browser does not support safe campaign locking.');
 return new Promise((resolve,reject)=>{
  locks.request('conquest-campaign-writer',{mode:'exclusive',ifAvailable:true},async lock=>{
   if(!lock){reject(Error('Conquest is open in another tab or window. Close it and reload this page.'));return;}
   let release;const held=new Promise(r=>release=r);resolve(release);await held;
  }).catch(reject);
 });
}
