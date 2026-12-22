'use strict';
const {i16,add16,sub16}=require('./win16-width.cjs');
const {creditWallet}=require('./wallet.cjs');

// Verified against pm2win.exe (2002 Windows Golden Edition):
// - 49:2049..20ED: North chests (1=item 36 冰魂 type 4000, 2=item 7 東方片刃劍, 3=400G)
// - 78:04D0..05F5: Fairy Ball (East stump sense>=200: stamina -2..6, art +5..10, stress=0;
//                             South island sense>=200: stamina -5..10, art +8..15, stress=0)
// - 77:1C10..1CAF: Fairy Tea Party (East ruins sense>=150: cook +25..35, stress=0;
//                                   South island sense>=50: cook +5..15, stress=0)
// - 72:08CA..0A55: Unicorn (item 23: return -> sense +50; keep -> temperament -= loss)
// - 74:0C5F..0F40: West Demon Deal (item 24: power -> magicPower+10, temp+100, charm+100, moral=0;
//                                   cash -> 1000G; cash-haggle -> 1500G; refuse -> battle)

const CAMP_ZONES=Object.freeze(['stump','ruins','island-ball','island-tea','unicorn-return','unicorn-keep','rest']);

const NORTH_CHESTS=Object.freeze({
 1:Object.freeze({item:36,type:4000,name:'冰魂'}),
 2:Object.freeze({item:7,type:2000,name:'東方片刃劍'}),
 3:Object.freeze({gold:400,name:'400G'})
});

function rangeDraw(lo,hi,draw){
 return lo+draw(hi-lo+1)-1;
}

function fairyBallResult(region,sense,draw){
 if(region!=='east'&&region!=='south')return null;
 if(i16(sense)<200)return null;
 const staminaLoss=region==='east'?rangeDraw(2,6,draw):rangeDraw(5,10,draw);
 const artGain=region==='east'?rangeDraw(5,10,draw):rangeDraw(8,15,draw);
 return {event:'fairy_ball',region,staminaLoss,artGain,stressReset:true};
}

function fairyTeaResult(region,sense,draw){
 if(region!=='east'&&region!=='south')return null;
 const minSense=region==='east'?150:50;
 if(i16(sense)<minSense)return null;
 const cookGain=region==='east'?rangeDraw(25,35,draw):rangeDraw(5,15,draw);
 return {event:'fairy_tea',region,cookGain,stressReset:true};
}

// 72:0A3F..0A55: temperament loss when keeping the Unicorn Flute.
function unicornLoss(temperament){
 const v=i16(temperament);
 if(v<=0)return 0;
 return v===1?1:Math.trunc(v/2);
}

function unicornCampResult(choice,sense,temperament){
 if(choice==='return'){
  return {event:'unicorn',choice:'return',consumeItem:23,sense:add16(sense,50),temperament:i16(temperament),temperamentLoss:0};
 }
 if(choice==='keep'){
  const loss=unicornLoss(temperament);
  return {event:'unicorn',choice:'keep',consumeItem:0,sense:i16(sense),temperament:Math.max(0,sub16(temperament,loss)),temperamentLoss:loss};
 }
 throw RangeError('Invalid unicorn choice: '+choice);
}

function westDemonDealResult(choice,{gold=0,moral=0,temperament=0,charm=0,magicPowerHidden=0}){
 if(choice==='power'){
  return {
   event:'west_demon_deal',choice:'power',consumeItem:24,battle:false,
   gold:i16(gold),goldGain:0,
   magicPowerHidden:add16(magicPowerHidden,10),
   temperament:add16(temperament,100),
   charm:add16(charm,100),
   moral:0
  };
 }
 if(choice==='cash'||choice==='cash-haggle'){
  const offer=choice==='cash-haggle'?1500:1000;
  const nextGold=creditWallet(gold,offer);
  return {
   event:'west_demon_deal',choice,consumeItem:24,battle:false,
   gold:nextGold,goldGain:nextGold-gold,
   magicPowerHidden:i16(magicPowerHidden),temperament:i16(temperament),charm:i16(charm),moral:i16(moral)
  };
 }
 if(choice==='refuse'){
  return {
   event:'west_demon_deal',choice:'refuse',consumeItem:0,battle:true,
   gold:i16(gold),goldGain:0,
   magicPowerHidden:i16(magicPowerHidden),temperament:i16(temperament),charm:i16(charm),moral:i16(moral)
  };
 }
 throw RangeError('Invalid west demon deal choice: '+choice);
}

function westDemonDealTrial(v,gear,magic,power){
 return {
  demonDeal:true,turn:0,status:0,log:[],
  hero:{hp:v.hp,maxHp:v.maxHp,mp:v.mp,resolve:v.resolve,skill:gear.pSkill,attack:gear.pAtk,
   defence:gear.pDef,magic,power,ward:gear.pMDef,critical:gear.critical},
  foe:{hp:320,mp:60,skill:65,attack:65,defence:45,magic:55,power:50,ward:45,resolve:260,escape:0,critical:15,amount:0}
 };
}

module.exports={
 CAMP_ZONES,NORTH_CHESTS,fairyBallResult,fairyTeaResult,
 unicornLoss,unicornCampResult,westDemonDealResult,westDemonDealTrial
};
