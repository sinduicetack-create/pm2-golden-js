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
// Shared scene selection. The three map-specific gates are separate.
function eastDragonSettlement(stage,{choice,status,region,gold,bag,butler,encounters,direction,sin,charm}){
 const words=dragons[stage-1];
 if(!words||!['spare','fight'].includes(choice)||!Number.isInteger(region)||region<0||region>3||
   (choice==='fight'&&![1,2,3,4].includes(status)))throw RangeError('dragon scene result');
 const victory=choice==='fight'&&status===1,lost=choice==='fight'&&status===2;
 const credit=choice==='spare'?words[13]:victory?words[12]:0;
 const rescued=lost&&charm!==undefined&&i16(charm)>=100;
 const nextButler=rescued?Math.min(100,add16(butler,20)):lost?Math.min(100,add16(butler,2)):i16(butler);
 const out={gold:creditWallet(gold,credit),item:victory&&bag<50?words[15]:0,
  draws:victory?[100]:[],butler:nextButler,
  marked:victory?stage:0,encounters:add16(encounters,1),tripLock:true,
  route:lost?0xad:0x56+region,sidestep:!lost&&direction===4?2:0};
 if(sin!==undefined)out.sin=choice==='spare'?add16(sin,50):i16(sin);
 if(charm!==undefined){out.charm=rescued?add16(charm,25):i16(charm);out.rescued=rescued;}
 return out;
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

// The coordinates refer to the collision feet, including the original +2.
// Signal is the original movement/clock return code, not a terrain tile ID.
function regionalDragonOpportunity({area,x,y,signal,areaFlag=0,first=0,second=0,third=0,seen=0},draw){
 const eligible=area===3?signal!==1&&signal!==3&&signal!==4&&(areaFlag<<16>>16)>=0&&x>=123&&x<=140&&y>=129&&y<=139&&first!==0&&second===0:
  area===4&&signal===1&&x>=64&&x<=66&&y===19&&second!==0&&third===0;
 if(!eligible)return 0;
 const roll=draw(3);
 if(![1,2,3].includes(roll))throw RangeError('original dragon draw');
 // Native consumes the draw before checking the current-travel lock.
 if(roll!==2||seen!==0)return 0;
 return 29;
}
module.exports={eastDragonProfile,eastDragonSettlement,eastDragonTrial,regionalDragonOpportunity};
