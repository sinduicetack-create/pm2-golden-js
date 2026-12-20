'use strict';
const a=require('node:assert/strict');
const {forestStoryTrigger:f,forestTreeBranch:b}=require('./forest-story-study.cjs');
const state={treeEncounter:0,priorChain:0,dragonEncounter:0};
function noDraw(){throw Error('no original RNG call expected');}
a.equal(f(164,25,state,noDraw),31);
a.equal(f(164,25,{...state,treeEncounter:1},noDraw),0);
a.equal(f(53,49,{...state,priorChain:1},noDraw),0);
a.equal(f(4,60,state,noDraw),0);
for(const roll of [1,2,3]){
 for(const dragonEncounter of [0,1]){
  let calls=0;
  a.equal(f(53,49,{...state,dragonEncounter},n=>{a.equal(n,3);calls++;return roll;}),roll===2&&!dragonEncounter?29:0);
  a.equal(calls,1);
 }
}
a.equal(b(199,3,0),'tree-only');
a.equal(b(200,3,0),'rejects-iron');
a.equal(b(200,0,13),'rejects-iron');
a.equal(b(200,6,8),'continues');
a.equal(b(65535,0,0),'tree-only');
