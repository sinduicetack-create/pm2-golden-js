'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {readGoldenSave}=require('./golden-save-read.cjs');
const {initBattlePanel}=require('./battle-panel.cjs');
const {closeMonth}=require('./web-nursery.cjs');
const evidence=require('./prepared-body-burden-oracle.json');
const fixture=Buffer.alloc(8192);
for(const [o,x] of [[0,1210],[2,1],[4,6],[6,2],[0xa4,0],[0xa8,10],[0xac,2],[0xb0,1],[0xb4,1200]])fixture.writeUInt16LE(x,o);
fixture.writeUInt32LE(500,0x70); fixture.writeUInt16LE(17,0x3e);
const clone=(burden,stress)=>{
 const b=Buffer.from(fixture);b.writeUInt16LE(burden,0xd4);b.writeUInt16LE(stress,0x4c);b.writeUInt16LE(80,0x3a);return b;
};
const hp=s=>initBattlePanel({side:'player',words:{'7D23':s.stats.stamina,'7D27':s.stats.intelligence,'7D37':100,'7D39':50,'7DBD':s.preparedBodyBurdenWord}}).transport[0];
const after=closeMonth({date:{year:1211,month:1,day:31},blood:'A',stamina:83,stress:138,moral:38,faith:20,sense:13},{kind:'cold',outfit:'ordinary',ownsMatching:false});
assert.equal(after.stamina,56);
assert.equal(after.stress,140);
assert.equal(after.preparedBodyBurden,84);
assert.equal(after.preparedBodyBurdenWord,84);
for(const n of [0,60,100,101,999,65535]){
 const b=clone(n,0),first=readGoldenSave(b),later=readGoldenSave(clone(n,999));
 assert.equal(first.preparedBodyBurdenWord,n);assert.equal(later.preparedBodyBurdenWord,n);
 assert.equal(first.preparedBodyBurden,(n<<16)>>16);
 assert.equal(hp(first),hp(later));
 assert.deepEqual(Buffer.from(first.originalBytes),b);
}
assert.equal(hp(readGoldenSave(clone(60,0))),20);
assert.equal(hp(readGoldenSave(clone(60,999))),20);
for(const x of evidence.monthBody){
 const y=closeMonth({blood:['A','B','O','AB'][x.blood],stamina:x.stamina,stress:x.fatigue,moral:x.morale,faith:x.faith,sense:13});
 assert.equal(y.preparedBodyBurdenWord,x.burden,JSON.stringify(x));
}
console.log('PASS: all '+evidence.monthBody.length+' original month body fixtures; GNX import retains original word (even outside normal 0–100); mid-month fatigue does not change HP.');
