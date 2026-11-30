// Run after updating release version and asset list, before committing.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root=new URL('../',import.meta.url),path=new URL('sw.js',root);
let sw=readFileSync(path,'utf8');
const assets=JSON.parse(sw.match(/const assets=(\[[\s\S]*?\]);/)[1]);
const hashes=Object.fromEntries(assets.map(p=>{const b=readFileSync(new URL(p.split('?')[0],root));return [p,createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')];}));
sw=sw.replace(/const hashes=(\{[\s\S]*?\});/,'const hashes='+JSON.stringify(hashes,null,2)+';');
writeFileSync(path,sw);
