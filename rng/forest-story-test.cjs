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

const {forestTreeVisit:v,syncTreeEffective:z}=require('./forest-story-study.cjs');
const high={sensitivity:200,technique:5,magicSkill:8,magicAttack:16,magicDefence:25};
const accepted=v(high,true);
a.deepEqual([accepted.technique,accepted.magicSkill,accepted.magicAttack,accepted.magicDefence],[0,13,21,30]);
a.equal(accepted.menu,0xee9);
a.equal(accepted.visits,1);
a.equal(accepted.lines.at(-1),0x106e);
a.equal(v({...high,visits:1}).lines[0],0xd9a);
a.equal(v({...high,technique:4},true).offers,false);
a.equal(v({...high,armour:13},true).lines.at(-1),0xe38);
a.equal(v({...high,armour:13},true).visits,1);
a.equal(v({...high,sensitivity:199},true).lock,false);
a.equal(v(high,false).technique,5);
a.deepEqual(z(14,105,100),{effective:14,current:100,previous:100});
a.deepEqual(z(14,100,94),{effective:20,current:100,previous:100});
