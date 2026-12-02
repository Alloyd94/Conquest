import test from 'node:test';import assert from 'node:assert/strict';import {PERSONALITIES} from '../js/engine.js';import {DESCRIPTIONS,personalityLabel,factionLabel,RANDOM_PERSONALITIES} from '../js/personalities.js';
test('every available AI personality has a guide entry',()=>{assert.deepEqual(Object.keys(DESCRIPTIONS).sort(),[...PERSONALITIES].sort());for(const p of PERSONALITIES)assert.ok(DESCRIPTIONS[p].length>20);});
test('chronicle labels handle AI, humans and older records',()=>{assert.equal(factionLabel({name:'Onyx',type:'ai',personality:'Strategist'}),'Onyx (Strategist)');assert.equal(factionLabel({name:'Amber',type:'human',personality:null}),'Amber (Player)');assert.equal(personalityLabel({type:'ai'}),'AI');assert.equal(factionLabel(null),'Unknown faction');});

test('random roster includes every available personality',()=>{assert.equal(RANDOM_PERSONALITIES.length,7);assert.deepEqual([...RANDOM_PERSONALITIES].sort(),[...PERSONALITIES].sort());});
