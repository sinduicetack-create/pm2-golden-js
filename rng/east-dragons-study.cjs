'use strict';
const {add16,i16}=require('./win16-width.cjs');
const {creditWallet}=require('./wallet.cjs');

// Original 71:1E78, 2042, 2221, named/read only from the owner's disc.
const dragons=Object.freeze([
 [55,65,35,30,0,0,7,850,0,15,319,0,30,80,500,11,98,0x1da4,0x1dbe,0x1ded,0x1e22,0x1e51],
 [75,70,40,35,18,0,45,880,0,25,380,0,286,200,1500,12,498,0x1f54,0x1f7a,0x1fc5,0x2006,0x201f],
 [86,82,55,45,58,50,60,970,0,20,492,80,386,500,3500,14,2980,0x211e,0x2151,0x218c,0x21c5,0x21e4]
].map(Object.freeze));
function eastDragonProfile(first,second,third){
 const stage=!first?1:!second?2:!third?3:0;
 return {stage,words:dragons[stage-1]??null};
}
// Stage 2/3 are reachable once their earlier fights are won, but the forest
// entry additionally checks 8AB9. Do not infer attainable routes from these rows.
function eastDragonSettlement(stage,{choice,status,region,gold,bag,butler,encounters,direction}){
 const words=dragons[stage-1];
 if(!words||!['spare','fight'].includes(choice)||!Number.isInteger(region)||region<0||region>3||
   (choice==='fight'&&![1,2,3,4].includes(status)))throw RangeError('dragon scene result');
 const victory=choice==='fight'&&status===1,lost=choice==='fight'&&status===2;
 const credit=choice==='spare'?words[13]:victory?words[12]:0;
 return {gold:creditWallet(gold,credit),item:victory&&bag<50?words[15]:0,
  draws:victory?[100]:[],butler:lost?Math.min(100,add16(butler,2)):i16(butler),
  marked:victory?stage:0,encounters:add16(encounters,1),tripLock:true,
  route:lost?0xad:0x56+region,sidestep:!lost&&direction===4?2:0};
}
function eastDragonTrial(stage,v,gear,magic,power){
 const row=dragons[stage-1];
 if(!row)throw RangeError('dragon stage');
 const [skill,attack,defence,,spell,potency,ward,resolve,escape,critical,hp,mp]=row;
 return {eastDragon:stage,dragon:true,turn:0,status:0,log:[],
  hero:{hp:v.hp,maxHp:v.maxHp,mp:v.mp,resolve:v.resolve,skill:gear.pSkill,attack:gear.pAtk,
   defence:gear.pDef,magic,power,ward:gear.pMDef,critical:gear.critical},
  foe:{hp,mp,skill,attack,defence,magic:spell,power:potency,ward,resolve,escape,critical}};
}
module.exports={eastDragonProfile,eastDragonSettlement,eastDragonTrial};
