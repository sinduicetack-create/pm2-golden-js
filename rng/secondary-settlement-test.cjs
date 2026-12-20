'use strict';
const a=require('node:assert/strict'),{event1Settlement:f,secondaryRoundLimit:l}=require('./secondary-settlement.cjs');
const state={status:1,reward:50,gold:99990,sin:32,wins:3,butler:99,bag:49};
a.deepEqual(f(state,n=>(a.equal(n,100),15)),{gold:99999,sin:35,wins:4,butler:99,item:16,returnHome:false});
a.equal(f({...state,bag:50},()=>15).item,0);
a.equal(f(state,()=>16).item,0);
a.deepEqual(f({...state,status:2},()=>a.fail('non-win loot')),{gold:99990,sin:32,wins:3,butler:100,item:0,returnHome:true});
a.deepEqual(l(1),{rounds:20,status:4});a.deepEqual(l(7),{rounds:60,status:3});
