import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
test('frozen Alpha.18 control and unchanged live objective strategy remain pinned',()=>{
 for(const [path,sha] of [['tools/alpha18-control/ai.js','e4082bf8d704d49627275ea623729d441e534a1e'],['tools/alpha18-control/strategy.js','aba26a7c6b2f2a096470bd28a3f44e08b8d2b7de'],['js/strategy.js','aba26a7c6b2f2a096470bd28a3f44e08b8d2b7de']]){
 const b=readFileSync(new URL('../'+path,import.meta.url));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha);
 }
});
