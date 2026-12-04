// Battlefield-specific base income. Legacy maps and fixtures retain classic rules.
export function baseIncome(map,land){
 if(!land)return 0;
 return map?.economy==='diminishing-k'?Math.floor(2+Math.sqrt(3*land)):Math.max(3,Math.floor(land/3));
}
