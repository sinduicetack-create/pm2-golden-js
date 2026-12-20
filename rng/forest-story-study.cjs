'use strict';
const {forestTerrain}=require('./forest-events.cjs');

// 46:134B and 46:14F4: evaluate the gates at the *source* feet,
// before presentation moves the sprite. An unavailable draw is an error.
function forestStoryTrigger(x,y,{treeEncounter,priorChain,dragonEncounter},draw){
 const terrain=forestTerrain(x,y);
 if(terrain==='134B')return treeEncounter===0?31:0;
 if(terrain!=='14F4'||priorChain!==0)return 0;
 const roll=draw(3);
 if(!Number.isInteger(roll)||roll<1||roll>3)throw RangeError('original story draw');
 return roll===2&&dragonEncounter===0?29:0;
}
const iron=new Set([3,4,5,7,12,13]);
// These are original branch destinations, not playable scenes or rewards.
function forestTreeBranch(sensitivity,weapon,armour){
 const signed=(sensitivity<<16)>>16;
 if(signed<200)return 'tree-only';
 return iron.has(weapon)||iron.has(armour)?'rejects-iron':'continues';
}
module.exports={forestStoryTrigger,forestTreeBranch};
