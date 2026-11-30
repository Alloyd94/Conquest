import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
test('all runtime scripts parse, including browser-only entry points',()=>{
 for(const path of ['sw.js',...readdirSync(new URL('../js/',import.meta.url)).filter(p=>p.endsWith('.js')).map(p=>'js/'+p)]){
  assert.doesNotThrow(()=>execFileSync(process.execPath,['--check',new URL('../'+path,import.meta.url).pathname],{stdio:'pipe'}),path);
 }
});
