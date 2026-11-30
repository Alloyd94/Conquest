import {BACKUP_KEYS} from './backup.js';
export const DB_NAME='conquest-campaigns';
const TABLE='records',MARK='migration-complete';
const done=tx=>new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error??Error('Database transaction aborted'));});
export async function openCampaignStore(legacy,factory=globalThis.indexedDB){
 if(!factory)throw Error('IndexedDB unavailable');
 const db=await new Promise((resolve,reject)=>{const r=factory.open(DB_NAME,1);r.onupgradeneeded=()=>r.result.createObjectStore(TABLE);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Close other Conquest tabs and reload'));});
 db.onversionchange=()=>db.close();
 const records=new Map();
 try{
  const tx=db.transaction(TABLE,'readwrite'),finished=done(tx),table=tx.objectStore(TABLE);
  const check=table.get(MARK);
  check.onsuccess=()=>{
   try{
    if(!check.result){for(const k of BACKUP_KEYS){const v=legacy.getItem(k);if(v!==null)table.put(v,k);}table.put(true,MARK);}
    for(const k of BACKUP_KEYS){const read=table.get(k);read.onsuccess=()=>records.set(k,read.result??null);}
   }catch{tx.abort();}
  };
  await finished;
 }catch(e){db.close();throw e;}
 let staged=new Map(),pending=Promise.resolve();
 return {
  getItem:k=>records.get(k)??null,
  setItem(k,v){records.set(k,String(v));staged.set(k,String(v));},
  removeItem(k){records.set(k,null);staged.set(k,null);},
  flush(){
   if(!staged.size)return pending;
   const changes=staged;staged=new Map();
   pending=pending.catch(()=>{}).then(async()=>{
    const tx=db.transaction(TABLE,'readwrite'),finished=done(tx),table=tx.objectStore(TABLE);
    for(const [k,v] of changes){if(v===null)table.delete(k);else table.put(v,k);}
    await finished;
   }).catch(e=>{for(const [k] of changes)if(!staged.has(k))staged.set(k,records.get(k));throw e;});
   return pending;
  },
  close:()=>db.close()
 };
}
