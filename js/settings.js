export const SPEEDS=[{label:'Slow',delay:600},{label:'Relaxed',delay:300},{label:'Normal',delay:110},{label:'Fast',delay:30},{label:'Instant',delay:0}];
export function normalizeSpeed(value){return value!==null&&value!==''&&Number.isInteger(Number(value))&&Number(value)>=0&&Number(value)<SPEEDS.length?Number(value):2;}
export function readSpeed(store){try{return normalizeSpeed(store.getItem('conquest.preference.aiSpeed'));}catch{return 2;}}
export function writeSpeed(store,value){const speed=normalizeSpeed(value);try{store.setItem('conquest.preference.aiSpeed',String(speed));}catch{}return speed;}
