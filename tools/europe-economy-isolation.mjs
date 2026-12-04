import {readFileSync,writeFileSync} from 'node:fs';
const models={control:[3,3,1],A:[5,3,1],B:[6,3,1],C:[8,3,1],D:[6,3,1.5],E:[8,3,2],F:[6,4,1],G:[6,4,1.5]};
const name=process.argv[2],model=models[name];if(!model)throw Error('Unknown model');
const [div,min]=model;
// Patch only isolated CI working copy, never committed runtime files.
for(const [file,from,to] of [
 ['js/engine.js','Math.max(3,Math.floor(land/3))', 'Math.max('+min+',Math.floor(land/'+div+'))'],
 ['js/engine.js','Math.max(3,Math.floor(owned(state,state.turn).length/3))','Math.max('+min+',Math.floor(owned(state,state.turn).length/'+div+'))'],
 ['js/chronicles.js','Math.max(3,Math.floor(f.territories/3))','Math.max('+min+',Math.floor(f.territories/'+div+'))'],
 ['js/strategy.js','Math.max(3,Math.floor(c.land.length/3))','Math.max('+min+',Math.floor(c.land.length/'+div+'))']]){
 const s=readFileSync(file,'utf8');if(s.split(from).length!==2)throw Error('Unexpected baseline: '+file+' '+from);writeFileSync(file,s.replace(from,to));
}
console.log('Isolated economy '+name+': '+model.join('/'));
