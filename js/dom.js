const NS='http://www.w3.org/2000/svg';
export function el(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;}
export function svg(tag,attrs,parent){const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(parent)parent.append(e);return e;}

export function button(parent,text,fn,{disabled=false,primary=false}={}){const b=el('button',text,primary?'primary':'');b.disabled=disabled;b.onclick=fn;parent.append(b);return b;}
