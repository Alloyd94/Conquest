import {multiplayer} from './multifaction-fixture.mjs';
import {beginFortify,endTurn} from '../js/engine.js';
import {attack,advanceTroops,fortify} from '../js/combat.js';
import {seeded} from './execution-fixture.mjs';
import {forecastResponses} from './opponent-response.mjs';
const results=[];
for(const decision of ['hold','v','j']){const {ctx}=multiplayer({bonus:4});const s=structuredClone(ctx.before),r=seeded(17);
 if(decision!=='hold'){let captured=false;while(s.territories.base.troops>1&&!captured){captured=attack(ctx.map,s,'base',decision,{rng:r}).captured;if(captured&&s.pendingAdvance)advanceTroops(s,s.territories.base.troops-1);}if(!captured)throw Error('fixture failed');beginFortify(s);fortify(ctx.map,s,decision,'base',19,r);}else{beginFortify(s);endTurn(ctx.map,s,r);}
 for(const seed of [17,1701,9001]){const start=performance.now(),forecast=forecastResponses(ctx.map,s,0,{samples:128,seed,maxRolls:100000});results.push({decision,seed,ms:performance.now()-start,forecast});}}
console.log(JSON.stringify(results,null,2));
