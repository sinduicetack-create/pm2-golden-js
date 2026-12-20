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

// Offset-only presentation plan. The UI must decode lines from the owner's ISO.
// The encounter counter persists; the passage lock expires at the next departure.
function forestTreeVisit({sensitivity,weapon=0,armour=0,visits=0,technique,magicSkill,magicAttack,magicDefence},accept=false){
 const {add16,i16}=require('./win16-width.cjs');
 const branch=forestTreeBranch(sensitivity,weapon,armour);
 const untouched={technique:i16(technique),magicSkill:i16(magicSkill),magicAttack:i16(magicAttack),magicDefence:i16(magicDefence)};
 if(branch==='tree-only')return {visits:i16(visits),lock:false,offers:false,menu:null,lines:[0xc40,0xc6d],...untouched};
 const count=add16(visits,1);
 const lines=count===1?[0xc88,0xcd1,0xcee,0xd0f,0xd2e,0xd7f]:count>=2?[0xd9a,0xdcd]:[];
 if(branch==='rejects-iron')return {visits:count,lock:true,offers:false,menu:null,lines:[...lines,0xde2,0xe1f,0xe38],...untouched};
 const offers=i16(technique)>=5;
 const common={visits:count,lock:true,offers,menu:offers?0xee9:null};
 lines.push(0xe4b,0xeac);
 if(!accept||!offers)return {...common,lines:[...lines,0x1099,0x10d6,0x1105],...untouched};
 return {...common,lines:[...lines,0xefb,0xf10,0xf21,0xf44,0xf72,0xf85,0xfb0,0xfc5,0xfe8,0x1016,0x1029,0x103c,0x104d,0x106e],
  technique:Math.max(0,add16(technique,-5)),
  magicSkill:add16(magicSkill,5),magicAttack:add16(magicAttack,5),magicDefence:add16(magicDefence,5)};
}
// 12:0B9C uses a clamped course modifier and remembers the applied value.
// The fairy changes the effective word, not that modifier. Reapplying the
// same modifier therefore leaves her changes in place.
function syncTreeEffective(effective,modifier,previous){
 const {add16,sub16,clampSigned16}=require('./win16-width.cjs');
 const current=clampSigned16(modifier,0,100);
 return {effective:add16(effective,sub16(current,previous)),current,previous:current};
}
module.exports={forestStoryTrigger,forestTreeBranch,forestTreeVisit,syncTreeEffective};
