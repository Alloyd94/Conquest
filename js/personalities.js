export const DESCRIPTIONS=Object.freeze({
 Consolidator:'Builds connected territory, reinforces vulnerable borders and protects established regional bonuses.',
 Disruptor:'Targets rival regional bonuses, challenges enemy expansion and favors aggressive disruption.',
 Geographer:'Prioritizes strategic terrain, chokepoints and access between regions.',
 Economist:'Seeks valuable regional bonuses and favors efficient growth and reinforcement income.',
 Strategist:'Adapts its priorities as the war develops: build, contain a strong rival, recover under pressure or press an advantage.'
});
export function personalityLabel(f){return f?.type==='human'?'Human':f?.personality??(f?.type==='ai'?'AI':'Unknown');}
export function factionLabel(f){return f?f.name+' ('+personalityLabel(f)+')':'Unknown faction';}
