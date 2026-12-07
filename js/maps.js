export const BATTLEFIELDS=Object.freeze([
 Object.freeze({id:'world-classic',name:'The World — Classic',territories:42,defaultTroops:35,defaultFactions:5,orientation:'native'}),
 Object.freeze({id:'united-states',name:'The United States',territories:48,defaultTroops:35,defaultFactions:5,orientation:'native'}),
 Object.freeze({retired:true,id:'europe',name:'Europe — Grand Campaign',territories:181,defaultTroops:65,defaultFactions:8,orientation:'native'}),
 Object.freeze({retired:true,id:'europe-balance-iii',name:'Europe — Grand Campaign',territories:181,defaultTroops:65,defaultFactions:8,orientation:'native'}),
 Object.freeze({retired:true,id:'europe-balance-iii-fixed',name:'Europe — Grand Campaign',territories:181,defaultTroops:65,defaultFactions:8,orientation:'native'}),
 Object.freeze({retired:true,id:'europe-balance-iii-audited',name:'Europe — Grand Campaign',territories:181,defaultTroops:65,defaultFactions:8,orientation:'native'}),
 Object.freeze({retired:true,id:'europe-balance-iii-final',name:'Europe — Grand Campaign',territories:181,defaultTroops:65,defaultFactions:8,orientation:'native'}),
 Object.freeze({id:'europe-economy-k',name:'Europe — Grand Campaign',territories:181,defaultTroops:65,defaultFactions:8,orientation:'native',economy:'diminishing-k'}),
 Object.freeze({retired:true,id:'six-realms',name:'The Six Realms',territories:30,defaultTroops:30,defaultFactions:3,orientation:'native'}),
 Object.freeze({id:'crown-isles',name:'The Crown Isles',territories:63,defaultTroops:36,defaultFactions:5,orientation:'quarter-turn'})
]);
export function battlefield(id){return BATTLEFIELDS.find(m=>m.id===id);}
export function validateMap(map) {
  if (map.schemaVersion !== 1) throw Error('Unsupported map schema');
  if(map.economy!==undefined&&map.economy!=='diminishing-k')throw Error('Unsupported economy');
  const ids = new Set(map.territories.map(t => t.id));
  const regions = new Set(map.regions.map(r => r.id));
  if (ids.size !== map.territories.length || regions.size !== map.regions.length || !ids.size) throw Error('Invalid map IDs');
  if (map.regions.some(r => !Number.isInteger(r.bonus) || r.bonus < 0 || !map.territories.some(t => t.region === r.id))) throw Error('Invalid region');
  if (map.territories.some(t => !regions.has(t.region))) throw Error('Unknown region');
  const adjacency = Object.fromEntries([...ids].map(id => [id, []]));
  for (const [a,b] of map.edges) {
    if (!ids.has(a) || !ids.has(b) || a === b || adjacency[a].includes(b)) throw Error('Invalid edge');
    adjacency[a].push(b); adjacency[b].push(a);
  }
  const seen = new Set(), queue = [map.territories[0].id];
  while (queue.length) { const id = queue.pop(); if (seen.has(id)) continue; seen.add(id); queue.push(...adjacency[id]); }
  if (seen.size !== ids.size) throw Error('Disconnected map');
  return adjacency;
}
export async function loadMap(id) {
  if (!battlefield(id)) throw Error('Unknown map');
  const response = await fetch(new URL('../maps/'+id+'.json', import.meta.url));
  if (!response.ok) throw Error('Map loading failed');
  const map = await response.json(); validateMap(map); return map;
}
