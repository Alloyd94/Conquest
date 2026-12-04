import test from 'node:test';
import assert from 'node:assert/strict';
import {renderPlayerControls,renderDice} from '../js/player-controls.js';
class Element{
 constructor(tag){this.tag=tag;this.children=[];this.style={};this.dataset={};}
 append(...nodes){this.children.push(...nodes);}
}
test('player controls delegate every phase to controller callbacks',()=>{
 const previous=globalThis.document;
 globalThis.document={createElement:tag=>new Element(tag),createTextNode:text=>text};
 try{
 const calls=[],commands=Object.fromEntries(['advance','claim','deployInitial','deploy','beginAttack','setDice','attack','beginFortify','fortify','returnToAttack','endTurn'].map(k=>[k,(...args)=>calls.push([k,...args])]));
 const state={turn:0,players:[{pool:3,color:'#123'},{color:'#456'}],territories:{a:{troops:8,owner:0},b:{troops:2,owner:1}},reinforcements:3,pendingAdvance:null};
 const draw=(phase,source='a',target='b')=>{
 state.phase=phase;const left=new Element('div'),right=new Element('div'),feedback=new Element('div');
 renderPlayerControls({state,left,right,feedback,source,target,dice:3,name:id=>id,slider:(_,max,min)=>calls.push(['slider',max,min]),showDice:()=>calls.push(['dice']),commands});
 const eligible=right.children.filter(b=>b.dataset.spaceConfirm==='true'&&!b.disabled);
 const expected=state.pendingAdvance?'Advance':phase==='draft'?(source?'Claim territory':null):phase==='deployment'?(source?'Deploy 1':null):phase==='reinforce'?(state.reinforcements?(source?'Deploy':null):'Attack →'):phase==='attack'?(source&&target&&state.territories[target].owner!==state.turn?'Roll attack':null):phase==='fortify'?(source&&target?'Move troops':null):null;
 assert.deepEqual(eligible.map(b=>b.textContent),expected?[expected]:[]);
 return {left,right,feedback};
 };
 let ui=draw('draft',null,null);assert.equal(ui.right.children[0].disabled,true);
 ui=draw('draft');ui.right.children[0].onclick();assert.deepEqual(calls.pop(),['claim']);
 ui=draw('deployment');ui.right.children[0].onclick();assert.deepEqual(calls.pop(),['deployInitial']);
 ui=draw('reinforce');assert.equal(ui.right.children[1].disabled,true);ui.right.children[0].onclick();assert.deepEqual(calls.pop(),['deploy']);
 state.reinforcements=0;ui=draw('reinforce');ui.right.children[1].onclick();assert.deepEqual(calls.pop(),['beginAttack']);
 ui=draw('attack');ui.left.children[1].onclick();assert.deepEqual(calls.pop(),['setDice',2]);ui.right.children[0].onclick();assert.deepEqual(calls.pop(),['attack',false]);ui.right.children[1].onclick();assert.deepEqual(calls.pop(),['attack',true]);ui.right.children[2].onclick();assert.deepEqual(calls.pop(),['beginFortify']);
 ui=draw('attack','a',null);assert.equal(ui.right.children[0].disabled,true);
 state.territories.b.owner=0;ui=draw('fortify');ui.right.children[0].onclick();assert.deepEqual(calls.pop(),['fortify']);ui.right.children[1].onclick();assert.deepEqual(calls.pop(),['returnToAttack']);ui.right.children[2].onclick();assert.deepEqual(calls.pop(),['endTurn']);
 state.pendingAdvance={from:'a',to:'b'};ui=draw('attack');assert.equal(ui.right.children.length,1);ui.right.children[0].onclick();assert.deepEqual(calls.pop(),['advance']);assert.ok(calls.some(c=>c[0]==='slider'&&c[1]===7&&c[2]===0));
 const feedback=new Element('div');renderDice(feedback,{lastAttack:[6,5],lastDefense:[4],player:0,defender:1,attackerLoss:0,defenderLoss:1},state.players);
 assert.equal(feedback.children[0].children[0].textContent,'⚅');assert.equal(feedback.children[0].children[3].style.background,'#456');assert.equal(feedback.children[1].textContent,'Losses 0 / 1');
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});
