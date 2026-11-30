import {el,button} from './dom.js';
import {exportBackup,restoreBackup} from './backup.js';

export function backupPanel(root,{store,loadMap,onRestore,onBusy=()=>{},approve=message=>confirm(message)}){
 root.append(el('p','Download a JSON backup containing your active campaign, campaign history and AI speed preference. Keep it outside this browser.'));
 const status=el('p','', 'muted');
 button(root,'Download backup',()=>{
  try{
   const blob=new Blob([exportBackup(store)],{type:'application/json'}),url=URL.createObjectURL(blob),a=el('a');
   a.href=url;a.download='conquest-backup-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
   status.textContent='Backup download requested.';
  }catch(e){status.textContent='Backup failed: '+e.message;}
 });
 root.append(el('p','Restore merges campaign history by ID, keeping existing copies. An imported active campaign replaces the current save only with your confirmation.'));
 const input=el('input');input.type='file';input.accept='.json,application/json';input.setAttribute('aria-label','Choose backup file');
 root.append(input);
 const restore=button(root,'Restore backup',async()=>{
  const file=input.files?.[0];if(!file)return;
  restore.disabled=true;input.disabled=true;onBusy(true);
  try{
   const result=await restoreBackup(store,await file.text(),loadMap,s=>approve('Restore '+s.added+' additional history records? '+(s.replaceActive?'This replaces your active campaign. ':s.hasActive?'This restores an active campaign. ':'Your active campaign will be kept. ')+'Export your current backup first if needed.'));
   if(result){onRestore();status.textContent='Restored '+result.added+' history records.';}else status.textContent='Restore cancelled. No data changed.';
  }catch(e){status.textContent='Restore failed: '+e.message;}
  finally{onBusy(false);input.disabled=false;}restore.disabled=!input.files?.length;}
 },{disabled:true});
 input.onchange=()=>{restore.disabled=!input.files?.length;status.textContent='';};
 root.append(status);
}
