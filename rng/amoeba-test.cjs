'use strict';
const a=require('node:assert/strict');
const {event2Opening:o,secondaryChoice:c}=require('./secondary-opening.cjs');
const {event1Settlement:settle,event1Trial:init}=require('./secondary-settlement.cjs');
const widths=[];
const low=o(199,n=>(widths.push(n),1)),high=o(200,n=>n);
a.deepEqual(widths,[21,81]);a.deepEqual(low.combat,[30,0,20,0]);
a.deepEqual(high.combat,[30,0,100,0]);a.equal(high.stats[1],45);
a.equal(c(low,1,999,()=>a.fail('unqualified')).path,'fight');
a.equal(c(high,1,1,()=>100).path,'leave');
a.equal(c(low,2,1,()=>80).path,'leave');a.equal(c(low,2,1,()=>81).path,'fight');
a.equal(c(low,3,30,()=>100).path,'leave');a.equal(c(low,3,29,()=>100).path,'retry');
const trial=init({hp:40,maxHp:40,mp:20,resolve:50},{pSkill:80,pAtk:70,pDef:65},45,30,low);
a.deepEqual([trial.specialEvent,trial.foe.skill,trial.foe.critical,trial.foe.resolve,trial.foe.escape],[2,25,30,100,80]);
a.deepEqual(settle({event:2,status:1,reward:0,gold:500,sin:1,wins:0,butler:0,bag:0},()=>a.fail('Amoeba has no loot draw')),
 {gold:500,sin:4,wins:1,butler:0,item:0,returnHome:false});
