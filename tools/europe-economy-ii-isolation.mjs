import {readFileSync,writeFileSync} from 'node:fs';
const models={control:[3,1,'floor'],D:[6,1.5,'floor'],H:[6,1,'add'],I:[6,1.5,'add'],J:[3,1,'sqrt'],K:[3,1.5,'sqrt']};
const model=process.argv[2];if(!models[model])throw Error('Unknown model');
const [div,mult,kind]=models[model];
const expr=l=>kind==='floor'?'Math.max(3,Math.floor('+l+'/'+div+'))':kind==='add'?'(3+Math.floor('+l+'/6))':'Math.floor(2+Math.sqrt(3*'+l+'))';
for(const [file,l] of [['js/engine.js','land'],['js/engine.js','owned(state,state.turn).length'],['js/chronicles.js','f.territories'],['js/strategy.js','c.land.length']]){
 const from='Math.max(3,Math.floor('+l+'/3))',s=readFileSync(file,'utf8');if(s.split(from).length!==2)throw Error('Unexpected baseline '+file+' '+l);writeFileSync(file,s.replace(from,expr(l)));
}
console.log('Isolated economy II '+model+' '+kind+' '+div+' '+mult);
