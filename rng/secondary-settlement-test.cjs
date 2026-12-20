'use strict';
const a=require('node:assert/strict'),{event1Settlement:f,secondaryRoundLimit:l,event1Trial:init,event1Turn:step}=require('./secondary-settlement.cjs');
const state={status:1,reward:50,gold:99990,sin:32,wins:3,butler:99,bag:49};
a.deepEqual(f(state,n=>(a.equal(n,100),15)),{gold:99999,sin:35,wins:4,butler:99,item:16,returnHome:false});
a.equal(f({...state,bag:50},()=>15).item,0);
a.equal(f(state,()=>16).item,0);
a.deepEqual(f({...state,status:2},()=>a.fail('non-win loot')),{gold:99990,sin:32,wins:3,butler:100,item:0,returnHome:true});
a.deepEqual(l(1),{rounds:20,status:4});a.deepEqual(l(7),{rounds:60,status:3});

const t=init({hp:300,maxHp:300,mp:20,resolve:200},{pSkill:200,pAtk:300,pDef:0,critical:3},200,300,{combat:[51,13,60,50]});
const won=step(t,'attack',()=>1);
a.equal(won.status,1);a.equal(won.foe.hp,0);a.equal(won.hero.mp,20);
a.equal(step(t,'spell',()=>1).hero.mp,10);
a.equal(step({...t,hero:{...t.hero,freeMagic:true}},'spell',()=>1).hero.mp,20);
a.throws(()=>step(t,'escape',()=>1),/unverified/);
a.equal(step({...t,hero:{...t.hero,hp:270}},'pill',n=>n).log[0].gained,30);
a.equal(step(t,'bomb',n=>n).status,1);
