import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
test('reset preserves exact Alpha.18 decision code',()=>{
 for(const [path,sha] of [["js/ai.js","6ec5fecfa69d89e6b2303ee12000b050d642a0db"],["js/strategy.js","aba26a7c6b2f2a096470bd28a3f44e08b8d2b7de"]]){
 const b=readFileSync(new URL('../'+path,import.meta.url));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha);
 }
});
