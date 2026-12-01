export const PROFILES=Object.freeze({
 Consolidator:{region:2.1,link:2.2,deny:.8,geo:.7,econ:1.1,noise:1.8,attack:1.42,guard:.64,goal:1.2,break:1},
 Disruptor:{region:1.1,link:1.2,deny:2.9,geo:1.2,econ:1,noise:2,attack:1.25,guard:.48,goal:.85,break:2},
 Geographer:{region:1.4,link:1.5,deny:1.5,geo:3.1,econ:.8,noise:1.8,attack:1.36,guard:.58,goal:1,break:1.3},
 Economist:{region:2.4,link:1,deny:1.7,geo:.8,econ:2.2,noise:1.6,attack:1.45,guard:.58,goal:1.35,break:1.5},
 Strategist:{region:1.9,link:2,deny:1.5,geo:1.2,econ:1.4,noise:1.5,attack:1.45,guard:.65,goal:1.15,break:1.2},
 Balanced:{region:1,link:1,deny:1,geo:1,econ:1,noise:1.7,attack:1.4,guard:.6,goal:1,break:1},
 Architect:{region:1.8,link:1.9,deny:1,geo:1,econ:1.4,noise:1.5,attack:1.45,guard:.65,goal:1.2,break:1}
});
export const PERSONALITIES=Object.freeze(Object.keys(PROFILES));
// Experimental personalities are opt-in until playtesting confirms readiness.
export const RANDOM_PERSONALITIES=Object.freeze(PERSONALITIES.filter(p=>p!=='Disruptor'));
export const DESCRIPTIONS=Object.freeze({
 Consolidator:'Builds connected territory, reinforces vulnerable borders and protects established regional bonuses.',
 Disruptor:'Exploits profitable openings, breaks rival income and pursues feasible eliminations for inherited cards. Experimental revision: select explicitly.',
 Geographer:'Prioritizes strategic terrain, chokepoints and access between regions.',
 Economist:'Seeks valuable regional bonuses and favors efficient growth and reinforcement income.',
 Strategist:'Adapts its priorities as the war develops: build, contain a strong rival, recover under pressure or press an advantage.',
 Balanced:'Uses neutral strategic weights with no specialized preference or adaptive posture. Available in Random.',
 Architect:'Seeks defensible regional economies, evaluates new border exposure and preserves armies needed to hold territory. Available in Random.'
});
export function personalityLabel(f){return f?.type==='human'?'Player':f?.personality??(f?.type==='ai'?'AI':'Unknown');}
export function factionLabel(f){return f?f.name+' ('+personalityLabel(f)+')':'Unknown faction';}
