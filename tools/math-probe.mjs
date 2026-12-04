import {combatForecast,legacyMilitary,proportionalProbe} from './math-foundation.mjs';
for(const [a,d,g] of [[1,1,0],[2,3,0],[5,5,0],[10,10,0],[20,5,4],[40,10,8],[100,25,20],[200,50,40],[40,35,30],[100,90,30],[400,100,80],[2000,100,80]]){
 console.log('MATH_PROBE '+JSON.stringify({a,d,g,legacy:legacyMilitary(a,d,g+1),proportional:proportionalProbe(a,d,g),forecast:a<=250&&d<=250?combatForecast(a,d):null}));
}
