import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
const root=new URL('../',import.meta.url);
test('offline cache covers runtime modules, maps and entry versions',()=>{
 const sw=readFileSync(new URL('sw.js',root),'utf8'),html=readFileSync(new URL('index.html',root),'utf8');
 const assets=JSON.parse(sw.match(/const assets=(\[[\s\S]*?\]);/)[1]);
 for(const dir of ['js','maps'])for(const name of readdirSync(new URL(dir+'/',root)))assert.ok(assets.some(p=>p.split('?')[0]===dir+'/'+name),name);
 for(const p of assets)assert.ok(existsSync(new URL(p.split('?')[0],root)),p);
 for(const p of ['js/main.js','style.css']){const item=assets.find(a=>a.startsWith(p+'?'));assert.ok(html.includes(item));assert.ok(item.endsWith(sw.match(/const RELEASE='([^']+)'/)[1]));}
});
