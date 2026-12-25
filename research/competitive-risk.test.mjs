import test from 'node:test';import assert from 'node:assert/strict';import {competitiveUtility as u} from './competitive-risk.mjs';
const s=(a,b,ai=0,bi=0)=>({factions:[{troops:a,income:ai},{troops:b,income:bi}]});
test('parity and symmetry',()=>{assert.equal(u(s(100,100),0,[1]),.5);assert.ok(Math.abs(u(s(40,100),0,[1])+u(s(100,40),0,[1])-1)<1e-12)});
test('losing trajectory values credible upside',()=>{assert.ok((u(s(100,100),0,[1])+u(s(0,100),0,[1]))/2>u(s(50,100),0,[1]))});
test('winning trajectory prefers reliable advantage',()=>{assert.ok(u(s(200,100),0,[1])>(u(s(100,100),0,[1])+u(s(300,100),0,[1]))/2)});
test('economic trajectory matters',()=>{assert.ok(u(s(100,100,4,9),0,[1])<.5);assert.ok(u(s(100,100,13,9),0,[1])>.5)});
test('no credit for hopeless losses',()=>{assert.ok(u(s(10,100),0,[1])<u(s(20,100),0,[1]))});
