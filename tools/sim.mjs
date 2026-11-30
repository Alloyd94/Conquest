import {readFileSync} from 'node:fs';
import {runBatch} from './simulation.mjs';
const args=Object.fromEntries(process.argv.slice(2).map(s=>{const i=s.indexOf('=');if(!s.startsWith('--')||i<0)throw Error('Use --key=value');return [s.slice(2,i),s.slice(i+1)];}));
const mapId=args.map??'crown-isles';
if(!['six-realms','crown-isles'].includes(mapId))throw Error('Unknown map');
const map=JSON.parse(readFileSync(new URL('../maps/'+mapId+'.json',import.meta.url),'utf8'));
const result=runBatch(map,{games:Number(args.games??100),seed:Number(args.seed??1),...(args.personalities?{personalities:args.personalities.split(',')}:{ }),...(args.troops?{startingTroops:Number(args.troops)}:{}),cards:args.cards!=='false',maxRounds:Number(args.rounds??150)});
console.log(JSON.stringify(result,null,2));
