import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
test('frozen Alpha.18 control and reviewed live objective strategy remain pinned',()=>{
 for(const [path,sha] of [['tools/alpha18-control/ai.js','e4082bf8d704d49627275ea623729d441e534a1e'],['tools/alpha18-control/strategy.js','aba26a7c6b2f2a096470bd28a3f44e08b8d2b7de'],['js/strategy.js','873584422a87ec395c0d5cbb10e5ab752343216b']]){
 const b=readFileSync(new URL('../'+path,import.meta.url));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha);
 }
});

test('live objective strategy differs from frozen Alpha.18 only by battlefield income lookup',()=>{
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
 const frozen=read('tools/alpha18-control/strategy.js');
 const expected="import {baseIncome} from './economy.js';\n"+frozen.replace('Math.max(3,Math.floor(c.land.length/3))','baseIncome(c.map,c.land.length)');
 assert.equal(read('js/strategy.js'),expected);
});
