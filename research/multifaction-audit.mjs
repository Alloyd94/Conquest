import {multiplayer} from './multifaction-fixture.mjs';
import {compareCompetitive} from './multifaction-judgment.mjs';
import {compareAffordable} from './force-affordability.mjs';
const rows=[];for(const bonus of [0,4,12])for(const [violet,jade] of [[95,115],[115,95],[115,115]]){const f=multiplayer({bonus,violet,jade});const old=compareAffordable(f.ctx,f.decisions).ranking;for(const leaderWeight of [0,.35,.7,1]){const r=compareCompetitive(f.ctx,f.decisions,{leaderWeight}).ranking;rows.push({bonus,violet,jade,leaderWeight,choice:r[0].label,old:old.map(({label,score})=>({label,score})),new:r.map(({label,score,branches})=>({label,score,effects:branches[0].effects}))});}}
console.log(JSON.stringify(rows,null,2));
