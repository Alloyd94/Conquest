import test from 'node:test';
import assert from 'node:assert/strict';
import {renderBattlefield} from '../js/board-view.js';

class Element {
 constructor(tag){this.tag=tag;this.attrs={};this.children=[];this.style={};}
 setAttribute(k,v){this.attrs[k]=String(v);}
 append(e){this.children.push(e);}
 replaceChildren(){this.children=[];}
}
test('battlefield renders legal and inactive tiles with preserved pointer and keyboard handling',()=>{
 const previous=globalThis.document;
 globalThis.document={createElementNS:(_,tag)=>new Element(tag)};
 try{
 const board=new Element('svg'),calls=[],bounds=[];
 const map={id:'six-realms',regions:[{id:'A',bonus:2}],territories:[{id:'a',name:'A',region:'A',x:0,y:0},{id:'b',name:'B',region:'A',x:1,y:0}],seaCrossings:[['a','b']]};
 const state={turn:0,players:[{type:'human',name:'Amber',color:'#aa8844'},{type:'ai',name:'Azure',color:'#446688'}],territories:{a:{owner:0,troops:4},b:{owner:1,troops:2}},pendingAdvance:null};
 const options={board,map,state,camera:{setBounds:(...args)=>bounds.push(args)},source:'a',target:null,paused:false,showRegions:false,canSelect:id=>id==='a',choose:id=>calls.push(id)};
 renderBattlefield(options);
 const [line,a,b]=board.children;
 assert.equal(line.tag,'line');assert.equal(a.attrs.tabindex,'0');assert.equal(a.attrs['aria-disabled'],'false');assert.equal(b.attrs['aria-disabled'],'true');assert.equal(b.attrs.tabindex,undefined);assert.equal(b.onclick,undefined);
 assert.equal(a.children[0].attrs.stroke,'#fff0a8');assert.equal(a.children[2].textContent,4);
 a.onclick();let prevented=false;a.onkeydown({key:'Enter',preventDefault:()=>{prevented=true;}});assert.deepEqual(calls,['a','a']);assert.equal(prevented,true);
 assert.deepEqual(bounds[0],['six-realms',[{x:0,y:0},{x:1,y:0}]]);
 renderBattlefield({...options,paused:true,showRegions:true});assert.equal(board.children[1].attrs['aria-disabled'],'true');assert.equal(board.children[1].children[3].textContent,'Amb A +2');
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});
